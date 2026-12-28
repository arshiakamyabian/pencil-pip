// The ice cream: a rainbow and a big letter V.
import { circle } from './shapes.js';

const scoop = 'M700 470 C700 180 1220 180 1220 470';
const cone = 'M740 470 L960 960 L1180 470';
const [cx, cy, cr] = [960, 215, 38];

export default {
  id: 'icecream',
  name: 'Ice cream',
  picture: 'assets/pictures/icecream.svg',
  voice: 'assets/voice/',
  level: 1,
  frame: [384, 60, 1152, 950.4],
  left: 660,

  shapes: {
    scoop,
    line: 'M700 470 L1220 470',
    cone,
    cross1: 'M850 470 L1040 780',
    cross2: 'M1070 470 L880 780',
    cherry: circle(cx, cy, cr),
    stem: 'M960 177 C965 140 985 120 1010 110',
  },

  ruler: { left: [700, 470], right: [1220, 470], zoom: 0.45 },

  color: {
    choices: [
      { name: 'Pink', color: '#F28FB0' },
      { name: 'Chocolate brown', color: '#8A5A3C' },
      { name: 'Mint green', color: '#7CCBA6' },
    ],
    areas: {
      scoop: { d: `${scoop} Z` },
      cone: { d: `${cone} Z` },
      cherry: { d: `${circle(cx, cy, cr)} Z`, leave: [circle(947, 202, 9)], small: true },
    },
  },

  // the cone is a little shorter here, so the small pictures stay clear
  notes: {
    view: '495 -50 930 930',
    base: ['M740 470 L960 850 L1180 470', 'M850 470 L1012 760', 'M1070 470 L908 760'],
    choices: [
      { id: 'one', label: 'One scoop', color: '#FFC4CC', closed: [`${scoop} Z`, circle(cx, cy, cr)], open: ['M960 177 C965 140 985 120 1010 110'] },
      { id: 'two', label: 'Two scoops', color: '#FFE08A', closed: ['M752 330 C752 60 1168 60 1168 330 Z', `${scoop.replaceAll(' 180 ', ' 210 ')} Z`, circle(960, 90, cr)], open: ['M960 52 C965 15 985 -5 1010 -15'] },
      { id: 'sprinkles', label: 'Sprinkles', color: '#BFE3D3', closed: [`${scoop} Z`, circle(cx, cy, cr)], open: ['M960 177 C965 140 985 120 1010 110', 'M790 390 L826 370', 'M850 310 L880 334', 'M880 420 L918 412', 'M960 330 L966 370', 'M1010 420 L1040 394', 'M1050 310 L1084 326', 'M1110 420 L1140 396'] },
    ],
  },

  scenes: [
    {
      clip: 'icecream_01',
      text: "Hi! Today we're drawing an ice cream. Look at the red cherry... and the crunchy cone!",
      actions: [
        { do: 'desk' },
        { do: 'pictureForward', when: "we're drawing" },
        { do: 'magnify', when: 'Look at', at: [968, 200] },
        { do: 'magnify', when: 'and the', at: [960, 640], last: true },
      ],
    },
    {
      clip: 'icecream_02',
      text: "See the big scoop? It's a rainbow. Let's start there.",
      actions: [{ do: 'traceOnDesk', when: "It's a", shapes: ['scoop'] }],
    },
    {
      clip: 'icecream_03', stop: true,
      text: "Here's our hand trick. Put your hand flat on the paper. Make a dot on this side... and a dot on that side. When you're ready, press Continue!",
      actions: [
        { do: 'emptyPage' },
        { do: 'flatHandIn', when: 'Put your hand' },
        { do: 'showWidth', when: 'Make a dot' },
        { do: 'markDots', first: 'this side', second: 'that side' },
      ],
    },
    {
      clip: 'icecream_04',
      text: "Now lift your hand. Two dots! That's how wide your ice cream will be.",
      actions: [
        { do: 'flatHandOut', when: 'lift your' },
        { do: 'zoomIn', when: 'Two dots' },
        { do: 'pulseDots' },
      ],
    },
    {
      clip: 'icecream_05', stop: true,
      text: 'Draw a big rainbow... from one dot to the other. Press Continue when yours is done.',
      actions: [{ do: 'draw', shapes: ['scoop'] }],
    },
    {
      clip: 'icecream_06', stop: true,
      text: "Now join the dots, with one straight line. Nice and slow! Press Continue when you're ready.",
      actions: [{ do: 'draw', shapes: ['line'] }, { do: 'hideDots' }],
    },
    {
      clip: 'icecream_07', stop: true,
      text: "Time for the cone. Go down... and up again. It's a big letter V! Take your time, then press Continue.",
      actions: [
        { do: 'showOnPicture', shapes: ['cone'] },
        { do: 'draw', shapes: ['cone'] },
      ],
    },
    {
      clip: 'icecream_08', stop: true,
      text: 'Now two lines that cross, like a kiss. One this way... and one that way. Press Continue when your cone looks crunchy.',
      actions: [
        { do: 'showOnPicture', shapes: ['cross1', 'cross2'] },
        { do: 'draw', shapes: ['cross1'], stay: true },
        { do: 'draw', shapes: ['cross2'], when: 'and one that' },
      ],
    },
    {
      clip: 'icecream_09', stop: true,
      text: "A little ball on top. That's the cherry! Then a small curved stem. Press Continue when you're ready.",
      actions: [
        { do: 'showOnPicture', shapes: ['cherry', 'stem'] },
        { do: 'draw', shapes: ['cherry'], stay: true },
        { do: 'draw', shapes: ['stem'], when: 'Then a small' },
      ],
    },
    {
      clip: 'icecream_10', stop: true,
      text: "What kind of ice cream is yours? One scoop, two scoops, or sprinkles. You choose! Press Continue, and let's color it!",
      actions: [{ do: 'notes', when: ['One scoop', 'two scoops', 'sprinkles'] }],
    },
    {
      clip: 'icecream_color_01', stop: true, coloring: true,
      text: 'What flavor will it be? Pick a pencil you love! Then press Continue.',
      actions: [{ do: 'choosePencil', when: 'will it be' }],
    },
    {
      clip: 'icecream_color_02', stop: true, coloring: true,
      text: "First, make a little fence, just inside the line. Now fill it in, like soft grass. All the lines go the same way. Press Continue when you're ready.",
      actions: [{ do: 'colorMain', area: 'scoop', fill: 'Now fill' }],
    },
    {
      clip: 'icecream_color_03', stop: true, coloring: true,
      text: 'Now the cone, in light brown. Little fences first... then soft lines. Outside the line is okay too! Press Continue.',
      actions: [{ do: 'colorParts', areas: ['cone'], color: '#D9A566', most: 9000 }],
    },
    {
      clip: 'icecream_color_04', stop: true, coloring: true,
      text: 'One little extra. A red cherry! Leave a tiny white spot, so it shines. Press Continue to see your ice cream.',
      actions: [{ do: 'colorParts', when: 'A red', areas: ['cherry'], color: '#E5484D' }],
    },
    {
      clip: 'icecream_11',
      text: 'You drew an ice cream! Who will you share it with?',
      actions: [{ do: 'celebrate' }],
    },
  ],
};
