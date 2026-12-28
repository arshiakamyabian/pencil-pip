// The cat. Shapes are in page pixels (1920 x 1080). The player reads this file and does the rest.

import { mirror } from './shapes.js';

const earLeft = 'M754 450 L770 270 L898 392';
const roundEar = 'M754 450 C680 288 852 236 898 392';
const foldedEar = 'M754 450 L784 308 L898 392';
const fold = 'M784 308 L828 424 L898 392';
const rubLeft = 'M758 460 Q814 424 894 404 L894 380 Q810 400 758 436 Z';
const rubAlong = 'M756 449 Q820 410 896 392';
const whiskers = ['M790 640 L640 615', 'M790 665 L635 668', 'M790 690 L645 720'];

const PINK = '#F5A3B5';
const earInLeft = 'M776 418 L784 320 L852 384 Z';
// the outside of her head and ears, and the part around the mouth that stays white
const fur = 'M753.8 449.8 L770 270 L898.1 391.9 C938.7 386 981.3 386 1021.9 391.9 L1150 270 L1166.2 449.8 C1199.3 477.4 1220 514.1 1220 560 C1220 860 700 860 700 560 C700 514.1 720.7 477.4 753.8 449.8 Z';
const mouthArea = 'M960 622 C1000 618 1096 636 1094 704 C1092 752 1046 752 1040 764 C1036 780 1030 800 1020 812 L900 812 C890 800 884 780 880 764 C874 752 828 752 826 704 C824 636 920 618 960 622 Z';

