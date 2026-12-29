// Guarda la app en el celular para que abra sin internet.
const CAJA = 'finca-v5';
const APP = ['./', 'config.js', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CAJA).then(c => c.addAll(APP.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('finca-') && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Primero la red, para recibir cambios. Si no contesta en 4 segundos, lo guardado.
async function deRed(req, clave) {
  const c = await caches.open(CAJA), guardado = await c.match(clave);
  const red = fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(clave, r.clone()); return r; });
  if (!guardado) return red;
  return Promise.race([red.then(r => r.ok ? r : guardado).catch(() => guardado), new Promise(s => setTimeout(() => s(guardado), 4000))]);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return; // los datos van directo a la hoja
  if (u.origin === location.origin) {
    if (e.request.mode === 'navigate') e.respondWith(deRed(e.request, './'));
    else e.respondWith(deRed(e.request, u.pathname));
  } else if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(CAJA).then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
  }
});
