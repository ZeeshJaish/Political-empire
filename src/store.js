/* Tiny external store: Engine mutates its singleton state,
   components re-render via a version counter. */
import { useSyncExternalStore } from 'react';
import { Engine } from './game/engine.js';

let version = 0;
const listeners = new Set();

export function commit() {
  version++;
  listeners.forEach(l => l());
}

function subscribe(l) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useGame() {
  useSyncExternalStore(subscribe, () => version);
  return Engine;
}

/* Toasts live outside the game state */
let toasts = [];
let toastId = 0;
export function pushToast(text, tone) {
  toasts = [...toasts, { id: ++toastId, text, tone: tone || '' }];
  commit();
  const id = toastId;
  setTimeout(() => { toasts = toasts.filter(t => t.id !== id); commit(); }, 2800);
}
export function getToasts() { return toasts; }
