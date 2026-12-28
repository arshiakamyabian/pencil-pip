// Keeps a copy of the app, so it also works without internet.
// Online, the newest file always wins. Offline (or very slow), the saved copy is used.
const CACHE = 'pencil-pip';
const SHELL = ['./', 'index.html', 'style.css', 'manifest.webmanifest',
  'js/main.js', 'js/player.js', 'js/stage.js', 'js/actions.js', 'js/notes.js', 'js/pencils.js',
  'js/coloring.js', 'js/voice.js', 'js/voice-times.js', 'js/home.js', 'js/home-words.js', 'js/progress.js', 'js/lessons/shapes.js',
  'assets/pictures/cat.svg', 'assets/pictures/penguin.svg', 'assets/pictures/puppy.svg',
  'js/geometry.js', 'js/desk.js', 'js/hands.js', 'js/lessons/index.js',
  'assets/desk.webp', 'assets/grain.webp', 'assets/fonts/fredoka.woff2', 'assets/icons/icon-192.png'];

// Take over at once, then the page asks for everything to be saved.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// two at a time, so a lesson that is being opened comes first; a voice clip that does not exist yet is skipped
self.addEventListener('message', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  const rest = [...SHELL, ...e.data];
  const next = async () => {
    for (let u; (u = rest.shift());) {
      const r = await fetch(u, { cache: 'no-cache', priority: 'low' }).catch(() => null);
      if (r?.status === 200) await cache.put(u, r);
    }
  };
  await Promise.all([next(), next()]);
})()));
const isClip = url => /\/assets\/voice\//.test(url);
const none = () => new Response(null, { status: 204 });

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(request, { ignoreSearch: true });
    const fresh = fetch(request, { cache: 'no-cache' }).then(r => {
      if (r.status === 200) e.waitUntil(cache.put(request, r.clone()));
      return r.status === 404 && isClip(request.url) ? none() : r;
    });
    if (!saved) return isClip(request.url) ? fresh.catch(none) : fresh;
    const slow = new Promise(r => setTimeout(r, 2500, saved));
    return Promise.race([fresh.catch(() => saved), slow]);
  })());
});
