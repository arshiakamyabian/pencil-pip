import { LESSONS } from './lessons/index.js';
import { Player } from './player.js';
import { Home, HOME_CLIPS } from './home.js';
import { progress } from './progress.js';
import { HANDS } from './hands.js';
import * as voice from './voice.js';

const player = new Player(document.querySelector('#lesson'), {
  onClose: () => home.back(),
  onNext: lesson => home.after(lesson),
  nextName: lesson => home.nextName(lesson),
  onFinished: (lesson, color) => progress.finish(lesson.id, color ?? lesson.color.choices[0].color),
});
const home = new Home({ lessons: LESSONS, onOpen: lesson => player.open(lesson) });
home.begin();
[...LESSONS.flatMap(l => player.clipUrls(l)), ...HOME_CLIPS].forEach(url => voice.load(url));

// sound on or off
const sound = document.querySelector('#sound');
let muted = false;
sound.onclick = () => {
  muted = !muted;
  voice.unlock();
  voice.setMuted(muted);
  sound.setAttribute('aria-pressed', String(muted));
  sound.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
};
// after a tap, let Space and Enter mean Continue again
addEventListener('click', e => { if (e.detail > 0) e.target.closest?.('button')?.blur(); });
addEventListener('contextmenu', e => e.preventDefault());

// Offline: hand the service worker everything a lesson needs.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.ready.then(reg => reg.active.postMessage([
    ...HOME_CLIPS,
    ...LESSONS.flatMap(l => [`js/lessons/${l.id}.js`, l.picture, ...player.clipUrls(l)]),
    ...Object.values(HANDS).flatMap(h => h.paint ? [h.src, h.paint] : [h.src]),
  ]));
}
