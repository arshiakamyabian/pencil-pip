import { TIMES } from './voice-times.js';

// The teacher's voice. Clips play from memory.
// A missing clip is read by the browser's own voice, but never on a Mac: there only the recorded
// (ElevenLabs) clips are heard, and a step without a clip plays silently. (An iPad also calls itself a Mac.)
const ONLY_CLIPS = /Macintosh/.test(navigator.userAgent) && !navigator.maxTouchPoints;

let ctx = null, muted = false, now = null;
const clips = new Map();       // url -> Promise<ArrayBuffer>, then AudioBuffer once decoded

const synth = ONLY_CLIPS ? null : window.speechSynthesis;
synth?.getVoices();            // some browsers only start loading voices when asked

// Must run inside a tap: phones keep sound locked until then.
export function unlock() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';   // plays with the iPhone ring switch off
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    const s = ctx.createBufferSource();
    s.buffer = ctx.createBuffer(1, 1, 22050);
    s.connect(ctx.destination);
    s.start();
  } catch { /* no sound on this device: the lesson still works */ }
  if (synth && !synth.speaking) {
    const quiet = new SpeechSynthesisUtterance(' ');
    quiet.volume = 0;
    synth.speak(quiet);
  }
}

// New clips are found by themselves. The service worker answers "204" when a clip does not exist yet,
// so looking for one is never an error.
const helper = (async () => {
  const sw = navigator.serviceWorker;
  if (!sw || sw.controller) return;
  await Promise.race([new Promise(r => sw.addEventListener('controllerchange', r, { once: true })), new Promise(r => setTimeout(r, 3000))]);
})();
export function load(url, lookAgain = false) {
  if (!clips.has(url) || (lookAgain && clips.get(url).missing)) {
    const p = helper.then(() => fetch(url)).then(r => r.status === 200 ? r.arrayBuffer() : null).catch(() => null)
      .then(data => { p.missing = !data; return data; });
    clips.set(url, p);
  }
  return clips.get(url);
}

// The clips of one lesson, in the order she hears them, two at a time: the first line must not wait for the others.
export function loadInOrder(urls) {
  const rest = [...urls];
  const next = async () => { while (rest.length) await load(rest.shift(), true); };
  next(); next();
}

async function decoded(url) {
  if (!url || !ctx) return null;
  const data = await Promise.race([load(url), new Promise(r => setTimeout(r, 12000, null))]);
  if (!data || data instanceof AudioBuffer) return data;
  // the callback form also works in older Safari
  const buffer = await new Promise(res => ctx.decodeAudioData(data.slice(0), res, () => res(null)));
  clips.set(url, Promise.resolve(buffer));
  return buffer;
}

// Pauses count as extra letters, so we can guess when a word is said.
const weight = text => text.replace(/\.\.\./g, '~~~~~~~').replace(/[.!?]/g, '~~~~~~').replace(/,/g, '~~~').length;
const guessSeconds = text => weight(text) / 12;

function browserVoice() {
  // only voices that live on the device: nothing is sent to a speech server
  const all = (synth?.getVoices() ?? []).filter(v => v.localService && /^en/i.test(v.lang));
  const liked = [/\((premium|enhanced)\)/i, /samantha|ava|allison|zoe|serena/i, /aria|jenny|zira/i, /^en[-_]us/i];
  for (const r of liked) { const v = all.find(v => r.test(v.name) || r.test(v.lang)); if (v) return v; }
  return all[0];
}

// Starts one sentence group. Returns { seconds, recorded, done, stop }.
export async function say({ url, text }, stillWanted = () => true) {
  stop();
  const buffer = await decoded(url);
  if (!stillWanted()) return null;
  stop();
  let finish;
  const me = {
    seconds: buffer ? buffer.duration : guessSeconds(text),
    recorded: !!buffer,
    started: performance.now(),
    done: new Promise(r => { finish = r; }),
    timers: [],
  };
  now = me;
  const left = () => Math.max(0, me.seconds - (performance.now() - me.started) / 1000);
  const endAfter = s => me.timers.push(setTimeout(finish, s * 1000));

  me.quiet = () => {
    if (me.source) { me.source.onended = null; try { me.source.stop(); } catch {} me.source = null; }
    if (me.speech) { me.speech.onend = me.speech.onerror = null; me.speech = null; synth.cancel(); endAfter(left()); }
  };
  me.loud = () => {
    const from = (performance.now() - me.started) / 1000;
    if (!buffer || ctx.state !== 'running' || from >= buffer.duration) return;
    me.source = ctx.createBufferSource();
    me.source.buffer = buffer;
    me.source.connect(ctx.destination);
    me.source.start(0, from);
  };

  if (buffer) {
    if (ctx.state !== 'running') await Promise.race([ctx.resume().catch(() => {}), new Promise(r => setTimeout(r, 250))]);
    if (now !== me) return null;
    me.started = performance.now();
    if (!muted) me.loud();
    endAfter(me.seconds);
  } else {
    const voice = !muted && browserVoice();
    if (voice) {
      const u = me.speech = new SpeechSynthesisUtterance(text.replace(/\.\.\./g, ', '));
      Object.assign(u, { voice, lang: voice.lang, rate: 0.85, pitch: 1.05 });
      u.onend = u.onerror = () => { me.speech = null; finish(); };
      synth.cancel();
      synth.speak(u);
      endAfter(me.seconds * 2 + 4);     // some browsers forget to say when they are finished
    } else endAfter(me.seconds);
  }
  return me;
}

export function stop() {
  if (!now) return;
  const me = now;
  now = null;
  me.quiet?.();
  me.timers.forEach(clearTimeout);
}

export function setMuted(m) {
  muted = m;
  if (m) now?.quiet(); else now?.loud();
}

// The second at which `phrase` begins in the recorded clip, or null when that is not known.
// A new recording with another length is not measured yet (see tools/cut-voice.py).
const words = text => text.toLowerCase().replace(/-/g, ' ').replace(/[^a-z ]/g, '').split(' ').filter(Boolean);
export function measured({ clip, text }, phrase, seconds) {
  const t = TIMES[clip], i = text.toLowerCase().indexOf(phrase.toLowerCase());
  if (!t || i < 0 || Math.abs(t.seconds - seconds) > .2) return null;
  return t.at[words(text.slice(0, i)).length] ?? null;
}

// Share of the sentence (0-1) that is over when `phrase` begins.
export function whenSaid(text, phrase) {
  const i = text.toLowerCase().indexOf(phrase.toLowerCase());
  if (i < 0) throw new Error(`"${phrase}" is not in: ${text}`);
  return weight(text.slice(0, i)) / weight(text);
}
