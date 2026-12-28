// What a lesson can do. Each action gets the player `p` and its own line from the lesson file.
import { el, group, CORAL, RUB, INK } from './stage.js';
import { PILE, sheet } from './desk.js';

const soft = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const out = t => 1 - (1 - t) ** 3;
const into = t => t ** 2.4;
const mix = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- the desk
// the finished picture lies on a sheet: `frame` in the lesson file, in page px
const frame = p => { const [x, y, w, h] = p.stage.lesson.frame; return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 }; };
const paperCard = (p, art) => { const { x, y, w, h } = frame(p); return `<rect x="${x + 6}" y="${y + 12}" width="${w}" height="${h}" rx="4" fill="#4b361f" opacity=".2"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#FFFDF9"/><g class="art">${art}</g>`; };

function buildDesk(p, dropped, forward) {
  const s = p.stage, v = s.view;
  const g = el('g', { id: 'desk' }, s.over);
  el('image', { href: 'assets/desk.webp', x: v.x, y: v.y, width: v.w, height: v.h, preserveAspectRatio: 'xMidYMid slice' }, g);
  const size = Math.min(v.w / 1920, 1) * .45 + .85;
  p.desk = { g, size, sheets: PILE.map(([name, fx, fy, turn, k]) => {
    const e = group(sheet(name), g);
    e.pos = { x: v.x + v.w * fx, y: v.y + v.h * fy, turn, k: k * size };
    return e;
  }) };
  p.desk.card = group(paperCard(p, p.art('desk')), g);
  p.desk.sheets.forEach(e => putSheet(e, dropped ? 1 : 0));
  putPicture(p, forward ? 1 : 0, dropped ? 1 : 0);
}
function putSheet(e, t) {
  const { x, y, turn, k } = e.pos;
  e.setAttribute('transform', `translate(${x} ${y - (1 - t) * 160}) rotate(${turn + (1 - t) * 8}) scale(${k * (1 + (1 - t) * .12)}) translate(-150 -150)`);
  e.setAttribute('opacity', Math.min(1, t * 2));
}
function putPicture(p, t, shown = 1) {
  const v = p.stage.view, f = frame(p), small = 400 / f.w * p.desk.size;
  const full = Math.min(992 / f.w, v.w * .92 / f.w, v.h * .92 / f.h);
  const fx = v.x + v.w * .62, fy = v.y + v.h * .74;
  const cx = v.x + v.w / 2, cy = v.y + v.h / 2;
  p.desk.at = { cx, cy, full };
  p.desk.card.setAttribute('transform', `translate(${mix(fx, cx, t)} ${mix(fy, cy, t) - (1 - shown) * 160}) rotate(${mix(6, 0, t)}) scale(${mix(small, full, t)}) translate(${-f.cx} ${-f.cy})`);
  p.desk.card.setAttribute('opacity', Math.min(1, shown * 2));
}

