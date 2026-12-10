/* =========================================================
   🚚 drive_cockpit.js — 목적지 설정 화면을 "트럭 운전석 + 내비게이션"으로
   - 화면 전체가 운전석(앞유리 · 대시보드 · 핸들)이고,
     대시보드에 붙은 내비게이션 단말기에서 목적지를 고릅니다.
   - 도시 선택·출발 규칙(drive.js)은 그대로 씁니다.
   ========================================================= */
Object.assign(DriveScene, {
  // 경로별 시간·비용 (drive.js 의 계산식과 같음)
  getRouteInfo(targetCity) {
    const parts = GameState.truck.parts;
    const engineBonusMins = (parts.engine - 1) * 6;
    const tireDiscount = 1 - (parts.tires - 1) * 0.12;
    return {
      localMins: Math.max(5, 10 - Math.floor(engineBonusMins / 3)),
      hwMins: Math.max(15, 35 - engineBonusMins),
      nrMins: Math.max(30, 65 - engineBonusMins),
      hwCost: Math.round(((targetCity.baseToll + targetCity.baseFuel) * tireDiscount) / 100) * 100,
      nrCost: Math.round((targetCity.baseFuel * 0.65 * tireDiscount) / 100) * 100
    };
  },

  getCitySpecialText(key) {
    if (key === 'rural' && CalendarManager.isMarketDay()) return '🎪 오늘 5일장! 손님 +60%';
    if (key === 'school' && !CalendarManager.isWeekend()) return '🎒 평일 등하교 특수 +35%';
    if (key === 'beach' && CalendarManager.isWeekend()) return '🏖️ 주말 관광객 +50%';
    if (key === 'downtown') return '💼 역세권 유동인구 보장';
    return '평소 같은 하루';
  },

  renderCockpit(stage) {
    UIHeader.show('🚘 운전석 내비게이션');
    const phaseBadge = document.getElementById('topPhaseText');
    if (phaseBadge) phaseBadge.style.display = 'none';

    const curKey = this.getCurrentCityKey();
    const cur = this.CITIES[curKey];
    const dest = this.CITIES[this.selectedCityKey];
    const same = cur.key === dest.key;
    const locked = !GameState.isCityUnlocked(dest.key);
    const p = GameState.prepared;
    const R = this.getRouteInfo(dest);
    const match = p.batterAmount > 0 && p.batterViscosity >= dest.prefViscosity[0] && p.batterViscosity <= dest.prefViscosity[1];

    const chips = Object.values(this.CITIES).map((c) => {
      const lk = !GameState.isCityUnlocked(c.key);
      return `<button class="nav-chip ${c.key === dest.key ? 'on' : ''} ${lk ? 'locked' : ''}" onclick="DriveScene.selectCity('${c.key}')">
        <span>${lk ? '🔒' : c.icon}</span>${c.name.split(' ')[0]}${c.key === curKey ? '<em>여기</em>' : ''}
      </button>`;
    }).join('');

    let routeHTML;
    if (locked) {
      routeHTML = `<div class="nav-locked">${this.getCityLockText(dest.key)}</div>`;
    } else if (same) {
      routeHTML = `<button class="nav-go green" onclick="DriveScene.departToStreet('local', ${R.localMins}, 0)">
        <b>🏘️ 동네에서 출발</b><span>⏰ ${R.localMins}분 · 🪙 무료</span></button>`;
    } else {
      routeHTML = `
        <button class="nav-go" onclick="DriveScene.departToStreet('highway', ${R.hwMins}, ${R.hwCost})">
          <b>🛣️ 고속도로</b><span>⏰ ${R.hwMins}분 · 🪙 ${R.hwCost.toLocaleString()}원</span></button>
        <button class="nav-go green" onclick="DriveScene.departToStreet('national', ${R.nrMins}, ${R.nrCost})">
          <b>🛤️ 국도 (통행료 없음)</b><span>⏰ ${R.nrMins}분 · 🪙 ${R.nrCost.toLocaleString()}원</span></button>`;
    }

    stage.innerHTML = `
      <div class="cab-layout">
        <canvas id="cockpitCanvas" class="cab-canvas" width="640" height="380"></canvas>

        <div class="nav-device" id="navDevice">
          <div class="nav-screen">
            <div class="nav-head">
              <span>🧭 내비게이션</span>
              <span class="nav-here">📍 ${cur.icon} ${cur.name}</span>
            </div>
            <div class="nav-body">
              <div class="nav-map-wrap"><canvas id="navMapCanvas" width="328" height="240"></canvas></div>
              <div class="nav-info">
                <div class="nav-dest">${locked ? '🔒' : dest.icon} ${dest.name}</div>
                <div class="nav-tag">${same ? '🏠 지금 있는 동네' : '🚚 다른 동네로 이동'}</div>
                <div class="nav-line hot">${this.getCitySpecialText(dest.key)}</div>
                <div class="nav-line">👥 손님 ×${this.getCityDemandMult(dest.key).toFixed(2)} · 💰 가격 ×${this.getCityPriceMult(dest.key).toFixed(2)}</div>
                <div class="nav-line">🫖 좋아하는 반죽 ${dest.prefLabel.replace(/^[^(]*/, '').trim() || dest.prefLabel}</div>
                <div class="nav-line ${p.batterAmount > 0 ? (match ? 'ok' : 'warn') : ''}">
                  내 반죽 ${p.batterAmount > 0 ? p.batterViscosity + '%' : '없음'} ${p.batterAmount > 0 ? (match ? '✨ 딱 맞아요' : '· 취향과 달라요') : ''}
                </div>
                <div class="nav-routes">${routeHTML}</div>
              </div>
            </div>
            <div class="nav-chips">${chips}</div>
          </div>
        </div>

        <button class="cab-back-btn" onclick="DriveScene.goBackToPrep()">◀ 주방으로</button>
      </div>
    `;

    this.bindCockpitCanvasClick();
    this.startCockpitAnimation();
  },

  // 앞유리 · 대시보드 · 핸들 · 내비 거치대 (화면 비율에 맞춰 그림)
  startCockpitAnimation() {
    const cvs = document.getElementById('cockpitCanvas');
    const nav = document.getElementById('navMapCanvas');
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    let tick = 0;
    const loop = () => {
      if (SceneManager.currentScene !== 'drive' || this.subPhase !== 'cockpit' || !cvs.isConnected) return;
      tick++;
      const H = 190;
      const aspect = (cvs.clientWidth || 960) / (cvs.clientHeight || 564);
      const W = Math.max(240, Math.min(520, Math.round(H * aspect)));
      if (!this._cabBuf || this._cabBuf.width !== W) this._cabBuf = Art.layer(W, H);
      if (cvs.width !== W * 3 || cvs.height !== H * 3) { cvs.width = W * 3; cvs.height = H * 3; }
      const b = this._cabBuf.getContext('2d');
      this.drawCab(b, W, H, tick);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this._cabBuf, 0, 0, cvs.width, cvs.height);
      if (nav && tick % 2 === 0) this.drawNavMap(nav, tick);
      this.animId = requestAnimationFrame(loop);
    };
    loop();
  },

  drawCab(g, W, H, tick) {
    const A = Art, O = this.O, p = this.timePalette();
    // --- 앞유리 너머 풍경 ---
    const horizon = 70;
    const n = p.sky.length - 1;
    for (let y = 0; y < horizon; y++) { const pos = (y / horizon) * n, i = Math.min(n - 1, Math.floor(pos)); A.R(g, 0, y, W, 1, pos - i > 0.5 ? p.sky[i + 1] : p.sky[i]); }
    if (p.moon < 0.5) Art.circle(g, Math.round(W * 0.78), 34, 9, p.sun); else { Art.circle(g, Math.round(W * 0.78), 26, 5, p.sun); Art.circle(g, Math.round(W * 0.78) + 2, 25, 4, p.sky[2]); }
    const r = Art.mk(3);
    const drift = (tick * 0.05) % W;
    for (let x = -20; x < W + 20;) { const w = 6 + (r() * 14 | 0), h = 6 + (r() * 18 | 0); const xx = Math.round((x - drift + W) % (W + 40)) - 20; A.R(g, xx, horizon - 4 - h, w, h, p.far); x += w; }
    A.R(g, 0, horizon - 4, W, 40, Art.mix(p.road, '#6a8a5a', 0.45));
    const cx = Math.round(W * 0.42);
    for (let y = horizon - 4; y < 110; y++) { const t = (y - horizon + 4) / 40, hw = Math.round(6 + t * W * 0.45); A.R(g, cx - hw, y, hw * 2, 1, p.road); }
    const dashOff = (tick * 0.7) % 10;
    for (let k = 0; k < 6; k++) { const y = horizon - 2 + ((k * 7 + dashOff) % 40), w = 1 + Math.round((y - horizon) / 9); A.R(g, cx - (w >> 1), y, Math.max(1, w), 2, p.lane); }
    // 길가 가로수 (지나감)
    for (let k = 0; k < 3; k++) {
      const t = ((tick * 0.006 + k / 3) % 1), y = horizon - 2 + t * t * 42, s = 1 + t * 4;
      const tx = Math.round(cx - (8 + t * W * 0.55)), ty = Math.round(y);
      A.R(g, tx, ty - Math.round(6 * s), Math.max(1, Math.round(s)), Math.round(6 * s), '#5a3a2a');
      Art.circle(g, tx, ty - Math.round(7 * s), Math.round(3 * s), Art.mix(p.mid, '#4a8a4a', 0.5));
    }

    // --- 차체 프레임 (앞유리 기둥 · 천장 · 백미러 · 방향제) ---
    const frame = '#3a2a3e', frameHi = '#52405a';
    A.R(g, 0, 0, W, 8, frame); A.R(g, 0, 8, W, 1, frameHi);
    for (let y = 0; y < 106; y++) {
      const lw = Math.max(0, Math.round(30 - y * 0.2));
      A.R(g, 0, y, lw, 1, frame); A.R(g, lw, y, 1, 1, frameHi);
      A.R(g, W - lw, y, lw, 1, frame); A.R(g, W - lw - 1, y, 1, 1, frameHi);
    }
    // 햇빛 가리개
    Sprites.box(g, 34, 6, Math.round(W * 0.28), 10, '#6a5060', { hi: '#8a6a7a', sh: '#4a3448' });
    // 백미러
    const mx0 = Math.round(W * 0.5) - 24;
    A.R(g, mx0 + 23, 8, 2, 6, O);
    Sprites.box(g, mx0, 13, 48, 12, '#4a4058', { hi: '#6a6078', sh: '#2a2436' }); A.R(g, mx0 + 4, 16, 40, 6, Art.mix(p.sky[5] || p.sky[0], '#ffffff', 0.25));
    // 흔들리는 붕어 방향제
    const sw = Math.round(Math.sin(tick * 0.05) * 3), fx = mx0 + 24;
    A.R(g, fx, 25, 1, 9, O);
    A.R(g, fx - 4 + sw, 34, 9, 6, O); A.R(g, fx - 3 + sw, 35, 7, 4, '#f2a93b'); A.R(g, fx + 4 + sw, 34, 3, 6, '#e07b28'); A.P(g, fx - 2 + sw, 36, O);

    // --- 대시보드 ---
    const dTop = 100;
    A.R(g, 0, dTop, W, H - dTop, '#5a3a52');
    A.R(g, 0, dTop, W, 3, '#7a5a70'); A.R(g, 0, dTop + 3, W, 1, O);
    for (let x = 2; x < W; x += 6) A.R(g, x, dTop + 7, 3, 1, '#6a4a62');
    A.alpha(g, 0.3, () => A.R(g, 0, H - 40, W, 40, '#1a0e1e'));
    // 송풍구
    [[Math.round(W * 0.27), dTop + 14], [W - 46, dTop + 14]].forEach(([vx, vy]) => {
      Sprites.box(g, vx, vy, 26, 12, '#2a2030', { hi: '#3a3040', sh: '#1a1420' });
      for (let k = 0; k < 4; k++) A.R(g, vx + 3, vy + 3 + k * 2, 20, 1, '#4a4050');
    });
    // 컵홀더 커피
    const cx2 = W - 40, cy2 = H - 30;
    A.R(g, cx2 - 1, cy2 - 1, 16, 4, O); A.R(g, cx2, cy2, 14, 2, '#2a2030');
    A.R(g, cx2 + 2, cy2 - 15, 10, 15, O); A.R(g, cx2 + 3, cy2 - 14, 8, 13, '#fbf1dc'); A.R(g, cx2 + 3, cy2 - 10, 8, 4, '#c8861a'); A.R(g, cx2 + 1, cy2 - 17, 12, 3, O); A.R(g, cx2 + 2, cy2 - 16, 10, 1, '#e2483a');
    if (tick % 40 < 30) { A.alpha(g, 0.6, () => { A.P(g, cx2 + 6, cy2 - 20 - (tick % 40) / 10, '#fff'); A.P(g, cx2 + 8, cy2 - 23 - (tick % 40) / 12, '#fff'); }); }

    // --- 계기판 (핸들 뒤) ---
    const hx = 48, hy = H - 22;
    Sprites.box(g, hx - 34, dTop + 8, 68, 30, '#1e1824', { hi: '#3a3040', sh: '#120e16' });
    [[hx - 16, dTop + 23], [hx + 16, dTop + 23]].forEach(([gx, gy], i) => {
      Art.circle(g, gx, gy, 11, O); Art.circle(g, gx, gy, 10, '#fbf1dc');
      for (let a = 3.4; a < 6.1; a += 0.45) A.P(g, Math.round(gx + Math.cos(a) * 8), Math.round(gy + Math.sin(a) * 8), O);
      const na = 3.6 + (Math.sin(tick * 0.03 + i) + 1) * (i ? 0.4 : 0.7);
      Art.line(g, gx, gy, Math.round(gx + Math.cos(na) * 7), Math.round(gy + Math.sin(na) * 7), '#e2483a');
    });
    // --- 핸들 ---
    const R0 = 36;
    for (let a = 0; a < 6.283; a += 0.015) { const px = Math.round(hx + Math.cos(a) * R0), py = Math.round(hy + Math.sin(a) * R0); A.R(g, px - 3, py - 3, 6, 6, O); }
    for (let a = 0; a < 6.283; a += 0.015) { const px = Math.round(hx + Math.cos(a) * R0), py = Math.round(hy + Math.sin(a) * R0); A.R(g, px - 2, py - 2, 4, 4, a > 3.6 && a < 5.2 ? '#8a6a5a' : '#6a4a3a'); }
    A.R(g, hx - R0 + 2, hy - 2, R0 * 2 - 4, 5, O); A.R(g, hx - R0 + 3, hy - 1, R0 * 2 - 6, 3, '#6a4a3a');
    Art.circle(g, hx, hy, 11, O); Art.circle(g, hx, hy, 10, '#5a3a2a'); Art.circle(g, hx, hy, 5, '#f2a93b'); A.P(g, hx - 2, hy - 1, '#ffd27a');

    // --- 내비 거치대: DOM 내비 단말기 위치에 맞춰 받침대 그리기 ---
    const navEl = document.getElementById('navDevice');
    const cvs = document.getElementById('cockpitCanvas');
    if (navEl && cvs) {
      const cr = cvs.getBoundingClientRect(), nr = navEl.getBoundingClientRect();
      if (cr.width > 0) {
        const k = W / cr.width;
        const nx = Math.round((nr.left - cr.left) * k), ny = Math.round((nr.top - cr.top) * k), nw = Math.round(nr.width * k), nh = Math.round(nr.height * k);
        // 받침 기둥 + 그림자
        A.alpha(g, 0.35, () => A.R(g, nx + 6, ny + nh, nw - 4, 4, '#0a0610'));
        A.R(g, nx + (nw >> 1) - 5, ny + nh - 2, 10, Math.max(0, H - (ny + nh) + 2), O);
        A.R(g, nx + (nw >> 1) - 4, ny + nh - 2, 8, Math.max(0, H - (ny + nh) + 2), '#3a3040');
        A.R(g, nx + (nw >> 1) - 12, H - 6, 24, 6, O); A.R(g, nx + (nw >> 1) - 11, H - 5, 22, 4, '#3a3040');
      }
    }
  },

  // 내비 화면 속 지도
  drawNavMap(cvs, tick) {
    const A = Art, O = this.O;
    const MW = 164, MH = 120;
    if (!this._navBuf) this._navBuf = Art.layer(MW, MH);
    const g = this._navBuf.getContext('2d');
    const curKey = this.getCurrentCityKey(), dest = this.CITIES[this.selectedCityKey], cur = this.CITIES[curKey];
    A.R(g, 0, 0, MW, MH, '#cfe6a8');
    const mr = Art.mk(8); for (let k = 0; k < 70; k++) A.R(g, mr() * MW | 0, mr() * MH | 0, 2, 1, '#bcd894');
    // 산 · 숲
    for (let k = 0; k < 6; k++) { const tx = 8 + (k * 17) % 90, ty = 92 + (k * 7) % 22; A.R(g, tx, ty, 5, 4, '#7aa85a'); A.P(g, tx + 2, ty - 1, '#7aa85a'); }
    // 바다
    A.R(g, 118, 0, 46, MH, '#7cc0e8'); for (let y = 0; y < MH; y += 2) A.R(g, 116 + Math.round(Math.sin(y * 0.3) * 2), y, 3, 2, '#f4e8c0');
    for (let k = 0; k < 8; k++) A.R(g, 126 + ((k * 7 + Math.floor(tick / 30)) % 30), 8 + k * 14, 4, 1, '#c8ecff');
    // 길
    const pairs = [['rural', 'school'], ['rural', 'downtown'], ['school', 'downtown'], ['school', 'beach'], ['downtown', 'beach']];
    const pin = (c) => [Math.round(c.mapX / 2) - 83 + 0, Math.round(c.mapY / 2) - 17];
    pairs.forEach(([k1, k2]) => { const [x1, y1] = pin(this.CITIES[k1]), [x2, y2] = pin(this.CITIES[k2]); Art.line(g, x1, y1 + 1, x2, y2 + 1, '#a8885a'); Art.line(g, x1, y1, x2, y2, '#f4e4b8'); Art.line(g, x1 + 1, y1, x2 + 1, y2, '#f4e4b8'); });
    if (cur.key !== dest.key) {
      const [x1, y1] = pin(cur), [x2, y2] = pin(dest), len = Math.hypot(x2 - x1, y2 - y1);
      for (let d = (tick * 0.4) % 6; d < len; d += 6) { const t = d / len; A.R(g, Math.round(x1 + (x2 - x1) * t) - 1, Math.round(y1 + (y2 - y1) * t) - 1, 3, 3, '#3a7ae8'); }
    }
    Object.values(this.CITIES).forEach((c) => {
      const [x, y] = pin(c), locked = !GameState.isCityUnlocked(c.key), isDest = c.key === dest.key, isHere = c.key === curKey;
      Art.circle(g, x, y, 9, O); Art.circle(g, x, y, 8, locked ? '#a8a0b0' : (isDest ? '#ffe2a0' : '#fbf1dc'));
      this.drawCityIcon(g, c.key, x, y, locked);
      if (isDest) { const bob = Math.round(Math.sin(tick * 0.12) * 1.5); A.R(g, x + 6, y - 18 + bob, 1, 10, O); A.R(g, x + 7, y - 18 + bob, 6, 4, '#e2483a'); }
      if (isHere) this.drawMiniTruck(g, x - 7, y - 18 + (Math.floor(tick / 20) % 2));
    });
    const ctx = cvs.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this._navBuf, 0, 0, cvs.width, cvs.height);
  },

  // 지도 핀 누르면 그 도시로
  bindCockpitCanvasClick() {
    const nav = document.getElementById('navMapCanvas');
    if (!nav) return;
    nav.onpointerdown = (e) => {
      const r = nav.getBoundingClientRect();
      const s = Math.min(r.width / 164, r.height / 120);
      const ox = (r.width - 164 * s) / 2, oy = (r.height - 120 * s) / 2;
      const mx = (e.clientX - r.left - ox) / s, my = (e.clientY - r.top - oy) / s;
      let best = null, bd = 99;
      Object.values(this.CITIES).forEach((c) => { const d = Math.hypot(mx - (Math.round(c.mapX / 2) - 83), my - (Math.round(c.mapY / 2) - 17)); if (d < bd) { bd = d; best = c; } });
      if (best && bd < 18) this.selectCity(best.key);
    };
  }
});
