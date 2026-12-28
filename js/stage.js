// The paper: page size, zoom, lines, guides and hands. Everything is given in page pixels (1920 x 1080).
import { HANDS } from './hands.js';
import { handDrawn, filledDot } from './geometry.js';

const NS = 'http://www.w3.org/2000/svg';
export const INK = '#4A4A4A', CORAL = '#FF6B4A', RUB = '#F2A0A0';
export const el = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  parent?.append(e);
  return e;
};
export const group = (html, parent, attrs) => { const g = el('g', attrs, parent); g.innerHTML = html; return g; };

export class Stage {
  constructor(root) {
    this.root = root;
    this.paper = root.querySelector('#paper');
    this.page = root.querySelector('#page');
    this.marks = root.querySelector('#marks');
    this.handBox = root.querySelector('#hands');
    this.imgs = {};
    this.onLayout = null;
    new ResizeObserver(() => this.layout()).observe(root);
  }

  use(lesson) {
    this.lesson = lesson;
    this.shapes = {};
    for (const id in lesson.shapes) {
      const s = lesson.shapes[id];
      this.shapes[id] = s.dot ? { ...filledDot(...s.dot), dot: s.dot } : handDrawn(s);
    }
    this.layout();
    this.clear();
  }

  // --- page size ---------------------------------------------------------
  layout() {
    if (!this.lesson) return;
    const W = this.root.clientWidth, H = this.root.clientHeight;
    if (!W || !H) return;
    const k = Math.min(W / 1920, H / 1080), h = H, cx = 960, cy = 540;
    this.k = k;
    this.view = { x: cx - W / 2 / k, y: cy - h / 2 / k, w: W / k, h: h / k };
    const v = this.view;
    for (const s of [this.page, this.marks]) s.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`);
    this.setZoom(this.zoom ?? 1);
    this.onLayout?.();
  }
  // free space to the left of the drawing, in screen px, clear of the close button and the notch
  tray() {
    const edge = (this.lesson.left - this.view.x) * this.k;
    const css = getComputedStyle(this.root), x = 14 + (parseFloat(css.paddingLeft) || 0), low = parseFloat(css.paddingBottom) || 0;
    return { x, y: 78, w: edge - x, h: this.root.clientHeight - 78 - 32 - low };
  }
  get right() { return this.view.x + this.view.w; }
  get bottom() { return this.view.y + this.view.h; }

  // --- zoom (only used by the hand trick) ----------------------------------
  // t = 0: zoomed out, with the wrist just touching the lower edge. t = 1: the page at 100%.
  setZoom(t) {
    this.zoom = t;
    const r = this.lesson.ruler;
    if (!r) { this.setWorld({ z: 1, x: 0, y: 0 }); return; }
    const z = r.zoom ** (1 - t);
    const mid = [(r.left[0] + r.right[0]) / 2, (r.left[1] + r.right[1]) / 2];
    const f = HANDS.flat, below = (f.height - f.right[1] - 6) * this.flatScale() * r.zoom;
    const out = [this.view.x + this.view.w / 2, this.bottom - below];
    const u = (z - r.zoom) / (1 - r.zoom);
    const to = [out[0] + (mid[0] - out[0]) * u, out[1] + (mid[1] - out[1]) * u];
    this.setWorld({ z, x: to[0] - z * mid[0], y: to[1] - z * mid[1] });
  }
  setWorld(world) {
    this.world = world;
    const m = `matrix(${world.z} 0 0 ${world.z} ${world.x} ${world.y})`;
    this.ink?.setAttribute('transform', m);
    this.guides?.setAttribute('transform', m);
    this.dots?.setAttribute('transform', m);
    for (const name in this.imgs) this.place(name);
  }
  flatScale() {
    const { left, right } = this.lesson.ruler, f = HANDS.flat;
    return (right[0] - left[0]) / (f.right[0] - f.left[0]);
  }

  // --- layers ------------------------------------------------------------
  clear() {
    this.page.innerHTML = this.marks.innerHTML = '';
    const defs = el('defs', {}, this.page);
    const L = this.lesson;
    for (const id in L.rubs ?? {}) {
      el('path', { d: L.rubs[id].area }, el('clipPath', { id: `area-${id}` }, defs));
    }
    this.masks = {};
    for (const id in L.rubs ?? {}) {
      const { from } = L.rubs[id];
      this.masks[from] ??= (() => {
        const m = el('mask', { id: `mask-${from}`, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 1920, height: 1080 }, defs);
        el('rect', { x: 0, y: 0, width: 1920, height: 1080, fill: '#fff' }, m);
        return m;
      })();
    }
    this.guides = el('g', { fill: 'none', stroke: CORAL, 'stroke-width': 11, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, this.page);
    this.ink = el('g', { fill: 'none', stroke: INK, 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, this.page);
    this.over = el('g', {}, this.page);
    this.dots = el('g', {}, this.marks);
    for (const name in this.imgs) this.hideHand(name);
    this.setZoom(this.zoom ?? 1);
  }

  addInk(id, whole = true) {
    const s = this.shapes[id];
    const g = el('g', this.masks[id] ? { mask: `url(#mask-${id})` } : {}, this.ink);
    const p = el('path', { d: s.d, 'data-line': id }, g);
    p.total = p.getTotalLength();
    p.fill = s.dot && el('circle', { cx: s.dot[0], cy: s.dot[1], r: s.dot[2], fill: INK, stroke: 'none', opacity: whole ? 1 : 0 }, g);
    if (!whole) this.setLine(p, 0);
    return p;
  }
  setLine(p, share) {
    const len = share * p.total;
    if (share >= 1) p.removeAttribute('stroke-dasharray');
    else p.setAttribute('stroke-dasharray', `${len} ${p.total + 50}`);
    p.setAttribute('visibility', share > 0 ? 'visible' : 'hidden');
    return p.getPointAtLength(len);
  }
  // a bright line that shows where to draw
  addGuide(id, parent = this.guides, width = 11) {
    const s = this.shapes[id];
    const g = el('g', { fill: 'none', stroke: CORAL, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, parent);
    const p = s.dot
      ? el('path', { d: circle(...s.dot, 0), 'stroke-width': 8 }, g)
      : el('path', { d: this.lesson.shapes[id] }, g);
    p.total = p.getTotalLength();
    this.setLine(p, 0);
    return Object.assign(p, { box: g });
  }
  rubMask(id) {
    const { from, area, along } = this.lesson.rubs[id];
    const p = el('path', { d: along, fill: 'none', stroke: '#000', 'stroke-width': 60 }, el('g', { 'clip-path': `url(#area-${id})` }, this.masks[from]));
    p.total = p.getTotalLength();
    return Object.assign(p, { whole: () => p.parentNode.replaceChildren(el('path', { d: area, fill: '#000' })) });
  }

  // --- hands -------------------------------------------------------------
  loadHands() {
    return Promise.all(Object.entries(HANDS).map(([name, h]) => {
      const img = h.paint ? document.createElement('canvas') : new Image();
      if (h.paint) return this.loadPaintedHand(name, h, img);
      img.alt = '';
      img.draggable = false;
      img.width = h.width; img.height = h.height;
      img.dataset.hand = name;
      img.style.display = 'none';
      this.imgs[name] = img;
      this.handBox.append(img);
      img.src = h.src;
      return img.decode().catch(() => {});
    }));
  }
  // A hand with a pencil that can take any color. Only the marked paint changes, never the skin.
  async loadPaintedHand(name, h, canvas) {
    canvas.width = h.width; canvas.height = h.height;
    canvas.dataset.hand = name;
    canvas.style.display = 'none';
    this.imgs[name] = canvas;
    this.handBox.append(canvas);
    const get = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };
    const [photo, paint] = await Promise.all([get(h.src), get(h.paint)]).catch(() => []);
    if (!paint) return;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    g.drawImage(paint, 0, 0);
    const mask = g.getImageData(0, 0, h.width, h.height);
    let r = 0, b = 0;
    for (let i = 3; i < mask.data.length; i += 4) if (mask.data[i]) { const p = i >> 2; r = Math.max(r, p % h.width); b = Math.max(b, Math.floor(p / h.width)); }
    g.clearRect(0, 0, h.width, h.height);
    g.drawImage(photo, 0, 0);
    const part = [0, 0, r + 1, b + 1], clean = g.getImageData(...part);
    this.tint = color => {
      if (canvas.dataset.color === color) return;
      canvas.dataset.color = color;
      const c = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
      const out = new ImageData(new Uint8ClampedArray(clean.data), clean.width, clean.height);
      for (let y = 0; y < clean.height; y++) for (let x = 0; x < clean.width; x++) {
        const m = (y * h.width + x) * 4, a = mask.data[m + 3] / 255;
        if (!a) continue;
        const s = mask.data[m] / 128, o = (y * clean.width + x) * 4;
        for (let j = 0; j < 3; j++) {
          const v = s <= 1 ? c[j] * s : c[j] + (255 - c[j]) * Math.min(1, (s - 1) * 1.2);
          out.data[o + j] = out.data[o + j] * (1 - a) + v * a;
        }
      }
      g.putImageData(out, 0, 0);
    };
  }
  // Puts the pencil tip (or eraser edge, or fingertip) exactly on a page point.
  hand(name, x, y, turn = 0, opacity = 1) {
    this.imgs[name].at = { x, y, turn };
    this.imgs[name].style.opacity = opacity;
    this.place(name);
  }
  // The flat hand: its outer finger edges lie exactly on the two ruler dots. dx, dy = still sliding in.
  flatHand(dx = 0, dy = 0, opacity = 1) {
    const [x, y] = this.lesson.ruler.left;
    this.hand('flat', x + dx, y + dy, 0, opacity);
  }
  place(name) {
    const img = this.imgs[name], h = HANDS[name], at = img.at;
    if (!at) return;
    const { z, x, y } = this.world, v = this.view;
    const [px, py] = name === 'flat' ? h.left : h.point;
    const s = (name === 'flat' ? this.flatScale() : h.scale) * z * this.k;
    const sx = (z * at.x + x - v.x) * this.k, sy = (z * at.y + y - v.y) * this.k;
    img.style.transform = `translate(${sx}px,${sy}px) rotate(${at.turn}deg) scale(${s}) translate(${-px}px,${-py}px)`;
    img.style.display = '';
  }
  hideHand(name) {
    this.imgs[name].at = null;
    this.imgs[name].style.display = 'none';
  }
  // A point below the lower right of the paper, where the whole hand is out of sight.
  offPage(x) {
    const { z, y } = this.world;
    return { x: x + 300, y: (this.bottom + 150 * z - y) / z };
  }
  // the hand leans a little as it moves across the page: never more than 6 degrees
  lean(x) { return 5.5 * Math.sin(Math.max(-1, Math.min(1, (x - 960) / 460)) * Math.PI / 2); }
}

export function circle(cx, cy, r, inset = 0) {
  const q = r - inset;
  return `M${cx} ${cy - q}A${q} ${q} 0 1 1 ${cx - .01} ${cy - q}Z`;
}
