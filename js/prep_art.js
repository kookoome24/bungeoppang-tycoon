/* =========================================================
   js/prep_art.js — 재료 손질 화면 그림 (아늑한 나무 작업대 · 도트 소품)
   - 참고 스타일: 진한 갈색 외곽선 · 둥근 실루엣 · 2~3단 명암 · 크림색 카드
   - prep.js의 손질 규칙·판정 좌표는 그대로, "그리기"만 담당
   - 판정 영역: 반죽볼(125~415, 115~285) / 작업대 중앙(100~440, 20~300)
   ========================================================= */
Object.assign(PrepScene, {
  O: '#3b2416',          // 외곽선 갈색
  INK_TEXT: '#5a3a22',   // 카드 글자색

  // ===== 크림색 종이 카드 (안내·정보 창) =====
  card(g, x, y, w, h, accent = '#e8b46a') {
    const A = Art, O = this.O;
    A.alpha(g, 0.25, () => A.R(g, x + 3, y + 4, w, h, '#2a1408'));
    A.R(g, x + 1, y - 1, w - 2, h + 2, O); A.R(g, x - 1, y + 1, w + 2, h - 2, O);
    A.R(g, x, y, w, h, '#fbf1dc'); A.R(g, x, y, w, 2, '#ffffff'); A.R(g, x, y + h - 2, w, 2, '#ead8b4');
    A.R(g, x + 3, y + 3, w - 6, 1, accent); A.R(g, x + 3, y + h - 4, w - 6, 1, accent);
  },

  // ===== 캔버스를 화면 비율에 맞춰 늘리기 (작업대 540×360은 가운데, 남는 곳엔 주방을 더 그림) =====
  // 이 화면의 그림은 모두 "도트 1칸 = 4px" 한 가지 크기 (스타일 가이드 규칙 6)
  offX: 0, offY: 0,
  fitPrepCanvas(cvs) {
    const cw = cvs.clientWidth || 540, ch = cvs.clientHeight || 360;
    const aspect = ch / cw;
    let W = 540, H = 360;
    if (aspect >= 360 / 540) H = Math.min(1000, Math.round(540 * aspect));
    else W = Math.min(1200, Math.round(360 / aspect));
    W = Math.ceil(W / 4) * 4; H = Math.ceil(H / 4) * 4;          // 도트 칸에 딱 맞게
    if (cvs.width !== W || cvs.height !== H) { cvs.width = W; cvs.height = H; this._kitchenKey = null; }
    this.offX = Math.floor((W - 540) / 8) * 4;
    this.offY = Math.floor(((H - 360) * 0.55) / 4) * 4;          // 위쪽(상부장·조명)에 조금 더 공간
  },
  // 화면 터치 위치 → 작업대(540×360) 좌표
  toWorkCoords(e) {
    const cvs = document.getElementById('prepCanvas');
    const r = cvs.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * cvs.width - this.offX,
      y: ((e.clientY - r.top) / r.height) * cvs.height - this.offY
    };
  },

  // ===== 도트 그림 도구 (작업대 135×90칸을 4배로) =====
  lo() { if (!this._loBuf) this._loBuf = PX.layer(135, 90); const g = this._loBuf[1]; g.clearRect(0, 0, 135, 90); return g; },
  flushLo(ctx) { ctx.imageSmoothingEnabled = false; ctx.drawImage(this._loBuf[0], 0, 0, 540, 360); },
  snap(v) { return Math.round(v / 4) * 4; },
  blit4(ctx, img, x, y) { if (img) PX.blit(ctx, img, this.snap(x), this.snap(y), 4); },
  memo(key, fn) {
    this._memo = this._memo || {};
    if (!this._memo[key]) { if (Object.keys(this._memo).length > 120) this._memo = {}; this._memo[key] = fn(); }
    return this._memo[key];
  },
  // 작업대 위 그림 한 장(도트 단위)을 미리 만들어 두기
  piece(key, w, h, draw) {
    return this.memo(key, () => { const [c, g] = PX.layer(w, h); draw(g, (m, r, o) => PX.paint(g, w, h, m, r, o)); return c; });
  },
  // 화면 글자 옆 작은 아이콘 (UI 아이콘과 같은 2배)
  uiIcon(ctx, key, x, y) { const c = typeof PXI !== 'undefined' && PXI.canvas(key, 2); if (c) ctx.drawImage(c, Math.round(x), Math.round(y)); },

  // ===== 아늑한 주방 배경 (정면 시점: 벽 · 선반 · 창문 · 조리대 · 하부장) =====
  buildKitchenBg(W, H, ox, oy) {
    const LW = W / 4, LH = H / 4, X = ox / 4, Y = oy / 4;        // 모두 도트 칸 단위
    const [b, g] = PX.layer(LW, LH), O = PX.O, R = (x, y, w, h, c) => PX.rect(g, x, y, w, h, c), P = (x, y, c) => PX.put(g, x, y, c);
    const paint = (m, r, o) => PX.paint(g, LW, LH, m, r, o);
    const wall = PX.ramp('#efd9bc'), tile = PX.ramp('#f8eedc'), dark = PX.ramp('#8a5a32'), wood = PX.ramp('#b47a46'), steel = PX.ramp('#b9bfcc');
    const cTop = Y + 37, cFront = Y + 88, tileTop = cTop - 19;
    const glow = (cx, cy, r, col, a) => { g.save(); g.globalAlpha = a; g.fillStyle = col; for (let y = -r; y <= r; y++) { const hw = Math.round(Math.sqrt(r * r - y * y)); g.fillRect(cx - hw, cy + y, hw * 2, 1); } g.restore(); };
    const shelf = (x, y, w) => { R(x, y, w, 1, dark.l); R(x, y + 1, w, 1, dark.b); R(x, y + 2, w, 1, O); R(x + 2, y + 3, 1, 2, O); R(x + w - 3, y + 3, 1, 2, O); };
    const jar = (x, y, w, h, col, lid) => { paint(PX.roundBox(x, y + 2, w, h - 2, 1.5), PX.ramp(col)); paint(PX.roundBox(x + 0.5, y, w - 1, 2, 0.5), PX.ramp(lid)); R(x + 1, y + 4, w - 2, 2, '#f6ecd6'); };
    const pot = (x, y, col) => { paint(PX.roundBox(x, y, 7, 6, 1.5), PX.ramp(col)); paint(PX.union(PX.ellipse(x + 2, y - 1.5, 2.5, 2.5), PX.ellipse(x + 5, y - 3, 2.5, 3), PX.ellipse(x + 3.5, y - 4.5, 2, 2)), PX.ramp('#6aa84f')); };

    // --- 벽지 · 타일 ---
    R(0, 0, LW, cTop, wall.b);
    for (let x = 2; x < LW; x += 5) R(x, 0, 1, tileTop, wall.s);
    for (let y = tileTop, row = 0; y < cTop; y += 4, row++) for (let x = (row % 2) * 2 - 2; x < LW; x += 4) { R(x, y, 4, 4, tile.b); P(x, y, tile.l); R(x + 3, y, 1, 4, tile.s); R(x, y + 3, 4, 1, tile.s); }
    R(0, tileTop - 2, LW, 1, dark.b); R(0, tileTop - 1, LW, 1, O);

    // --- 천장 보 ---
    R(0, 0, LW, 2, dark.s); R(0, 2, LW, 1, O);
    for (let x = 0; x < LW; x += 15) R(x, 0, 1, 2, dark.d);

    // --- 상부장 (위쪽 여유 공간이 있을 때) ---
    const cabB = Y - 3, mid = LW / 2;
    if (cabB > 12) {
      for (let x = 2; x < LW - 2; x += 15) {
        if (x + 14 > mid - 19 && x < mid + 19) continue;              // 가운데는 조명 자리
        const w = Math.min(14, LW - 2 - x); if (w < 7) continue;
        paint(PX.roundBox(x, 4, w, cabB - 4, 0.6), wood, { flat: true });
        R(x + 2, 6, w - 4, cabB - 8, wood.s); R(x + 2, 6, w - 4, 1, wood.d);
        R(x + w - 4, Math.round((4 + cabB) / 2) - 1, 1, 3, '#f2c860');
      }
    }
    // --- 펜던트 조명 ---
    const lx = Math.floor(mid), ly = Math.max(7, Math.min(Y - 1, 30));
    R(lx, 3, 1, ly - 6, O);
    if (ly > 8) {
      glow(lx, ly + 2, 15, '#ffe2a0', 0.16); glow(lx, ly + 2, 8, '#fff0c8', 0.14);
      paint((x, y) => { const px = x + 0.5, py = y + 0.5; return py >= ly - 4 && py <= ly + 0.5 && Math.abs(px - lx - 0.5) <= 2 + (py - (ly - 4)) * 1.3; }, PX.ramp('#4a7a62'));
      paint(PX.ellipse(lx + 0.5, ly + 1.3, 1.8, 1.2), PX.ramp('#fff3cf'), { outline: null });
    }

    // --- 왼쪽 선반 (병 · 화분) + 걸린 조리도구 ---
    const sx = X + 2;
    shelf(sx, Y + 12, 27); jar(sx + 2, Y + 4, 6, 8, '#e2483a', '#f2c860'); jar(sx + 10, Y + 6, 5, 6, '#7a2e24', '#e2483a'); pot(sx + 18, Y + 6, '#c86a4a');
    R(sx, Y + 19, 27, 1, O); R(sx, Y + 20, 27, 1, steel.s);
    R(sx + 4, Y + 21, 1, 6, O); paint(PX.ellipse(sx + 4.5, Y + 29, 2.6, 2.2), steel);
    R(sx + 11, Y + 21, 1, 4, O); paint(PX.roundBox(sx + 9, Y + 25, 5, 6, 1), PX.ramp('#c48a56'));
    R(sx + 21, Y + 21, 1, 2, O); paint(PX.ellipse(sx + 21.5, Y + 27.5, 4.6, 4.6), PX.ramp('#4a4458')); paint(PX.ellipse(sx + 21.5, Y + 27.5, 2.6, 2.6), PX.ramp('#5a5470'), { outline: null, invert: true });

    // --- 오른쪽 창문 + 체크 커튼 ---
    const wx = X + 108, wy = Y + 5;
    paint(PX.roundBox(wx, wy, 24, 24, 1), dark, { flat: true });
    const sky = ['#f6b88a', '#f8c89a', '#fbd8aa', '#fde6be'];
    for (let y = 0; y < 20; y++) R(wx + 2, wy + 2 + y, 20, 1, sky[Math.min(3, (y / 5) | 0)]);
    paint(PX.ellipse(wx + 7, wy + 17, 3.5, 3.5), PX.ramp('#fff0c8'), { outline: null });
    R(wx + 2, wy + 18, 20, 4, '#8aa860'); R(wx + 2, wy + 18, 20, 1, '#a8c47a'); R(wx + 6, wy + 17, 7, 1, '#8aa860');
    R(wx + 11, wy + 2, 2, 20, dark.b); R(wx + 2, wy + 11, 20, 2, dark.b); P(wx + 4, wy + 4, '#fffbe8'); P(wx + 5, wy + 5, '#fffbe8');
    const ck = PX.ramp('#e2584a');
    for (let y = 0; y < 4; y += 2) for (let x = 0; x < 28; x += 2) R(wx - 2 + x, wy - 3 + y, 2, 2, ((x + y) / 2) % 2 ? '#fbf1dc' : ck.b);
    R(wx - 2, wy - 4, 28, 1, O); R(wx - 2, wy + 1, 28, 1, ck.s);
    R(wx - 2, wy + 24, 28, 1, dark.l); R(wx - 2, wy + 25, 28, 1, O);
    pot(wx + 14, wy + 18, '#e8a050');

    // --- 양옆 여유 공간: 왼쪽 냉장고 · 오른쪽 화분 선반 ---
    if (X > 12) {
      const fw = Math.min(X - 4, 27), fx = X - fw - 2, ft = Math.max(5, Y - 10);
      paint(PX.roundBox(fx, ft, fw, cFront - ft, 1.5), PX.ramp('#8ab0d8'), { flat: true });
      R(fx + 1, ft + Math.round((cFront - ft) * 0.38), fw - 2, 1, O);
      R(fx + fw - 4, ft + 5, 1, 10, O); R(fx + fw - 3, ft + 5, 1, 10, '#e8eef8');
      paint(PX.roundBox(fx + 3, ft + 5, 5, 5, 0.5), PX.ramp('#fff3a0'), { flat: true });
      paint(PX.roundBox(fx + 9, ft + 7, 4, 4, 0.5), PX.ramp('#ffc6d6'), { flat: true });
    }
    if (LW - (X + 135) > 12) {
      const rx0 = X + 137, rw = Math.min(LW - rx0 - 2, 27);
      for (let k = 0; k < 3; k++) { const yy = Y + 10 + k * 17; shelf(rx0, yy, rw); pot(rx0 + 3 + k * 3, yy - 6, ['#c86a4a', '#e8a050', '#c86a4a'][k]); if (rw > 18) jar(rx0 + rw - 8, yy - 8, 6, 8, ['#f2c860', '#f6ecd6', '#5a86c8'][k], '#e2483a'); }
    }

    // --- 나무 조리대 ---
    R(0, cTop - 1, LW, 1, O);
    for (let y = cTop, i = 0; y < cFront; y += 6, i++) {
      const pl = PX.ramp(['#c48a56', '#bb8250', '#c9925c'][i % 3]), hh = Math.min(6, cFront - y);
      R(0, y, LW, hh, pl.b); R(0, y, LW, 1, pl.l); if (hh > 1) R(0, y + hh - 1, LW, 1, pl.s);
      for (let k = 0; k < Math.ceil(LW / 30); k++) R((i * 37 + k * 41) % LW, y + 3, 9, 1, pl.s);
    }
    g.fillStyle = 'rgba(42,20,8,0.12)'; g.fillRect(0, cTop, LW, 3);            // 벽 쪽 그늘
    R(0, cFront, LW, 2, dark.b); R(0, cFront, LW, 1, dark.l); R(0, cFront + 2, LW, 1, O);

    // --- 하부장 (아래 여유 공간이 있을 때) ---
    const lowTop = cFront + 3;
    if (LH - lowTop > 5) {
      R(0, lowTop, LW, LH - lowTop, dark.d);
      const n = Math.max(3, Math.round(LW / 34)), dw = LW / n, hgt = LH - lowTop - 2;
      for (let k = 0; k < n; k++) {
        const dx = Math.round(k * dw) + 2, w = Math.round(dw) - 4;
        paint(PX.roundBox(dx, lowTop + 1, w, hgt, 0.6), k === Math.floor(n / 2) ? PX.ramp('#e8963a') : dark, { flat: true });
        R(dx + Math.floor(w / 2) - 2, lowTop + 3, 4, 1, '#f2c860');
      }
    }

    // --- 조리대 위 소품 (모두 같은 도트 크기) ---
    PX.blit(g, PX.flourSack(), X + 2, Y + 41);
    jar(X + 25, Y + 58, 6, 8, '#7a2e24', '#e2483a');
    PX.blit(g, PX.waterJug(), X + 113, Y + 42);
    pot(X + 124, Y + 60, '#c86a4a');

    // --- 전체를 감싸는 따뜻한 빛 ---
    g.fillStyle = 'rgba(255,176,112,0.06)'; g.fillRect(0, 0, LW, LH);
    g.fillStyle = 'rgba(42,20,8,0.14)'; g.fillRect(0, 0, 2, LH); g.fillRect(LW - 2, 0, 2, LH);

    const [c, cg] = PX.layer(W, H);
    cg.drawImage(b, 0, 0, W, H);
    return c;
  },

  drawPrepCanvas(ctx, cvs, tick) {
    this.fitPrepCanvas(cvs);
    const key = `${cvs.width}x${cvs.height}`;
    if (this._kitchenKey !== key) { this._kitchenBg = this.buildKitchenBg(cvs.width, cvs.height, this.offX, this.offY); this._kitchenKey = key; }
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    ctx.drawImage(this._kitchenBg, 0, 0);
    ctx.save(); ctx.translate(this.offX, this.offY);
    if (this.currentTab === 'batter') this.drawBatterWorkbench(ctx, cvs, tick);
    else if (this.currentTab === 'filling') this.drawFillingWorkbench(ctx, cvs, tick);
    else if (this.currentTab === 'sub1') { if (GameState.isWarmSeason()) this.drawBingsuWorkbench(ctx, cvs, tick); else this.drawOdengWorkbench(ctx, cvs, tick); }
    else if (this.currentTab === 'sub2') this.drawSub2Workbench(ctx, cvs, tick);
    ctx.restore();
  },

  // 위 안내 띠 · 아래 상태 카드
  drawTopHint(ctx, text) {
    this.card(ctx, 96, 6, 348, 22, '#e8b46a');
    ctx.font = '12px DungGeunMo'; ctx.fillStyle = this.INK_TEXT;
    ctx.save(); ctx.textAlign = 'center'; PXI.fillText(ctx, text, 270, 21); ctx.restore();
  },
  drawGuideBar(ctx, text, accent = '#e8b46a', color = null) {
    this.card(ctx, 40, 302, 460, 36, accent);
    ctx.font = '13px DungGeunMo'; ctx.fillStyle = color || this.INK_TEXT;
    ctx.save(); ctx.textAlign = 'center'; PXI.fillText(ctx, text, 270, 325); ctx.restore();
  },
  // 붓는 줄기 (물·시럽·우유) — 도트 2칸 굵기
  pourStream(ctx, x, y0, y1, col, hi) {
    const X = this.snap(x), Y0 = this.snap(y0), h = Math.max(8, this.snap(y1) - Y0);
    ctx.fillStyle = col; ctx.fillRect(X - 4, Y0, 8, h);
    ctx.fillStyle = hi; ctx.fillRect(X - 4, Y0, 4, h);
  },

  // ===== 1. 반죽: 파란 줄무늬 도자기 볼 =====
  drawBatterWorkbench(ctx, cvs, tick) {
    const A = Art, O = this.O, b = this.bowl, T = this.INK_TEXT;
    const visc = this.getBowlViscosity(), totalVol = b.flourG + b.waterMl;
    const volPct = Math.min(100, Math.round((totalVol / b.maxVolume) * 100));
    const isReady = b.mixProgress >= 90 && !b.isFailed;

    // 도자기 볼 (도트 4배) — 상태에 따라 반죽 색·밀가루 더미·휘젓는 결
    const waterHeavy = b.waterMl > b.flourG;
    const st = totalVol === 0 ? 'empty' : (b.isFailed || isReady) ? 'ready' : (b.mixProgress > 5 ? 'mixing' : 'flour');
    const fill = b.isFailed ? '#9a7a62' : isReady ? '#f0b85a' : waterHeavy ? '#bfe2f2' : '#f6e2b0';
    const bowlImg = st === 'mixing'
      ? PX.mixingBowl('mixing', tick, { fill })
      : this.memo(`bowl|${st}|${fill}|${b.flourG > 0}|${b.isFailed}`, () => PX.mixingBowl(st, 0, { fill, mound: b.flourG > 0, failed: b.isFailed }));
    const g = this.lo();
    PX.blit(g, bowlImg, 34, 30);
    if (totalVol > 0 && !b.isFailed && waterHeavy && b.mixProgress < 40) for (let k = 0; k < 4; k++) PX.put(g, 48 + ((Math.floor(tick / 3) + k * 11) % 38), 40 + (k % 2) * 2, '#ffffff');
    if (isReady && tick % 30 < 15) [[50, 37], [68, 42], [84, 38]].forEach(([x, y]) => { PX.put(g, x, y, '#fffbe8'); PX.put(g, x - 1, y, '#fffbe8'); PX.put(g, x + 1, y, '#fffbe8'); PX.put(g, x, y - 1, '#fffbe8'); PX.put(g, x, y + 1, '#fffbe8'); });
    this.flushLo(ctx);

    this.drawTopHint(ctx, '👈 밀가루 포대 · 물병 · 거품기를 볼 위로 드래그!');

    // 정보 카드
    this.card(ctx, 120, 36, 300, 86, '#7ab0d8');
    ctx.font = '12px DungGeunMo';
    ctx.fillStyle = T; ctx.fillText(`밀가루 ${b.flourG}g (${Math.floor(b.flourG / 2)}회분)`, 152, 56);
    ctx.fillText(`물 ${b.waterMl}ml`, 300, 56);
    ctx.fillStyle = volPct >= 85 ? '#c8402a' : T; ctx.fillText(`채움 ${totalVol}/${b.maxVolume} (${volPct}%)`, 152, 75);
    this.uiIcon(ctx, '🌾', 128, 42); this.uiIcon(ctx, '💧', 276, 42);
    let viscText = '재료를 부어 주세요', viscCol = '#8a7a6a';
    if (totalVol > 0) {
      if (visc < 22) { viscText = `${visc}% · 너무 묽어요!`; viscCol = '#c8402a'; }
      else if (visc <= 44) { viscText = `${visc}% · 바삭한 반죽`; viscCol = '#3a7ab8'; }
      else if (visc <= 60) { viscText = `${visc}% · 황금 찰기`; viscCol = '#c8861a'; }
      else if (visc <= 78) { viscText = `${visc}% · 폭신한 반죽`; viscCol = '#b0602a'; }
      else { viscText = `${visc}% · 너무 되직해요!`; viscCol = '#c8402a'; }
    }
    ctx.fillStyle = viscCol; ctx.fillText(`농도 ${viscText}`, 152, 95);
    // 농도 눈금 (안전 22~78 · 황금 44~60)
    const gx = 300, gy = 70, gw = 108;
    A.R(ctx, gx - 1, gy - 1, gw + 2, 9, O); A.R(ctx, gx, gy, gw, 7, '#e8d8c0');
    A.R(ctx, gx + gw * 0.22, gy, gw * 0.56, 7, '#9fd0a0'); A.R(ctx, gx + gw * 0.44, gy, gw * 0.16, 7, '#f2c860');
    // ★ 오늘 장사할 동네 손님이 좋아하는 농도 (분홍 괄호) — 반죽할 때 미리 맞출 수 있게
    const city = (typeof DriveScene !== 'undefined' && DriveScene.CITIES[GameState.currentCityKey || 'rural']) || null;
    if (city && city.prefViscosity) {
      const [lo, hi] = city.prefViscosity, px0 = gx + gw * lo / 100, px1 = gx + gw * hi / 100;
      A.R(ctx, px0, gy - 4, px1 - px0, 2, '#e2487a'); A.R(ctx, px0, gy - 4, 2, 5, '#e2487a'); A.R(ctx, px1 - 2, gy - 4, 2, 5, '#e2487a');
      const ok = totalVol > 0 && visc >= lo && visc <= hi;
      ctx.font = '11px DungGeunMo'; ctx.fillStyle = ok ? '#2a7a3a' : '#c8407a';
      PXI.fillText(ctx, `${city.icon} 동네 손님 취향: 농도 ${lo}~${hi}%${ok ? ' ✔ 딱 맞아요' : ''}`, 152, 113);
      ctx.font = '12px DungGeunMo';
    }
    if (totalVol > 0) { const mx = gx + Math.min(gw - 3, gw * visc / 100); A.R(ctx, mx - 1, gy - 3, 4, 13, O); A.R(ctx, mx, gy - 2, 2, 11, '#ffffff'); }

    // 섞임 게이지 (볼 아래)
    const cx = 270, mx = 160, my = 272, mw = 220;
    A.R(ctx, mx - 2, my - 2, mw + 4, 16, O); A.R(ctx, mx, my, mw, 12, '#fbf1dc');
    A.R(ctx, mx + 1, my + 1, Math.round((Math.min(100, b.mixProgress) / 100) * (mw - 2)), 10, b.isFailed ? '#e2483a' : (isReady ? '#6ac07a' : '#f2b84a'));
    A.R(ctx, mx + Math.round(0.9 * mw), my - 2, 2, 16, O);
    ctx.font = '11px DungGeunMo'; ctx.fillStyle = T; ctx.save(); ctx.textAlign = 'center'; ctx.fillText(`섞임 ${Math.min(100, Math.round(b.mixProgress))}%`, cx, my + 10); ctx.restore();
    if (isReady) {
      this.card(ctx, 150, 120, 240, 26, '#6ac07a');
      ctx.font = '13px DungGeunMo'; ctx.fillStyle = '#2a7a3a'; ctx.save(); ctx.textAlign = 'center'; PXI.fillText(ctx, '👆 볼을 터치해 주전자에 담기!', 270, 138); ctx.restore();
    }

    // 손에 든 도구 (같은 4배 도트)
    const px = this.pointerX, py = this.pointerY;
    if (this.activeTool === 'flour' && this.canUseToolNow('flour')) {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 10; i++) ctx.fillRect(this.snap(px - 4 + Math.sin(tick * 0.3 + i) * 7), this.snap(py + 40 + ((tick * 5 + i * 9) % 70)), 4, 4);
      this.blit4(ctx, this.memo('flourSack', () => PX.flourSack()), px - 44, py - 56);
    } else if (this.activeTool === 'water' && this.canUseToolNow('water')) {
      const jx = this.snap(px - 16), jy = this.snap(py - 44);
      this.pourStream(ctx, jx + 8, jy + 16, 160, '#7cc8f0', '#e0f6ff');
      this.blit4(ctx, this.memo('waterJug', () => PX.waterJug()), jx, jy);
    } else if (this.activeTool === 'whisk' && this.canUseToolNow('whisk')) {
      this.blit4(ctx, this.memo('whisk', () => PX.whisk()), px - 32, py - 72);
    }

    this.drawGuideBar(ctx, this.getMixingStatusMessage(), b.isFailed ? '#e2483a' : (isReady ? '#6ac07a' : '#e8b46a'), b.isFailed ? '#c8402a' : (isReady ? '#2a7a3a' : null));
  },

  // ===== 2. 속재료: 베이킹 트레이에 한 덩이씩 =====
  // 트레이 그림 (도트 83×42칸): 손잡이 · 테두리 · 오목한 칸 · 칸마다 한 덩이
  trayLayout(maxTub) {
    const rows = maxTub <= 15 ? 3 : 5, cols = Math.ceil(maxTub / rows);
    const cw = 65 / cols, chh = 27 / rows, r = Math.max(1.6, Math.min(cw, chh) / 2 - 0.8);
    return { rows, cols, cw, chh, r, cell: (i) => [9 + cw * ((i % cols) + 0.5), 7 + chh * (((i / cols) | 0) + 0.5)] };
  },
  makeTray(maxTub, filled, col) {
    const L = this.trayLayout(maxTub), steel = PX.ramp('#c8ccd8'), well = PX.ramp('#a8aebe'), fill = PX.ramp(col);
    return this.piece(`tray|${maxTub}|${filled}|${col}`, 83, 42, (g, paint) => {
      PX.groundShadow(g, 41.5, 40, 36, 1.4);
      paint(PX.roundBox(0.5, 15, 5, 9, 1.5), steel); paint(PX.roundBox(77.5, 15, 5, 9, 1.5), steel);
      paint(PX.roundBox(4, 2, 75, 37, 2), steel, { flat: true });
      paint(PX.roundBox(7, 5, 69, 31, 1), well, { invert: true, outline: steel.d });
      for (let i = 0; i < maxTub && i < L.rows * L.cols; i++) {
        const [cx, cy] = L.cell(i);
        if (i < filled) paint(PX.ellipse(cx, cy, L.r, L.r * 0.9), fill, { spec: [[Math.floor(cx - L.r * 0.4), Math.floor(cy - L.r * 0.4)]] });
        else paint(PX.ellipse(cx, cy, L.r, L.r * 0.9), PX.ramp('#bcc2cc'), { invert: true, outline: well.s });
      }
    });
  },
  drawFillingWorkbench(ctx, cvs, tick) {
    const A = Art, O = this.O, T = this.INK_TEXT, p = GameState.prepared, rm = GameState.rawMaterials;
    const maxTub = GameState.getMaxCapacity('tub');
    const meta = {
      redbean: { label: '통팥', col: '#7a2e24', val: p.redbeanTub, ico: '🫘' },
      cream:   { label: '슈크림', col: '#f2c860', val: p.creamTub, ico: '🍮' },
      pizza:   { label: '피자앙금', col: '#d8402a', val: p.pizzaTub, ico: '🍕' },
      octopus: { label: '문어', col: '#a85ad8', val: p.octopusTub, ico: '🐙' },
      shrimp:  { label: '새우', col: '#ff8a4a', val: p.shrimpTub, ico: '🦐' }
    }[this.fillingType] || { label: '통팥', col: '#7a2e24', val: p.redbeanTub, ico: '🫘' };
    const gName = { low: '하급', mid: '중급', high: '상급' }[this.selectedGrade] || '중급';
    const remainG = (rm[this.fillingType] && rm[this.fillingType][this.selectedGrade]) || 0;
    const filled = Math.min(maxTub, meta.val || 0);

    // 베이킹 트레이 (도트 4배)
    const g = this.lo();
    PX.blit(g, this.makeTray(maxTub, filled, meta.col), 26, 30);
    this.flushLo(ctx);
    this.drawTopHint(ctx, `👈 짤주머니를 트레이 위에서 꾹! (${gName} ${meta.label} 남은 ${remainG}g)`);

    // 개수 라벨
    const tx = 120, ty = 128, tw = 300, th = 150;
    this.card(ctx, tx + 70, ty + th + 6, 160, 18, '#7ab0d8');
    ctx.font = '12px DungGeunMo'; ctx.fillStyle = T; ctx.save(); ctx.textAlign = 'center'; ctx.fillText(`${meta.label} ${filled} / ${maxTub}개분`, tx + tw / 2, ty + th + 19); ctx.restore();

    // 짤주머니 (재료 색이 비쳐 보임) — 깍지 끝이 손가락 위치 바로 아래
    const bagX = Math.max(150, Math.min(390, this.pointerX)), bagY = Math.max(55, Math.min(120, this.pointerY));
    const squeezing = this.activeTool === 'piping' && this.canUseToolNow('piping');
    if (remainG > 0) {
      const tipY = bagY + 16;
      if (squeezing) {
        const L = this.trayLayout(maxTub), nextIdx = Math.min(filled, maxTub - 1), ty2 = (30 + L.cell(nextIdx)[1]) * 4;
        this.pourStream(ctx, bagX, tipY, ty2, meta.col, Art.mix(meta.col, '#ffffff', 0.35));
      }
      const wob = squeezing ? Math.round(Math.sin(tick * 0.5)) * 4 : 0;
      this.blit4(ctx, this.memo('bag|' + meta.col, () => PX.pipingBag(meta.col)), bagX - 44 + wob, tipY - 124);
      const ic = typeof PXI !== 'undefined' && PXI.canvas(meta.ico, 4);
      if (ic) ctx.drawImage(ic, this.snap(bagX + 40), this.snap(bagY - 64));
      // 짜기 게이지
      A.R(ctx, bagX - 30, bagY + 22, 60, 9, O); A.R(ctx, bagX - 29, bagY + 23, 58, 7, '#fbf1dc');
      A.R(ctx, bagX - 29, bagY + 23, Math.round((this.piping.squeezeAccum / 100) * 58), 7, '#6ac07a');
    } else {
      this.card(ctx, 150, 60, 240, 30, '#e2483a');
      ctx.font = '12px DungGeunMo'; ctx.fillStyle = '#c8402a'; ctx.save(); ctx.textAlign = 'center';
      ctx.fillText(`${gName} ${meta.label} 재료가 다 떨어졌어요 (0g)`, 270, 80); ctx.restore();
    }

    this.drawGuideBar(ctx, `${p.mainPanType === 'takoyaki' ? '🐙 타코야끼 판' : '🐟 붕어빵 틀'} · 2g마다 한 덩이씩 채워져요`, '#7ab0d8');
  },

  // ===== 3-겨울. 어묵 도마 =====
  odengBench() {
    return this.piece('odengBench', 135, 90, (g, paint) => {
      const wood = PX.ramp('#e0b07a'), r = Art.mk(9);
      PX.groundShadow(g, 67.5, 72.5, 32, 1.5);
      paint(PX.roundBox(35, 10, 65, 62, 2), wood, { flat: true });
      for (let k = 0; k < 16; k++) { const x = 37 + (r() * 8 | 0), y = 12 + (r() * 58 | 0); PX.rect(g, x, y, Math.min(97 - x, 8 + (r() * 36 | 0)), 1, wood.s); }
      paint(PX.ellipse(94.5, 15.5, 2, 2), PX.ramp('#a8703a'), { invert: true });
      PX.blit(g, PX.flourSack({ cloth: '#f6e0b0', mark: '#d8913a', band: '#e2483a' }), 80, 46);    // 어묵 봉지
      for (let pp = 0; pp <= 100; pp += 3) PX.put(g, Math.round(67.5 + Math.sin((pp / 100) * Math.PI * 5) * 10.5), Math.round(14.5 + (pp / 100) * 54), '#fff4dc');
      PX.rect(g, 66, 12, 3, 59, PX.O); PX.rect(g, 67, 13, 1, 57, '#f3d5b5');                      // 꼬치
    });
  },
  fishcake() {
    return this.piece('fishcake', 25, 11, (g, paint) => {
      const c = PX.ramp('#e8a850');
      const m = (x, y) => { const dx = x - 2; if (dx < 0 || dx >= 21) return false; const up = ((dx / 3) | 0) % 2 ? 1 : -1; return y >= 3 + up && y <= 7 + up; };
      paint(m, c);
      for (let s = 1; s < 7; s++) for (let y = 1; y < 10; y++) if (m(2 + s * 3, y) && m(1 + s * 3, y)) PX.put(g, 2 + s * 3, y, c.s);   // 접힌 결
      PX.rect(g, 11, 1, 3, 9, PX.O); PX.rect(g, 12, 2, 1, 7, '#f3d5b5');                                  // 꼬치가 지나감
    });
  },
  drawOdengWorkbench(ctx, cvs, tick) {
    const ow = this.odengWork;
    const g = this.lo();
    PX.blit(g, this.odengBench(), 0, 0);
    const pinned = Math.floor((ow.progress / 100) * 5);
    for (let i = 0; i < pinned; i++) PX.blit(g, this.fishcake(), 55, 15 + i * 10);
    this.flushLo(ctx);
    this.drawTopHint(ctx, '🍢 손잡이를 잡고 아래로 쭉! 1봉지 = 12꼬치');
    if (ow.packLoaded) {
      const pulse = Math.round(Math.sin(tick * 0.12) * 2);
      this.card(ctx, ow.handleX - 80 - pulse, ow.handleY - 22, 160 + pulse * 2, 44, '#f2c860');
      ctx.font = '14px DungGeunMo'; ctx.fillStyle = '#5a3a10'; ctx.save(); ctx.textAlign = 'center';
      ctx.fillText(`▼ 아래로 쭈욱! ${ow.progress}%`, ow.handleX, ow.handleY + 5); ctx.restore();
    }
    this.drawGuideBar(ctx, ow.guideMsg);
  },

  // ===== 3-여름. 빙수기 =====
  bingsuMachine() {
    return this.piece('bingsuMachine', 135, 90, (g, paint) => {
      const steel = PX.ramp('#c8ccd8');
      PX.groundShadow(g, 67.5, 51, 20, 1.3);
      paint(PX.roundBox(57, 11, 21, 11, 1.5), PX.ramp('#e8f6ff'));
      const cube = PX.iceCube(3); for (let k = 0; k < 4; k++) PX.blit(g, cube, 59 + k * 4, 13 + (k % 2));
      paint(PX.roundBox(50, 20, 35, 28, 2.5), PX.ramp('#7ad0c8'), { spec: [[52, 23], [52, 24], [52, 25]] });
      PX.rect(g, 55, 26, 25, 1, PX.ramp('#7ad0c8').s);
      paint(PX.roundBox(85, 24, 7, 3, 0.8), steel); paint(PX.roundBox(90, 21, 3, 8, 1), PX.ramp('#e2483a'));
      paint(PX.roundBox(62, 46, 11, 4, 1), PX.ramp('#4aa8a0'));
    });
  },
  drawBingsuWorkbench(ctx, cvs, tick) {
    const O = this.O, T = this.INK_TEXT, p = GameState.prepared, maxCap = GameState.getMaxCapacity('tub');
    const SY = { melonSyrup: '#6ad08a', strawSyrup: '#ff5a6a', chocoSyrup: '#7a4a3a' };
    const g = this.lo(); PX.blit(g, this.bingsuMachine(), 0, 0); this.flushLo(ctx);
    this.drawTopHint(ctx, '👈 각얼음과 시럽병을 빙수기로 드래그!');
    // 간 얼음 그릇 · 시럽 3종 개수
    this.card(ctx, 120, 210, 300, 80, '#7ab0d8');
    ctx.font = '12px DungGeunMo'; ctx.fillStyle = T;
    this.uiIcon(ctx, '🍧', 140, 232); ctx.fillText(`간 얼음 ${p.shavedIceBowls}/${maxCap}`, 132, 282);
    [['melonSyrup', p.melonTub, 240], ['strawSyrup', p.strawTub, 300], ['chocoSyrup', p.chocoTub, 360]].forEach(([k, v, x]) => {
      PX.blit(ctx, this.memo('bottle|' + k, () => PX.bottle(SY[k])), x - 12, 226, 2); ctx.fillText(`${v}/${maxCap}`, x - 12, 282);
    });
    const px = this.pointerX, py = this.pointerY;
    if (this.activeTool === 'bingsuIce' && this.canUseToolNow('bingsuIce')) {
      this.blit4(ctx, this.memo('cube5', () => PX.iceCube(5)), px - 16, py - 16); this.blit4(ctx, this.memo('cube4', () => PX.iceCube(4)), px + 12, py + 4);
    } else if (this.activeTool === 'bingsuSyrup' && this.canUseToolNow('bingsuSyrup')) {
      const col = SY[this.bingsuFlavor] || SY.melonSyrup;
      this.pourStream(ctx, px, py + 32, 46 + 30, col, Art.mix(col, '#ffffff', 0.35));
      this.blit4(ctx, this.memo('bottle|' + this.bingsuFlavor, () => PX.bottle(col)), px - 24, py - 44);
    }
    this.drawGuideBar(ctx, '각얼음 1개 = 빙수 12그릇 · 시럽 2g = 토핑 1그릇', '#7ab0d8');
  },

  // ===== 4. 호떡 꿀설탕(겨울) / 소프트콘(여름) =====
  coneMachine() {
    return this.piece('coneMachine', 135, 90, (g, paint) => {
      const steel = PX.ramp('#c8ccd8');
      PX.groundShadow(g, 67.5, 40.5, 15, 1.2);
      paint(PX.roundBox(55, 10, 25, 30, 2.5), PX.ramp('#fbfbff'), { spec: [[57, 13], [57, 14], [57, 15]] });
      paint(PX.roundBox(58, 13, 19, 10, 1), PX.ramp('#c8ecff'), { invert: true });
      paint(PX.roundBox(64.5, 26, 6, 5.5, 1), steel); paint(PX.roundBox(72.5, 25, 2.5, 6.5, 1), PX.ramp('#e2483a'));
    });
  },
  coneIcon(on) {
    return this.piece('cone|' + on, 7, 11, (g, paint) => {
      const cone = (x, y) => { const px = x + 0.5, py = y + 0.5; return py >= 5 && py <= 10.5 && Math.abs(px - 3.5) <= 2.6 - (py - 5) * 0.42; };
      paint(cone, PX.ramp(on ? '#e8b46a' : '#c8bca8'));
      if (on) { paint(PX.union(PX.ellipse(3.5, 4.2, 2.6, 1.6), PX.ellipse(3.5, 2.4, 1.6, 1.3)), PX.ramp('#fff8f0')); }
    });
  },
  sugarBowl(ratio) {
    const lv = Math.round(Math.min(1, ratio) * 8);
    return this.piece('sugarBowl|' + lv, 135, 90, (g, paint) => {
      const bw = PX.ramp('#c8945a');
      PX.groundShadow(g, 67.5, 51, 26, 1.6);
      paint(PX.ellipse(67.5, 37.5, 27.5, 12.5), bw);
      paint(PX.ellipse(67.5, 36.5, 24, 10), PX.ramp('#8a5a32'), { invert: true, outline: bw.d });
      if (lv > 0) {
        const rx = 21 * lv / 8, ry = Math.max(1.5, rx * 0.4);
        paint(PX.ellipse(67.5, 37, rx, ry), PX.ramp('#8b4513'), { flat: true, outline: null });
        const rr = Art.mk(4); for (let k = 0; k < lv * 4; k++) { const x = Math.round(67.5 - rx * 0.8 + rr() * rx * 1.6), y = Math.round(37 - ry * 0.6 + rr() * ry * 1.2); PX.put(g, x, y, k % 3 ? '#c98a4a' : '#ffd27a'); }
      }
      PX.blit(g, PX.flourSack({ cloth: '#e8c890', mark: '#8b4513', band: '#c8402a' }), 90, 48);    // 꿀설탕 봉지
    });
  },
  drawSub2Workbench(ctx, cvs, tick) {
    const T = this.INK_TEXT, p = GameState.prepared, isWarm = GameState.isWarmSeason();
    const maxCap = GameState.getMaxCapacity(isWarm ? 'odeng' : 'tub');
    const curVal = isWarm ? p.icecreamMixCups : p.hotteokSugarTub;
    const g = this.lo();
    if (isWarm) {
      // 소프트콘 기계 + 원액 높이 + 준비된 콘 개수만큼 콘
      PX.blit(g, this.coneMachine(), 0, 0);
      const lvH = Math.round(8 * Math.min(1, curVal / maxCap));
      if (lvH > 0) { PX.rect(g, 59, 22 - lvH, 17, lvH, '#fff8e8'); PX.rect(g, 59, 22 - lvH, 17, 1, '#ffffff'); }
      const show = Math.min(maxCap, 20);
      for (let i = 0; i < show; i++) PX.blit(g, this.coneIcon(i < curVal), 37 + (i % 10) * 6, 43 + ((i / 10) | 0) * 8);
    } else {
      PX.blit(g, this.sugarBowl(curVal / maxCap), 0, 0);
    }
    this.flushLo(ctx);
    this.drawTopHint(ctx, isWarm ? '👈 우유팩을 냉각 탱크로 드래그!' : '👈 꿀설탕 봉지를 설탕 그릇으로 드래그!');
    this.card(ctx, 170, 238, 200, 50, isWarm ? '#7ab0d8' : '#e8b46a');
    ctx.font = '13px DungGeunMo'; ctx.fillStyle = T; ctx.save(); ctx.textAlign = 'center';
    ctx.fillText(isWarm ? '소프트콘 원액' : '호떡 꿀설탕', 270, 258);
    ctx.fillText(`${curVal} / ${maxCap}${isWarm ? '콘' : '개분'}`, 270, 278); ctx.restore();
    const px = this.pointerX, py = this.pointerY;
    if ((this.activeTool === 'hotteokSugar' && this.canUseToolNow('hotteokSugar')) || (this.activeTool === 'milkMix' && this.canUseToolNow('milkMix'))) {
      this.pourStream(ctx, px, py + 28, isWarm ? 60 : 140, isWarm ? '#ffffff' : '#8b4513', isWarm ? '#f4f0e8' : '#b86a2a');
      const img = isWarm ? this.memo('carton', () => PX.carton()) : this.memo('sugarSack', () => PX.flourSack({ cloth: '#e8c890', mark: '#8b4513', band: '#c8402a' }));
      this.blit4(ctx, img, px - img.width * 2, py - img.height * 4 + 24);
    }
    this.drawGuideBar(ctx, isWarm ? '우유원액 4g = 소프트콘 1개' : '꿀설탕 2g = 호떡 1개 (영업 때 반죽과 함께 사용)');
  }
});

