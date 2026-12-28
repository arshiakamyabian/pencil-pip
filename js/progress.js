// What she has finished, kept on this device only. Works without storage too: then it lasts until the app closes.
const KEY = 'pencil-pip';
const state = { start: 0, opened: 1, done: {} };          // done: lesson id -> the color of her pencil
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  const level = v => Number.isInteger(v) && v >= 1 && v <= 3;
  if (level(saved?.start)) state.start = saved.start;
  if (level(saved?.opened)) state.opened = saved.opened;
  for (const [id, color] of Object.entries(saved?.done ?? {})) if (/^#[0-9a-f]{6}$/i.test(color)) state.done[id] = color;
} catch { /* blocked or damaged: start fresh */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* not allowed: fine */ } };

export const progress = {
  get start() { return state.start; },                    // the level a grown-up chose, 0 = not chosen yet
  get opened() { return state.opened; },                  // the highest level that opened by drawing
  mark: id => state.done[id],
  chooseStart(n) { state.start = n; save(); },
  openLevel(n) { state.opened = Math.max(state.opened, n); save(); },
  finish(id, color) { state.done[id] = color; save(); },
};

// Three finished drawings open the next level. Drawings that are not made yet never count.
export function levels(lessons) {
  const of = n => lessons.filter(l => l.level === n);
  return [1, 2, 3].map(n => {
    const mine = of(n), before = of(n - 1);
    const earned = before.length > 0 && before.filter(l => state.done[l.id]).length >= Math.min(3, before.length);
    const open = n === 1 || n <= state.start || n <= state.opened;
    const all = open || earned;
    return { n, ready: mine.length > 0, open: all, fresh: earned && !open && mine.length > 0, lessons: mine.filter(l => all || state.done[l.id]) };
  });
}
