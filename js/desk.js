// Simple pencil drawings that lie on the desk, in the intro and on the home screen.
const line = 'fill="none" stroke="#6B6660" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"';

export const SKETCHES = {
  sun: `<g ${line}><circle cx="150" cy="150" r="52"/><path d="M150 66V34M150 266V234M66 150H34M266 150H234M91 91L68 68M209 91L232 68M91 209L68 232M209 209L232 232"/><path d="M132 162Q150 180 168 162M132 140V138M168 140V138"/></g>`,
  house: `<g ${line}><path d="M70 140V256H230V140M48 156L150 56L252 156M130 256V192H170V256"/><rect x="88" y="160" width="28" height="28"/><rect x="184" y="160" width="28" height="28"/><path d="M200 104V70H222V126"/></g>`,
  flower: `<g ${line}><circle cx="150" cy="106" r="22"/><circle cx="150" cy="58" r="25"/><circle cx="196" cy="91" r="25"/><circle cx="178" cy="145" r="25"/><circle cx="122" cy="145" r="25"/><circle cx="104" cy="91" r="25"/><path d="M150 170V272M150 236Q104 236 96 198Q142 194 150 236M150 252Q196 250 204 214Q158 212 150 252"/></g>`,
  boat: `<g ${line}><path d="M54 190H246L216 238H84ZM150 190V54L226 170H150M134 86L82 170H134"/><path d="M40 262Q62 248 84 262T128 262T172 262T216 262T260 262"/></g>`,
  snail: `<g ${line}><circle cx="136" cy="152" r="66"/><path d="M136 152Q152 136 164 156Q168 188 134 188Q96 180 102 144Q112 110 148 112"/><path d="M70 218H226Q258 214 252 166Q248 144 226 150Q208 160 212 190M236 148L226 112M250 154L262 118"/></g>`,
  fish: `<g ${line}><ellipse cx="136" cy="150" rx="82" ry="52"/><path d="M216 146L266 104V196L216 156M104 136V134M150 112Q168 150 150 188"/></g>`,
  tree: `<g ${line}><path d="M106 186Q56 188 56 144Q58 108 92 102Q96 48 150 46Q204 48 208 102Q244 108 244 146Q242 188 194 186ZM132 188V264H168V188M150 188V150M150 168L170 148"/></g>`,
};

// The pile: which drawing, where (share of the visible desk), turn and size
export const PILE = [
  ['tree', .14, .24, -9, 1], ['house', .86, .22, 8, 1], ['boat', .38, .16, 5, 1.05],
  ['flower', .64, .2, -6, 1], ['fish', .12, .74, 7, 1.05], ['snail', .88, .76, -8, 1.05], ['sun', .36, .82, -4, 1],
];

export const sheet = (name, extra = '') =>
  `<g ${extra}><rect x="4" y="10" width="300" height="300" rx="3" fill="#5b4327" opacity=".16"/><rect x="0" y="0" width="300" height="300" rx="3" fill="#FDFBF7"/>${SKETCHES[name]}</g>`;
