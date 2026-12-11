/* =========================================================
   js/mobile.js — 휴대폰 대응
   1) 세로로 들면 "가로로 돌려 주세요" 안내
   2) 첫 터치 때 전체 화면 + 가로 고정 (안드로이드 크롬 등 지원 기기)
   3) 길게 누르기 메뉴 · 두 번 탭 확대 · 당겨서 새로고침 막기
   4) 오프라인 캐시(sw.js) 등록 → 홈 화면에 추가하면 앱처럼 실행
   ========================================================= */
(() => {
  const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  const isStandalone = () => window.matchMedia('(display-mode: fullscreen)').matches || window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

  // ===== 1) 가로 화면 안내 =====
  const overlay = document.createElement('div');
  overlay.id = 'rotateOverlay';
  overlay.innerHTML = `
    <div class="rotate-card">
      <div class="rotate-phone"><span></span></div>
      <div class="rotate-title">휴대폰을 가로로 돌려 주세요</div>
      <div class="rotate-sub">「오늘도 추억을 굽습니다」는 가로 화면 전용이에요 🐟</div>
    </div>`;
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(overlay));
  const checkOrientation = () => {
    const portrait = window.innerHeight > window.innerWidth;
    overlay.classList.toggle('show', isTouch && portrait);
  };
  window.addEventListener('resize', checkOrientation);
  window.addEventListener('orientationchange', () => setTimeout(checkOrientation, 200));
  document.addEventListener('DOMContentLoaded', checkOrientation);

  // ===== 2) 첫 터치 → 전체 화면 + 가로 고정 =====
  let triedFullscreen = false;
  const goFullscreen = () => {
    if (triedFullscreen || !isTouch || isStandalone()) return;
    triedFullscreen = true;
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return;
    try {
      const p = req.call(el, { navigationUI: 'hide' });
      if (p && p.then) p.then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }).catch(() => {});
    } catch (e) { /* 지원하지 않는 기기(아이폰 사파리 등)는 그냥 넘어감 */ }
  };
  window.addEventListener('pointerdown', goFullscreen, { once: false, passive: true });
  // 전체 화면 들어가고 나올 때 게임 크기 다시 맞추기
  document.addEventListener('fullscreenchange', () => setTimeout(() => { if (typeof fitGameToScreen === 'function') fitGameToScreen(); }, 120));

  // ===== 3) 모바일 오작동 막기 =====
  document.addEventListener('contextmenu', (e) => { if (!e.target.closest('input, textarea')) e.preventDefault(); });
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());   // 아이폰 핀치 확대

  // ===== 4) 오프라인 캐시 등록 (http/https 주소에서만) =====
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
})();
