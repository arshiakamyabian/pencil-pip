// The first screens: the path with three levels, the drawings of one level, and "where shall we start?".
import { progress, levels } from './progress.js';
import { HOME_WORDS } from './home-words.js';
import * as voice from './voice.js';

const NAMES = ['First lines', 'Getting better', 'Little artist'];
const PICTURES = ['cat', 'penguin', 'puppy'].map(n => `assets/pictures/${n}.svg`);
const WOOD = ['#FF8A5C', '#4FA9A0', '#7C83C9'];
export const HOME_CLIPS = HOME_WORDS.map(([clip]) => `assets/voice/${clip}.mp3`);

const pencil = color => `<svg class="pen" viewBox="0 0 26 70" aria-hidden="true"><path d="M3 24V62Q3 67 8 67H18Q23 67 23 62V24Z" fill="${color}"/><path d="M3 24V62Q3 67 8 67V24Z" fill="#fff" opacity=".3"/><path d="M3 25L10 9H16L23 25Q18 21 13 25Q8 21 3 25Z" fill="#EBC9A0"/><path d="M10 9L13 1L16 9Q13 11 10 9Z" fill="${color}"/></svg>`;
const pencils = n => `<span class="pens">${pencil(WOOD[n - 1]).repeat(n)}</span>`;
const LOCK = '<span class="lock"><svg viewBox="0 0 40 44" aria-hidden="true"><path d="M11 20V13a9 9 0 0 1 18 0v7" fill="none" stroke="#8A7363" stroke-width="5" stroke-linecap="round"/><rect x="5" y="19" width="30" height="22" rx="6" fill="#F4C95D" stroke="#8A7363" stroke-width="3"/><circle cx="20" cy="28" r="3.200" fill="#8A7363"/><path d="M20 29v5" stroke="#8A7363" stroke-width="3" stroke-linecap="round"/></svg></span>';
const SLEEP = `<svg class="sleep" viewBox="0 0 800 660" aria-hidden="true"><g class="breathe"><ellipse cx="400" cy="500" rx="330" ry="26" fill="#5b4327" opacity=".1"/><g stroke="#4A4A4A" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M600 322L742 402L600 482Q622 455 600 428Q622 402 600 376Q622 349 600 322Z" fill="#EBC9A0"/><path d="M698 377L742 402L698 427Q706 402 698 377Z" fill="#7C83C9"/><path d="M170 322H600Q622 349 600 376Q622 402 600 428Q622 455 600 482H170Z" fill="#F4C95D"/><path d="M118 322H176V482H118Q70 482 70 402Q70 322 118 322Z" fill="#F5B7C0"/><path d="M150 322H206V482H150Z" fill="#C9D3DA"/><path d="M200 420Q250 384 300 420T400 420T470 410V520H190Z" fill="#9CCFC2"/><path d="M492 392Q506 408 520 392M556 392Q570 408 584 392M528 428Q538 438 548 428" fill="none"/></g><circle cx="484" cy="424" r="13" fill="#F28FA0" opacity=".6"/><circle cx="594" cy="424" r="13" fill="#F28FA0" opacity=".6"/></g><g class="zzz" fill="none" stroke="#8A7363" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"><path d="M560 246h44l-44 48h44"/><path d="M632 166h56l-56 60h56"/><path d="M716 66h68l-68 74h68"/></g></svg>`;
const TICK = color => `<span class="mark" style="--c:${color}">${pencil(color)}</span>`;
const PLAY = '<span class="go"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.500v13l11-6.500z"/></svg></span>';

export class Home {
  constructor({ lessons, onOpen }) {
    const $ = s => document.querySelector(s);
    this.lessons = lessons;
    this.onOpen = onOpen;
    this.screens = { path: $('#home'), level: $('#level'), start: $('#start') };
    this.areas = $('#areas'); this.cards = $('#cards'); this.choices = $('#choices');
    $('#level-back').onclick = () => this.showPath();
    this.nextLevel = $('#next-level');
    this.nextLevel.onclick = () => { voice.unlock(); this.goLevel(this.level + 1); };
    $('#start-close').onclick = () => this.showPath();
  }
  only(name) { for (const n in this.screens) this.screens[n].hidden = n !== name; this.now = name; }
  hide() { this.only(null); }

  // Where to go when the app opens, and after a lesson
  begin() { if (progress.start) this.showPath(); else this.showStart(); }
  back() {
    if (levels(this.lessons).some(l => l.fresh)) this.showPath();
    else this.showLevel(this.level ?? 1);
  }

  // "Next" on the finish screen: the next drawing of this level, and after the last one the next level
  following(lesson) { const all = this.lessons.filter(l => l.level === lesson.level); return all[all.indexOf(lesson) + 1]; }
  nextName(lesson) { return this.following(lesson) ? 'Next drawing' : lesson.level < NAMES.length ? 'Next level' : ''; }
  after(lesson) {
    const next = this.following(lesson);
    if (next) this.play(next); else this.goLevel(lesson.level + 1);
  }
  play(lesson) { this.level = lesson.level; this.last = lesson.id; this.hide(); this.onOpen(lesson); }
  // "Next level" always goes on. The first time, it opens that level.
  goLevel(n) {
    const first = levels(this.lessons)[n - 1].ready && n > progress.opened && n > progress.start;
    if (first) progress.openLevel(n);
    this.showLevel(n);
    if (first) voice.say({ url: HOME_CLIPS[n - 2], text: HOME_WORDS[n - 2][1] }, () => this.now === 'level' && this.level === n);
  }

