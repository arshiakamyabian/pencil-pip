// The penguin: one egg inside a bigger egg. The first lesson of level 2.
import { mirror } from './shapes.js';

const egg = 'M700 590 C700 340 810 200 960 200 C1110 200 1220 340 1220 590 C1220 780 1120 862 960 862 C800 862 700 780 700 590';
const tummy = 'M960 402 C968 370 996 342 1042 342 C1134 342 1146 500 1138 620 C1132 752 1066 820 960 820 C854 820 788 752 782 620 C774 500 786 342 878 342 C924 342 952 370 960 402';
const scarf = 'M706 544 C830 630 1090 630 1214 544 C1226 572 1226 600 1216 622 C1090 704 830 704 704 622 C694 600 694 572 706 544 Z';
const beak = 'M916 500 C940 476 980 476 1004 500 C990 532 974 548 960 555 C946 548 930 532 916 500';
const tail = 'M985 684 C994 718 995 745 991 772 L1051 766 C1054 735 1050 705 1043 679';
const wing = 'M705 500 C655 535 622 640 640 735 C675 727 700 712 712 694';
const foot = 'M828 837 C798 860 790 896 804 908 C820 921 838 912 844 896 C854 918 880 918 888 896 C897 914 918 918 928 904 C938 890 932 874 922 860';
// the same shapes, closed along the line of the big egg
const wingArea = `${wing} C704.3 663.8 700 629.2 700 590 C700 558.2 701.8 528.2 705 500 Z`;
const footArea = `${foot} C887.1 857.2 855.6 849.4 828 837 Z`;
// where the scarf lies on top of the two eggs
const eggRub = 'M706 545 L760 573 L760 650 L704 621 C694 600 694 572 706 545 Z', eggAlong = 'M702 552 L701 616';
const tummyRub = 'M764 575 L808 589 L808 665 L764 652 Z', tummyAlong = 'M782 584 L786 658';
const stripes = ['M800 588 L794 661', 'M880 604 L877 679', 'M1040 604 L1043 678', 'M1120 588 L1126 661'];

const fish = ['M1322 700 C1360 640 1440 630 1500 690 L1560 645 L1560 755 L1500 710 C1440 770 1360 760 1322 700 Z'];
const flake = (x, y, r) => `M${x} ${y - r} L${x} ${y + r} M${x - r * .87} ${y - r / 2} L${x + r * .87} ${y + r / 2} M${x - r * .87} ${y + r / 2} L${x + r * .87} ${y - r / 2}`;