async function desk(p) {
  if (!p.desk) buildDesk(p, false, false);
  const all = [...p.desk.sheets.map(e => t => putSheet(e, t)), t => putPicture(p, 0, t)];
  await Promise.all(all.map(async (put, i) => {
    await p.wait(60 + i * 105);
    await p.move(420, put, out);
  }));
}
async function pictureForward(p) {
  p.desk.card.parentNode.append(p.desk.card);
  await p.move(1100, t => putPicture(p, t), soft);
  p.state.desk = 'picture';
}
async function magnify(p, a) {
  const { cx, cy, full } = p.desk.at, big = 1.75, R = 150;
  const f = frame(p), to = [cx + (a.at[0] - f.cx) * full, cy + (a.at[1] - f.cy) * full];
  let g = p.desk.glass;
  if (!g) {
    g = p.desk.glass = group(
      `<defs><clipPath id="lens"><circle r="${R - 6}"/></clipPath></defs>
       <ellipse cx="14" cy="20" rx="${R + 8}" ry="${R + 8}" fill="#3c2c1b" opacity=".16"/>
       <path d="M${R * .74} ${R * .74}L${R * 1.72} ${R * 1.72}" stroke="#5A4A42" stroke-width="34" stroke-linecap="round"/>
       <path d="M${R * .74} ${R * .74}L${R * .95} ${R * .95}" stroke="#C9B79C" stroke-width="26"/>
       <g clip-path="url(#lens)"><rect x="${-R}" y="${-R}" width="${2 * R}" height="${2 * R}" fill="#FFFDF9"/><g class="seen">${p.art('lens')}</g></g>
       <circle r="${R}" fill="none" stroke="#8A7363" stroke-width="13"/><circle r="${R - 3}" fill="none" stroke="#D8C8B0" stroke-width="4"/>
       <path d="M${-R * .68} ${-R * .3}A${R * .75} ${R * .75} 0 0 1 ${-R * .2} ${-R * .72}" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".75"/>`, p.desk.g);
    g.at = [p.stage.right + 260, p.stage.bottom + 200];
  }
  const seen = g.querySelector('.seen'), from = g.at;
  const put = (x, y) => {
    g.at = [x, y];
    g.setAttribute('transform', `translate(${x} ${y})`);
    const px = (x - cx) / full + f.cx, py = (y - cy) / full + f.cy;
    seen.setAttribute('transform', `scale(${full * big}) translate(${-px} ${-py})`);
  };
  await p.move(800, t => put(mix(from[0], to[0], t), mix(from[1], to[1], t)), soft);
  await p.wait(a.last ? 1500 : 500);
  if (a.last) {
    const [x, y] = g.at;
    await p.move(600, t => put(mix(x, p.stage.right + 260, t), mix(y, p.stage.bottom + 200, t)), into);
    g.remove();
  }
}
// draws bright lines on a picture, while the picture itself steps back
async function trace(p, card, ids, together) {
  const art = card.querySelector('.art');
  p.move(400, t => art.setAttribute('opacity', mix(1, .5, t)), soft).catch(() => {});
  const lines = ids.map(id => p.stage.addGuide(id, card, 13));
  for (const l of lines) await p.move(together ?? 1100, t => p.stage.setLine(l, t), soft);
  return lines;
}
async function traceOnDesk(p, a) {
  await trace(p, p.desk.card, a.shapes);
  await p.wait(500);
}

// ------------------------------------------------------------ the hand trick
async function emptyPage(p) {
  const s = p.stage;
  s.setZoom(0);
  p.state.zoom = 0;
  if (p.desk) {
    const d = p.desk.g;
    await p.move(700, t => d.setAttribute('opacity', 1 - t), soft);
    d.remove();
    p.desk = null;
  }
  p.state.desk = null;
}
async function flatHandIn(p) {
  const s = p.stage, dy = s.offPage(0).y - s.lesson.ruler.left[1] + 550;
  if (p.calm) await p.move(400, t => s.flatHand(0, 0, t));
  else await p.move(900, t => s.flatHand(120 * (1 - t), dy * (1 - t)), out);
  p.state.flat = true;
}
const dotPair = p => [p.stage.lesson.ruler.left, p.stage.lesson.ruler.right];
export function addDots(p, { bright = true, marked = true } = {}) {
  const z = p.stage.world.z;
  p.dots = dotPair(p).map(([cx, cy]) => ({
    bright: el('circle', { cx, cy, r: bright ? brightSize(z) : 0, fill: CORAL, 'data-dot': '' }, p.stage.dots),
    mark: el('circle', { cx, cy, r: marked ? markSize(z) : 0, fill: INK }, p.stage.dots),
  }));
}
// dots stay easy to see on a phone, also while the page is zoomed out
const brightSize = z => 15 / z ** .75;
const markSize = z => 6 / z ** .6;

