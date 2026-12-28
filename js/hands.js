// Where the important points are inside each hand picture, in picture pixels.
// To swap a photo: run tools/prepare-hands.py, then change the numbers here. No other file needs to change.
//   point  the spot that touches the paper: pencil tip, eraser edge, or middle of the fingertip
//   scale  page pixels per picture pixel when the page is at 100%
export const HANDS = {
  pencil: {
    src: 'assets/hands/pencil.webp',
    width: 1384, height: 1112,
    point: [45.1, 73.7],
    scale: 1.23,
  },
  // the same hand holding a colored pencil. `paint` marks the painted wood and the tip, nothing else.
  color: {
    src: 'assets/hands/pencil.webp',
    paint: 'assets/hands/pencil-paint.webp',
    width: 1384, height: 1112,
    point: [45.1, 73.7],
    scale: 1.23,
  },
  flat: {
    src: 'assets/hands/flat.webp',
    width: 701, height: 817,
    // outer edge of the little finger, and outer edge of the pointing finger
    left: [82.5, 313.5],
    right: [416.9, 313.5],
  },
  eraser: {                       // drawn placeholder, no photo yet
    src: 'assets/hands/eraser.svg',
    width: 1300, height: 1300,
    point: [54, 118],
    scale: 1,
  },
  finger: {                       // drawn placeholder, no photo yet
    src: 'assets/hands/finger.svg',
    width: 720, height: 1300,
    point: [200, 105],
    scale: 1,
  },
};