export default {
  id: 'cat',
  name: 'Cat',
  picture: 'assets/pictures/cat.svg',
  voice: 'assets/voice/',
  level: 1,

  // the part of the page that is on the finished picture: x, y, width, height
  frame: [560, 200, 800, 660],
  // sticky notes and pencils stay to the left of this
  left: 620,

  shapes: {
    headTop: 'M700 560 C700 330 1220 330 1220 560',
    headBottom: 'M700 560 C700 860 1220 860 1220 560',
    earLeft,
    earRight: 'M1166 450 L1150 270 L1022 392',
    eyeLeft: { dot: [865, 565, 26] },
    eyeRight: { dot: [1055, 565, 26] },
    nose: 'M935 640 L985 640 L960 668 Z',
    mouthLeft: 'M960 668 C960 705 905 710 900 680',
    mouthRight: 'M960 668 C960 705 1015 710 1020 680',
    whiskerL1: whiskers[0], whiskerL2: whiskers[1], whiskerL3: whiskers[2],
    whiskerR1: mirror(whiskers[0]), whiskerR2: mirror(whiskers[1]), whiskerR3: mirror(whiskers[2]),
  },

  // small pieces that get rubbed out: where, from which line, and the way the eraser moves
  rubs: {
    rubLeft: { from: 'headTop', area: rubLeft, along: rubAlong },
    rubRight: { from: 'headTop', area: mirror(rubLeft), along: mirror(rubAlong) },
  },

  // the hand trick: where the two dots land at 100%
  ruler: { left: [700, 560], right: [1220, 560], zoom: 0.45 },

  color: {
    choices: [
      { name: 'Orange', color: '#F2994A' },
      { name: 'Grey', color: '#9AA3AE' },
      { name: 'Brown', color: '#A9744F' },
    ],
    areas: {
      fur: { d: fur, leave: [mouthArea, earInLeft, mirror(earInLeft)] },
      earInLeft: { d: earInLeft, small: true },
      earInRight: { d: mirror(earInLeft), small: true },
      nose: { d: 'M935 640 L985 640 L960 668 Z', small: true },
      cheekLeft: { swirl: [776, 626, 31] },
      cheekRight: { swirl: [1144, 626, 31] },
    },
  },

  notes: {
    view: '672 236 576 576',
    // the head, with the lines inside the ears already rubbed out
    base: ['M753.8 449.8 C720.7 477.4 700 514.1 700 560 C700 860 1220 860 1220 560 C1220 514.1 1199.3 477.4 1166.2 449.8', 'M898.1 391.9 C938.7 386 981.3 386 1021.9 391.9'],
    choices: [
      { id: 'pointy', label: 'Pointy ears', color: '#FFE08A', closed: [earLeft, mirror(earLeft)], open: [] },
      { id: 'round', label: 'Round ears', color: '#FFC4CC', closed: [roundEar, mirror(roundEar)], open: [] },
      { id: 'folded', label: 'Folded ears', color: '#BFE3D3', closed: [foldedEar, mirror(foldedEar)], open: [fold, mirror(fold)] },
    ],
  },

  // `when` waits for those words. The seconds come from js/voice-times.js (measured in the recorded clip);
  // without a clip the moment is worked out from the text.
  // `stop: true` = Continue appears and the lesson waits.
  scenes: [
    {
      clip: 'cat_01',
      text: "Hi! Today we're drawing a cat. Look at her pointy ears... and her long whiskers!",
      actions: [
        { do: 'desk' },
        { do: 'pictureForward', when: "we're drawing" },
        { do: 'magnify', when: 'Look at', at: [826, 352] },
        { do: 'magnify', when: 'and her long', at: [1212, 668], last: true },
      ],
    },
    {
      clip: 'cat_02',
      text: "See her head? It's a big, round shape. Let's start there.",
      actions: [{ do: 'traceOnDesk', when: "It's a big", shapes: ['headTop', 'headBottom'] }],
    },
    {
      clip: 'cat_03', stop: true,
      text: "Here's a secret trick. Put your hand flat on the paper. Make a dot on this side... and a dot on that side. When you're ready, press Continue!",
      actions: [
        { do: 'emptyPage' },
        { do: 'flatHandIn', when: 'Put your hand' },
        { do: 'showWidth', when: 'Make a dot' },
        { do: 'markDots', first: 'this side', second: 'that side' },
      ],
    },
    {
      clip: 'cat_04',
      text: "Now lift your hand. Two dots! That's how wide your cat will be.",
      actions: [
        { do: 'flatHandOut', when: 'lift your' },
        { do: 'zoomIn', when: 'Two dots' },
        { do: 'pulseDots' },
      ],
    },
    {
      clip: 'cat_05',
      text: 'Draw a rainbow... from one dot to the other.',
      actions: [{ do: 'draw', shapes: ['headTop'] }],
    },
    {
      clip: 'cat_06', stop: true,
      text: "Now draw a big smile underneath. That's the head! Press Continue when yours is done.",
      actions: [{ do: 'draw', shapes: ['headBottom'] }, { do: 'hideDots' }],
    },
    {
      clip: 'cat_07', stop: true,
      text: 'Time for ears. Go up... and down, like a mountain. Now one more mountain! Take your time, then press Continue.',
      actions: [
        { do: 'showOnPicture', shapes: ['earLeft', 'earRight'] },
        { do: 'draw', shapes: ['earLeft'], stay: true },
        { do: 'draw', shapes: ['earRight'], when: 'Now one more' },
      ],
    },
    {
      clip: 'cat_08', stop: true,
      text: "Rub out the little lines inside the ears. Now they're joined on. Press Continue when you're ready.",
      actions: [{ do: 'rubOut', rubs: ['rubLeft', 'rubRight'] }],
    },
    {
      clip: 'cat_09', stop: true,
      text: 'Want different ears? They can be round, or folded. You choose! Then press Continue.',
      actions: [{ do: 'notes', when: ['Want', 'round', 'folded'] }],
    },
    {
      clip: 'cat_10', stop: true,
      text: "Put one finger in the middle of the face. Draw an eye on each side. Tell me when you're done. Press Continue!",
      actions: [
        { do: 'restFinger', at: [960, 565], until: 'Draw an eye' },
        { do: 'draw', shapes: ['eyeLeft', 'eyeRight'] },
      ],
    },
    {
      clip: 'cat_11', stop: true,
      text: "A tiny triangle for the nose. Then two little hooks, for a smile. Press Continue when she's smiling.",
      actions: [
        { do: 'draw', shapes: ['nose'], stay: true },
        { do: 'draw', shapes: ['mouthLeft', 'mouthRight'], when: 'Then two' },
      ],
    },
    {
      clip: 'cat_12', stop: true,
      text: 'Three whiskers on this side. Swish, swish, swish! And three on that side. Press Continue, and let\'s color her!',
      actions: [
        { do: 'draw', shapes: ['whiskerL1', 'whiskerL2', 'whiskerL3'], stay: true },
        { do: 'draw', shapes: ['whiskerR1', 'whiskerR2', 'whiskerR3'], when: 'And three' },
      ],
    },
    {
      clip: 'cat_color_01', stop: true, coloring: true,
      text: 'What color is your cat? Pick a pencil you love! Then press Continue.',
      actions: [{ do: 'choosePencil', when: 'your cat' }],
    },
    {
      clip: 'cat_color_02', stop: true, coloring: true,
      text: "First, make a little fence, just inside the line. Now fill it in, like soft grass. All the lines go the same way. Press Continue when you're ready.",
      actions: [{ do: 'colorMain', area: 'fur', fill: 'Now fill' }],
    },
    {
      clip: 'cat_color_03', stop: true, coloring: true,
      text: 'Now pink, inside her ears and on her nose. A white gap is okay! Press Continue.',
      actions: [{ do: 'colorParts', areas: ['earInLeft', 'earInRight', 'nose'], color: PINK }],
    },
    {
      clip: 'cat_color_04', stop: true, coloring: true,
      text: 'One little extra. Two pink cheeks! Press Continue to see your cat.',
      actions: [{ do: 'colorParts', when: 'Two pink', areas: ['cheekLeft', 'cheekRight'], color: PINK }],
    },
    {
      clip: 'cat_13',
      text: 'You drew a cat! What will you name her?',
      actions: [{ do: 'celebrate' }],
    },
  ],
};
