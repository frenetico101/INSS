const CACHE_NAME = 'inss-tss-v1-1170-20260910';
const APP_SHELL = ['/', '/index.html', '/manifest.json', '/icon.svg', '/pesquisa.html'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => undefined));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(Promise.all([
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith("inss-tss-") && key !== CACHE_NAME).map((key) => caches.delete(key)))),
    self.clients.claim(),
  ]));
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

const fastNavigation = async (request) => {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match('/index.html');
  const network = fetch(request).then((response) => {
    if (response.ok) cache.put('/index.html', response.clone()).catch(() => undefined);
    return response;
  }).catch(() => cached || Response.error());
  return cached || network;
};

const cacheFirstAsset = async (request) => {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone()).catch(() => undefined);
    }
    return response;
  } catch {
    return Response.error();
  }
};

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // APIs nunca entram no Cache Storage; autenticação, IA e dados de usuário
  // precisam sempre chegar ao backend, sem reaproveitar respostas antigas.
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }));
    return;
  }

  if (event.request.mode === 'navigate') {
    event.respondWith(url.pathname === '/' || url.pathname === '/index.html'
      ? fastNavigation(event.request)
      : cacheFirstAsset(event.request));
    return;
  }

  if (url.pathname.startsWith('/assets/') || /\.(?:js|css|png|jpg|jpeg|svg|webp|woff2?)$/i.test(url.pathname)) {
    // Os nomes gerados pelo Vite contêm hash; depois da primeira visita, não há
    // motivo para abrir uma requisição de rede paralela para cada arquivo.
    event.respondWith(cacheFirstAsset(event.request));
  }
});
