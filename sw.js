/* =========================================================
   sw.js — 오프라인 캐시 (한 번 열면 인터넷 없이도 실행)
   - 게임 파일을 고치면 CACHE 이름의 숫자를 올려야 폰에도 새 버전이 받아집니다
   ========================================================= */
const CACHE = 'bungeo-tycoon-v31';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/style.css',
  './js/pixel_kit.js', './js/ui_skin.js', './js/pixel_icons.js', './js/art.js', './js/sprites.js', './js/state.js',
  './js/sound.js', './js/intro.js', './js/mart.js',
  './js/info_board.js', './js/prep.js', './js/prep_art.js', './js/drive.js', './js/drive_art.js', './js/drive_cockpit.js', './js/cab_art.js',
  './js/shop.js', './js/shop_art.js', './js/fish_sprite.js', './js/cook_art.js', './js/night.js', './js/night_ui.js', './js/night_art.js', './js/opening.js', './js/cat_pixel.js', './js/minigame.js', './js/story_scenes.js', './js/memory_scenes.js', './js/story.js', './img/cats/cat_cheese.png', './img/cats/cat_tuxedo.png', './img/cats/cat_calico.png', './js/mobile.js',
  './icons/icon-192.png', './icons/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// 게임 파일: 인터넷이 되면 최신 파일, 안 되면 저장해 둔 파일 / 글꼴(외부): 한 번 받으면 저장해 두고 사용
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // no-cache: 휴대폰에 남은 옛 파일과 새 파일이 섞이지 않게, 바뀌었는지 늘 물어봄
    e.respondWith(fetch(req.url, { cache: 'no-cache' }).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; }).catch(() => caches.match(req).then((r) => r || caches.match('./index.html'))));
  } else if (url.hostname.includes('jsdelivr')) {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })));
  }
});
