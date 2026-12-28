// Shapes that several lessons use, in page pixels.
const n = v => Math.round(v * 100) / 100;

// a circle, drawn from the top, the way a child draws it: to the left and around
export const circle = (x, y, r) => {
  const k = r * .5523;
  return `M${x} ${n(y - r)} C${n(x - k)} ${n(y - r)} ${n(x - r)} ${n(y - k)} ${n(x - r)} ${y} C${n(x - r)} ${n(y + k)} ${n(x - k)} ${n(y + r)} ${x} ${n(y + r)} C${n(x + k)} ${n(y + r)} ${n(x + r)} ${n(y + k)} ${n(x + r)} ${y} C${n(x + r)} ${n(y - k)} ${n(x + k)} ${n(y - r)} ${x} ${n(y - r)}`;
};

// the same shape on the other side of x = 960
export const mirror = d => {
  let x = true;
  return d.replace(/-?\d*\.?\d+/g, v => { const w = x ? n(1920 - v) : v; x = !x; return w; });
};
