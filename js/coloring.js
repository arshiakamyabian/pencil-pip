// Coloring in with real-looking pencil strokes. Finished strokes are painted once on one canvas;
// only the stroke that is growing now is redrawn, on a second canvas above it.
import { outline } from './geometry.js';

const FENCE = 15, FILL = 27, STEP = 28;         // page px: pencil width, and distance between lines
const TILT = -58 * Math.PI / 180;               // all lines go the same way

export class Coloring {
  constructor(stage, root) {
    this.stage = stage;
    this.done = root.querySelector('#colors').getContext('2d');
    this.live = root.querySelector('#color-now').getContext('2d');
    this.finished = [];                         // [{ plan, color }]
    this.running = null;
  }

  use(lesson) {
    this.plans = {};
    for (const id in lesson.color?.areas ?? {}) this.plans[id] = makePlan(lesson.color.areas[id]);
    this.finished = [];
    this.running = null;
  }

  // the canvas follows the size of the paper
  layout() {
    const { paper, k, view } = this.stage, dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const c of [this.done, this.live]) {
      c.canvas.width = Math.round(paper.clientWidth * dpr);
      c.canvas.height = Math.round(paper.clientHeight * dpr);
      c.setTransform(k * dpr, 0, 0, k * dpr, -view.x * k * dpr, -view.y * k * dpr);
    }
    this.finished.forEach(f => this.paintAll(f));
    if (this.running) { this.running.next = 0; this.running.dirty = null; }
  }

  show(list) {
    this.running = null;
    this.wipe(this.live); this.wipe(this.done);
    this.finished = [];
    for (const { id, color } of list) this.finish(id, color);
  }
  finish(id, color) {
    const f = { plan: this.plans[id], color };
    this.finished.push(f);
    this.paintAll(f);
  }
  paintAll({ plan, color }) { plan.strokes.forEach((s, i) => stroke(this.done, plan, s, i, color)); }
  wipe(ctx, box) {
    const v = this.stage.view;
    if (box) ctx.clearRect(...box); else ctx.clearRect(v.x - 5, v.y - 5, v.w + 10, v.h + 10);
  }

  // Starts coloring one area. Call draw(share) with 0..1; it returns where the pencil tip is.
  begin(id, color, from = 0, to = Infinity) {
    const plan = this.plans[id];
    const strokes = plan.strokes.slice(from, to);
    const run = this.running = { plan, color, from, strokes, next: 0, dirty: null };
    return share => {
      const { i, len, lift, tip } = locate(strokes, run.time, share);
      this.wipe(this.live, run.dirty);
      run.dirty = null;
      while (run.next < i) { stroke(this.done, plan, strokes[run.next], from + run.next, color); run.next++; }
      if (!lift && len > 0) {
        const s = strokes[i];
        if (len >= s.len) { stroke(this.done, plan, s, from + i, color); run.next = i + 1; }
        else { stroke(this.live, plan, s, from + i, color, len); run.dirty = s.box; }
      }
      return tip;
    };
  }
  // A calm teaching speed first, then gently faster. `most` = longest time in ms.
  pace({ speed, faster = 1, teach = 1, most }) {
    const run = this.running;
    run.time = timeline(run.strokes, speed, faster, teach, most);
    return run.time.total;
  }
  end(id, color) {
    this.finished = this.finished.filter(f => f.plan !== this.plans[id]);
    this.finished.push({ plan: this.plans[id], color });
    this.wipe(this.live);
    this.running = null;
  }
}

// ------------------------------------------------------------ which strokes
// area: { d, leave?: [d...], small?: true, soft?: true (no fence) }  or  { swirl: [x, y, r] }
function makePlan(area) {
  if (area.swirl) {
    const [x, y, r] = area.swirl, pts = [], turns = Math.max(2, Math.round(r / 9));
    for (let a = 0; a <= turns * 360; a += 14) {
      const q = (r - 6) * a / (turns * 360), t = a * Math.PI / 180;
      pts.push([x + Math.cos(t) * q * 1.1, y + Math.sin(t) * q]);
    }
    return { clip: null, strokes: [{ ...line(pts, 17), coats: 2 }], fences: 0 };
  }
  const outer = outline(area.d), holes = (area.leave ?? []).map(d => outline(d));
  const size = area.small ? .56 : 1;
  const clip = new Path2D(area.d);
  const outside = holes.map((_, i) => {
    const p = new Path2D('M-9000 -9000H9000V9000H-9000Z');
    p.addPath(new Path2D(area.leave[i]));
    return p;
  });
  const inside = p => within(outer, p) && !holes.some(h => within(h, p));
  const near = [outer, ...holes];
  const fences = area.soft ? [] : near.flatMap((poly, i) => fence(poly, i === 0, FENCE * size * .62, inside, near)).map(p => line(p, FENCE * size));
  const fill = hatch(outer, holes, STEP * size, 5 * size).map(p => line(p, FILL * size));
  return { clip, outside, strokes: [...fences, ...fill], fences: fences.length };
}