  // ------------------------------------------------------------ the path
  showPath() {
    const all = levels(this.lessons), fresh = all.find(l => l.fresh);
    this.areas.replaceChildren(...all.map(({ n, ready, open, lessons, fresh }) => {
      const b = document.createElement('button'), can = ready && lessons.length > 0;
      b.className = 'area';
      b.dataset.level = n;
      b.dataset.state = !ready ? 'soon' : open && !fresh ? 'open' : 'locked';
      b.setAttribute('aria-label', `Level ${n}: ${NAMES[n - 1]}${!ready ? ', coming soon' : open ? '' : ', still closed'}`);
      b.innerHTML = `<span class="sheet">${ready ? `<img src="${PICTURES[n - 1]}" alt="" draggable="false">` : SLEEP}${ready && (!open || fresh) ? LOCK : ''}${pencils(n)}<b>${ready ? NAMES[n - 1] : 'Coming soon'}</b></span><i class="hold"></i>`;
      this.pressable(b, () => { if (can) this.showLevel(n); else this.shake(b); });
      return b;
    }));
    this.only('path');
    if (fresh) this.celebrate(fresh.n);
  }
  shake(b) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
  // A tap opens the level. Holding it for 3 seconds is for grown-ups: choose where to start again.
  pressable(b, tap) {
    let timer = 0, held = false;
    const let_go = () => { clearTimeout(timer); b.classList.remove('holding'); };
    const press = () => {
      held = false;
      let_go();
      b.classList.add('holding');
      timer = setTimeout(() => { held = true; let_go(); this.showStart(); }, 3000);
    };
    b.onpointerdown = e => { if (e.isPrimary && e.button === 0) press(); };
    b.onpointerup = b.onpointerleave = b.onpointercancel = b.onblur = let_go;
    b.onkeydown = e => { if (e.key === ' ' && !e.repeat) press(); };
    b.onkeyup = let_go;
    b.onclick = () => { let_go(); if (!held) { voice.unlock(); tap(); } };
  }
  celebrate(n) {
    progress.openLevel(n);
    const b = this.areas.children[n - 1];
    b.dataset.state = 'open';
    b.classList.add('opening');
    b.setAttribute('aria-label', `Level ${n}: ${NAMES[n - 1]}`);
    const colors = ['#FF9C82', '#FFD37A', '#9CCFC2', '#F5B7C0', '#A9C7E0'];
    b.insertAdjacentHTML('beforeend', `<span class="bits" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--a:${i * 360 / 14}deg;--d:${(i % 3) * .08}s;background:${colors[i % 5]}"></i>`).join('')}</span>`);
    voice.say({ url: HOME_CLIPS[n - 2], text: HOME_WORDS[n - 2][1] }, () => this.now === 'path');
  }

  // ------------------------------------------------- the drawings of a level
  showLevel(n) {
    voice.stop();
    this.level = n;
    const { lessons, ready } = levels(this.lessons)[n - 1];
    document.querySelector('#level-pencils').innerHTML = pencils(n);
    lessons.forEach(l => voice.load(`${l.voice}${l.scenes[0].clip}.mp3`));       // ready before she taps
    this.cards.replaceChildren(...lessons.map(lesson => {
      const card = document.createElement('button'), mark = progress.mark(lesson.id);
      card.className = 'card';
      card.dataset.lesson = lesson.id;
      card.setAttribute('aria-label', `Draw: ${lesson.name}${mark ? ', finished' : ''}`);
      card.innerHTML = `<img src="${lesson.picture}" alt="" draggable="false">${PLAY}${mark ? TICK(mark) : ''}<b>${lesson.name}</b>`;
      card.onclick = () => { voice.unlock(); this.play(lesson); };
      return card;
    }));
    if (!ready) this.cards.innerHTML = `<div class="card soon">${SLEEP}<b>Coming soon</b></div>`;
    this.nextLevel.hidden = n === NAMES.length;
    this.only('level');
    this.cards.querySelector(`[data-lesson="${this.last}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }

  // ------------------------------------------------- where shall we start?
  showStart() {
    voice.stop();
    this.choices.replaceChildren(...PICTURES.map((src, i) => {
      const b = document.createElement('button');
      b.className = 'area';
      b.setAttribute('aria-pressed', String(progress.start === i + 1));
      b.setAttribute('aria-label', `Start with level ${i + 1}: ${NAMES[i]}`);
      b.innerHTML = `<span class="sheet"><img src="${src}" alt="" draggable="false">${pencils(i + 1)}<b>${NAMES[i]}</b></span>`;
      b.onclick = () => { voice.unlock(); progress.chooseStart(i + 1); this.showPath(); };
      return b;
    }));
    document.querySelector('#start-close').hidden = !progress.start;
    this.only('start');
  }
}