// 짤주머니 도트 (Sprites 에 추가 등록)
(() => {
  const O = Sprites.O;
  const rows = [
    '................',
    '..oooooooooooo..',
    '..owwwwwwwwwwo..',
    '..owwwwwwwwwso..',
    '..oooooooooooo..',
    '...ohffffffso...',
    '...ohffffffso...',
    '....ohffffso....',
    '....ohffffso....',
    '.....ohffso.....',
    '.....ohffso.....',
    '......offo......',
    '......omno......',
    '......omno......',
    '.......oo.......',
    '................'
  ];
  const draw0 = Sprites.draw;
  Sprites.draw = function (ctx, name, x, y, scale = 3, palOver = null) {
    if (name !== 'pipingBag') return draw0(ctx, name, x, y, scale, palOver);
    const pal = Object.assign({ o: O, w: '#ffffff', f: '#7a2e24', h: '#a85a48', s: '#5a1e18', m: '#eef0f6', n: '#9aa0b0' }, palOver || {});
    rows.forEach((row, ry) => { for (let rx = 0; rx < row.length; rx++) { const col = pal[row[rx]]; if (!col) continue; ctx.fillStyle = col; ctx.fillRect(Math.round(x + rx * scale), Math.round(y + ry * scale), scale, scale); } });
  };
})();