async function showWidth(p) {
  const s = p.stage;
  await p.move(450, t => s.flatHand(0, 0, mix(1, .4, t)), soft);
  addDots(p, { bright: false, marked: false });
  const z = s.world.z, [a, b] = dotPair(p);
  await p.move(260, t => p.dots.forEach(d => d.bright.setAttribute('r', brightSize(z) * t)), out);
  const l = p.width = el('path', { d: `M${a}L${b}`, stroke: CORAL, 'stroke-width': 10, 'stroke-linecap': 'round' });
  s.dots.prepend(l);
  l.total = b[0] - a[0];
  await p.move(600, t => s.setLine(l, t), soft);
}
async function markDots(p, a) {
  const s = p.stage, z = s.world.z;
  const [L, R] = dotPair(p);
  await p.until(a.first, 550);
  p.move(400, t => { s.flatHand(0, 0, mix(.4, 1, t)); p.width.setAttribute('opacity', 1 - t); }, soft).catch(() => {});
  await handIn(p, 'pencil', L);
  await mark(p, 0, L);
  await p.until(a.second, 450);
  await handTo(p, 'pencil', L, R, 450);
  await mark(p, 1, R);
  await handOut(p, 'pencil');
  p.width.remove();
  p.state.dots = 'bright';

  async function mark(p, i, [x, y]) {
    await p.move(420, t => {
      p.dots[i].mark.setAttribute('r', markSize(z) * Math.min(1, t * 1.3));
      const r = 5 * Math.sin(t * Math.PI);
      s.hand('pencil', x + Math.cos(t * 12.6) * r, y + Math.sin(t * 12.6) * r, s.lean(x));
    });
  }
}
async function flatHandOut(p) {
  const s = p.stage, dy = s.offPage(0).y - s.lesson.ruler.left[1] + 550;
  if (p.calm) await p.move(400, t => s.flatHand(0, 0, 1 - t));
  else await p.move(850, t => s.flatHand(120 * t, dy * t), into);
  s.hideHand('flat');
  p.state.flat = false;
}
async function zoomIn(p) {
  const put = t => {
    p.stage.setZoom(t);
    const z = p.stage.world.z;
    p.dots.forEach(d => { d.bright.setAttribute('r', brightSize(z)); d.mark.setAttribute('r', markSize(z)); });
  };
  if (p.calm) { await p.move(300, t => p.stage.dots.setAttribute('opacity', 1 - t)); put(1); await p.move(300, t => p.stage.dots.setAttribute('opacity', t)); }
  else await p.move(1500, put, soft);
  p.state.zoom = 1;
}
async function pulseDots(p) {
  const rings = p.dots.map(d => el('circle', { cx: d.bright.getAttribute('cx'), cy: d.bright.getAttribute('cy'), r: 15, fill: 'none', stroke: CORAL, 'stroke-width': 6 }, p.stage.dots));
  await p.move(1000, t => rings.forEach(r => { r.setAttribute('r', mix(15, 52, t)); r.setAttribute('opacity', 1 - t); }), out);
  rings.forEach(r => r.remove());
}
async function hideDots(p) {
  await p.move(400, t => p.dots.forEach(d => d.bright.setAttribute('opacity', 1 - t)));
  p.state.dots = 'pencil';
}

// ------------------------------------------------------------------ hands
async function handIn(p, name, [x, y]) {
  const s = p.stage, from = s.offPage(x);
  if (p.calm) await p.move(350, t => s.hand(name, x, y, s.lean(x), t));
  else await p.move(560, t => s.hand(name, mix(from.x, x, t), mix(from.y, y, t), s.lean(x)), out);
}
async function handOut(p, name) {
  const s = p.stage, { x, y, turn } = s.imgs[name].at, to = s.offPage(x);
  if (p.calm) await p.move(350, t => s.hand(name, x, y, turn, 1 - t));
  else await p.move(520, t => s.hand(name, mix(x, to.x, t), mix(y, to.y, t), turn), into);
  s.hideHand(name);
}
// lifted from one place to the next
async function handTo(p, name, [x0, y0], [x1, y1], ms) {
  const s = p.stage, d = Math.hypot(x1 - x0, y1 - y0);
  await p.move(ms ?? 260 + d * .6, t => {
    const x = mix(x0, x1, t);
    s.hand(name, x, mix(y0, y1, t) - Math.sin(t * Math.PI) * Math.min(24, d * .12), s.lean(x));
  }, soft);
}

