// Plays any lesson file: one step after another, and waits at every stop until Continue is pressed.
import { Stage } from './stage.js';
import { Notes } from './notes.js';
import { Pencils } from './pencils.js';
import { Coloring } from './coloring.js';
import { ACTIONS, show } from './actions.js';
import * as voice from './voice.js';

const STOPPED = Symbol('stopped');
const calmQuery = matchMedia('(prefers-reduced-motion: reduce)');

export class Player {
  constructor(root, { onClose, onFinished, onNext, nextName }) {
    this.onFinished = onFinished;
    this.nextName = nextName;
    this.root = root;
    this.stage = new Stage(root);
    this.notes = new Notes(root, this.stage);
    this.coloring = new Coloring(this.stage, root);
    this.pencils = new Pencils(root, this.stage, color => { this.state.color = color; });
    this.stage.onLayout = () => { this.notes.layout(); this.pencils.layout(); this.coloring.layout(); if (this.desk && this.waiting) show(this, this.state); };
    const $ = s => root.querySelector(s);
    this.ui = { next: $('#next'), again: $('#again'), enough: $('#enough'), bar: $('#progress'), finish: $('#finish'), onward: $('#onward'), words: $('#words') };
    this.ui.next.onclick = () => this.next();
    this.ui.again.onclick = () => this.playStep(this.step, true);
    this.ui.enough.onclick = () => this.enough();
    $('#close').onclick = () => { this.close(); onClose(); };
    $('#onward').onclick = () => { const l = this.lesson; voice.unlock(); this.close(); onNext(l); };
    $('#redraw').onclick = () => { voice.unlock(); this.playStep(0, true); };
    $('#home-button').onclick = () => { this.close(); onClose(); };
    addEventListener('keydown', e => {
      if ((e.key !== ' ' && e.key !== 'Enter') || !this.lesson) return;
      if (e.target.closest?.('button')) return;               // a focused button handles its own keys
      e.preventDefault();
      if (!e.repeat && this.waiting) this.next();
    });
    // the lesson rests while the app is hidden, and while the phone is upright
    this.upright = matchMedia('(orientation: portrait) and (max-width: 699px)');
    const check = () => this.resting ? this.pause() : this.resume();
    document.addEventListener('visibilitychange', check);
    this.upright.addEventListener('change', check);
    addEventListener('pageshow', check);
    addEventListener('pagehide', () => this.pause());
    this.handsReady = this.stage.loadHands();
  }

  get resting() { return document.hidden || this.upright.matches; }
  get calm() { return calmQuery.matches; }

  async open(lesson) {
    this.lesson = lesson;
    this.root.hidden = false;
    this.ui.finish.hidden = true;
    this.hideNext();
    // a step = everything up to the next stop
    this.steps = [[]];
    for (const s of lesson.scenes) { this.steps.at(-1).push(s); if (s.stop) this.steps.push([]); }
    // one part per stop, and a small part with a pencil for the coloring
    const parts = this.steps.slice(0, -1).map(step => {
      const e = document.createElement('i');
      if (step.at(-1).coloring) e.dataset.color = '';
      return e;
    });
    this.parts = parts;
    this.ui.bar.replaceChildren(...parts);
    parts.find(e => 'color' in e.dataset)?.insertAdjacentHTML('beforebegin', '<svg viewBox="0 0 24 24"><path d="M4 20l1.200-4.800L16.500 4a2.400 2.400 0 0 1 3.500 3.500L8.800 18.800z"/></svg>');
    this.saved = [{ ink: [], rubbed: [], desk: lesson.scenes[0].actions[0].do === 'desk' ? 'wood' : null, zoom: 1, dots: null, flat: false, color: null, colored: [] }];
    this.clipUrls(lesson).forEach(url => voice.load(url, true));
    const token = this.token = {};
    this.picture ??= {};
    this.picture[lesson.id] ??= await fetch(lesson.picture).then(r => r.text());
    await this.handsReady;
    if (this.token !== token) return;
    this.coloring.use(lesson);
    this.stage.use(lesson);
    this.keepAwake();
    this.state = structuredClone(this.saved[0]);
    show(this, this.state);
    if (this.resting) { this.step = this.scene = 0; this.before = structuredClone(this.state); this.paused = true; }
    else this.playStep(0);
  }
  clipUrls(lesson) { return lesson.scenes.map(s => `${lesson.voice}${s.clip}.mp3`); }

  close() {
    this.halt();
    this.lesson = null;
    this.root.hidden = true;
    this.wake?.release().catch(() => {});
    this.wake = null;
  }
  halt() {
    if (this.token) this.token.dead = true;
    this.token = null;
    this.waiting = this.paused = false;
    voice.stop();
  }

