export const PROJECT_COLORS = [
   '#0055b8', '#00539f', '#1e40af', '#2563eb', '#0ea5e9', '#06b6d4', '#00a8a3', '#19d3c5', '#14b8a6', '#10b981', '#004438', '#065f46',
   '#22c55e', '#7cc366', '#84cc16', '#3f6212', '#eab308', '#e8a33d', '#f59e0b', '#f97316', '#854d0e', '#9a3412', '#f50537', '#ef4444',
   '#be123c', '#ec4899', '#d2449b', '#d946ef', '#86198f', '#a855f7', '#8a5cd1', '#8b5cf6', '#6366f1', '#5b21b6', '#191c34', '#323e48',
   '#475569', '#64748b', '#78716c', '#a8a29e'
];
export const DEFAULT_COLORS = ['#0055b8', '#00a8a3', '#f50537', '#7cc366', '#e8a33d', '#8a5cd1', '#d2449b', '#191c34', '#0ea5e9', '#f97316', '#10b981', '#6366f1'];
export const PRIORITIES = [
   { key: 'urgent', label: 'Urgent', color: '#f50537' },
   { key: 'high', label: 'High', color: '#f97316' },
   { key: 'moderate', label: 'Moderate', color: '#d49a12' },
   { key: 'low', label: 'Low', color: '#5b8bd6' }
];
export const priorityOf = key => PRIORITIES.find(p => p.key === key) || null;
export const priorityRank = obj => {
   const i = PRIORITIES.findIndex(p => p.key === obj?.priority);
   return i < 0 ? PRIORITIES.length : i;
};
export const STATUS_GROUPS = [
   { key: 'todo', label: 'To do', color: '#d6336c' },
   { key: 'active', label: 'Active', color: '#0055b8' },
   { key: 'waiting', label: 'Waiting on', color: '#d48806' },
   { key: 'paused', label: 'Paused', color: '#78716c' },
   { key: 'closed', label: 'Closed', color: '#0b8a4a' },
   { key: 'custom', label: 'Your statuses', color: '#475569' }
];
export const STATUSES = [
   { key: 'todo', label: 'To do', group: 'todo', color: '#d6336c' },
   { key: 'in_progress', label: 'In progress', group: 'active', color: '#0055b8' },
   { key: 'internal_review', label: 'Internal review', group: 'active', color: '#6366f1' },
   { key: 'qa', label: 'QA / Testing', group: 'active', color: '#8a5cd1' },
   { key: 'client_review', label: 'Client review', group: 'active', color: '#00a8a3' },
   { key: 'pending', label: 'Pending', group: 'waiting' },
   { key: 'pending_client', label: 'Pending client', group: 'waiting' },
   { key: 'pending_approval', label: 'Pending client approval', group: 'waiting' },
   { key: 'pending_content', label: 'Pending content', group: 'waiting' },
   { key: 'pending_designer', label: 'Pending designer', group: 'waiting' },
   { key: 'pending_frontend', label: 'Pending frontend', group: 'waiting' },
   { key: 'pending_backend', label: 'Pending backend', group: 'waiting' },
   { key: 'pending_briefing', label: 'Pending briefing', group: 'waiting' },
   { key: 'pending_info', label: 'Pending more info', group: 'waiting' },
   { key: 'pending_access', label: 'Pending access / credentials', group: 'waiting' },
   { key: 'pending_third_party', label: 'Pending third party', group: 'waiting' },
   { key: 'pending_go_live', label: 'Pending to go live', group: 'waiting' },
   { key: 'on_hold', label: 'On hold', group: 'paused' },
   { key: 'live', label: 'Live', group: 'closed', color: '#0b8a4a' },
   { key: 'completed', label: 'Completed', group: 'closed', color: '#0b6b36' },
   { key: 'cancelled', label: 'Cancelled', group: 'closed', color: '#8e979d' }
];
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const UI_KEY = 'tasks-tracker-ui';

