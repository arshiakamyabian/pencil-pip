// Turns an SVG path (M L C Q Z, absolute) into a slightly hand-drawn line with a natural pencil speed.

function segments(d) {
  const t = d.match(/[MLCQZ]|-?\d*\.?\d+/g);
  const out = [];
  let i = 0, cmd = '', p = [0, 0], start = p;
  const pt = () => [+t[i++], +t[i++]];
  while (i < t.length) {
    if (/[A-Z]/.test(t[i])) cmd = t[i++];
    if (cmd === 'M') { p = start = pt(); cmd = 'L'; out.push({ move: p }); }
    else if (cmd === 'L') { const q = pt(); out.push({ pts: [p, q] }); p = q; }
    else if (cmd === 'Q') { const a = pt(), q = pt(); out.push({ pts: [p, a, q] }); p = q; }
    else if (cmd === 'C') { const a = pt(), b = pt(), q = pt(); out.push({ pts: [p, a, b, q] }); p = q; }
    else if (cmd === 'Z') { out.push({ pts: [p, start] }); p = start; }
  }
  return out;
}

function bezier(pts, t) {
  let q = pts;
  while (q.length > 1) q = q.slice(1).map((b, i) => [q[i][0] + (b[0] - q[i][0]) * t, q[i][1] + (b[1] - q[i][1]) * t]);
  return q[0];
}

function evenPoints(pts, step) {
  const fine = Array.from({ length: 201 }, (_, i) => bezier(pts, i / 200));
  const at = [0];
  for (let i = 1; i < fine.length; i++) at.push(at[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const total = at.at(-1), n = Math.max(2, Math.round(total / step));
  const out = [];
  for (let k = 0, j = 1; k <= n; k++) {
    const s = (total * k) / n;
    while (j < 200 && at[j] < s) j++;
    const f = (s - at[j - 1]) / (at[j] - at[j - 1] || 1);
    out.push([fine[j - 1][0] + (fine[j][0] - fine[j - 1][0]) * f, fine[j - 1][1] + (fine[j][1] - fine[j - 1][1]) * f, s]);
  }
  return { pts: out, total };
}

// The edge of a closed shape as a row of points, for coloring in.
export function outline(d) {
  return segments(d).flatMap(seg => seg.move ? [] : evenPoints(seg.pts, 7).pts.slice(1).map(p => [p[0], p[1]]));
}

function hash(text) {
  let h = 7;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 99991;
  return h;
}

// One wobbly polyline. The wobble is never more than 1.5 px, and is zero where lines meet.
export function handDrawn(d) {
  const line = [];
  const seed = hash(d);
  let n = 0;
  for (const seg of segments(d)) {
    if (seg.move) { line.push(seg.move); continue; }
    const { pts, total } = evenPoints(seg.pts, 5);
    const a = seed + n++ * 2.1;
    for (let i = 1; i < pts.length; i++) {
      const [x, y, s] = pts[i];
      const [px, py] = pts[i - 1], [nx, ny] = pts[Math.min(i + 1, pts.length - 1)];
      const len = Math.hypot(nx - px, ny - py) || 1;
      const taper = Math.min(1, s / 30, (total - s) / 30);
      const w = taper * (1.05 * Math.sin(s / 34 + a) + 0.3 * Math.sin(s / 15 + a * 1.7));
      line.push([x - ((ny - py) / len) * w, y + ((nx - px) / len) * w]);
    }
  }
  return fromPoints(line);
}

// A filled dot is drawn as one line: round the edge, then a spiral to the middle.
export function filledDot(cx, cy, r) {
  const line = [], edge = r - 3.5;
  for (let a = 0; a <= 360; a += 10) line.push(round(cx, cy, edge, a));
  const turns = Math.ceil(edge / 5.5);
  for (let a = 10; a <= turns * 360; a += 12) line.push(round(cx, cy, edge * (1 - a / (turns * 360)), a));
  return fromPoints(line);
}
const round = (cx, cy, r, deg) => {
  const a = ((deg - 100) * Math.PI) / 180;
  return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
};

function fromPoints(line) {
  const d = 'M' + line.map(p => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join('L');
  return { d, ...pace(line) };
}

// Page px per second: about 330 on open lines, slower on tight curves, small parts and at both ends.
function pace(line) {
  const at = [0], time = [0];
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const total = at.at(-1);
  const top = total < 220 ? 250 : 335;
  for (let i = 1; i < line.length; i++) {
    const a = line[Math.max(0, i - 4)], b = line[i], c = line[Math.min(line.length - 1, i + 4)];
    const turn = Math.abs(angle(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0])));
    const curve = 1 / (1 + turn * 0.9);
    const ends = Math.min(1, 0.4 + Math.min(at[i], total - at[i]) / 45);
    time.push(time[i - 1] + (at[i] - at[i - 1]) / (top * Math.max(0.5, curve) * ends));
  }
  return {
    ms: time.at(-1) * 1000,
    // share of time (0-1) -> share of the line (0-1)
    progress(t) {
      const s = t * time.at(-1);
      let lo = 0, hi = time.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (time[m] <= s) lo = m; else hi = m; }
      const f = (s - time[lo]) / (time[hi] - time[lo] || 1);
      return Math.min(1, (at[lo] + (at[hi] - at[lo]) * Math.min(1, f)) / total);
    },
  };
}
const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