const line = (pts, width) => {
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), m = width / 2 + 3;
  const x = Math.min(...xs) - m, y = Math.min(...ys) - m;
  return { pts, at, len: at.at(-1), width, box: [x, y, Math.max(...xs) + m - x, Math.max(...ys) + m - y] };
};

function within(poly, [x, y]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) c = !c;
  }
  return c;
}

// a soft line just inside the edge
function fence(poly, isOuter, d, inside, near) {
  let area = 0;
  for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; area += a[0] * b[1] - b[0] * a[1]; }
  const side = (area > 0 ? 1 : -1) * (isOuter ? 1 : -1);
  const runs = [[]];
  const n = poly.length;
  for (let i = 0; i <= n; i++) {
    const a = poly[(i + n - 1) % n], b = poly[i % n], c = poly[(i + 1) % n];
    const tx = c[0] - a[0], ty = c[1] - a[1], l = Math.hypot(tx, ty) || 1;
    const p = [b[0] - ty / l * d * side, b[1] + tx / l * d * side];
    const ok = inside(p) && near.every(q => q.every(e => Math.hypot(e[0] - p[0], e[1] - p[1]) > d * .9));
    const last = runs.at(-1).at(-1);
    if (!ok) continue;
    if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) > 40) runs.push([]);
    runs.at(-1).push(p);
  }
  return runs.filter(r => r.length > 3);
}

// soft lines side by side, all in the same direction, going round the parts that stay white
function hatch(outer, holes, step, inset) {
  const c = Math.cos(TILT), s = Math.sin(TILT);
  const turn = p => p.map(([x, y]) => [x * c + y * s, -x * s + y * c]);          // now the lines are level
  const back = (x, y) => [x * c - y * s, x * s + y * c];
  const o = turn(outer), hs = holes.map(turn);
  const cuts = (poly, y) => {
    const xs = [];
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [ax, ay] = poly[i], [bx, by] = poly[j];
      if ((ay > y) !== (by > y)) xs.push(ax + (y - ay) * (bx - ax) / (by - ay));
    }
    return xs.sort((a, b) => a - b);
  };
  const ys = o.map(p => p[1]), top = Math.min(...ys), bottom = Math.max(...ys);
  let chains = [];
  const open = [];
  const rows = Math.max(1, Math.round((bottom - top) / step));
  for (let r = 0; r < rows; r++) {
    const y = top + (r + .5) * (bottom - top) / rows;
    let spans = [];
    const x = cuts(o, y);
    for (let i = 0; i + 1 < x.length; i += 2) spans.push([x[i], x[i + 1]]);
    for (const h of hs) {
      const q = cuts(h, y);
      for (let i = 0; i + 1 < q.length; i += 2) {
        spans = spans.flatMap(([a, b]) => q[i] >= b || q[i + 1] <= a ? [[a, b]] : [[a, q[i]], [q[i + 1], b]].filter(([u, v]) => v > u));
      }
    }
    // keep going in the same corner before moving to another one
    for (const [a, b] of spans) {
      if (b - a < inset * 2 + 4) continue;
      const found = open.find(ch => ch.row === r - 1 && a < ch.b && b > ch.a && !ch.taken);
      const ch = found ?? { spans: [] };
      if (!found) { chains.push(ch); open.push(ch); }
      Object.assign(ch, { a, b, row: r, taken: true });
      ch.spans.push([a + inset, b - inset, y]);
    }
    open.forEach(ch => { ch.taken = false; });
  }
  const out = [];
  for (const ch of chains) ch.spans.forEach(([a, b, y], i) => {
    const n = Math.max(2, Math.ceil((b - a) / 22)), pts = [];
    for (let j = 0; j <= n; j++) {
      const u = a + (b - a) * j / n, w = Math.sin(u / 41 + y) * 1.6 + Math.sin(u / 17 + y * 3) * .7;
      pts.push(back(u, y + w));
    }
    out.push(i % 2 ? pts.reverse() : pts);
  });
  return out;
}

