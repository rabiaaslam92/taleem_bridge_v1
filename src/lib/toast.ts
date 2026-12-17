import { create } from 'zustand';

export interface Toast { id: number; text: string; tone: 'info' | 'ok' | 'warn' }

export const useToasts = create<{ items: Toast[] }>(() => ({ items: [] }));

let n = 0;
export function toast(text: string, tone: Toast['tone'] = 'info', ms = 4500) {
  const id = ++n;
  useToasts.setState((s) => ({ items: [...s.items, { id, text, tone }] }));
  setTimeout(() => useToasts.setState((s) => ({ items: s.items.filter((t) => t.id !== id) })), ms);
}
