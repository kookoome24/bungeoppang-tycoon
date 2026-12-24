/* =========================================================
   js/drive_art.js — 운전석 · 거리 주행 화면 그림 (로파이 도트)
   - drive.js의 이동·선점·주차 규칙은 그대로, "그리기"만 담당
   - 운전석: 640×380 캔버스를 320×190 도트로 그려 2배 확대
   - 거리: 960×540 캔버스를 480×270 도트로 그려 2배 확대 (세계 좌표 ÷ 2)
   ========================================================= */
Object.assign(DriveScene, {
  O: '#3b2416',

  // 지금 게임 시각의 하늘 팔레트 (15분 단위로만 바꿔서 다시 그리기 줄임)
  timePalette() {
    const bucket = Math.floor(GameState.timeMinutes / 15);
    if (this._palBucket !== bucket) { this._palBucket = bucket; this._pal = Art.paletteForTime(GameState.timeMinutes); this._palVer = (this._palVer || 0) + 1; }
    return this._pal;
  },

  // 크림색 종이 카드
  dCard(g, x, y, w, h, accent = '#e8b46a') {
    const A = Art, O = this.O;
    A.R(g, x + 1, y - 1, w - 2, h + 2, O); A.R(g, x - 1, y + 1, w + 2, h - 2, O);
    A.R(g, x, y, w, h, '#fbf1dc'); A.R(g, x, y, w, 1, '#ffffff'); A.R(g, x + 2, y + 2, w - 4, 1, accent);
  },

  /* ===================== 운전석 ===================== */
  startCockpitAnimation() {
    const cvs = document.getElementById('cockpitCanvas');
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    const buf = Art.layer(320, 190), b = buf.getContext('2d');
    let tick = 0;
    const loop = () => {
      if (SceneManager.currentScene !== 'drive' || this.subPhase !== 'cockpit' || !cvs.isConnected) return;
      tick++;
      this.drawCockpit(b, tick);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      ctx.drawImage(buf, 0, 0, 640, 380);
      this.animId = requestAnimationFrame(loop);
    };
    loop();
  },

  drawCockpit(g, tick) {
    const A = Art, O = this.O, p = this.timePalette();
    const curKey = this.getCurrentCityKey(), dest = this.CITIES[this.selectedCityKey], cur = this.CITIES[curKey];

    // --- 앞유리 너머 풍경 (하늘 · 먼 도시 · 쭉 뻗은 도로) ---
    const n = p.sky.length - 1;
    for (let y = 0; y < 80; y++) { const pos = (y / 80) * n, i = Math.min(n - 1, Math.floor(pos)); A.R(g, 0, y, 320, 1, pos - i > 0.5 ? p.sky[i + 1] : p.sky[i]); }
    if (p.moon < 0.5) Art.circle(g, 250, 40, 8, p.sun); else { Art.circle(g, 250, 30, 5, p.sun); Art.circle(g, 252, 29, 4, p.sky[2]); }
    const r = Art.mk(3); for (let x = 0; x < 320;) { const w = 6 + (r() * 12 | 0), h = 6 + (r() * 16 | 0); A.R(g, x, 66 - h, w, h, p.far); x += w; }
    A.R(g, 0, 66, 320, 30, Art.mix(p.road, '#6a8a5a', 0.4));
    for (let y = 66; y < 96; y++) { const t = (y - 66) / 30, hw = Math.round(8 + t * 120); A.R(g, 160 - hw, y, hw * 2, 1, p.road); }
    const dashOff = (tick * 0.6) % 8;
    for (let k = 0; k < 6; k++) { const y = 68 + ((k * 6 + dashOff * 0.8) % 28), w = 1 + Math.round((y - 66) / 10); A.R(g, 160 - (w >> 1), y, w, 2, p.lane); }
    // 앞유리 기둥 · 백미러 · 붕어 방향제
    for (let y = 0; y < 100; y++) { A.R(g, 0, y, Math.max(0, 26 - y * 0.18), 1, '#2a1f3d'); A.R(g, 320 - Math.max(0, 26 - y * 0.18), y, 40, 1, '#2a1f3d'); }
    A.R(g, 0, 0, 320, 6, '#2a1f3d');
    Sprites.box(g, 136, 4, 48, 12, '#4a4058', { hi: '#6a6078', sh: '#2a2436' }); A.R(g, 140, 7, 40, 6, Art.mix(p.sky[6], '#ffffff', 0.2));
    const sw = Math.round(Math.sin(tick * 0.05) * 3);
    A.R(g, 160, 16, 1, 8, this.O); A.R(g, 156 + sw, 24, 9, 5, '#f2a93b'); A.R(g, 165 + sw, 23, 3, 7, '#e07b28'); A.P(g, 158 + sw, 25, this.O);

    // --- 대시보드 ---
    A.R(g, 0, 92, 320, 98, '#4a3048'); A.R(g, 0, 92, 320, 2, '#6a4a62'); A.R(g, 0, 94, 320, 1, this.O);
    for (let x = 4; x < 320; x += 6) A.R(g, x, 98, 3, 1, '#5a3a58');
    A.alpha(g, 0.25, () => A.R(g, 0, 150, 320, 40, '#1a0e1e'));

    // --- GPS 태블릿 (종이 지도) ---
    const mx = 83, my = 17, mw = 164, mh = 120;
    Sprites.box(g, mx - 6, my - 10, mw + 12, mh + 16, '#2a2436', { hi: '#4a445a', sh: '#1a1626' });
    g.font = '8px DungGeunMo'; g.fillStyle = '#9fe8ff'; g.fillText(`GPS · 목적지 ${dest.name.slice(0, 7)}`, mx, my - 2);
    A.R(g, mx, my, mw, mh, '#d8e8b0');
    // 땅 질감 · 바다 · 강
    const mr = Art.mk(8); for (let k = 0; k < 60; k++) A.R(g, mx + (mr() * mw | 0), my + (mr() * mh | 0), 2, 1, '#c8dca0');
    A.R(g, mx + 118, my, 46, mh, '#7cc0e8'); for (let y = 0; y < mh; y += 2) A.R(g, mx + 116 + Math.round(Math.sin(y * 0.3) * 2), my + y, 3, 2, '#f4e8c0');
    for (let k = 0; k < 8; k++) A.R(g, mx + 126 + (k * 7) % 30, my + 8 + k * 14, 4, 1, '#c8ecff');
    // 길 (도시 연결)
    const pairs = [['rural', 'school'], ['rural', 'downtown'], ['school', 'downtown'], ['school', 'beach'], ['downtown', 'beach']];
    const pin = (c) => [Math.round(c.mapX / 2), Math.round(c.mapY / 2)];
    pairs.forEach(([k1, k2]) => { const [x1, y1] = pin(this.CITIES[k1]), [x2, y2] = pin(this.CITIES[k2]); Art.line(g, x1, y1 + 1, x2, y2 + 1, '#a8885a'); Art.line(g, x1, y1, x2, y2, '#e8d4a0'); Art.line(g, x1 + 1, y1, x2 + 1, y2, '#e8d4a0'); });
    // 움직이는 점선 경로
    if (cur.key !== dest.key) {
      const [x1, y1] = pin(cur), [x2, y2] = pin(dest), len = Math.hypot(x2 - x1, y2 - y1);
      for (let d = (tick * 0.4) % 6; d < len; d += 6) { const t = d / len; A.R(g, Math.round(x1 + (x2 - x1) * t), Math.round(y1 + (y2 - y1) * t) - 1, 3, 3, '#e2483a'); }
    }
    // 도시 핀
    Object.values(this.CITIES).forEach((c) => {
      const [x, y] = pin(c), locked = !GameState.isCityUnlocked(c.key), isDest = c.key === dest.key, isHere = c.key === curKey;
      Art.circle(g, x, y, 9, O); Art.circle(g, x, y, 8, locked ? '#a8a0b0' : (isDest ? '#ffe2a0' : '#fbf1dc'));
      this.drawCityIcon(g, c.key, x, y, locked);
      if (isDest) { const bob = Math.round(Math.sin(tick * 0.1) * 1.5); A.R(g, x + 6, y - 18 + bob, 1, 10, O); A.R(g, x + 7, y - 18 + bob, 6, 4, '#e2483a'); }
      g.font = '8px DungGeunMo'; const label = c.name.slice(0, 5), tw = Math.ceil(g.measureText(label).width) + 4;
      A.R(g, x - tw / 2 - 1, y + 10, tw + 2, 10, O); A.R(g, x - tw / 2, y + 11, tw, 8, isDest ? '#ffe2a0' : '#fbf1dc');
      g.fillStyle = locked ? '#8a8090' : '#5a3a22'; PXI.fillText(g, label, x - tw / 2 + 2, y + 18);
      if (isHere) this.drawMiniTruck(g, x - 7, y - 18 + (Math.floor(tick / 20) % 2));
    });

    // --- 핸들 ---
    const hx = 47, hy = 168;
    for (let a = 0; a < 6.283; a += 0.02) { const px = Math.round(hx + Math.cos(a) * 30), py = Math.round(hy + Math.sin(a) * 30); A.R(g, px - 2, py - 2, 5, 5, O); }
    for (let a = 0; a < 6.283; a += 0.02) { const px = Math.round(hx + Math.cos(a) * 30), py = Math.round(hy + Math.sin(a) * 30); A.R(g, px - 1, py - 1, 3, 3, a > 3.6 && a < 5.2 ? '#8a6a5a' : '#6a4a3a'); }
    A.R(g, hx - 28, hy - 2, 56, 4, O); A.R(g, hx - 27, hy - 1, 54, 2, '#6a4a3a');
    Art.circle(g, hx, hy, 9, O); Art.circle(g, hx, hy, 8, '#5a3a2a'); Art.circle(g, hx, hy, 4, '#f2a93b');

    // --- 정보 카드 2개 ---
    this.dCard(g, 84, 144, 78, 40, '#7ab0d8');
    this.dCard(g, 168, 144, 80, 40, '#e8b46a');
    g.font = '8px DungGeunMo'; g.fillStyle = '#5a3a22';
    g.fillText('차량 · 날씨', 88, 155);
    g.fillText(`엔진${GameState.truck.parts.engine} 타이어${GameState.truck.parts.tires}`, 88, 167);
    g.fillText(`${GameState.weather.name.slice(0, 7)}`, 88, 178);
    g.fillText('명당 10곳', 172, 155);
    g.fillStyle = '#c8861a'; g.fillText('S2 A2', 172, 167); g.fillStyle = '#3a7ab8'; g.fillText('B3 C2', 206, 167);
    g.fillStyle = '#8a7a6a'; g.fillText('D1 외진곳', 172, 178);
    // 속도계 (오른쪽)
    const sx = 288, sy = 162;
    Art.circle(g, sx, sy, 20, O); Art.circle(g, sx, sy, 19, '#2a2436'); Art.circle(g, sx, sy, 16, '#fbf1dc');
    for (let a = 3.4; a < 6.1; a += 0.35) A.P(g, Math.round(sx + Math.cos(a) * 13), Math.round(sy + Math.sin(a) * 13), O);
    const na = 3.6 + (Math.sin(tick * 0.03) + 1) * 0.6; Art.line(g, sx, sy, Math.round(sx + Math.cos(na) * 12), Math.round(sy + Math.sin(na) * 12), '#e2483a');
    Art.circle(g, sx, sy, 2, O);
  },

  // 지도 핀 안 도시 아이콘
  drawCityIcon(g, key, x, y, locked) {
    const A = Art, O = this.O;
    if (locked) { A.R(g, x - 3, y - 1, 7, 5, O); A.R(g, x - 2, y, 5, 3, '#f2c860'); A.R(g, x - 2, y - 4, 1, 3, O); A.R(g, x + 2, y - 4, 1, 3, O); A.R(g, x - 1, y - 5, 3, 1, O); return; }
    if (key === 'rural') { A.R(g, x - 4, y - 1, 9, 5, '#e2483a'); for (let k = 0; k < 4; k++) A.R(g, x - 4 + k, y - 2 - k, 9 - k * 2, 1, '#8a3a2a'); A.R(g, x - 1, y + 1, 3, 3, '#fbf1dc'); }
    if (key === 'school') { A.R(g, x - 5, y - 2, 11, 6, '#f2c860'); A.R(g, x - 1, y - 5, 3, 3, '#e2483a'); for (let k = -3; k <= 3; k += 3) A.R(g, x + k, y, 2, 2, '#5a86c8'); }
    if (key === 'downtown') { A.R(g, x - 4, y - 5, 4, 9, '#5a86c8'); A.R(g, x + 1, y - 3, 4, 7, '#7a6bb0'); A.P(g, x - 3, y - 3, '#ffe2a0'); A.P(g, x - 2, y, '#ffe2a0'); A.P(g, x + 2, y - 1, '#ffe2a0'); }
    if (key === 'beach') { for (let k = 0; k < 4; k++) A.R(g, x - 4 + k, y - 4 + k, 9 - k * 2, 1, k % 2 ? '#fbf1dc' : '#e2483a'); A.R(g, x, y, 1, 5, O); A.R(g, x - 4, y + 3, 9, 2, '#f2c860'); }
  },

  // 지도 위 작은 내 트럭
  drawMiniTruck(g, x, y) {
    const A = Art, O = this.O, body = GameState.truck.bodyColor || '#f4ebd0', stripe = GameState.truck.stripeColor || '#0B4094';
    A.R(g, x - 1, y - 1, 16, 9, O); A.R(g, x, y, 10, 7, body); A.R(g, x + 10, y + 2, 4, 5, Art.mix(body, '#e8e4dc', 0.5)); A.R(g, x, y + 4, 14, 1, stripe);
    A.R(g, x + 11, y + 3, 2, 1, '#9fd4f0'); A.R(g, x + 2, y + 7, 3, 2, O); A.R(g, x + 9, y + 7, 3, 2, O);
  },

  // GPS 지도 클릭 (화면 비율 맞춤 보정 포함)
  bindCockpitCanvasClick() {
    const cvs = document.getElementById('cockpitCanvas');
    if (!cvs) return;
    cvs.onpointerdown = (e) => {
      const rect = cvs.getBoundingClientRect();
      const s = Math.min(rect.width / cvs.width, rect.height / cvs.height);
      const ox = (rect.width - cvs.width * s) / 2, oy = (rect.height - cvs.height * s) / 2;
      const mx = (e.clientX - rect.left - ox) / s, my = (e.clientY - rect.top - oy) / s;
      for (const c of Object.values(this.CITIES)) if (Math.hypot(mx - c.mapX, my - c.mapY) < 32) { this.selectCity(c.key); return; }
    };
  },

  /* ===================== 거리 주행 (명당 선점) ===================== */
  // 먼 배경 띠 (반복 스크롤용) 만들기
  buildStreetStrips(p) {
    const A = Art, L = A.LINES, T = A.tintFn(p);
    const sky = A.layer(480, 270); A.drawSky(sky.getContext('2d'), p);
    const far = A.layer(960, 270), f = far.getContext('2d'), r = A.mk(11);
    for (let x = -6; x < 960;) { const w = 8 + (r() * 16 | 0); A.R(f, x, 136 + (r() * 26 | 0), w, 60, p.farfar); x += w - 2; }
    for (let x = -6; x < 960;) { const w = 8 + (r() * 18 | 0), top = 144 + (r() * 28 | 0); A.R(f, x, top, w, L.HZ - top, p.far); A.R(f, x, top, 1, L.HZ - top, p.farDeep); for (let y = top + 3; y < L.HZ - 2; y += 4) for (let xx = x + 2; xx < x + w - 1; xx += 3) if (r() < p.farWinRate) A.P(f, xx, y, p.farWin); x += w - 1; }
    A.R(f, 0, L.HZ, 960, L.WALL - L.HZ, p.water);
    for (let y = L.HZ + 2; y < L.RAIL; y += 3) for (let k = 0; k < 30; k++) A.R(f, r() * 960 | 0, y, 3 + (r() * 8 | 0), 1, r() < 0.5 ? p.waterLo : p.waterHi);
    const mid = A.layer(960, 270), m = mid.getContext('2d');
    for (let x = -8; x < 960;) { const w = 14 + (r() * 22 | 0), top = 152 + (r() * 24 | 0); A.R(m, x, top, w, L.HZ + 2 - top, p.mid); A.R(m, x, top, w, 1, p.midRim); A.R(m, x + w - 2, top, 2, L.HZ + 2 - top, p.midDark); for (let y = top + 4; y < L.HZ - 2; y += 4) for (let xx = x + 3; xx < x + w - 3; xx += 4) A.R(m, xx, y, 2, 2, r() < p.winRate ? p.win[(r() * p.win.length) | 0] : p.midDark); x += w + (r() * 5 | 0) - 1; }
    return { sky, far, mid, T };
  },

  // 명당 건물 한 채 (캐시)
  spotBuildingImg(sp, p) {
    this._bldCache = this._bldCache || {};
    const key = sp.id + '|' + this._palVer + '|' + this.selectedCityKey;
    if (this._bldCache[key]) return this._bldCache[key];
    const A = Art, c = A.layer(170, 270), g = c.getContext('2d'), T = A.tintFn(p);
    const tops = { S: 96, A: 112, B: 126, C: 140, D: 156 };
    A.drawNearBuilding(g, { x: 8, w: 154, top: tops[sp.grade] || 130, prop: sp.id % 4, shade: sp.id % 3, balc: sp.id % 2 === 0, sign: true, signC: sp.id % 4, fire: sp.id % 3 === 1, s: 1000 + sp.id * 77 }, p, T, [], []);
    this._bldCache[key] = c;
    return c;
  },

  // 트럭 그림 (색별 캐시)
  truckImg(body, stripe, sign, p) {
    this._truckCache = this._truckCache || {};
    const tier = sign ? GameState.truck.tier : 3;
    const key = body + stripe + (sign ? 'S' + (GameState.signPixels || []).length : '') + '|' + this._palVer + '|' + tier;
    if (this._truckCache[key]) return this._truckCache[key];
    const c = Art.layer(150, 270), g = c.getContext('2d');
    Art.drawTruck(g, 14, Art.LINES.CURB2, p, { body, stripe, sign, tier });
    return (this._truckCache[key] = c);
  },

  drawStreetWorld(ctx, cvs) {
    const A = Art, L = A.LINES, O = this.O, p = this.timePalette();
    if (this._stripVer !== this._palVer) { this._strips = this.buildStreetStrips(p); this._stripVer = this._palVer; this._bldCache = {}; this._truckCache = {}; }
    const S = this._strips, T = S.T;
    // 화면이 넓으면 도로를 옆으로 더 보여줌 (위아래를 자르지 않음)
    const aspect = (cvs.clientWidth || 960) / (cvs.clientHeight || 540);
    const BW = Math.max(400, Math.min(720, Math.round(270 * aspect)));
    if (!this._buf || this._buf.logicalW !== BW) this._buf = A.layer2(BW, 270);
    if (cvs.width !== BW * 2) { cvs.width = BW * 2; cvs.height = 540; }
    const g = this._buf.getContext('2d');
    this._tick = (this._tick || 0) + 1; const tick = this._tick;
    const viewW = BW * 2;
    const camX = Math.max(0, Math.min(this.worldWidth - viewW, this.truckX - viewW / 2));
    const toB = (wx) => (wx - camX) / 2;

    // 하늘 · 먼 도시(느리게) · 강 건너 빌딩(조금 빠르게)
    g.drawImage(S.sky, 0, 0, BW, 270);                       // 넓은 화면: 하늘색만 늘려 깔고
    g.drawImage(S.sky, Math.round((BW - 480) / 2), 0);       // 가운데에 원래 비율의 해·하늘
    const fo = -((camX / 2) * 0.15 % 960), mo = -((camX / 2) * 0.35 % 960);
    g.drawImage(S.far, fo, 0); g.drawImage(S.far, fo + 960, 0);
    g.drawImage(S.mid, mo, 0); g.drawImage(S.mid, mo + 960, 0);
    // 강변 난간 · 벽 · 건너편 인도 (같은 속도로 스크롤)
    const sh = (camX / 2) % 8;
    A.R(g, 0, L.RAIL, BW, 1, T('#6a5a8a'));
    for (let x = -sh; x < BW; x += 8) A.R(g, x, L.RAIL, 2, L.WALL - L.RAIL, T('#4a3d6a'));
    A.R(g, 0, L.WALL, BW, L.FS - L.WALL, p.wall); A.R(g, 0, L.WALL, BW, 1, p.wallLine);
    A.R(g, 0, L.FS, BW, L.CURB1 - L.FS, p.side);
    for (let x = -((camX / 2) % 10); x < BW; x += 10) A.R(g, x, L.FS, 1, L.CURB1 - L.FS, p.sideLine);

    // 명당 건물 10채
    this.activeSpots.forEach((sp) => {
      const bx = Math.round(toB(sp.x) + sp.w / 4 - 85);
      if (bx > BW + 10 || bx < -180) return;
      g.drawImage(this.spotBuildingImg(sp, p), bx, 0);
      const taken = Boolean(sp.occupiedBy), near = this.nearbySpot && this.nearbySpot.id === sp.id;
      // 등급 + 이름 간판 (1층 차양 위)
      const label = `${sp.grade}급 ${sp.name}`;
      g.font = '8px DungGeunMo'; const tw = Math.min(150, Math.ceil(g.measureText(label).width) + 10), lx = bx + 85 - tw / 2, ly = L.BB - 36;
      A.R(g, lx - 1, ly - 1, tw + 2, 12, O); A.R(g, lx, ly, tw, 10, taken ? '#6a6070' : '#fbf1dc');
      A.R(g, lx, ly, 12, 10, taken ? '#8a8090' : sp.gradeColor); g.fillStyle = O; g.fillText(sp.grade, lx + 3, ly + 8);
      g.fillStyle = taken ? '#d8d0e0' : '#5a3a22'; g.fillText(sp.name.slice(0, 13), lx + 15, ly + 8);
      if (taken) A.alpha(g, 0.35, () => A.R(g, bx + 8, 60, 154, L.BB - 60, '#1a1030'));
      if (near && !taken) { const pulse = Math.floor(tick / 10) % 2 ? '#ffe2a0' : '#80ed99'; A.R(g, lx - 3, ly - 3, tw + 6, 1, pulse); A.R(g, lx - 3, ly + 12, tw + 6, 1, pulse); }
    });

    // 인도 턱 · 도로
    A.R(g, 0, L.CURB1, BW, 2, p.curb); A.R(g, 0, L.CURB1 + 1, BW, 1, p.curbD);
    A.R(g, 0, L.ROAD, BW, L.CURB2 - L.ROAD, p.road);
    for (let x = -((camX / 2) % 24); x < BW; x += 24) A.R(g, x, L.ROAD + 11, 13, 1, p.lane);
    // 주차 칸 (등급 색 점선 / 선점되면 빨간 X)
    this.activeSpots.forEach((sp) => {
      const x0 = Math.round(toB(sp.x)), w = Math.round(sp.w / 2), y0 = L.ROAD + 2, h = L.CURB2 - L.ROAD - 3;
      if (x0 > BW + 10 || x0 + w < -10) return;
      const taken = Boolean(sp.occupiedBy), near = this.nearbySpot && this.nearbySpot.id === sp.id;
      const col = taken ? '#ff5a6a' : (near ? (Math.floor(tick / 8) % 2 ? '#ffffff' : sp.gradeColor) : sp.gradeColor);
      for (let x = x0; x < x0 + w; x += 4) { A.R(g, x, y0, 2, 1, col); A.R(g, x, y0 + h, 2, 1, col); }
      for (let y = y0; y < y0 + h; y += 4) { A.R(g, x0, y, 1, 2, col); A.R(g, x0 + w - 1, y, 1, 2, col); }
      if (taken) { A.alpha(g, 0.25, () => A.R(g, x0 + 1, y0 + 1, w - 2, h - 1, '#ff3a4a')); for (let k = 0; k < h; k++) { A.P(g, x0 + w / 2 - h / 2 + k, y0 + k, '#ff5a6a'); A.P(g, x0 + w / 2 + h / 2 - k, y0 + k, '#ff5a6a'); } }
      else { g.font = '8px DungGeunMo'; g.fillStyle = col; g.fillText(`P ${sp.grade}`, x0 + w / 2 - 8, y0 + 13); }
    });
    // 앞 인도 + 가로수 · 가로등 (같은 속도)
    A.R(g, 0, L.CURB2, BW, 2, p.curb); A.R(g, 0, L.NS, BW, 270 - L.NS, p.near2);
    for (let x = -((camX / 2) % 14); x < BW; x += 14) A.R(g, x, L.NS, 1, 270 - L.NS, p.near2Line);

    // 경쟁 트럭 · 내 트럭 (트럭 그림의 짐칸 가운데 ≈ 세계 좌표 x)
    const drawTruckAt = (img, wx) => { const bx = Math.round(toB(wx)) - 70; if (bx > BW + 10 || bx < -150) return null; g.drawImage(img, bx, 0); return bx; };
    this.rivalTrucks.forEach((rv) => {
      const bx = drawTruckAt(this.truckImg(rv.color, Art.mix(rv.color, '#1a1030', 0.5), null, p), rv.x);
      if (bx === null) return;
      const label = rv.isParked ? `🚩 ${rv.name} 선점!` : (rv.claimProgress > 0 ? `⏳ ${rv.name} 선점 중` : `🚚 ${rv.name}`);
      g.font = '8px DungGeunMo'; const tw = Math.ceil(g.measureText(label).width) + 8, lx = bx + 70 - tw / 2, ly = 156;
      this.dCard(g, lx, ly, tw, 11, rv.isParked ? '#e2483a' : '#e8b46a'); g.fillStyle = rv.isParked ? '#c8402a' : '#5a3a22'; PXI.fillText(g, label, lx + 4, ly + 9);
      if (rv.claimProgress > 0 && !rv.isParked) { A.R(g, lx, ly + 13, tw, 4, O); A.R(g, lx + 1, ly + 14, Math.round((rv.claimProgress / 100) * (tw - 2)), 2, '#ff3a6a'); }
    });
    const mine = this.truckImg(GameState.truck.bodyColor || '#f4ebd0', GameState.truck.stripeColor || '#0B4094', SignboardManager.offCanvas, p);
    const myBx = drawTruckAt(mine, this.truckX);
    if (myBx !== null) { // 내 트럭 표시 + 배기 연기
      const moving = this.moveLeft || this.moveRight || this.keys.ArrowLeft || this.keys.ArrowRight || this.keys.a || this.keys.d;
      if (moving && tick % 3 === 0) { this._smoke = this._smoke || []; this._smoke.push({ x: this.truckX - 60, y: L.CURB2 - 6, life: 30 }); }
      g.font = '8px DungGeunMo'; this.dCard(g, myBx + 48, 158, 42, 11, '#80ed99'); g.fillStyle = '#2a7a3a'; g.fillText('▼ 내 트럭', myBx + 51, 167);
    }
    (this._smoke || []).forEach((s) => { s.life--; s.y -= 0.3; s.x -= 0.6; if (s.life > 0) A.alpha(g, s.life / 40, () => A.R(g, Math.round(toB(s.x)), Math.round(s.y), 3, 3, '#d8d0e0')); });
    this._smoke = (this._smoke || []).filter((s) => s.life > 0);

    // 맨 앞: 가로수 · 가로등 (세계 좌표 600마다)
    for (let wx = Math.floor(camX / 600) * 600 + 300; wx < camX + viewW + 200; wx += 600) {
      const bx = Math.round(toB(wx));
      A.R(g, bx, 186, 2, 84, T('#3a3052')); A.R(g, bx + 1, 184, 6, 2, T('#3a3052')); A.R(g, bx + 4, 186, 6, 2, T('#3a3052'));
      A.R(g, bx + 5, 188, 4, 1, p.lampGlow > 0.05 ? '#fff3cf' : T('#8a86a6'));
      if (p.lampGlow > 0.05) A.alpha(g, 0.2 * p.lampGlow, () => A.R(g, bx - 8, 264, 26, 3, '#ffd27a'));
    }
    for (let wx = Math.floor(camX / 600) * 600 + 10; wx < camX + viewW + 200; wx += 600) {
      const bx = Math.round(toB(wx)); A.drawTree(g, { x: bx, r: 14, s: (wx / 600) | 0 }, p, T);
    }

    Art.drawWeatherOn(g, BW, 270, tick); // 비·눈 오는 날은 하늘도 흐리게
    this.drawSpotMiniMap(g, BW, tick);

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    ctx.drawImage(this._buf, 0, 0, cvs.width, cvs.height);
  },

  // 도로 전체 미니맵: 10곳 명당 등급 · 이미 선점된 자리(회색 ✕) · 경쟁 트럭 · 내 트럭 위치
  drawSpotMiniMap(g, BW, tick) {
    const A = Art, O = this.O, W = Math.min(260, BW - 40), H = 22;
    const x0 = Math.round((BW - W) / 2), y0 = 44;
    const ww = this.worldWidth || 3500, toM = (wx) => x0 + 8 + Math.round((wx / ww) * (W - 16));
    A.R(g, x0 - 1, y0 - 1, W + 2, H + 2, O); A.R(g, x0, y0, W, H, '#fbf1dc'); A.R(g, x0, y0, W, 1, '#ffffff');
    A.R(g, x0 + 6, y0 + 14, W - 12, 2, '#8a7a6a');
    g.font = '8px DungGeunMo';
    this.activeSpots.forEach((sp) => {
      const mx = toM(sp.x + (sp.w || 0) / 2), taken = Boolean(sp.occupiedBy);
      const near = this.nearbySpot && this.nearbySpot.id === sp.id;
      A.R(g, mx - 5, y0 + 2, 11, 10, near ? '#ffffff' : O);
      A.R(g, mx - 4, y0 + 3, 9, 8, taken ? '#a49aa8' : (sp.gradeColor || '#72efdd'));
      g.fillStyle = taken ? '#5a5060' : O; g.fillText(sp.grade, mx - 2, y0 + 10);
      if (taken) { for (let k = 0; k < 8; k++) { A.P(g, mx - 4 + k, y0 + 3 + k, '#e2483a'); A.P(g, mx + 3 - k, y0 + 3 + k, '#e2483a'); } }
    });
    this.rivalTrucks.forEach((rv) => { const mx = toM(rv.x); A.R(g, mx - 2, y0 + 13, 4, 4, O); A.R(g, mx - 1, y0 + 14, 2, 2, '#e2483a'); });
    const me = toM(this.truckX), blink = Math.floor(tick / 15) % 2 === 0;
    A.R(g, me - 3, y0 + 12, 7, 7, O); A.R(g, me - 2, y0 + 13, 5, 5, blink ? '#80ed99' : '#3aa85a');
  }
});