// Bright guide first, then the pencil draws over it.
async function draw(p, a) {
  const s = p.stage;
  const guides = a.shapes.map(id => s.addGuide(id));
  for (const g of guides) await p.move(Math.max(380, Math.min(1000, g.total * 1.4)), t => s.setLine(g, t), soft);
  await p.wait(250);
  for (const [i, id] of a.shapes.entries()) {
    const line = s.addInk(id, false), shape = s.shapes[id];
    const start = line.getPointAtLength(0), now = s.imgs.pencil.at;
    if (now) await handTo(p, 'pencil', [now.x, now.y], [start.x, start.y]);
    else await handIn(p, 'pencil', [start.x, start.y]);
    const guide = guides[i].box;
    await p.move(shape.ms, t => {
      const tip = s.setLine(line, shape.progress(t));          // one progress value for line and pencil
      s.hand('pencil', tip.x, tip.y, s.lean(tip.x));
      guide.setAttribute('opacity', 1 - .6 * Math.min(1, t * 4) - .4 * Math.max(0, t * 4 - 3));
      line.fill?.setAttribute('opacity', Math.max(0, t * 5 - 4));
    });
    guide.remove();
    p.state.ink.push(id);
    await p.wait(110);
  }
  if (!a.stay) await handOut(p, 'pencil');
}

// The finished picture comes down over the drawing and shows the new part.
async function showOnPicture(p, a) {
  const card = group(paperCard(p, p.art('card')), p.stage.over), f = frame(p);
  await p.move(600, t => {
    card.setAttribute('transform', p.calm ? '' : `translate(0 ${-90 * (1 - t)}) rotate(${4 * (1 - t)} ${f.cx} ${f.cy})`);
    card.setAttribute('opacity', Math.min(1, t * 1.6));
  }, out);
  await trace(p, card, a.shapes, 750);
  await p.wait(500);
  await p.move(500, t => card.setAttribute('opacity', 1 - t), soft);
  card.remove();
}

async function rubOut(p, a) {
  const s = p.stage, L = s.lesson;
  const reds = a.rubs.map(id => {
    const { from } = L.rubs[id];
    const g = el('g', { 'clip-path': `url(#area-${id})`, opacity: 0 }, el('g', { mask: `url(#mask-${from})`, fill: 'none', 'stroke-linecap': 'round' }, s.over));
    el('path', { d: s.shapes[from].d, stroke: RUB, 'stroke-width': 15 }, g);
    return g;
  });
  await p.move(500, t => reds.forEach(r => r.setAttribute('opacity', t)), soft);
  await p.wait(700);
  for (const id of a.rubs) {
    const m = s.rubMask(id);
    s.setLine(m, 0);
    const start = m.getPointAtLength(0), now = s.imgs.eraser.at;
    if (now) await handTo(p, 'eraser', [now.x, now.y], [start.x, start.y]);
    else await handIn(p, 'eraser', [start.x, start.y]);
    let done = 0;
    await p.move(1700, t => {                                   // small rubs, back and forth
      const here = Math.max(0, Math.min(1, t * 1.06 + .1 * Math.sin(t * 31.4)));
      done = Math.max(done, here);
      s.setLine(m, done);
      const pt = m.getPointAtLength(here * m.total);
      s.hand('eraser', pt.x, pt.y, s.lean(pt.x) * .6);
    });
    m.whole();
    p.state.rubbed.push(id);
  }
  await handOut(p, 'eraser');
  reds.forEach(r => r.remove());
}

async function restFinger(p, a) {
  await handIn(p, 'finger', a.at);
  await p.until(a.until, 0, 1200);
  await handOut(p, 'finger');
}

// ------------------------------------------------------------ sticky notes
async function notes(p, a) {
  p.notes.build(p.stage.lesson.notes);
  for (let i = 0; i < a.when.length; i++) {
    await p.until(a.when[i]);
    await p.move(550, t => p.notes.drop(i, t), out);
  }
}

// ---------------------------------------------------------------- coloring
async function choosePencil(p) {
  const { choices } = p.stage.lesson.color;
  p.pencils.build(choices);
  await Promise.all(choices.map(async (_, i) => {
    await p.wait(i * 220);
    await p.move(p.calm ? 1 : 750, t => p.pencils.slide(i, t), out);
  }));
}
const chosen = p => p.state.color ?? p.stage.lesson.color.choices[0].color;