// ===== 왼쪽 재료 카드에 도트 아이콘 붙이기 =====
(() => {
  const iconFor = (tool, grade, card) => {
    const P = PrepScene;
    if (tool === 'flour') return Sprites.url('flour', 2);
    if (tool === 'water') return Sprites.url('jug', 2);
    if (tool === 'whisk') return Sprites.url('whisk', 2);
    if (tool === 'piping') return Sprites.url(P.fillingType, 2);
    if (tool === 'bingsuIce') return null;
    if (tool === 'bingsuSyrup') return Sprites.url(P.bingsuFlavor, 2);
    if (tool === 'hotteokSugar') return Sprites.url('hotteokSugar', 2);
    if (tool === 'milkMix') return Sprites.url('milkMix', 2);
    if (tool === 'odeng') return Sprites.url('odengPack', 2);
    return null;
  };
  const orig = PrepScene.renderLeftShelf;
  PrepScene.renderLeftShelf = function () {
    orig.call(this);
    const shelf = document.getElementById('prepLeftShelfBody'); if (!shelf) return;
    shelf.querySelectorAll('.shelf-item-card').forEach((card) => {
      const attr = card.getAttribute('onpointerdown') || '', click = card.getAttribute('onclick') || '';
      const m = attr.match(/startShelfDrag\(event,\s*'(\w+)'/);
      const tool = m ? m[1] : (click.includes('selectGrade') ? 'odeng' : null);
      const src = tool && iconFor(tool, null, card);
      if (!src || card.querySelector('.shelf-icon')) return;
      const img = document.createElement('img'); img.className = 'shelf-icon'; img.src = src; img.alt = '';
      const body = document.createElement('div'); body.className = 'shelf-card-body';
      while (card.firstChild) body.appendChild(card.firstChild);
      card.appendChild(img); card.appendChild(body); card.classList.add('with-icon');
    });
  };
})();