// ------------------------------------------------------------------- pace
function timeline(strokes, speed, faster, teach, most = Infinity) {
  const total = strokes.reduce((s, x) => s + x.len, 0);
  const parts = [];
  let sum = 0, t = 0;
  strokes.forEach((s, i) => {
    const u = Math.max(0, sum / total - teach) / (1 - teach || 1);
    const v = speed * (1 + (faster - 1) * Math.min(1, u * 2.2));
    const prev = strokes[i - 1]?.pts.at(-1);
    const gap = prev ? Math.hypot(prev[0] - s.pts[0][0], prev[1] - s.pts[0][1]) : 0;
    const hop = gap ? gap / v + (gap > 60 ? .1 : 0) : 0;
    parts.push({ hop, draw: s.len / v });
    t += hop + s.len / v;
    sum += s.len;
  });
  return { parts, seconds: t, total: Math.min(most, t * 1000) };
}

function locate(strokes, time, share) {
  let t = share * time.seconds;
  if (share >= 1) { const s = strokes.at(-1); return { i: strokes.length - 1, len: s.len, tip: s.pts.at(-1) }; }
  for (let i = 0; i < strokes.length; i++) {
    const { hop, draw } = time.parts[i], s = strokes[i];
    if (t < hop) {
      const a = strokes[i - 1].pts.at(-1), b = s.pts[0], f = t / hop;
      return { i, len: 0, lift: true, tip: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f] };
    }
    t -= hop;
    if (t < draw) { const len = s.len * t / draw; return { i, len, tip: pointAt(s, len) }; }
    t -= draw;
  }
  const s = strokes.at(-1);
  return { i: strokes.length - 1, len: s.len, tip: s.pts.at(-1) };
}
function pointAt(s, len) {
  let i = 1;
  while (i < s.at.length - 1 && s.at[i] < len) i++;
  const f = (len - s.at[i - 1]) / (s.at[i] - s.at[i - 1] || 1), a = s.pts[i - 1], b = s.pts[i];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

// ------------------------------------------------------------ pencil texture
function stroke(ctx, plan, s, nr, color, len = s.len) {
  ctx.save();
  if (plan.clip) { ctx.clip(plan.clip); plan.outside.forEach(p => ctx.clip(p, 'evenodd')); }
  ctx.strokeStyle = pencil(ctx, color, nr % 3);
  ctx.lineWidth = s.width;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(...s.pts[0]);
  for (let i = 1; i < s.pts.length && s.at[i] < len; i++) ctx.lineTo(...s.pts[i]);
  ctx.lineTo(...pointAt(s, len));
  ctx.stroke();
  if (s.coats) ctx.stroke();                    // pressed a little more, so it shows on top of another color
  ctx.restore();
}

// Colored pencil on rough paper: the color catches the high spots, and small white dents stay.
const SIZE = 256;
let grain = null;
const patterns = new Map();
function pencil(ctx, color, shade) {
  const key = color + shade;
  if (!patterns.has(key)) {
    grain ??= makeGrain();
    const c = document.createElement('canvas');
    c.width = c.height = SIZE;
    const g = c.getContext('2d'), img = g.createImageData(SIZE, SIZE);
    const rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
    for (let i = 0; i < SIZE * SIZE; i++) {
      const h = grain[i];
      const light = 1 + (shade - 1) * .035 + h * .035;
      for (let j = 0; j < 3; j++) img.data[i * 4 + j] = Math.min(255, rgb[j] * light);
      img.data[i * 4 + 3] = 255 * Math.max(.12, Math.min(.96, .80 + h * .46));
    }
    g.putImageData(img, 0, 0);
    patterns.set(key, ctx.createPattern(c, 'repeat'));
  }
  return patterns.get(key);
}
function makeGrain() {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
  let a = Float32Array.from({ length: SIZE * SIZE }, rnd);
  const blur = src => {
    const out = new Float32Array(SIZE * SIZE), w = [.25, .5, .25];
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      let v = 0;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) v += src[((y + j + SIZE) % SIZE) * SIZE + (x + i + SIZE) % SIZE] * w[i + 1] * w[j + 1];
      out[y * SIZE + x] = v;
    }
    return out;
  };
  a = blur(blur(a));
  let sum = 0;
  for (const v of a) sum += v * v;
  const dev = Math.sqrt(sum / a.length);
  return a.map(v => Math.max(-2, Math.min(2, v / dev)));
}