  // The finished picture as SVG. Every copy gets its own ids, so copies never mix.
  art(copy) {
    return this.picture[this.lesson.id].replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, '')
      .replace(/id="([\w-]+)"/g, `id="$1-${copy}"`).replace(/url\(#([\w-]+)\)/g, `url(#$1-${copy})`);
  }

  // --- playing -----------------------------------------------------------
  async playStep(i, fromStart = false, sceneNr = 0) {
    this.halt();
    const token = this.token = {};
    this.step = i;
    this.hideNext();
    this.ui.finish.hidden = true;
    this.ui.again.hidden = false;
    this.ui.enough.hidden = !this.steps[i].some(s => s.coloring);
    if (i === this.steps.length - 1) this.onFinished(this.lesson, this.saved[i].color);
    this.parts.forEach((e, n) => { e.className = n < i ? 'done' : n === i ? 'now' : ''; });
    if (sceneNr === 0) {
      this.state = structuredClone(this.saved[i]);
      if (fromStart || i === 0) show(this, this.state);
      else { this.notes.clear(); this.pencils.clear(); }
    }
    try {
      const scenes = this.steps[i];
      for (let n = sceneNr; n < scenes.length; n++) {
        this.scene = n;
        this.before = structuredClone(this.state);
        await this.playScene(scenes[n]);
        await this.wait(n < scenes.length - 1 ? 450 : 250);
      }
      if (token.dead) return;
      this.saved[i + 1] = structuredClone(this.state);
      if (i < this.steps.length - 1) this.showNext();
      else this.showFinish();
    } catch (e) {
      if (e !== STOPPED) throw e;
    }
  }

  async playScene(scene) {
    const token = this.token;
    this.ui.words.textContent = scene.text;
    const url = `${this.lesson.voice}${scene.clip}.mp3`;
    const spoken = await voice.say({ url, text: scene.text }, () => !token.dead);
    if (!spoken || token.dead) throw STOPPED;
    this.spoken = { ...spoken, at: performance.now(), scene };
    const drawing = (async () => {
      await this.wait(300);
      for (const a of scene.actions) {
        if (typeof a.when === 'string') await this.until(a.when);
        await ACTIONS[a.do](this, a);
      }
    })();
    await Promise.all([drawing, spoken.done]);
    if (token.dead) throw STOPPED;
  }

  // Waits until the voice says these words. `early` = this many ms before; `least` = wait at least this long.
  async until(phrase, early = 0, least = 0) {
    const { scene, recorded, seconds, at } = this.spoken;
    const s = (recorded && voice.measured(scene, phrase, seconds)) ?? voice.whenSaid(scene.text, phrase) * seconds;
    await this.wait(Math.max(least, s * 1000 - early - (performance.now() - at)));
  }
  wait(ms) { return this.move(ms, () => {}); }
  // Runs fn(0..1) on every screen frame. Stops at once when the step is stopped.
  move(ms, fn, ease = t => t) {
    const token = this.token;
    return new Promise((done, stop) => {
      if (!token || token.dead) return stop(STOPPED);
      const t0 = performance.now();
      const frame = () => {
        if (token.dead) return stop(STOPPED);
        const t = ms > 0 ? Math.min(1, (performance.now() - t0) / ms) : 1;
        try { fn(ease(t)); } catch (e) { return stop(e); }
        if (t < 1) requestAnimationFrame(frame); else done();
      };
      frame();
    });
  }

  // --- buttons -------------------------------------------------------------
  showNext() {
    this.waiting = true;
    this.ui.next.hidden = false;
    this.ui.next.focus({ preventScroll: true });
  }
  hideNext() { this.ui.next.hidden = true; }
  next() {
    if (!this.waiting) return;
    voice.unlock();
    this.saved[this.step + 1] = structuredClone(this.state);      // with the pencil she chose while waiting
    this.playStep(this.step + 1);
  }
  // "I am finished": straight to the finish, with what is colored so far
  enough() {
    voice.unlock();
    const last = this.steps.length - 1;
    this.saved[last] = structuredClone(this.state);
    this.playStep(last, true);
  }
  showFinish() {
    this.ui.again.hidden = true;
    const name = this.nextName(this.lesson);
    this.ui.onward.hidden = !name;
    this.ui.onward.lastElementChild.textContent = name;
    this.ui.finish.hidden = false;
    this.ui.enough.hidden = true;
    this.parts.forEach(e => { e.className = 'done'; });
    this.token = null;
  }

  // Leaving the app stops everything. Coming back plays the current sentence again, or keeps waiting at a stop.
  pause() {
    if (!this.token || this.waiting) { voice.stop(); return; }
    this.halt();
    this.paused = true;
  }
  resume() {
    if (this.resting) return;
    if (this.lesson) this.keepAwake();
    if (!this.paused || !this.lesson) return;
    this.paused = false;
    this.state = structuredClone(this.before);
    show(this, this.state);
    this.playStep(this.step, false, this.scene || 0);
  }
  // She draws on paper for minutes without touching the screen, so ask the device to keep it on.
  async keepAwake() {
    try { this.wake = await navigator.wakeLock?.request('screen'); } catch { /* not allowed: fine */ }
  }
}
