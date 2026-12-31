import { uid } from '../core/dom.js';
import { fmtShort, toISO } from '../core/format.js';
import { stripNotionIds } from '../domain/items.js';
import { isClosedStatus, projectStatus } from '../domain/status.js';
import { itemById, projectById, projectItems, scheduleSave, state } from '../store.js';
import { editorFocused, editorsFor, refreshNotionUi } from '../ui/editors.js';
import { toast } from '../ui/toast.js';

/* Notion */

export let notionInfo = { connected: false };

export function setNotionInfo(next) {
   notionInfo = next;
}
export const syncing = new Set();
export const autoSyncTimers = new Map();

export function addTomb(project, block) {
   if (!project?.notion?.pageId || !block?.notionId) return;
   project.notion.tombs = project.notion.tombs || [];
   if (!project.notion.tombs.some(t => t.notionId === block.notionId)) project.notion.tombs.push({ notionId: block.notionId, base: block.base });
}

export function markNotionDirty(projectId) {
   const p = projectById(projectId);
   if (!p?.notion?.pageId) return;
   p.notion.dirty = true;
   scheduleAutoSync(p.id, 6000);
}

export function scheduleAutoSync(projectId, delay) {
   clearTimeout(autoSyncTimers.get(projectId));
   autoSyncTimers.set(projectId, setTimeout(() => autoSync(projectId), delay));
}

export function autoSync(projectId) {
   const p = projectById(projectId);
   if (!p?.notion?.pageId || !notionInfo.connected) return;
   if (editorFocused(projectId)) return scheduleAutoSync(projectId, 3000);
   syncProject(p, { silent: true });
}

export function maybeSyncOnOpen(projectId) {
   const p = projectById(projectId);
   if (!p?.notion?.pageId || !notionInfo.connected) return;
   if (!p.notion.lastSync || p.notion.dirty || Date.now() - p.notion.lastSync > 60000) syncProject(p, { silent: true });
}

export function stripNotion(project) {
   project.notes = stripNotionIds(project.notes);
   if (!project.notes.some(b => (b.text || '').trim())) project.notes = [];
   projectItems(project.id, { includeArchived: true }).forEach(i => {
      i.notionId = null;
      i.base = null;
      i.notes = stripNotionIds(i.notes);
   });
   delete project.notion;
}

export function applySyncResult(p, data, sentItemIds, sentTombs) {
   const createdRev = new Map(Object.entries(data.created || {}).map(([ref, nid]) => [nid, ref]));
   const prevNotes = p.notes || [];
   p.notes = data.notes.map(b => {
      const prev = prevNotes.find(x => x.notionId && x.notionId === b.notionId);
      return { ...b, id: prev?.id || createdRev.get(b.notionId) || uid(), ...(prev?.open ? { open: true } : {}) };
   });
   const pendingTombs = new Set((p.notion.tombs || []).filter(t => !sentTombs.includes(t)).map(t => t.notionId));
   const seen = new Set();
   data.items.forEach((ri, idx) => {
      if (pendingTombs.has(ri.notionId)) return;
      let it = state.items.find(i => i.notionId === ri.notionId) || itemById(createdRev.get(ri.notionId));
      if (!it) {
         it = { id: uid(), createdAt: Date.now() };
         state.items.push(it);
      }
      const oldNotes = it.notes || [];
      Object.assign(it, {
         projectId: p.id,
         title: ri.title,
         done: !!ri.done,
         status: ri.done ? (isClosedStatus(it.status) ? it.status : 'completed') : isClosedStatus(it.status) ? null : it.status || null,
         notionId: ri.notionId,
         base: ri.base,
         order: idx,
         archived: false,
         updatedAt: Math.max(it.updatedAt || 0, ri.updatedAt || 0),
         notes: ri.notes.map(b => ({ ...b, id: oldNotes.find(x => x.notionId && x.notionId === b.notionId)?.id || createdRev.get(b.notionId) || uid() }))
      });
      seen.add(it.id);
   });
   state.items.filter(i => sentItemIds.has(i.id) && !seen.has(i.id)).forEach(i => {
      if (state.tasks.some(t => t.itemId === i.id)) Object.assign(i, { archived: true, notionId: null, base: null });
      else state.items = state.items.filter(x => x !== i);
   });
   p.notion.tombs = (p.notion.tombs || []).filter(t => !sentTombs.includes(t));
   p.notion.lastSync = Date.now();
   p.notion.dirty = false;
   if (data.page) Object.assign(p.notion, { title: data.page.title, status: data.page.status, url: data.page.url });
}

export async function syncProject(project, { silent = false } = {}) {
   if (!notionInfo.connected || !project?.notion?.pageId || syncing.has(project.id)) return;
   editorsFor(project.id).forEach(e => e.ed.flushChange());
   syncing.add(project.id);
   refreshNotionUi(project.id);
   const items = projectItems(project.id);
   const sentItemIds = new Set(items.filter(i => i.notionId).map(i => i.id));
   const sentTombs = [...(project.notion.tombs || [])];
   const payload = {
      pageId: project.notion.pageId,
      notes: project.notes || [],
      items: items.map(i => ({ id: i.id, title: i.title, done: !!i.done, notionId: i.notionId || null, base: i.base || null, updatedAt: i.updatedAt || 0, notes: i.notes || [] })),
      tombs: sentTombs
   };
   const status = projectStatus(project);
   if (status && status !== project.notion.pushedStatus) payload.status = status;
   try {
      const res = await fetch('/api/notion/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sync failed');
      const p = projectById(project.id);
      if (!p?.notion) return;
      applySyncResult(p, data, sentItemIds, sentTombs);
      if (payload.status) p.notion.pushedStatus = payload.status;
      p.notion.error = data.error || null;
      if (data.error) toast(`Notion sync was partly done: ${data.error}`, { error: true });
      else if (data.warnings?.length && !silent) toast(data.warnings[0]);
      else if (!silent) toast(`Synced with Notion · ${p.notion.title}`);
      scheduleSave();
   } catch (err) {
      const p = projectById(project.id);
      if (p?.notion) p.notion.error = err.message;
      if (!silent) toast(`Notion sync failed: ${err.message}`, { error: true });
   } finally {
      syncing.delete(project.id);
      refreshNotionUi(project.id);
   }
}

export async function loadNotionInfo() {
   try {
      notionInfo = await (await fetch('/api/notion')).json();
   } catch {
      notionInfo = { connected: false };
   }
}

export function timeAgo(ms) {
   const s = Math.round((Date.now() - ms) / 1000);
   if (s < 60) return 'just now';
   if (s < 3600) return `${Math.floor(s / 60)} min ago`;
   if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
   return fmtShort(toISO(new Date(ms)));
}

