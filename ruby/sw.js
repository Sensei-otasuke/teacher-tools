// Sensei Box「一括ルビ振りメーカー」用 Service Worker
// CDNから取得するプログラム部品（形態素解析エンジン・PDF/Word/OCRライブラリ・フォント）を
// 端末内にキャッシュし、2回目以降の読み込みを高速化するためのもの。
// 入力された文章やファイルは一切扱わない（キャッシュ対象はプログラム部品のURLだけ）。

const CACHE_NAME = 'senseibox-ruby-assets-v1';

// キャッシュ対象のホスト（プログラム部品の配布元のみ）
const CACHE_HOSTS = [
  'cdn.jsdelivr.net',
  'cdnjs.cloudflare.com',
  'unpkg.com',
  'cdn.tailwindcss.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com'
];

self.addEventListener('install', (event) => {
  // 新しいバージョンは待機せず即時に有効化する
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(k => k.startsWith('senseibox-ruby-assets-') && k !== CACHE_NAME)
          .map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }
  if (!CACHE_HOSTS.includes(url.hostname)) return;

  // キャッシュ優先：あれば即返し、なければネットワークから取得してキャッシュに保存する
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(req);
      if (cached) return cached;
      const response = await fetch(req);
      if (response && (response.status === 200 || response.type === 'opaque')) {
        try {
          await cache.put(req, response.clone());
        } catch (e) {
          // キャッシュ保存に失敗しても取得結果はそのまま返す
        }
      }
      return response;
    })
  );
});
