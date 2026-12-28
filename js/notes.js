// Sticky notes with different versions to choose from, beside the drawing.
import { INK } from './stage.js';

export class Notes {
  constructor(root, stage) {
    this.root = root;
    this.box = root.querySelector('#notes');
    this.stage = stage;
    this.items = [];
  }
  build({ view, base, choices }) {
    this.clear();
    const line = `fill="none" stroke="${INK}" stroke-width="${view.split(' ')[2] / 45}" stroke-linecap="round" stroke-linejoin="round"`;
    this.items = choices.map((c, i) => {
      const b = document.createElement('button');
      b.className = 'note';
      b.setAttribute('aria-label', c.label);
      b.setAttribute('aria-pressed', 'false');
      b.style.background = c.color;
      b.innerHTML = `<svg viewBox="${view}" aria-hidden="true"><g ${line}>${base.map(d => `<path d="${d}"/>`).join('')}
        ${c.closed.map(d => `<path d="${d}" fill="${c.color}"/>`).join('')}${c.open.map(d => `<path d="${d}"/>`).join('')}</g></svg>`;
      b.onclick = () => { this.chosen = this.chosen === i ? -1 : i; this.layout(); };
      this.box.append(b);
      return { b, drop: 0 };
    });
    this.chosen = -1;
    this.layout();
  }
  drop(i, t) { if (this.items[i]) { this.items[i].drop = t; this.layout(); } }
  clear() { this.items.forEach(i => i.b.remove()); this.items = []; }

  layout() {
    if (!this.items.length) return;
    const area = this.stage.tray();
    const g = 10, n = this.items.length, turns = [-4, 3, -2];
    const row = Math.min((area.w - g * (n - 1)) / n, area.h * .9, 230);
    const put = (i, x, y, size, turn) => {
      const { b, drop } = this.items[i];
      b.style.width = b.style.height = size + 'px';
      b.style.padding = size * .05 + 'px';
      b.style.opacity = Math.min(1, drop * 2);
      b.style.visibility = drop ? 'visible' : 'hidden';
      b.style.transform = `translate(${x}px,${y - (1 - drop) * 90}px) rotate(${turn + (1 - drop) * 8}deg)`;
      b.setAttribute('aria-pressed', String(i === this.chosen));
    };
    if (this.chosen < 0) {
      const x0 = area.x + (area.w - row * n - g * (n - 1)) / 2, y0 = area.y + (area.h - row) / 2;
      this.items.forEach((_, i) => put(i, x0 + i * (row + g), y0, row, turns[i]));
      return;
    }
    const rest = this.items.map((_, i) => i).filter(i => i !== this.chosen);
    if (area.w > area.h * 1.15) {                                      // big one left, small ones in a column
      const small = Math.min(110, (area.h - g) / 2, area.w * .3), big = Math.min(area.h, area.w - small - g * 2, 420);
      const x0 = area.x + (area.w - big - small - g * 2) / 2, y0 = area.y + (area.h - big) / 2;
      put(this.chosen, x0, y0, big, 0);
      rest.forEach((i, j) => put(i, x0 + big + g * 2, y0 + big / 2 - small - g / 2 + j * (small + g), small, turns[i]));
    } else {                                                           // big one on top, small ones below
      const small = Math.min(110, area.h * .28), big = Math.min(area.w - 8, area.h - small - g * 2, 420);
      const y0 = area.y + (area.h - big - small - g * 2) / 2;
      put(this.chosen, area.x + (area.w - big) / 2, y0, big, 0);
      rest.forEach((i, j) => put(i, area.x + area.w / 2 - small - g / 2 + j * (small + g), y0 + big + g * 2, small, turns[i]));
    }
  }
}
