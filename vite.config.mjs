import { createHash } from 'node:crypto';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'offline-game',
    apply: 'build',
    generateBundle(_options, bundle) {
      const files = Object.values(bundle);
      const hash = createHash('sha256');
      for (const file of files) hash.update(file.type === 'asset' ? file.source : file.code);
      this.emitFile({
        type: 'asset',
        fileName: 'offline.js',
        source: `
const prefix = 'drop-the-gloves:' + self.registration.scope + ':';
const cacheName = prefix + '${hash.digest('hex').slice(0, 16)}';
const entry = new URL('index.html', self.registration.scope).href;
const urls = ${JSON.stringify(files.map(file => file.fileName))}.map(file => new URL(file, self.registration.scope).href);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([entry, ...urls])));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = event.request.url;
  if (event.request.mode === 'navigate' && (url === entry || url === self.registration.scope)) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match(entry)).then(response => response || fetch(event.request)));
  } else if (urls.includes(url)) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match(url)).then(response => response || fetch(event.request)));
  }
});
`,
      });
    },
  }],
});