// the hand follows the end of the stroke on every frame
async function run(p, id, color, pace, from, to) {
  const s = p.stage, draw = p.coloring.begin(id, color, from, to), ms = p.coloring.pace(pace);
  const [x, y] = draw(0), now = s.imgs.color.at;
  if (now) await handTo(p, 'color', [now.x, now.y], [x, y]);
  else await handIn(p, 'color', [x, y]);
  await p.move(ms, t => {
    const [tx, ty] = draw(t);
    s.hand('color', tx, ty, s.lean(tx));
  });
}
// First the fence, then the filling: about a third at teaching speed, then gently faster.
async function colorMain(p, a) {
  const color = chosen(p), plan = p.coloring.plans[a.area], t0 = performance.now();
  p.stage.tint(color);
  p.state.colored.push({ id: a.area, color });
  await run(p, a.area, color, { speed: 480, faster: 1.5, teach: .6, most: 5200 }, 0, plan.fences);
  await p.until(a.fill);
  await run(p, a.area, color, { speed: 640, faster: 2.6, teach: .34, most: Math.max(5000, 11600 - (performance.now() - t0)) }, plan.fences);
  p.coloring.end(a.area, color);
  await handOut(p, 'color');
}
async function colorParts(p, a) {
  const color = a.color === 'chosen' ? chosen(p) : a.color;
  p.stage.tint(color);
  for (const id of a.areas) {
    p.state.colored.push({ id, color });
    await run(p, id, color, { speed: 330, faster: 1.4, teach: .5, most: a.most ?? 2600 });
    p.coloring.end(id, color);
    await p.wait(120);
  }
  await handOut(p, 'color');
}
// Level 2: the same pencil again on one side, pressed harder, so it gets darker there.
const darker = color => '#' + [1, 3, 5].map(i => Math.round(parseInt(color.slice(i, i + 2), 16) * .76).toString(16).padStart(2, '0')).join('');
async function pressHarder(p, a) {
  const color = darker(chosen(p));
  p.stage.tint(chosen(p));
  p.state.colored.push({ id: a.area, color });
  await run(p, a.area, color, { speed: 330, faster: 1.6, teach: .5, most: 6500 });
  p.coloring.end(a.area, color);
  await handOut(p, 'color');
}

// ------------------------------------------------------------------ finish
async function celebrate(p) {
  if (p.calm) return;
  const s = p.stage, colors = ['#FF9C82', '#FFD37A', '#9CCFC2', '#F5B7C0', '#A9C7E0'];
  const g = el('g', {}, s.over);
  const bits = Array.from({ length: 18 }, (_, i) => {
    const e = el('path', { d: i % 2 ? 'M0 -20L6 -6L20 -6L9 3L13 18L0 9L-13 18L-9 3L-20 -6L-6 -6Z' : 'M0 17C-34 -6 -14 -26 0 -10C14 -26 34 -6 0 17Z', fill: colors[i % 5], opacity: 0 }, g);
    const side = i % 2 ? 1 : -1, f = (i * .618) % 1;
    return { e, x: 960 + side * (330 + f * 240), y: s.bottom - 80 - ((i * .37) % 1) * 420, wait: (i % 6) * .07, turn: side * (15 + f * 25) };
  });
  await p.move(4200, t => bits.forEach(b => {
    const u = Math.max(0, Math.min(1, (t - b.wait) / .6));
    b.e.setAttribute('opacity', Math.sin(u * Math.PI) * .9);
    b.e.setAttribute('transform', `translate(${b.x + Math.sin(u * 4) * 18} ${b.y - 300 * out(u)}) rotate(${b.turn * u})`);
  }));
  g.remove();
}

// Puts the page exactly in a saved state: used by Watch again and when she comes back to the app.
export function show(p, state) {
  const s = p.stage;
  p.desk = p.dots = p.width = null;
  s.zoom = state.zoom;
  s.clear();
  p.notes.clear();
  p.pencils.clear();
  p.coloring.show(state.colored);
  state.ink.forEach(id => s.addInk(id));
  state.rubbed.forEach(id => s.rubMask(id).whole());
  if (state.desk) buildDesk(p, state.desk !== 'wood', state.desk === 'picture');
  if (state.dots) addDots(p, { bright: state.dots === 'bright' });
  if (state.flat) s.flatHand();
}

export const ACTIONS = { desk, pictureForward, magnify, traceOnDesk, emptyPage, flatHandIn, showWidth, markDots, flatHandOut, zoomIn, pulseDots, hideDots, draw, showOnPicture, rubOut, restFinger, notes, choosePencil, colorMain, colorParts, pressHarder, celebrate };
