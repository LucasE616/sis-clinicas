/* Service worker do esboço do sis_Clinicas.
   - Arquivos do app: rede primeiro (as atualizações chegam na hora) e cópia em cache para funcionar sem internet.
   - Fontes do Google: cache primeiro.
   - O esboço guarda os dados no próprio navegador, então funciona inteiro sem internet;
     só o envio pelo WhatsApp precisa de conexão.
   Ao mudar a lista de arquivos ou a estratégia, aumente VERSAO. */
const VERSAO = '2026-12-05.1';
const CACHE_APP = 'sis-clinicas-app-' + VERSAO;
const CACHE_FONTES = 'sis-clinicas-fontes-v1';
const ARQUIVOS = [
  './',
  './index.html',
  './css/estilo.css',
  './js/app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_APP).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(chaves => Promise.all(chaves.filter(k => k.startsWith('sis-clinicas-app-') && k !== CACHE_APP).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.open(CACHE_FONTES).then(c => c.match(req).then(r => r || fetch(req).then(resp => { c.put(req, resp.clone()); return resp; })))
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  e.respondWith(
    fetch(req)
      .then(resp => {
        if (resp.ok) {
          const copia = resp.clone();
          caches.open(CACHE_APP).then(c => c.put(req.mode === 'navigate' ? './index.html' : req, copia));
        }
        return resp;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true })
          .then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined))
          .then(r => r || new Response('Sem conexão.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }))
      )
  );
});
