/* =========================================================
   js/shop_art.js — 본 영업 화면 거리 그림 (로파이 도트 + 실시간 하늘)
   - shop.js의 조리·손님·판매 규칙은 그대로, "그리기"와 거리 클릭 판정만 담당
   - 세계 좌표(가로 1600)는 캔버스 픽셀과 1:1, 그림은 270줄 높이 도트로 그려 확대
   - 영업 시간 동안 하늘이 아침 → 낮 → 노을 → 밤으로 서서히 바뀜
   ========================================================= */
Object.assign(ShopScene, {
  O: '#3b2416',

  shopPalette() {
    const bucket = Math.floor(GameState.timeMinutes / 20);
    if (this._palBucket !== bucket) { this._palBucket = bucket; this._pal = Art.paletteForTime(GameState.timeMinutes); this._palVer = (this._palVer || 0) + 1; }
    return this._pal;
  },

  // 크림색 말풍선 카드
  sCard(g, x, y, w, h, accent = '#e8b46a', bg = '#fbf1dc') {
    const A = Art, O = this.O;
    A.R(g, x + 1, y - 1, w - 2, h + 2, O); A.R(g, x - 1, y + 1, w + 2, h - 2, O);
    A.R(g, x, y, w, h, bg); A.R(g, x, y, w, 1, Art.mix(bg, '#ffffff', 0.6)); A.R(g, x + 2, y + h - 2, w - 4, 1, accent);
  },

  // 거리 위 글자는 그림에 그리지 않고 진짜 글자로 올림 (그림에 그리면 작고 흐려짐)
  // x·y는 그림 좌표, y는 글자 상자의 아래쪽. 화면 밖으로 나가지 않게 좌우를 맞춤
  streetTag(key, text, x, y, accent, opt = {}) {
    const cvs = document.getElementById('shopStreetCanvas'), box = cvs && cvs.parentElement;
    if (!box) return null;
    this._tags = this._tags || {};
    let el = this._tags[key];
    if (!el || el.parentElement !== box) { el = this._tags[key] = document.createElement('span'); el.className = 'st-tag' + (opt.say ? ' say' : ''); box.appendChild(el); }
    if (el._text !== text) { el._text = text; el.textContent = text; }
    if (el._accent !== accent) { el._accent = accent; el.style.setProperty('--ac', accent); }
    const u = cvs.clientHeight / 270, W = cvs.clientWidth, w = el.offsetWidth;
    let left = x * u - w / 2;
    if (opt.keepIn) left = Math.max(8, Math.min(W - w - 8, left));
    const top = cvs.offsetTop + y * u - el.offsetHeight;
    el.style.transform = `translate(${Math.round(cvs.offsetLeft + left)}px, ${Math.round(top)}px)`;
    el.style.opacity = opt.alpha === undefined ? 1 : opt.alpha;
    el._seen = this._tagTick;
    return { left, w, h: el.offsetHeight / u };
  },
  // 이번에 안 그린 글자는 지움
  sweepTags() {
    Object.keys(this._tags || {}).forEach((key) => { const el = this._tags[key]; if (el._seen !== this._tagTick) { el.remove(); delete this._tags[key]; } });
  },

  // 시각이 바뀔 때만 다시 그리는 배경 묶음
  buildShopLayers(p) {
    const A = Art, T = A.tintFn(p), L = A.LINES, k = this._k;
    const strips = DriveScene.buildStreetStrips(p);
    const bld = [
      { x: 140, w: 240, top: 120, s: 11, signC: 1 },
      { x: 620, w: 320, top: 92, s: 22, signC: 2, main: true },
      { x: 1180, w: 240, top: 128, s: 33, signC: 0 }
    ].map((b) => {
      const bw = Math.round(b.w / k), c = A.layer(bw + 10, 270), g = c.getContext('2d');
      A.drawNearBuilding(g, { x: 5, w: bw, top: b.top, prop: b.s % 4, shade: b.s % 3, balc: true, sign: !b.main, signC: b.signC, fire: b.s === 33, s: 900 + b.s }, p, T, [], []);
      return { img: c, x: b.x, main: b.main, bw };
    });
    const truckImg = (body, stripe, sign, tier) => { const c = A.layer(150, 270); c.fx = A.drawTruck(c.getContext('2d'), 14, L.CURB2, p, { body, stripe, sign, tier }); return c; };
    return {
      strips, bld, T,
      mine: truckImg(GameState.truck.bodyColor || '#f4ebd0', GameState.truck.stripeColor || '#0B4094', SignboardManager.offCanvas),
      rivals: this.rivalTrucks.map((rv) => truckImg(rv.color, Art.mix(rv.color, '#1a1030', 0.5), null, 3))
    };
  },

  // 겨울 장작 난로 / 여름 냉풍기
  drawStove(g, x, y, on, warm, tick) {
    const A = Art, O = this.O;
    if (!warm) {
      Sprites.box(g, x, y - 26, 26, 26, '#3a3046', { hi: '#5a4e68', sh: '#221c2e' });
      A.R(g, x + 9, y - 44, 8, 18, O); A.R(g, x + 10, y - 44, 6, 18, '#4a4058');
      Sprites.box(g, x + 5, y - 20, 16, 12, on ? '#e8862a' : '#2a2436');
      if (on) {
        for (let i = 0; i < 3; i++) { const fh = 4 + ((tick / 5 + i * 3) % 5); A.R(g, x + 8 + i * 4, y - 10 - fh, 3, fh, i % 2 ? '#ffd27a' : '#ff8a3a'); }
        for (let i = 0; i < 3; i++) { const sy = y - 48 - ((tick * 0.4 + i * 9) % 26); A.alpha(g, 0.5, () => A.R(g, x + 11 + Math.round(Math.sin(sy * 0.2) * 2), Math.round(sy), 3, 3, '#d8d0e0')); }
        A.alpha(g, 0.15, () => Art.circle(g, x + 13, y - 14, 22, '#ffb85c'));
      }
    } else {
      Sprites.box(g, x, y - 30, 28, 30, '#7ad0c8', { hi: '#b8f0e8', sh: '#4aa8a0' });
      Art.circle(g, x + 14, y - 16, 9, O); Art.circle(g, x + 14, y - 16, 8, '#e8f6ff');
      const a = on ? tick * 0.3 : 0; for (let i = 0; i < 3; i++) { const aa = a + i * 2.09; Art.line(g, x + 14, y - 16, Math.round(x + 14 + Math.cos(aa) * 7), Math.round(y - 16 + Math.sin(aa) * 7), '#4aa8a0'); }
      if (on) for (let i = 0; i < 4; i++) A.alpha(g, 0.6, () => A.R(g, x - 4 - ((tick + i * 7) % 20), y - 22 + i * 3, 3, 1, '#c8ecff'));
    }
  },

  drawShopStreetCanvas(ctx, cvs, tick) {
    const A = Art, L = A.LINES, O = this.O;
    this._tagTick = (this._tagTick || 0) + 1;
    // 캔버스 내부 크기를 화면 비율에 맞춤 (가로는 세계 좌표와 1:1)
    const aspect = (cvs.clientWidth || 700) / (cvs.clientHeight || 390);
    const CW = Math.max(560, Math.min(1100, Math.round(390 * aspect)));
    this._k = 390 / 270; this._cw = CW;                      // 그림 좌표는 CW×390, 실제 점은 거리 그림 1칸 = 2점
    const k = this._k, BW = Math.ceil(CW / k), R = 2 / k;
    if (cvs.width !== Math.round(CW * R) || cvs.height !== 540) { cvs.width = Math.round(CW * R); cvs.height = 540; }
    ctx.setTransform(R, 0, 0, R, 0, 0);
    const p = this.shopPalette();
    // 시각(하늘)이 바뀌거나 새 영업일이면(차고에서 트럭 색을 바꿨을 수 있음) 다시 그림
    const dayKey = GameState.date.dayCount + '|' + (GameState.truck.bodyColor || '') + (GameState.truck.stripeColor || '') + '|' + GameState.truck.tier;
    if (this._layerVer !== this._palVer || !this._layers || this._layerDay !== dayKey) { this._layers = this.buildShopLayers(p); this._layerVer = this._palVer; this._layerDay = dayKey; }
    const Ly = this._layers, S = Ly.strips, T = Ly.T;
    if (!this._buf || this._buf.logicalW !== BW) this._buf = A.layer2(BW, 270);
    const g = this._buf.getContext('2d');
    const camX = Math.max(0, Math.min(this.worldWidth - CW, this.camX));
    const toB = (wx) => (wx - camX) / k;
    const isWarm = GameState.isWarmSeason();

    // 하늘 · 별 · 먼 도시 · 강
    g.drawImage(S.sky, 0, 0, BW, 270); g.drawImage(S.sky, Math.round((BW - 480) / 2), 0);
    if (p.stars > 0.5) { const r = Art.mk(5); for (let i = 0; i < 60; i++) { const sx = r() * BW | 0, sy = r() * 130 | 0; if (Math.sin(tick * 0.04 + i) > 0.2) A.P(g, sx, sy, '#e8e8ff'); } }
    const fo = -((camX / k) * 0.15 % 960), mo = -((camX / k) * 0.35 % 960);
    g.drawImage(S.far, fo, 0); g.drawImage(S.far, fo + 960, 0); g.drawImage(S.mid, mo, 0); g.drawImage(S.mid, mo + 960, 0);
    const sh = (camX / k) % 8;
    A.R(g, 0, L.RAIL, BW, 1, T('#6a5a8a'));
    for (let x = -sh; x < BW; x += 8) A.R(g, x, L.RAIL, 2, L.WALL - L.RAIL, T('#4a3d6a'));
    A.R(g, 0, L.WALL, BW, L.FS - L.WALL, p.wall); A.R(g, 0, L.WALL, BW, 1, p.wallLine);
    A.R(g, 0, L.FS, BW, L.CURB1 - L.FS, p.side);
    for (let x = -((camX / k) % 10); x < BW; x += 10) A.R(g, x, L.FS, 1, L.CURB1 - L.FS, p.sideLine);

    // 건물 3채 (가운데 = 오늘 고른 명당 건물)
    Ly.bld.forEach((b) => {
      const bx = Math.round(toB(b.x)) - 5;
      if (bx > BW || bx + b.bw < -20) return;
      g.drawImage(b.img, bx, 0);
      if (b.main) {
        // 내 트럭 간판에 가리지 않게 건물 위쪽에
        const sp = GameState.selectedSpot || {};
        this.streetTag('spot', `${sp.grade || 'B'}급 ${sp.buildingName || ''}`, bx + 5 + b.bw / 2, L.BB - 56, ({ S: '#e8a81e', A: '#3f9a4c', B: '#2f8a8a', C: '#8a7aa8', D: '#8a8a92' })[sp.grade] || '#2f8a8a');
      }
    });
    // 건너편 인도 행인 (오가는 방향에 맞춰 뒤집어 그림)
    this.pedestrians.forEach((ped, i) => {
      const bx = Math.round(toB(ped.x)); if (bx < -12 || bx > BW + 12) return;
      ped._look = ped._look || Object.assign(Art.randomLook((i + 1) * 7919 + Math.round(ped.y * 100)), { top: ped.coatColor });
      ped._look.walkFrame = Math.floor((tick + i * 5) / 9) % 2;
      if (ped.vx < 0) { g.save(); g.translate(bx * 2 + 10, 0); g.scale(-1, 1); Art.person(g, bx, L.FS_FEET, ped._look, 0); g.restore(); }
      else Art.person(g, bx, L.FS_FEET, ped._look, 0);
    });

    // 도로
    A.R(g, 0, L.CURB1, BW, 2, p.curb); A.R(g, 0, L.CURB1 + 1, BW, 1, p.curbD);
    A.R(g, 0, L.ROAD, BW, L.CURB2 - L.ROAD, p.road);
    for (let x = -((camX / k) % 24); x < BW; x += 24) A.R(g, x, L.ROAD + 11, 13, 1, p.lane);
    A.R(g, 0, L.CURB2, BW, 2, p.curb); A.R(g, 0, L.NS, BW, 270 - L.NS, p.near2);
    for (let x = -((camX / k) % 14); x < BW; x += 14) A.R(g, x, L.NS, 1, 270 - L.NS, p.near2Line);

    // 경쟁 트럭 (+ 그 앞 손님 줄 · 홍보 말풍선)
    this.rivalTrucks.forEach((rv, i) => {
      const cx = Math.round(toB(rv.x + 7)), bx = cx - 70; if (bx > BW || bx < -150) return;
      g.drawImage(Ly.rivals[i], bx, 0);
      for (let gi = 0; gi < rv.guestCount; gi++) { const look = Art.randomLook(500 + i * 10 + gi); Art.person(g, cx - 20 + gi * 14, L.NS_FEET, look, tick); }
      this.streetTag('rival' + i, `${rv.name}: ${rv.bubble}`, cx, 170, '#e2483a');
    });

    // 내 트럭 · 난로/냉풍기
    const myCx = Math.round(toB(this.myTruckX));
    g.drawImage(Ly.mine, myCx - 70, 0);
    if (!this.truckFxSteam) this.truckFxSteam = [];
    const mfx = Ly.mine.fx, mox = myCx - 70;
    Art.drawTruckFx(g, { bulbs: { x: mfx.bulbs.x + mox, y: mfx.bulbs.y, len: mfx.bulbs.len }, sign: { x: mfx.sign.x + mox, y: mfx.sign.y, w: mfx.sign.w, h: mfx.sign.h }, steam: { x: mfx.steam.x + mox, y: mfx.steam.y, w: mfx.steam.w } }, tick, this.truckFxSteam, p);
    const sx = Math.round(toB(this.myTruckX + 175)), sy = L.NS_FEET;
    this.drawStove(g, sx, sy, this.climateFuel > 0, isWarm, tick);
    this._stoveRect = { x: sx - 10, y: sy - 68, w: 52, h: 72 };
    const fuelOn = this.climateFuel > 0;
    this.streetTag('fuel', fuelOn ? `${isWarm ? '냉풍기' : '난로'} ${Math.ceil(this.climateFuel)}%` : `${isWarm ? '🧊' : '🪵'} 터치!`, sx + 14, sy - 50, fuelOn ? '#3f9a4c' : '#e2483a', { keepIn: sx > -10 && sx < BW });

    // 줄 선 손님 (주문 말풍선 + 인내심 게이지)
    this._custRects = [];
    this.customers.forEach((c, idx) => {
      const qx = Math.round(toB(this.queueX(idx)));
      c._look = c._look || Object.assign(Art.randomLook(Math.round(c.id * 1000) % 100000), { top: c.coatColor });
      Art.person(g, qx - 5, L.NS_FEET, c._look, tick + idx * 13);
      const ready = !c.isGivingUp && this.canFulfillOrder(c.order);
      // 작은 말풍선: 주문 음식 아이콘만 (자세한 주문은 아래 주문서 카드)
      const keys = Object.keys(c.order).filter((kk) => c.order[kk] > 0);
      const bw = 24, bh = 17, bx = qx - bw / 2, by = L.NS_FEET - 37;
      this.sCard(g, bx, by, bw, bh, c.isGivingUp ? '#ff9f1c' : (ready ? '#80ed99' : '#e8b46a'), c.isGivingUp ? '#f8e0d0' : (ready ? '#e0f6e0' : '#fbf1dc'));
      A.R(g, qx - 1, by + bh + 1, 3, 1, O); A.P(g, qx, by + bh + 2, O);
      const im = keys.length ? CookArt.imgEl(keys[0]) : null;
      if (im && im.complete) g.drawImage(im, bx + 3, by + 3, 17, 12);
      if (keys.length > 1 || (keys[0] && c.order[keys[0]] > 1)) {
        const more = keys.reduce((s, kk) => s + c.order[kk], 0) - 1;
        g.font = '8px DungGeunMo'; A.R(g, bx + bw - 7, by - 3, 9, 8, O); A.R(g, bx + bw - 6, by - 2, 7, 6, '#e2483a');
        g.fillStyle = '#fff'; g.fillText(String(Math.min(9, more + 1)), bx + bw - 5, by + 4);
      }      // 인내심 게이지 (발밑)
      A.R(g, qx - 9, L.NS_FEET + 1, 18, 3, O);
      A.R(g, qx - 8, L.NS_FEET + 2, Math.round((Math.max(0, c.patience) / 100) * 16), 1, c.isGivingUp ? '#ff9f1c' : (c.patience > 35 ? '#80ed99' : '#ff5a6a'));
      if (ready && Math.floor(tick / 12) % 2 === 0) { A.R(g, bx - 2, by - 2, bw + 4, 1, '#80ed99'); A.R(g, bx - 2, by + bh + 1, bw + 4, 1, '#80ed99'); }
      this._custRects.push({ x: bx - 2, y: by - 2, w: bw + 4, h: L.NS_FEET - by + 6, idx });
    });

    // 떠오르는 반응 (판매 · 실패 메시지)
    // 한꺼번에 여러 개가 뜨면 먼저 뜬 것을 위로 밀어 겹치지 않게
    const placed = [];
    for (let i = this.floatingReactions.length - 1; i >= 0; i--) {
      const fr = this.floatingReactions[i];
      fr.y -= 0.35; fr.timer -= 0.75;
      if (fr.timer <= 0) { this.floatingReactions.splice(i, 1); continue; }
      fr.id = fr.id || (this._frId = (this._frId || 0) + 1);
      const fit = placed.reduce((y, q) => Math.min(y, q), fr.y / k);
      const box = this.streetTag('fr' + fr.id, fr.text, toB(fr.x), fit, fr.color, { keepIn: true, say: true, alpha: Math.min(1, fr.timer / 20) });
      if (box) placed.push(fit - box.h - 2);
    }
    this.sweepTags();

    // 앞 인도 가로등 (밤에 켜짐)
    for (let wx = 60; wx < this.worldWidth; wx += 520) {
      const bx = Math.round(toB(wx)); if (bx < -20 || bx > BW + 20) continue;
      A.drawLamp(g, bx, p, T);
    }

    Art.drawWeatherOn(g, BW, 270, tick); // 비·눈 오는 날은 하늘도 흐리게

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, CW, 390);
    ctx.drawImage(this._buf, 0, 0, BW * k, 390);
    // 태블릿처럼 위가 남는 화면: 그림 맨 윗줄의 하늘색으로 위쪽을 채움
    if (tick % 30 === 0 && cvs.offsetTop > 0) {
      const d = this._buf.getContext('2d').getImageData(3, 0, 1, 1).data;
      cvs.parentElement.style.background = `rgb(${d[0]},${d[1]},${d[2]})`;
    }
  },

  // 거리 클릭: 난로 · 손님 터치, 그 외는 화면 끌기
  bindStreetCanvasEvents() {
    const cvs = document.getElementById('shopStreetCanvas');
    if (!cvs) return;
    const toCanvas = (e) => { const r = cvs.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * (this._cw || 700), y: ((e.clientY - r.top) / r.height) * 390 }; };
    const inside = (bx, by, R) => R && bx >= R.x && bx <= R.x + R.w && by >= R.y && by <= R.y + R.h;
    cvs.onpointerdown = (e) => {
      const { x, y } = toCanvas(e), k = this._k || (390 / 270), bx = x / k, by = y / k;
      if (inside(bx, by, this._stoveRect)) { this.addClimateFuel(); return; }
      for (const R of (this._custRects || [])) if (inside(bx, by, R)) { this.serveCustomer(R.idx); return; }
      this.isDraggingStreet = true; this.dragStartX = x; this.camStartX = this.camX;
    };
    cvs.onpointermove = (e) => {
      if (!this.isDraggingStreet) return;
      const { x } = toCanvas(e);
      this.camTargetX = Math.max(0, Math.min(this.worldWidth - (this._cw || 700), this.camStartX + (this.dragStartX - x)));
      this.camX = this.camTargetX;
    };
  }
});
