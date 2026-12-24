/* =========================================================
   js/mobile.js — 휴대폰 대응
   1) 터치할 때마다 화면이 꽉 차 있는지 확인하고, 배터리 줄·홈 버튼·주소창이 자리를 차지할 때만 전체 화면을 요청함
      (요청하면 크롬이 '전체 화면을 종료하려면…' 안내를 꼭 띄움. 앱은 처음부터 전체 화면이라 요청할 필요가 없음)
   2) 가로 고정이 안 되는 기기에서는 게임판을 돌려서 보여 주고(index.html) 터치 위치도 함께 바꿈
   3) 길게 누르기 메뉴 · 두 번 탭 확대 · 당겨서 새로고침 막기
   4) 오프라인 캐시(sw.js) 등록 → 홈 화면에 추가하면 앱처럼 실행
   ========================================================= */
(() => {
  const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

  // ===== 2) 화면을 돌려서 보여 줄 때: 터치 위치와 물건 위치도 가로 기준으로 바꿔 줌 =====
  // (조이스틱·재료 끌기·철판·지도가 저마다 계산하지 않아도 모두 맞음)
  const isTurned = () => !!(typeof GameState !== 'undefined' && GameState.viewportTurned);
  const px = Object.getOwnPropertyDescriptor(MouseEvent.prototype, 'clientX');
  const py = Object.getOwnPropertyDescriptor(MouseEvent.prototype, 'clientY');
  const rectOf = Element.prototype.getBoundingClientRect;
  Object.defineProperty(MouseEvent.prototype, 'clientX', { ...px, get() { return isTurned() ? py.get.call(this) : px.get.call(this); } });
  Object.defineProperty(MouseEvent.prototype, 'clientY', { ...py, get() { return isTurned() ? window.innerWidth - px.get.call(this) : py.get.call(this); } });
  Element.prototype.getBoundingClientRect = function () {
    const r = rectOf.call(this);
    return isTurned() ? new DOMRect(r.top, window.innerWidth - r.right, r.height, r.width) : r;
  };

  // ===== 1) 전체 화면 + 가로 고정 =====
  const el = document.documentElement;
  const request = el.requestFullscreen || el.webkitRequestFullscreen;
  const isFull = () => Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  const refit = () => { if (typeof fitGameToScreen === 'function') fitGameToScreen(); };

  // 배터리 줄이나 홈 버튼이 자리를 차지하고 있나?
  // 짧은 쪽이 모자라면 줄이 있는 것. 긴 쪽은 카메라 구멍만큼(50쯤) 비어 있을 수 있어서 넉넉히 봄
  const barsShown = () => {
    const short = Math.min(screen.width, screen.height) - Math.min(window.innerWidth, window.innerHeight);
    const long = Math.max(screen.width, screen.height) - Math.max(window.innerWidth, window.innerHeight);
    return short > 12 || long > 64;
  };

  // 'landscape-primary': 휴대폰을 어느 쪽으로 돌려도 화면이 따라 돌지 않음
  const lockLandscape = async () => {
    const o = screen.orientation;
    if (!o || !o.lock) return;
    try { await o.lock('landscape-primary'); } catch (e) { try { await o.lock('landscape'); } catch (e2) { /* 지원하지 않는 기기 */ } }
  };
  let busy = false;
  const goFullscreen = async (e) => {
    if (busy || !isTouch || isFull() || document.getElementById('namePop')) return;
    if (e.pointerType === 'mouse') return;
    if (!barsShown()) { lockLandscape(); return; }
    busy = true;
    try { if (request) await request.call(el, { navigationUI: 'hide' }); } catch (err) { /* 지원하지 않는 기기(아이폰 등)는 그냥 진행 */ }
    await lockLandscape();
    busy = false;
    setTimeout(refit, 120);
  };
  // 손가락 터치는 '누를 때'가 아니라 '뗄 때'만 전체 화면 요청이 허락됨
  window.addEventListener('pointerup', goFullscreen, { capture: true, passive: true });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach((n) => document.addEventListener(n, () => setTimeout(refit, 120)));
  lockLandscape();   // 이미 전체 화면으로 열린 앱이면 터치 전에도 가로로 고정됨

  // ===== 3) 모바일 오작동 막기 =====
  document.addEventListener('contextmenu', (e) => { if (!e.target.closest('input, textarea')) e.preventDefault(); });
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());   // 아이폰 핀치 확대

  // ===== 4) 오프라인 캐시 등록 (http/https 주소에서만) =====
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    // 새 버전이 받아지면 첫 화면을 만지기 전에만 한 번 새로 열어서, 껐다 켜지 않아도 바로 새 버전이 나오게 함
    let touched = false;
    window.addEventListener('pointerdown', () => { touched = true; }, { capture: true, once: true });
    if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { if (!touched) { touched = true; location.reload(); } });
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
})();