export default {
  id: 'penguin',
  name: 'Penguin',
  picture: 'assets/pictures/penguin.svg',
  voice: 'assets/voice/',
  level: 2,
  frame: [487, 163, 946, 780],
  left: 620,

  shapes: {
    egg, tummy,
    scarfTop: 'M706 544 C830 630 1090 630 1214 544',
    scarfBottom: 'M704 622 C830 704 1090 704 1216 622',
    scarfLeft: 'M706 544 C694 572 694 600 704 622',
    scarfRight: 'M1214 544 C1226 572 1226 600 1216 622',
    eyeLeft: { dot: [892, 452, 23] },
    eyeRight: { dot: [1028, 452, 23] },
    beak,
    smile: 'M918 502 Q960 522 1002 502',
    tail,
    stripe1: stripes[0], stripe2: stripes[1], stripe3: stripes[2], stripe4: stripes[3],
    stripe5: 'M994 738 L1053 732',
    wingLeft: wing, wingRight: mirror(wing),
    footLeft: foot, footRight: mirror(foot),
  },

  rubs: {
    eggLeft: { from: 'egg', area: eggRub, along: eggAlong },
    tummyLeft: { from: 'tummy', area: tummyRub, along: tummyAlong },
    tummyRight: { from: 'tummy', area: mirror(tummyRub), along: mirror(tummyAlong) },
    eggRight: { from: 'egg', area: mirror(eggRub), along: mirror(eggAlong) },
  },

  ruler: { left: [700, 590], right: [1220, 590], zoom: 0.45 },

  color: {
    choices: [
      { name: 'Blue', color: '#6A8FC4' },
      { name: 'Night grey', color: '#7F8794' },
      { name: 'Purple', color: '#9A86C8' },
    ],
    areas: {
      egg: { d: `${egg} Z`, leave: [`${tummy} Z`, scarf] },
      wingLeft: { d: wingArea, leave: [scarf], small: true },
      wingRight: { d: mirror(wingArea), leave: [scarf], small: true },
      // one side of him, a little darker: `soft` = no fence
      side: { d: 'M960 200 C1110 200 1220 340 1220 590 C1220 780 1120 862 960 862 C1095 850 1176 745 1176 590 C1176 400 1085 225 960 200 Z', leave: [scarf], soft: true },
      scarf: { d: scarf },
      tail: { d: `${tail} Z`, small: true },
      beak: { d: `${beak} Z`, small: true },
      footLeft: { d: footArea, small: true },
      footRight: { d: mirror(footArea), small: true },
    },
  },

  notes: {
    view: '600 100 1000 1000',
    base: ['M781 581 C778 470 796 342 878 342 C924 342 952 370 960 402 C968 370 996 342 1042 342 C1124 342 1142 470 1139 581', 'M787 659 C802 764 864 820 960 820 C1056 820 1118 764 1133 659', scarf, `${beak} Z`, wing, mirror(wing), foot, mirror(foot),
      'M706 544 C712 330 818 200 960 200 C1102 200 1208 330 1214 544', 'M704 622 C716 786 810 862 960 862 C1110 862 1204 786 1216 622',
      'M892 440 L892 464', 'M1028 440 L1028 464'],
    choices: [
      { id: 'fish', label: 'A little fish', color: '#BFE0F2', closed: fish, open: ['M1385 682 L1385 694', 'M1430 668 Q1450 700 1430 732'] },
      { id: 'snowman', label: 'A snowman', color: '#FFE08A', closed: ['M1454 640 C1364 640 1334 710 1334 780 C1334 870 1394 912 1454 912 C1514 912 1574 870 1574 780 C1574 710 1544 640 1454 640 Z', 'M1454 480 C1394 480 1369 525 1369 565 C1369 615 1409 645 1454 645 C1499 645 1539 615 1539 565 C1539 525 1514 480 1454 480 Z'], open: ['M1429 550 L1429 562', 'M1479 550 L1479 562', 'M1424 600 Q1454 620 1484 600', 'M1454 720 L1454 732', 'M1454 800 L1454 812'] },
      { id: 'snow', label: 'Falling snow', color: '#FFC4CC', closed: [], open: [flake(1400, 260, 70), flake(1470, 560, 70), flake(1390, 840, 70), flake(690, 220, 60)] },
    ],
  },

  scenes: [
    {
      clip: 'penguin_01',
      text: "Hello again! Today we're drawing a penguin. Look at his warm red scarf... and his happy orange feet!",
      actions: [
        { do: 'desk' },
        { do: 'pictureForward', when: "we're drawing" },
        { do: 'magnify', when: 'Look at', at: [960, 625] },
        { do: 'magnify', when: 'and his', at: [866, 870], last: true },
      ],
    },
    {
      clip: 'penguin_02',
      text: "Here's a little secret. A penguin is one egg... inside a bigger egg!",
      actions: [{ do: 'traceOnDesk', when: 'one egg', shapes: ['tummy', 'egg'] }],
    },
    {
      clip: 'penguin_03', stop: true,
      text: 'Remember our hand trick? Put your hand flat on the paper. Make a dot on this side... and a dot on that side. Then press Continue.',
      actions: [
        { do: 'emptyPage' },
        { do: 'flatHandIn', when: 'Put your hand' },
        { do: 'showWidth', when: 'Make a dot' },
        { do: 'markDots', first: 'this side', second: 'that side' },
      ],
    },
    {
      clip: 'penguin_04',
      text: "Now lift your hand. Two dots! That's how wide your penguin will be.",
      actions: [
        { do: 'flatHandOut', when: 'lift your' },
        { do: 'zoomIn', when: 'Two dots' },
        { do: 'pulseDots' },
      ],
    },
    {
      clip: 'penguin_05', stop: true,
      text: "Start at one dot. Go up, over the top, and all the way around. It's one big egg! Press Continue when yours is done.",
      actions: [{ do: 'draw', shapes: ['egg'] }, { do: 'hideDots' }],
    },
    {
      clip: 'penguin_06', stop: true,
      text: "Now a smaller egg inside. Make two bumps on top, like a heart. Then go around his tummy. Press Continue when you're ready.",
      actions: [
        { do: 'showOnPicture', shapes: ['tummy'] },
        { do: 'draw', shapes: ['tummy'] },
      ],
    },
    {
      clip: 'penguin_07', stop: true,
      text: 'Time for a scarf! Draw one smile... and another smile under it. Then close both ends. Press Continue when your scarf is done.',
      actions: [
        { do: 'draw', shapes: ['scarfTop'], stay: true },
        { do: 'draw', shapes: ['scarfBottom'], when: 'and another', stay: true },
        { do: 'draw', shapes: ['scarfLeft', 'scarfRight'], when: 'Then close' },
      ],
    },
    {
      clip: 'penguin_08', stop: true,
      text: 'The scarf is in front of him. So rub out the egg lines inside it. Small and gentle rubs. Then press Continue.',
      actions: [{ do: 'rubOut', when: 'So rub', rubs: ['eggLeft', 'tummyLeft', 'tummyRight', 'eggRight'] }],
    },
    {
      clip: 'penguin_09', stop: true,
      text: 'Two dot eyes. Then a small round beak, with a curved line for his smile. Press Continue when he looks at you.',
      actions: [
        { do: 'draw', shapes: ['eyeLeft', 'eyeRight'], stay: true },
        { do: 'draw', shapes: ['beak', 'smile'], when: 'Then a small' },
      ],
    },
    {
      clip: 'penguin_10', stop: true,
      text: "Let one end of the scarf hang down. Now add some stripes. Nice and easy! Press Continue when you're ready.",
      actions: [
        { do: 'showOnPicture', shapes: ['tail'] },
        { do: 'draw', shapes: ['tail'], stay: true },
        { do: 'draw', shapes: ['stripe1', 'stripe2', 'stripe3', 'stripe4', 'stripe5'], when: 'Now add' },
      ],
    },
    {
      clip: 'penguin_11', stop: true,
      text: 'Now two wings. Each one is like a long leaf. This side first... then that side. Take your time, then press Continue.',
      actions: [
        { do: 'showOnPicture', shapes: ['wingLeft', 'wingRight'] },
        { do: 'draw', shapes: ['wingLeft'], when: 'This side', stay: true },
        { do: 'draw', shapes: ['wingRight'], when: 'then that' },
      ],
    },
    {
      clip: 'penguin_12', stop: true,
      text: 'He needs feet! Make three round toes, like little hills. And three more. Press Continue when he can stand.',
      actions: [
        { do: 'draw', shapes: ['footLeft'], stay: true },
        { do: 'draw', shapes: ['footRight'], when: 'And three' },
      ],
    },
    {
      clip: 'penguin_13', stop: true,
      text: "Who is with your penguin? A little fish, a snowman, or falling snow. You choose! Press Continue, and let's color him!",
      actions: [{ do: 'notes', when: ['A little fish', 'a snowman', 'falling snow'] }],
    },
    {
      clip: 'penguin_color_01', stop: true, coloring: true,
      text: 'What color is your penguin? Pick a pencil you love! Then press Continue.',
      actions: [{ do: 'choosePencil', when: 'is your' }],
    },
    {
      clip: 'penguin_color_02', stop: true, coloring: true,
      text: "First, the little fence, just inside the line. Now fill it in, like soft grass. His tummy stays white. Press Continue when you're ready.",
      actions: [{ do: 'colorMain', area: 'egg', fill: 'Now fill' }],
    },
    {
      clip: 'penguin_color_03', stop: true, coloring: true,
      text: "His wings get the same color. Here's a new trick! Press a little harder on this side. See? It gets darker. Then press Continue.",
      actions: [
        { do: 'colorParts', areas: ['wingLeft', 'wingRight'], color: 'chosen' },
        { do: 'pressHarder', when: 'Press a little', area: 'side' },
      ],
    },
    {
      clip: 'penguin_color_04', stop: true, coloring: true,
      text: 'Red for his warm scarf. And orange for his beak and feet. Press Continue to see your penguin.',
      actions: [
        { do: 'colorParts', areas: ['scarf', 'tail'], color: '#E8685A', most: 3600 },
        { do: 'colorParts', when: 'And orange', areas: ['beak', 'footLeft', 'footRight'], color: '#F2A54A' },
      ],
    },
    {
      clip: 'penguin_14',
      text: 'You drew a whole penguin! What will you call him?',
      actions: [{ do: 'celebrate' }],
    },
  ],
};
