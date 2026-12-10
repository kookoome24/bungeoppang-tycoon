/* =========================================================
   js/night_art.js — 정산 영수증 · 심야 차고 그림 (로파이 도트)
   - night.js의 정산·튜닝·간판 규칙은 그대로, 배경과 트럭 그림만 담당
   ========================================================= */
(() => {
  const O = '#3b2416';

  // ===== 차고 안 배경 (공구 벽 · 전구 · 콘크리트 바닥) =====
  function drawGarageRoom(g, W, H, floorY) {
    const A = Art;
    // 골함석 벽
    A.R(g, 0, 0, W, floorY, '#3a2f52');
    for (let x = 0; x < W; x += 6) { A.R(g, x, 0, 2, floorY, '#45395e'); A.R(g, x + 4, 0, 1, floorY, '#30284a'); }
    // 구멍 뚫린 공구판 + 공구 실루엣
    const px = Math.round(W * 0.32), pw = Math.round(W * 0.36), py = Math.round(floorY * 0.18), ph = Math.round(floorY * 0.42);
    Sprites.box(g, px, py, pw, ph, '#c8a878', { hi: '#e0c498', sh: '#a88858' });
    for (let y = py + 5; y < py + ph - 3; y += 6) for (let x = px + 5; x < px + pw - 3; x += 6) A.P(g, x, y, '#8a6a48');
    const tool = (x, y, kind) => {
      if (kind === 'wrench') { A.R(g, x, y, 3, 18, O); A.R(g, x + 1, y + 1, 1, 16, '#c8ccd8'); Art.circle(g, x + 1, y, 4, O); Art.circle(g, x + 1, y, 3, '#c8ccd8'); A.R(g, x, y - 2, 3, 3, '#c8a878'); }
      if (kind === 'hammer') { A.R(g, x, y + 4, 3, 16, O); A.R(g, x + 1, y + 5, 1, 14, '#d49a62'); A.R(g, x - 4, y, 11, 6, O); A.R(g, x - 3, y + 1, 9, 4, '#8a8aa6'); }
      if (kind === 'saw') { A.R(g, x, y, 6, 8, O); A.R(g, x + 1, y + 1, 4, 6, '#e2483a'); A.R(g, x + 6, y + 1, 14, 6, O); A.R(g, x + 6, y + 2, 13, 4, '#c8ccd8'); for (let k = 0; k < 6; k++) A.P(g, x + 7 + k * 2, y + 6, O); }
      if (kind === 'screw') { A.R(g, x, y, 4, 8, O); A.R(g, x + 1, y + 1, 2, 6, '#f2c860'); A.R(g, x + 1, y + 8, 2, 8, '#c8ccd8'); }
    };
    tool(px + pw * 0.14, py + 10, 'wrench'); tool(px + pw * 0.32, py + 8, 'hammer'); tool(px + pw * 0.5, py + 12, 'saw'); tool(px + pw * 0.84, py + 10, 'screw');
    // 왼쪽: 타이어 더미 · 오른쪽: 빨간 공구함 · 페인트 통 선반
    for (let k = 0; k < 3; k++) { const ty = floorY - 12 - k * 11; A.R(g, 10, ty, 40, 12, O); A.R(g, 11, ty + 1, 38, 10, '#2a2436'); A.R(g, 22, ty + 3, 16, 6, '#4a4458'); }
    Sprites.box(g, W - 64, floorY - 34, 52, 34, '#c8402a', { hi: '#e8684a', sh: '#8a2a1a' });
    for (let k = 0; k < 3; k++) { A.R(g, W - 60, floorY - 28 + k * 10, 44, 1, '#8a2a1a'); A.R(g, W - 42, floorY - 26 + k * 10, 8, 2, '#f2c860'); }
    A.R(g, W - 72, Math.round(floorY * 0.3), 64, 4, O); A.R(g, W - 71, Math.round(floorY * 0.3) + 1, 62, 2, '#b47a46');
    [['#5aa0e8', 0], ['#e2483a', 18], ['#f2c860', 36]].forEach(([col, dx]) => { Sprites.box(g, W - 68 + dx, Math.round(floorY * 0.3) - 14, 14, 14, col); A.R(g, W - 66 + dx, Math.round(floorY * 0.3) - 16, 10, 2, O); });
    // 전구
    A.R(g, Math.round(W / 2), 0, 1, 14, O);
    A.alpha(g, 0.16, () => Art.circle(g, Math.round(W / 2), 20, 70, '#ffd890'));
    A.alpha(g, 0.14, () => Art.circle(g, Math.round(W / 2), 20, 34, '#fff0c8'));
    Art.circle(g, Math.round(W / 2), 19, 5, O); Art.circle(g, Math.round(W / 2), 19, 4, '#fff3cf');
    // 콘크리트 바닥 · 얼룩 · 노란 주차선
    A.R(g, 0, floorY, W, H - floorY, '#4a4560'); A.R(g, 0, floorY, W, 2, '#2a2436');
    const r = Art.mk(4); for (let k = 0; k < 40; k++) A.R(g, r() * W | 0, floorY + 3 + (r() * (H - floorY - 4) | 0), 2 + (r() * 4 | 0), 1, '#565070');
    for (let k = 0; k < 4; k++) A.alpha(g, 0.25, () => Art.circle(g, (r() * W) | 0, floorY + 6 + (r() * (H - floorY - 8) | 0), 4 + (r() * 5 | 0), '#2a2436'));
    A.R(g, Math.round(W * 0.2), H - 4, Math.round(W * 0.6), 2, '#f2c860');
    A.alpha(g, 0.12, () => A.R(g, 0, 0, W, H, '#ff9a50'));
  }

  // ===== 트럭 도트 (차고에서 보이는 내 트럭) =====
  function drawMyTruck(g, x, gy) {
    Art.drawTruck(g, x, gy, Art.PALETTES.day, { body: GameState.truck.bodyColor || '#f4ebd0', stripe: GameState.truck.stripeColor || '#0B4094', sign: SignboardManager.offCanvas });
  }

  // 차고 미리보기 캔버스 (320×150 → 213×100 도트를 1.5배)
  NightScene.drawTruckPreviewCanvas = function () {
    const cvs = document.getElementById('garageTruckPreviewCanvas');
    if (!cvs) return;
    // 큰 트럭은 지붕 간판까지 잘리지 않게 세로 여유를 둠 (캔버스 비율 320:150 유지)
    const W = 241, H = 113, buf = Art.layer(W, H), g = buf.getContext('2d');
    drawGarageRoom(g, W, H, 88);
    drawMyTruck(g, Math.round((W - Art.truckWidth(GameState.truck.tier)) / 2) - 6, 109);
    // (차량 이름은 캔버스 아래 카드에 이미 나오므로 그림 위에는 쓰지 않음 → 큰 트럭 간판을 가리지 않게)
    const ctx = cvs.getContext('2d');
    ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, cvs.width, cvs.height);
    ctx.drawImage(buf, 0, 0, cvs.width, cvs.height);
  };

  // 차고 화면 전체 배경 (한 번 그린 그림을 CSS 배경으로)
  let garageBgUrl = null;
  const goToGarage0 = NightScene.goToGarage;
  NightScene.goToGarage = function () {
    goToGarage0.call(this);
    if (!garageBgUrl) { const c = Art.layer(480, 270); drawGarageRoom(c.getContext('2d'), 480, 270, 200); garageBgUrl = c.toDataURL(); }
    const el = document.querySelector('.garage-2-1-layout');
    if (el) { el.style.backgroundImage = `url(${garageBgUrl})`; el.style.backgroundSize = 'cover'; el.style.backgroundPosition = 'center bottom'; }
  };

  // ===== 정산 영수증: 장사를 마친 밤거리 배경 =====
  const renderReceipt0 = NightScene.renderReceipt;
  NightScene.renderReceipt = function (stage) {
    renderReceipt0.call(this, stage);
    const wrap = stage.querySelector('.night-receipt-wrap');
    if (!wrap) return;
    const cvs = document.createElement('canvas'); cvs.className = 'scene-canvas';
    wrap.insertBefore(cvs, wrap.firstChild);
    IntroScene.prepareStreet('night');
    IntroScene.mountStreet(wrap);
  };

  // ===== 업그레이드 축하 팝업의 트럭도 도트로 =====
  const celeb0 = ModalManager.showUpgradeCelebration;
  ModalManager.showUpgradeCelebration = function (title, truckTier, benefitLines, onOk) {
    celeb0.call(this, title, truckTier, benefitLines, onOk);
    const cvs = document.getElementById('upgPopupTruckCanvas');
    if (!cvs) return;
    const W = 220, H = 106, buf = Art.layer(W, H), g = buf.getContext('2d');
    drawGarageRoom(g, W, H, 80);
    drawMyTruck(g, Math.round((W - Art.truckWidth(GameState.truck.tier)) / 2) - 6, 104);
    const r = Art.mk(Date.now() & 0xffff);
    for (let k = 0; k < 40; k++) Art.R(g, r() * W | 0, r() * 60 | 0, 2, 2, ['#ffd27a', '#ff8ab0', '#80ed99', '#7ee7ff'][k % 4]);
    const ctx = cvs.getContext('2d');
    ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, cvs.width, cvs.height);
    ctx.drawImage(buf, 0, 0, cvs.width, cvs.height);
  };
})();
