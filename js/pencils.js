// Three big colored pencils to choose from, beside the drawing.
export class Pencils {
  constructor(root, stage, onPick) {
    this.box = root.querySelector('#notes');
    this.stage = stage;
    this.onPick = onPick;
    this.items = [];
  }
  build(choices) {
    this.clear();
    this.items = choices.map(({ name, color }) => {
      const b = document.createElement('button');
      b.className = 'pick';
      b.setAttribute('aria-label', `${name} pencil`);
      b.setAttribute('aria-pressed', 'false');
      b.innerHTML = `<svg viewBox="0 0 80 250" aria-hidden="true"><path d="M12 92V230Q12 244 26 244H54Q68 244 68 230V92Z" fill="${color}"/><path d="M12 92V230Q12 244 26 244H31V92Z" fill="#fff" opacity=".28"/><path d="M50 92V244H54Q68 244 68 230V92Z" fill="#000" opacity=".12"/><path d="M12 94L33 34H47L68 94Q59 84 50 94Q40 84 31 94Q21 84 12 94Z" fill="#EBC9A0"/><path d="M33 34L40 10L47 34Q40 39 33 34Z" fill="${color}"/><g class="tick"><circle cx="40" cy="170" r="21" fill="#fff"/><path d="M30 171l7 7 14-15" fill="none" stroke="#4A4A4A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
      b.onclick = () => { this.choose(b); this.onPick(color); };
      this.box.append(b);
      return { b, t: 0 };
    });
    this.layout();
  }
  choose(b) { this.items.forEach(i => i.b.setAttribute('aria-pressed', String(i.b === b))); }
  slide(i, t) { if (this.items[i]) { this.items[i].t = t; this.layout(); } }
  clear() { this.items.forEach(i => i.b.remove()); this.items = []; }
  layout() {
    if (!this.items.length) return;
    const a = this.stage.tray(), n = this.items.length;
    const w = Math.min(92, (a.w - 6 * (n - 1)) / n), h = Math.min(a.h - 24, w * 250 / 80);
    const x0 = a.x + (a.w - w * n - 6 * (n - 1)) / 2, y0 = a.y + 20 + (a.h - 24 - h) / 2;
    this.items.forEach(({ b, t }, i) => {
      b.style.width = w + 'px'; b.style.height = h + 'px';
      b.style.left = x0 + i * (w + 6) + 'px';
      b.style.top = y0 + (1 - t) * (a.h + 60) + 'px';
      b.style.visibility = t ? 'visible' : 'hidden';
    });
  }
}
