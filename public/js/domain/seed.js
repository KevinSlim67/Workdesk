import { WEEKDAYS } from '../core/constants.js';
import { uid } from '../core/dom.js';
import { state } from '../store.js';

export function seedIfEmpty() {
   if (state.tabs.length || state.settings.seeded) return false;
   state.tabs = WEEKDAYS.slice(0, 5).map((name, i) => ({ id: uid(), name, weekday: i + 1 }));
   state.settings.seeded = true;
   return true;
}

