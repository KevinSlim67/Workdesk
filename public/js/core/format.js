export const pad = n => String(n).padStart(2, '0');
export const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseISO = s => {
   const [y, m, d] = s.split('-').map(Number);
   return new Date(y, m - 1, d);
};
export const todayISO = () => toISO(new Date());
export const addDays = (iso, n) => {
   const d = parseISO(iso);
   d.setDate(d.getDate() + n);
   return toISO(d);
};
export const weekStartOf = iso => {
   const d = parseISO(iso);
   d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
   return toISO(d);
};
export const isoWeekday = iso => ((parseISO(iso).getDay() + 6) % 7) + 1;
export const fmtDate = (iso, opts) => parseISO(iso).toLocaleDateString('en-GB', opts);
export const fmtShort = iso => fmtDate(iso, { weekday: 'short', day: 'numeric', month: 'short' });
export const fmtTime = ms => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
export const toLocalInput = ms => {
   const d = new Date(ms);
   return `${toISO(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

export function rangeLabel(from, to) {
   const a = parseISO(from);
   const b = parseISO(to);
   if (from === to) return fmtDate(from, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
   if (a.getFullYear() !== b.getFullYear()) return `${fmtDate(from, { day: 'numeric', month: 'short', year: 'numeric' })} – ${fmtDate(to, { day: 'numeric', month: 'short', year: 'numeric' })}`;
   if (a.getMonth() !== b.getMonth()) return `${fmtDate(from, { day: 'numeric', month: 'short' })} – ${fmtDate(to, { day: 'numeric', month: 'short', year: 'numeric' })}`;
   return `${a.getDate()} – ${fmtDate(to, { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

export function fmtMin(ms, rounding = 1) {
   let mins = Math.round(Math.max(0, ms) / 60000 / rounding) * rounding;
   const h = Math.floor(mins / 60);
   const m = mins % 60;
   if (!h) return `${m}m`;
   return m ? `${h}h${m}m` : `${h}h`;
}

export function fmtDur(ms) {
   const s = Math.floor(Math.max(0, ms) / 1000);
   const h = Math.floor(s / 3600);
   const m = Math.floor((s % 3600) / 60);
   if (h) return `${h}h ${pad(m)}m ${pad(s % 60)}s`;
   if (m) return `${m}m ${pad(s % 60)}s`;
   return `${s}s`;
}

export const fmtChip = ms => (Math.abs(ms) % 60000 ? fmtDur(Math.abs(ms)) : fmtMin(Math.abs(ms)));

export function fmtClock(ms) {
   const s = Math.floor(Math.max(0, ms) / 1000);
   return `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

export function textOn(hex) {
   const n = parseInt(hex.slice(1), 16);
   const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
   return lum > 0.62 ? '#191c34' : '#ffffff';
}

