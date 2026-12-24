/* =========================================================
   🍳 cook_art.js — 영업 화면 조리대(붕어빵틀·타코야끼판·어묵 트레이·
   호떡 철판·빙수기·소프트콘) 픽셀 아트 + 짧은 알림 문구
   - 게임 규칙(shop.js)은 그대로 두고 "그림"과 "표시"만 바꿉니다.
   - 굽기 정도는 색깔로만 보여주고, 뒤집기/완성 순간에만
     "뒤집기 ×2" 같은 문구가 잠깐 떠오릅니다.
   ========================================================= */
const CookArt = {
  W: 34, H: 24,
  cache: {},
  OUT: '#3b2416',

  // 굽기 단계별 색 (0 생반죽 → 6 탄 것)
  BAKE: [
    { b: '#f6e6b4', s: '#e2c98a', h: '#fff7dc' },
    { b: '#f3d084', s: '#dcae58', h: '#fbe6ad' },
    { b: '#eeb057', s: '#cf8a35', h: '#f9d38a' },
    { b: '#de8f33', s: '#b5681f', h: '#f4b85c' },
    { b: '#c46c22', s: '#8e4615', h: '#dc8c40' },
    { b: '#6e3418', s: '#47200e', h: '#8c4a24' },
    { b: '#2c1d17', s: '#18100c', h: '#43302a' }
  ],
  DOUGH: { b: '#f4efe2', s: '#ddd3bd', h: '#ffffff' },
  FILL: { redbean: '#5a2018', cream: '#ffe08a', pizza: '#e0402a', octopus: '#8a3a6a', shrimp: '#ff8a5a' },

  level(pct) {
    if (pct < 25) return 0;
    if (pct < 45) return 1;
    if (pct < 66) return 2;
    if (pct < 78) return 3;
    if (pct < 86) return 4;
    return 5;
  },

  mk(w, h) {
    const c = document.createElement('canvas');
    c.width = w || this.W; c.height = h || this.H;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    return [c, g];
  },
  px(g, x, y, col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); },
  rect(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); },

  // 마스크 모양 칠하기 — 게임 공통 규칙(pixel_kit): 왼쪽 위 빛 · 5단 명암 · 짙은 갈색 외곽선
  shape(g, mask, pal, opt) {
    const o = opt || {};
    const W = g.canvas.width, H = g.canvas.height;
    const outline = o.outline === undefined ? PX.O : o.outline;
    const r = { h: PX.mix(pal.h, '#fffbea', 0.5), l: pal.h, b: pal.b, s: pal.s, d: PX.mix(pal.s, '#3e2244', 0.35) };
    PX.paint(g, W, H, (x, y) => mask(x, y), r, { outline, invert: !!o.invert, flat: !!o.flat });
  },

  smoke(g, frame, heavy) {
    const c = heavy ? 'rgba(70,64,70,0.85)' : 'rgba(235,228,220,0.85)';
    const pts = frame ? [[8, 3], [9, 2], [9, 1], [22, 4], [23, 3], [22, 2], [15, 2], [16, 1]] : [[9, 3], [8, 2], [8, 1], [23, 4], [22, 3], [23, 2], [16, 2], [15, 1]];
    pts.forEach(([x, y], i) => { if (heavy || i < 6) this.px(g, x, y, c); });
  },
  big(g, on, fn) { if (!on) return fn(); g.save(); g.scale(2, 2); fn(); g.restore(); },
  sparkle(g, x, y) {
    const c = '#fffbe6';
    this.px(g, x, y, c); this.px(g, x - 1, y, c); this.px(g, x + 1, y, c); this.px(g, x, y - 1, c); this.px(g, x, y + 1, c);
  },

  /* ---------------- 🐟 붕어빵 (고해상도 68×48 · 화면에는 34×24 칸 크기로 보임) ----------------
     참고: 노릇한 황금색 · 둥근 눈 테두리 · 반달 비늘 · 지느러미 결 · 가장자리 바삭한 날개
     빛은 왼쪽 위 → 홈(눌린 선)은 위쪽이 어둡고, 바로 오른쪽 아래가 빛을 받아 밝게 */
  FW: 84, FH: 53, OY: 2,          // 아이콘용 크기 (붕어 도트 80×49 + 여백)
  PW: 112, PLATE: 92,             // 조리대 그림 가로(판 92 + 손잡이 20) · 무쇠 판 가로
  plateW(g) { return Math.min(g.canvas.width, this.PLATE); },
  ox(g) { return Math.floor((this.plateW(g) - FISH_SPRITE.W) / 2); },
  hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + (s || 0) * 1442695041) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; },
  // ===== 붕어 모양: 사용자가 직접 그린 도트(js/fish_sprite.js)를 한 칸도 바꾸지 않고 그대로 사용 =====
  _sprGrid: null,
  sprGrid() {
    if (!this._sprGrid) {
      const W = FISH_SPRITE.W, H = FISH_SPRITE.H, a = new Int8Array(W * H).fill(-1);
      FISH_SPRITE.ROWS.forEach((row, y) => { for (let x = 0; x < W; x++) { const ch = row[x]; if (ch && ch !== '.') a[y * W + x] = parseInt(ch, 36); } });
      this._sprGrid = { W, H, a };
    }
    return this._sprGrid;
  },
  sprIdx(x, y) { const S = this.sprGrid(); return (x < 0 || y < 0 || x >= S.W || y >= S.H) ? -1 : S.a[y * S.W + x]; },
  fishBodyMask() { return (x, y) => this.sprIdx(x, y) >= 0; },
  fishEdge(px) {
    const x = Math.floor(px), S = this.sprGrid();
    let top = -1, bot = -1;
    for (let y = 0; y < S.H; y++) if (this.sprIdx(x, y) >= 0) { if (top < 0) top = y; bot = y; }
    return top < 0 ? null : { top, bot: bot + 1 };
  },
  fishCrustMask() { return () => false; },
  inPoly(pts, x, y) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  },
  // 굽기 단계별 색: 노릇(3)은 원본 그대로, 나머지는 원본 색을 덜 익은 반죽색 / 탄 갈색 쪽으로 옮김
  _sprPals: {},
  sprPalette(lv) {
    if (this._sprPals[lv]) return this._sprPals[lv];
    const T = { 0: ['#f8ecd2', 0.62], 1: ['#fbe4b2', 0.42], 2: ['#ffe0a0', 0.2], 3: null, 4: ['#9a4214', 0.32], 5: ['#3e1c0c', 0.6], 6: ['#160c08', 0.8] }[lv];
    const pal = FISH_SPRITE.PAL.map((c, i) => {
      if (!T) return c;
      const light = lv <= 2, w = (light && i <= 1) ? T[1] * 0.35 : T[1];   // 덜 익어도 외곽선은 진하게 유지
      return PX.mix(c, T[0], w);
    });
    return (this._sprPals[lv] = pal);
  },
  drawSprite(g, pal) {
    const S = this.sprGrid();
    for (let y = 0; y < S.H; y++) for (let x = 0; x < S.W; x++) { const i = S.a[y * S.W + x]; if (i >= 0) this.px(g, x, y, pal[i]); }
  },
  // 굽기 단계 색 → 5단 명암 (틀에 부은 반죽 윗면에 사용)
  fishRamp(lv) {
    const b = this.BAKE[lv].b;
    if (lv >= 5) return { h: PX.mix(b, '#b0683e', 0.55), l: PX.mix(b, '#8a4a2a', 0.45), b, s: PX.mix(b, '#1a0c08', 0.35), d: PX.mix(b, '#0e0604', 0.55) };
    return { h: PX.mix(b, '#ffe8a8', 0.55), l: PX.mix(b, '#ffd68a', 0.35), b, s: PX.mix(b, '#7a3210', 0.25), d: PX.mix(b, '#4a1c0c', 0.45) };
  },
  fishOutline(lv) { return lv >= 5 ? '#2a140a' : (lv === 4 ? '#5a2a10' : '#7d3b1b'); },
  // 빈 틀 바닥에 희미하게 새겨진 붕어 (원본 도트의 밝기만 따서 쇠 색으로)
  fishDetails(g, R) {
    const map = (i) => (i <= 1 ? R.d : i <= 4 ? R.s : i <= 8 ? R.b : i <= 13 ? R.l : R.h);
    this.drawSprite(g, FISH_SPRITE.PAL.map((_, i) => map(i)));
  },
  ridge(g, inside, x, y, R) { if (inside(x, y)) this.px(g, x, y, R.s); },
  groove(g, inside, x, y, R) { if (inside(x, y)) this.px(g, x, y, R.s); },
  // 무쇠 틀 한 판 (칸마다 하나) — 둥근 모서리 · 왼쪽 위 빛 · 네 귀퉁이 볼트 · 그을린 얼룩
  drawIronPlate(g) {
    const W = this.plateW(g), H = g.canvas.height, CW = g.canvas.width;
    // 옆으로 뻗은 손잡이: 쇠막대 + 나무 손잡이 (틀을 뒤집을 때 잡는 곳)
    if (CW > W) {
      const cy = Math.floor(H / 2) - 2;
      PX.paint(g, CW, H, (x, y) => x >= W - 2 && x < W + 9 && y >= cy && y < cy + 4, { h: '#d8d8e0', l: '#b0b0bc', b: '#8a8a96', s: '#62626e', d: '#44444e' }, { outline: '#1e161a' });
      PX.paint(g, CW, H, PX.roundBox(W + 8, cy - 2, CW - W - 9, 8, 3), PX.ramp('#8a5232'), { outline: '#1e161a' });
      for (let x = W + 11; x < CW - 3; x += 3) this.px(g, x, cy + 3, PX.ramp('#8a5232').s);
    }
    const iron = { h: '#8a7e86', l: '#6e626a', b: '#554a52', s: '#43383f', d: '#2e262c' };
    PX.paint(g, W, H, PX.roundBox(1, 1, W - 2, H - 2, 6), iron, { outline: '#1e161a' });
    for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
      const h = this.hash(x, y, 11);
      if (h < 0.035) this.px(g, x, y, iron.l); else if (h > 0.96) this.px(g, x, y, iron.s);
    }
    // 반죽이 닿는 자리 둘레의 그을린 기름 자국
    const body = this.fishBodyMask();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const bx = x - this.ox(g), by = y - this.OY;
      if (body(bx, by)) continue;
      let near = false;
      for (let d = 1; d <= 3 && !near; d++) near = body(bx - d, by) || body(bx + d, by) || body(bx, by - d) || body(bx, by + d);
      if (near && x > 2 && y > 2 && x < W - 3 && y < H - 3 && this.hash(x, y, 12) > 0.35) this.px(g, x, y, '#3a3036');
    }
    // 네 귀퉁이 볼트
    [[6, 6], [W - 8, 6], [6, H - 8], [W - 8, H - 8]].forEach(([x, y]) => {
      this.px(g, x, y, '#b0a4aa'); this.px(g, x + 1, y, '#8a7e86'); this.px(g, x, y + 1, '#8a7e86'); this.px(g, x + 1, y + 1, '#2e262c');
    });
  },
  drawFishCavity(g, engraved) {
    this.drawIronPlate(g);
    g.save(); g.translate(this.ox(g), this.OY);
    const body = this.fishBodyMask();
    const grow = (x, y) => body(x, y) || body(x - 1, y) || body(x + 1, y) || body(x, y - 1) || body(x, y + 1);
    PX.paint(g, this.FW, this.FH, grow, { h: '#4a3e42', l: '#3e3236', b: '#2e2428', s: '#221a1e', d: '#18121a' }, { outline: '#241a1e', invert: true });
    // 틀 가장자리 위쪽 테두리가 빛을 받아 반짝 (오목한 홈의 아래·오른쪽 벽)
    for (let y = 1; y < this.FH - 1; y++) for (let x = 1; x < this.FW - 1; x++) {
      if (grow(x, y) || !grow(x - 1, y - 1)) continue;
      if (!grow(x - 1, y) && !grow(x, y - 1)) continue;
      this.px(g, x, y, '#6a5e64');
    }
    if (engraved) {
      // 빈 틀 바닥에 새겨진 붕어 무늬 (희미하게)
      const R = { h: '#4a3e44', l: '#463a40', b: '#2e2428', s: '#1c1418', d: '#140e12' };
      this.fishDetails(g, R, 0);
    }
    g.restore();
  },
  drawFish(g, side, lv, filling, opts) {
    const o = opts || {};
    const W = FISH_SPRITE.W, H = FISH_SPRITE.H;
    if (!o.noCavity) this.drawFishCavity(g, false);
    g.save(); g.translate(this.ox(g), this.OY);
    const R = this.fishRamp(lv);
    const body = this.fishBodyMask();
    if (side === 'B') {
      // 노릇하게 구운 면: 직접 그린 붕어빵 도트 그대로 (굽기 단계에 따라 색만 바뀜)
      this.drawSprite(g, this.sprPalette(lv));
    } else {
      // 틀에 부은 반죽 윗면: 붕어 모양 반죽 + 보글보글 거품 + 가운데 속재료
      PX.paint(g, W, H, body, R, { outline: null });
      if (o.noCavity) {
        const OUT = this.fishOutline(lv);
        for (let y = -1; y <= H; y++) for (let x = -1; x <= W; x++) if (!body(x, y) && (body(x - 1, y) || body(x + 1, y) || body(x, y - 1) || body(x, y + 1))) this.px(g, x, y, OUT);
      }
      const bub = lv <= 1 ? [[19, 20], [40, 16], [48, 31], [26, 35], [33, 24], [14, 30], [58, 26]] : [[21, 18], [47, 33]];
      bub.forEach(([x, y]) => { this.px(g, x, y, R.h); this.px(g, x + 1, y, R.l); this.px(g, x, y + 1, R.l); this.px(g, x + 1, y + 1, R.s); });
      if (filling) {
        const fc = this.FILL[filling] || '#5a2018', fr = PX.ramp(fc);
        for (let y = 16; y <= 36; y++) for (let x = 22; x <= 48; x++) {
          const d = ((x + 0.5 - 35) / 10.5) ** 2 + ((y + 0.5 - 26) / 6.5) ** 2;
          if (d > 1) continue;
          if (this.hash(x, y, 4) > 0.8 && d > 0.75) continue;
          this.px(g, x, y, d > 0.7 ? fr.s : (x + y < 58 ? fr.l : fr.b));
        }
        [[30, 22], [31, 22], [30, 23]].forEach(([x, y]) => this.px(g, x, y, 'rgba(255,255,255,0.5)'));
      }
    }
    if (o.bite) {
      // 등 뒤쪽을 한 입 베어 문 자국 + 속재료 (그린 얼굴은 그대로 보이게)
      const fc = this.FILL[o.bite] || '#5a2018', fr = PX.ramp(fc), OUT = this.fishOutline(lv), pal = this.sprPalette(lv);
      for (let y = 0; y <= 36; y++) for (let x = 34; x <= 80; x++) {
        const d = Math.hypot(x + 0.5 - 61, y + 0.5 - 1);
        if (d <= 14) g.clearRect(x, y, 1, 1);
        else if (d <= 15 && body(x, y)) this.px(g, x, y, OUT);
        else if (d <= 19.5 && body(x, y)) this.px(g, x, y, d <= 18.2 ? (d <= 16.6 ? fr.l : fr.b) : pal[15]);
      }
    }
    g.restore();
  },

  /* ---------------- 🐙 타코야끼 ---------------- */
  drawTako(g, side, lv, filling, opts) {
    const o = opts || {};
    const cx = 17, cy = 14;
    if (!o.noCavity) this.shape(g, (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= 81, { b: '#2e2428', s: '#221a1e', h: '#3e3236' }, { outline: '#6a5650', invert: true });
    const pal = this.BAKE[lv];
    if (side === 'A') {
      this.shape(g, (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= 56 && y >= cy - 4, pal, { outline: null });
      if (lv <= 1) [[13, 12], [20, 15], [16, 17]].forEach(([x, y]) => this.px(g, x, y, pal.h));
      if (filling) {
        const fc = this.FILL[filling];
        this.rect(g, cx - 2, cy - 1, 4, 3, fc); this.px(g, cx - 1, cy - 1, 'rgba(255,255,255,0.5)');
      }
    } else {
      this.shape(g, (x, y) => (x - cx) ** 2 + (y - cy + 1) ** 2 <= 56, pal, { outline: o.noCavity ? this.OUT : null });
      [[14, 11], [19, 12], [16, 15], [21, 16], [13, 16]].forEach(([x, y]) => this.px(g, x, y, pal.s));
      this.px(g, 14, 9, pal.h); this.px(g, 15, 9, pal.h);
    }
    if (o.topping) {
      // 소스·마요·파래 (판매 아이콘용)
      this.shape(g, (x, y) => (x - cx) ** 2 + (y - cy + 3) ** 2 <= 30 && y <= cy - 1, { b: '#5a2e1a', s: '#4a2414', h: '#7a4428' }, { outline: null });
      [[12, 10], [13, 11], [14, 10], [15, 11], [16, 10], [17, 11], [18, 10], [19, 11], [20, 10], [21, 11]].forEach(([x, y]) => this.px(g, x, y, '#fff3d0'));
      [[13, 8], [18, 8], [21, 9], [16, 12]].forEach(([x, y]) => this.px(g, x, y, '#5aa83a'));
      this.rect(g, 16, 7, 2, 1, this.FILL[o.topping] || '#ff8a8a');
    }
  },

  /* ---------------- 🥞 호떡 ---------------- */
  drawHotteok(g, side, lv, hasSugar, opts) {
    const o = opts || {};
    const pal = this.BAKE[lv];
    if (side === 'A') {
      // 철판 위 하얀 반죽 덩어리 (아래쪽부터 노릇해짐)
      const mask = (x, y) => ((x - 17) / 9) ** 2 + ((y - 16) / 6.5) ** 2 <= 1 && y <= 19;
      this.shape(g, mask, this.DOUGH, { outline: this.OUT });
      if (lv >= 1) for (let x = 9; x <= 25; x++) { if (mask(x, 19)) this.px(g, x, 19, pal.b); if (mask(x, 18) && lv >= 2) this.px(g, x, 18, pal.h); }
      if (hasSugar) { this.px(g, 16, 10, '#c9a77a'); this.px(g, 17, 10, '#b08a5a'); this.px(g, 18, 10, '#c9a77a'); this.px(g, 17, 11, '#d8c09a'); }
      if (lv >= 4) [[11, 13], [23, 14]].forEach(([x, y]) => this.px(g, x, y, '#e8dcc8'));
    } else {
      // 누르개로 납작해진 노릇한 호떡 (구운 반점)
      const mask = (x, y) => ((x - 17) / 13) ** 2 + ((y - 15) / 6.5) ** 2 <= 1;
      this.shape(g, mask, pal, { outline: this.OUT });
      [[9, 14], [10, 15], [14, 12], [15, 13], [20, 16], [21, 15], [25, 14], [18, 11], [12, 18], [23, 18], [16, 19], [7, 16]].forEach(([x, y]) => this.px(g, x, y, pal.s));
      [[11, 13], [19, 13], [24, 16], [16, 16], [13, 17]].forEach(([x, y]) => this.px(g, x, y, pal.h));
      if (o.syrup) { this.px(g, 17, 16, '#6a3010'); this.px(g, 18, 16, '#8a4418'); this.px(g, 18, 17, '#6a3010'); }
    }
    if (!o.noCavity) [[4, 21], [29, 12], [6, 9]].forEach(([x, y]) => this.px(g, x, y, '#4a4a54'));
  },

  /* ---------------- 🍢 어묵 통 (하나의 큰 스테인리스 통 + 육수, 칸마다 꼬치만) ---------------- */
  // 통 전체 그림: 조리대 크기에 맞춰 한 장으로 (w×h 칸)
  drawOdengPot(g, w, h) {
    const R = (x, y, ww, hh, c) => this.rect(g, x, y, ww, hh, c);
    // 스테인리스 테두리 (두툼하게, 위쪽이 빛을 받음)
    R(0, 0, w, h, '#2e2a30');
    R(1, 1, w - 2, h - 2, '#8a909a');
    R(2, 2, w - 4, h - 4, '#c9ced6');
    R(2, 2, w - 4, 1, '#eef1f5'); R(2, 2, 1, h - 4, '#e2e6ec');
    R(3, h - 3, w - 5, 1, '#7c818c'); R(w - 3, 3, 1, h - 5, '#9aa0aa');
    R(4, 4, w - 8, h - 8, '#6a707a');
    // 육수 (위는 밝은 황금빛, 아래로 진한 갈색)
    const bx = 5, by = 5, bw = w - 10, bh = h - 10;
    const bands = ['#d49a52', '#c98c46', '#bd7e3c', '#b07134', '#a2652e', '#955a28', '#884f22'];
    const BAY = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      const pos = (y / bh) * (bands.length - 1), i = Math.min(bands.length - 2, Math.floor(pos)), t = pos - i;
      R(bx + x, by + y, 1, 1, t * 16 > BAY[y % 4][x % 4] ? bands[i + 1] : bands[i]);
    }
    // 물결: 짧게 휘는 밝은 줄
    for (let i = 0; i < Math.floor(bw * bh / 140); i++) {
      const x = bx + Math.floor(this.hash(i, 1, 31) * (bw - 10)), y = by + 1 + Math.floor(this.hash(i, 2, 31) * (bh - 3));
      const len = 4 + Math.floor(this.hash(i, 3, 31) * 6);
      R(x, y, len, 1, 'rgba(255,224,170,0.45)'); R(x + 1, y - 1, len - 2, 1, 'rgba(255,236,196,0.25)');
    }
    // 송송 썬 파 · 고추 조금
    for (let i = 0; i < Math.floor(bw * bh / 700); i++) {
      const x = bx + 2 + Math.floor(this.hash(i, 5, 37) * (bw - 4)), y = by + 2 + Math.floor(this.hash(i, 6, 37) * (bh - 4));
      if (this.hash(i, 7, 37) < 0.8) { R(x, y, 2, 1, '#5e8a34'); R(x, y - 1, 1, 1, '#9cc65a'); } else R(x, y, 1, 1, '#c8402a');
    }
    // 통 안쪽 위 가장자리 그늘
    R(bx, by, bw, 2, 'rgba(50,24,8,0.35)');
  },
  // 칸 하나: 배경은 투명 (통 그림이 비침) — 꼬치 어묵 + 거품 + 김
  drawOdengCell(g, state, frame) {
    const bub = frame ? [[5, 20], [28, 16], [17, 22]] : [[9, 18], [25, 21], [20, 17]];
    bub.forEach(([x, y]) => { this.px(g, x, y, 'rgba(255,236,196,0.8)'); this.px(g, x + 1, y, 'rgba(255,224,170,0.5)'); });
    if (state === 'empty') return;
    const ready = state === 'ready';
    // 꼬치 막대: 왼쪽 아래(육수 속) → 오른쪽 위로 비스듬히
    const A = [3, 23], B = [31, 2], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, nx = -uy, ny = ux;
    const drawn = new Set(), P = (x, y, col) => { this.px(g, x, y, col); drawn.add(x + ',' + y); };
    const OUTC = '#5a3016';
    for (let s = 0; s <= L; s += 0.5) { const x = Math.round(A[0] + ux * s), y = Math.round(A[1] + uy * s); P(x, y + 1, OUTC); P(x, y, '#ead2a0'); }
    // 아코디언처럼 접힌 어묵 띠 (막대를 따라 물결)
    const c = ready ? { h: '#f2c486', l: '#dea464', b: '#c88a48', s: '#a06830' } : { h: '#f8e6c0', l: '#ecd09c', b: '#dcb87e', s: '#bc945a' };
    const s0 = L * 0.18, s1 = L * 0.8;
    const band = (x, y) => {
      const dx = x + 0.5 - A[0], dy = y + 0.5 - A[1], s = dx * ux + dy * uy, d = dx * nx + dy * ny;
      if (s < s0 || s > s1) return null;
      const hw = 5 + Math.sin(s * 0.8) * 1.4;
      return Math.abs(d) <= hw ? s : null;
    };
    for (let y = 0; y < 24; y++) for (let x = 0; x < 34; x++) {
      const s = band(x, y);
      if (s === null) {
        if (band(x - 1, y) !== null || band(x + 1, y) !== null || band(x, y - 1) !== null || band(x, y + 1) !== null) P(x, y, OUTC);
        continue;
      }
      const f = Math.sin(s * 0.8);
      P(x, y, f > 0.6 ? c.h : f > 0 ? c.l : f > -0.6 ? c.b : c.s);
    }
    // 육수에 잠긴 아래쪽
    g.fillStyle = 'rgba(160,96,44,0.66)';
    drawn.forEach((k) => { const [x, y] = k.split(',').map(Number); if (y >= 19) g.fillRect(x, y, 1, 1); });
    // 꼬치가 육수에 닿는 곳의 작은 물결
    for (let x = 0; x < 34; x++) if (drawn.has(x + ',19') || drawn.has(x + ',20')) { this.px(g, x - 1, 19, 'rgba(255,224,170,0.6)'); this.px(g, x + 1, 19, 'rgba(255,224,170,0.6)'); }
    // 다 익으면 모락모락 김
    if (ready) {
      [[13, 4], [20, 2], [26, 5]].forEach(([x, y], k) => {
        const yy = y - ((frame + k) % 2);
        g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x, yy, 1, 2); g.fillRect(x + 1, yy - 2, 1, 2); g.fillRect(x, yy - 4, 1, 1);
      });
    }
  },
  drawOdengIcon(g) {
    // 꼬치 막대 (아래로 길게)
    this.rect(g, 16, 2, 2, 21, this.OUT); this.rect(g, 16, 2, 1, 21, '#e0bb84');
    const c = { b: '#dca462', s: '#b87a3a', h: '#f4cc90' };
    // 물결처럼 접힌 어묵 3겹
    [[2, 2], [8, -2], [14, 2]].forEach(([y, off]) => {
      const m = (x, yy) => ((x - 17 - off) / 8) ** 2 + ((yy - y - 2.5) / 3) ** 2 <= 1;
      this.shape(g, m, c);
    });
    
  },
  /* ---------------- 🍧 빙수 ---------------- */
  drawBingsu(g, state, pct, syrup) {
    // 그릇
    const bowl = (x, y) => y >= 15 && y <= 21 && Math.abs(x - 17) <= 11 - (y - 15) * 0.9;
    this.shape(g, bowl, { b: '#f2f4fa', s: '#cfd6e4', h: '#ffffff' });
    for (let x = 7; x <= 27; x++) if (bowl(x, 17)) this.px(g, x, 17, '#5a8ad6');
    if (state === 'empty') return;
    const h = state === 'ready' ? 7 : Math.max(1, Math.round(7 * pct / 100));
    const mound = (x, y) => y < 16 && ((x - 17) / 9) ** 2 + ((y - 15.5) / h) ** 2 <= 1;
    this.shape(g, mound, { b: '#ffffff', s: '#dfe8f5', h: '#ffffff' });
    if (syrup) {
      const sc = { melon: '#7fd86a', straw: '#ff5a7a', choco: '#7a4a2a' }[syrup];
      for (let y = 0; y < 16; y++) for (let x = 0; x < 34; x++) if (mound(x, y) && y < 16 - h * 0.45) this.px(g, x, y, sc);
    }
    if (state === 'ready') { this.sparkle(g, 23, 9); this.px(g, 11, 12, '#bfe6ff'); }
  },

  /* ---------------- 🍦 소프트콘 ---------------- */
  drawCone(g, state, pct) {
    const cone = (x, y) => y >= 13 && y <= 22 && Math.abs(x - 17) <= 4 - (y - 13) * 0.42;
    this.shape(g, cone, { b: '#d9a05a', s: '#b07a3a', h: '#ebbd7a' });
    for (let y = 14; y <= 21; y += 2) for (let x = 13; x <= 21; x++) if (cone(x, y) && (x + y) % 3 === 0) this.px(g, x, y, '#a06a30');
    if (state === 'empty') return;
    const full = state === 'ready' ? 3 : Math.min(3, Math.floor(pct / 34) + 1);
    const pal = { b: '#fff8ec', s: '#eadcc0', h: '#ffffff' };
    const layers = [[17, 11.5, 6, 2.2], [17, 8.5, 4.6, 2], [17, 5.8, 3, 1.8]].slice(0, full);
    const m = (x, y) => layers.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) || (full === 3 && x === 18 && y === 3);
    this.shape(g, m, pal);
    if (state === 'ready') this.sparkle(g, 25, 6);
  },

  /* ---------------- 공통: 이미지 캐시 ---------------- */
  img(key, drawFn, w, h) {
    if (!this.cache[key]) {
      const [c, g] = this.mk(w, h);
      drawFn(g);
      this.cache[key] = c.toDataURL();
    }
    return this.cache[key];
  },

  // 판매용 완성품 아이콘 (트레이·주문서·손님 말풍선 공용)
  foodIcon(key) {
    const isFish = ['redbean', 'cream', 'pizza'].includes(key);
    return this.img('icon|' + key, (g) => {
      if (isFish) this.drawFish(g, 'B', 3, null, { noCavity: true, bite: key });
      else if (key === 'octopus' || key === 'shrimp') this.drawTako(g, 'B', 3, null, { noCavity: true, topping: key });
      else if (key === 'odeng') this.drawOdengIcon(g);
      else if (key === 'hotteok') this.drawHotteok(g, 'B', 3, true, { noCavity: true, syrup: true });
      else if (['melon', 'straw', 'choco'].includes(key)) this.drawBingsu(g, 'ready', 100, key);
      else if (key === 'icecream') this.drawCone(g, 'ready', 100);
    }, isFish ? this.FW : 0, isFish ? this.FH : 0);
  },
  imgEl(key) {
    this._imgEls = this._imgEls || {};
    if (!this._imgEls[key]) { const im = new Image(); im.src = this.foodIcon(key); this._imgEls[key] = im; }
    return this._imgEls[key];
  },
  foodImgTag(key, cls) {
    return `<img class="${cls || 'food-ico'}" src="${this.foodIcon(key)}" alt="">`;
  },

  setImg(visEl, src) {
    let im = visEl.firstElementChild;
    if (!im || im.tagName !== 'IMG' || !im.classList.contains('cook-img')) {
      visEl.innerHTML = '<img class="cook-img" alt="">';
      im = visEl.firstElementChild;
    }
    if (im.getAttribute('src') !== src) im.setAttribute('src', src);
  },

  // 짧게 떠오르는 문구 ("뒤집기 ×2", "완성 +1" ...)
  popup(slotEl, text, kind) {
    if (!slotEl) return;
    const host = document.querySelector('.shop-right-1-3');
    if (!host) return;
    const s = GameState.viewportScale || 1;
    const hr = host.getBoundingClientRect();
    const r = slotEl.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'cook-pop ' + (kind || '');
    el.textContent = text;
    el.style.left = ((r.left - hr.left + r.width / 2) / s) + 'px';
    el.style.top = ((r.top - hr.top + r.height * 0.35) / s) + 'px';
    host.appendChild(el);
    setTimeout(() => el.remove(), 950);
  },

  shortFail(t) {
    if (!t) return '실패!';
    if (t.includes('미투입')) return '속 넣기 깜빡!';
    if (t.includes('덜익')) return '덜 익었어요!';
    if (t.includes('과열')) return '너무 구웠어요!';
    return t;
  }
};

/* =========================================================
   ShopScene 덮어쓰기: 조리대 그리기
   ========================================================= */
(function () {
  const frameNow = () => Math.floor(performance.now() / 420) % 2;

  // 조리대 화면을 만든 뒤: 그리드에 조리기구 테마 클래스, 상시 설명 문구 제거
  const _renderBody = ShopScene.renderCookStationBody;
  ShopScene.renderCookStationBody = function () {
    _renderBody.call(this);
    const body = document.getElementById('cookStationBody');
    if (!body) return;
    const isTako = GameState.prepared.mainPanType === 'takoyaki';
    const isWarm = GameState.isWarmSeason();
    const theme = this.workTab === 'main' ? (isTako ? 'st-tako' : 'st-bungeo')
      : this.workTab === 'sub1' ? (isWarm ? 'st-bingsu' : 'st-odeng')
      : (isWarm ? 'st-cone' : 'st-hotteok');
    const grid = body.querySelector('.grid-2x4');
    if (grid) grid.classList.add('cook-grid', theme);
    // 조리 그림을 칸 크기에 맞는 정수 배율로 (도트가 고르게 보이도록)
    if (grid && grid.firstElementChild) {
      const c = grid.firstElementChild, fit = theme === 'st-bungeo' ? Math.min(c.clientWidth / (CookArt.PW / 2), c.clientHeight / (CookArt.FH / 2)) : Math.min(c.clientWidth / 34, c.clientHeight / 24);
      // 붕어빵 틀은 고해상도 무쇠 판이라 칸을 꽉 채움, 나머지는 정수 배율
      const k = theme === 'st-bungeo' ? Math.max(1, fit * 0.97).toFixed(3) : Math.max(1, Math.floor(fit));
      grid.style.setProperty('--ck', k);
      // 어묵: 칸마다 따로가 아니라 하나의 큰 통 그림을 조리대 바닥에 깔기
      if (theme === 'st-odeng') {
        const pw = Math.ceil(grid.clientWidth / k), ph = Math.ceil(grid.clientHeight / k);
        const pc = document.createElement('canvas'); pc.width = pw; pc.height = ph;
        CookArt.drawOdengPot(pc.getContext('2d'), pw, ph);
        grid.style.backgroundImage = `url(${pc.toDataURL()})`;
        grid.style.backgroundSize = `${pw * k}px ${ph * k}px`;
        grid.style.backgroundRepeat = 'no-repeat';
      }
    }
    // "💡 앞·뒤 모두 황금빛..." 같은 상시 안내 줄 숨기기
    Array.from(body.children).forEach((ch) => {
      if ((ch.textContent && ch.textContent.includes('💡')) || (ch.querySelector && ch.querySelector('img.pxi[alt="💡"]'))) ch.classList.add('cook-tip-hidden');
    });
    // 도구 버튼 이모지 → 픽셀 아이콘
    body.querySelectorAll('.shop-tool-btn').forEach((b) => b.classList.add('px-tool'));
  };

  ShopScene.updateMoldsVisualOnly = function () {
    const isTako = GameState.prepared.mainPanType === 'takoyaki';
    let burning = 0;
    this.molds.forEach((m) => { if ((m.state === 'sideA' || m.state === 'sideB') && m.progress >= 78) burning++; });
    const tabAlert = document.getElementById('mainTabAlert');
    if (tabAlert) tabAlert.innerHTML = burning > 0 ? '<span class="tab-dot hot">!</span>' : '';
    if (this.workTab !== 'main') return;
    const fr = frameNow();
    const kind = isTako ? 'tako' : 'fish';

    this.molds.forEach((m, i) => {
      const slotEl = document.getElementById(`moldSlot_${i}`);
      const visEl = document.getElementById(`moldVis_${i}`);
      if (!slotEl || !visEl) return;
      slotEl.className = 'mold-slot';
      let key, fn;
      if (m.state === 'empty') {
        key = `${kind}|empty`;
        fn = (g) => isTako
          ? CookArt.shape(g, (x, y) => (x - 17) ** 2 + (y - 14) ** 2 <= 81, { b: '#1e1b22', s: '#141217', h: '#2c2832' }, { outline: '#55505e' })
          : CookArt.drawFishCavity(g, true);
      } else if (m.state === 'failed' || m.state === 'burnt') {
        const burnt = m.state === 'burnt';
        key = `${kind}|${m.state}|${fr}`;
        fn = (g) => {
          if (isTako) CookArt.drawTako(g, 'B', burnt ? 6 : 5, null); else CookArt.drawFish(g, 'B', burnt ? 6 : 5, null);
          CookArt.big(g, !isTako, () => CookArt.smoke(g, fr, burnt));
        };
        slotEl.classList.add(burnt ? 'mold-burnt' : 'mold-failed');
      } else {
        const pct = Math.min(100, Math.round(m.progress));
        const lv = CookArt.level(pct);
        const side = m.state === 'sideA' ? 'A' : 'B';
        const smoky = lv >= 4;
        const spark = lv === 3 && (side === 'A' || m.goldenA);
        key = `${kind}|${side}|${lv}|${m.filling || ''}|${smoky ? fr : ''}|${spark ? 's' : ''}`;
        fn = (g) => {
          if (isTako) CookArt.drawTako(g, side, lv, m.filling); else CookArt.drawFish(g, side, lv, m.filling);
          if (smoky) CookArt.big(g, !isTako, () => CookArt.smoke(g, fr, lv >= 5));
          if (spark) CookArt.big(g, !isTako, () => CookArt.sparkle(g, isTako ? 24 : 21, 6));
        };
        if (m.justFlipped) { m.justFlipped = false; slotEl.classList.add('flip-anim'); }
      }
      CookArt.setImg(visEl, isTako ? CookArt.img(key, fn) : CookArt.img(key, fn, CookArt.PW, CookArt.FH));
    });
  };

  ShopScene.updateSub1SlotsVisualOnly = function () {
    const isWarm = GameState.isWarmSeason();
    let readyCount = 0;
    this.sub1Slots.forEach((s) => { if (s.state === 'ready') readyCount++; });
    const tabAlert = document.getElementById('sub1TabAlert');
    if (tabAlert) tabAlert.innerHTML = readyCount > 0 ? `<span class="tab-dot ok">${readyCount}</span>` : '';
    if (this.workTab !== 'sub1') return;
    const fr = frameNow();
    this.sub1Slots.forEach((s, i) => {
      const slotEl = document.getElementById(`sub1Slot_${i}`);
      const visEl = document.getElementById(`sub1SlotVis_${i}`);
      if (!slotEl || !visEl) return;
      slotEl.className = `odeng-pot-slot ${s.state}`;
      if (!isWarm) {
        CookArt.setImg(visEl, CookArt.img(`odeng|${s.state}|${fr}`, (g) => CookArt.drawOdengCell(g, s.state, fr)));
      } else {
        const pct = Math.min(100, Math.round(s.progress));
        const step = s.state === 'boiling' ? Math.floor(pct / 20) : 0;
        CookArt.setImg(visEl, CookArt.img(`bingsu|${s.state}|${step}`, (g) => CookArt.drawBingsu(g, s.state === 'boiling' ? 'grind' : s.state, step * 20 + 10)));
      }
    });
  };

  ShopScene.updateSub2SlotsVisualOnly = function () {
    const isWarm = GameState.isWarmSeason();
    let alertCount = 0, burning = 0;
    this.sub2Slots.forEach((s) => {
      if (isWarm && s.state === 'ready') alertCount++;
      if (!isWarm && (s.state === 'sideA' || s.state === 'sideB') && s.progress >= 78) burning++;
    });
    const tabAlert = document.getElementById('sub2TabAlert');
    if (tabAlert) {
      tabAlert.innerHTML = burning > 0 ? '<span class="tab-dot hot">!</span>'
        : (alertCount > 0 ? `<span class="tab-dot ok">${alertCount}</span>` : '');
    }
    if (this.workTab !== 'sub2') return;
    const fr = frameNow();
    this.sub2Slots.forEach((s, i) => {
      const slotEl = document.getElementById(`sub2Slot_${i}`);
      const visEl = document.getElementById(`sub2SlotVis_${i}`);
      if (!slotEl || !visEl) return;
      if (isWarm) {
        slotEl.className = `slush-cup-slot ${s.state}`;
        const pct = Math.min(100, Math.round(s.progress));
        const step = s.state === 'freezing' ? Math.floor(pct / 34) : 0;
        CookArt.setImg(visEl, CookArt.img(`cone|${s.state}|${step}`, (g) => CookArt.drawCone(g, s.state, step * 34 + 1)));
        return;
      }
      slotEl.className = 'mold-slot';
      let key, fn;
      if (s.state === 'empty') {
        key = 'hot|empty';
        fn = (g) => { [[4, 21], [29, 12], [6, 9], [15, 18], [22, 7]].forEach(([x, y]) => CookArt.px(g, x, y, '#4a4a54')); };
      } else if (s.state === 'failed' || s.state === 'burnt') {
        const burnt = s.state === 'burnt';
        key = `hot|${s.state}|${fr}`;
        fn = (g) => { CookArt.drawHotteok(g, 'B', burnt ? 6 : 5, false); CookArt.smoke(g, fr, burnt); };
        slotEl.classList.add(burnt ? 'mold-burnt' : 'mold-failed');
      } else {
        const pct = Math.min(100, Math.round(s.progress));
        const lv = CookArt.level(pct);
        const side = s.state === 'sideA' ? 'A' : 'B';
        const smoky = lv >= 4;
        const spark = lv === 3 && (side === 'A' || s.goldenA);
        key = `hot|${side}|${lv}|${s.hasSugar ? 1 : 0}|${smoky ? fr : ''}|${spark ? 's' : ''}`;
        fn = (g) => {
          CookArt.drawHotteok(g, side, lv, s.hasSugar);
          if (smoky) CookArt.smoke(g, fr, lv >= 5);
          if (spark) CookArt.sparkle(g, 26, 8);
        };
        if (s.justPressed) { s.justPressed = false; slotEl.classList.add('press-anim'); }
      }
      CookArt.setImg(visEl, CookArt.img(key, fn));
    });
  };

  // ---------- 뒤집기·완성 순간의 짧은 문구 ----------
  const _mold = ShopScene.interactWithMold;
  ShopScene.interactWithMold = function (idx) {
    const m = this.molds[idx];
    const before = { st: m.state, pct: m.progress, gA: m.goldenA, tool: this.activeTool };
    const trayBefore = m.filling ? (this.tray[m.filling] || 0) : 0;
    const fillKey = m.filling;
    _mold.call(this, idx);
    const slotEl = document.getElementById(`moldSlot_${idx}`);
    if (before.tool !== 'pick') return;
    const isTako = GameState.prepared.mainPanType === 'takoyaki';
    if (before.st === 'sideA' && m.state === 'sideB') {
      CookArt.popup(slotEl, m.goldenA ? (isTako ? '굴리기 ×2' : '뒤집기 ×2') : (isTako ? '굴리기' : '뒤집기'), m.goldenA ? 'gold' : '');
    } else if (before.st === 'sideB' && m.state === 'empty') {
      const gain = fillKey ? (this.tray[fillKey] || 0) - trayBefore : 1;
      CookArt.popup(slotEl, gain >= 2 ? '완성 ×2!' : '완성 +1', gain >= 2 ? 'gold' : 'ok');
    } else if (m.state === 'failed' && before.st !== 'failed') {
      CookArt.popup(slotEl, CookArt.shortFail(m.failText), 'bad');
    }
  };

  const _hot = ShopScene.interactWithHotteokSlot;
  ShopScene.interactWithHotteokSlot = function (idx) {
    const s = this.sub2Slots[idx];
    const before = { st: s.state, tool: this.hotteokTool };
    const trayBefore = this.tray.hotteok || 0;
    _hot.call(this, idx);
    const slotEl = document.getElementById(`sub2Slot_${idx}`);
    if (before.tool !== 'presser') return;
    if (before.st === 'sideA' && s.state === 'sideB') {
      CookArt.popup(slotEl, s.goldenA ? '꾹! ×2' : '꾹!', s.goldenA ? 'gold' : '');
    } else if (before.st === 'sideB' && s.state === 'empty') {
      const gain = (this.tray.hotteok || 0) - trayBefore;
      CookArt.popup(slotEl, gain >= 2 ? '완성 ×2!' : '완성 +1', gain >= 2 ? 'gold' : 'ok');
    } else if (s.state === 'failed' && before.st !== 'failed') {
      CookArt.popup(slotEl, CookArt.shortFail(s.failText), 'bad');
    }
  };

  const _sub1 = ShopScene.clickSub1Slot;
  ShopScene.clickSub1Slot = function (idx) {
    const s = this.sub1Slots[idx];
    const st = s && s.state;
    const slotEl = document.getElementById(`sub1Slot_${idx}`);
    const rect = slotEl;
    _sub1.call(this, idx);
    if (st === 'ready' && s.state === 'empty') CookArt.popup(document.getElementById(`sub1Slot_${idx}`) || rect, '완성 +1', 'ok');
  };

  const _sub2 = ShopScene.clickSub2Slot;
  ShopScene.clickSub2Slot = function (idx) {
    const s = this.sub2Slots[idx];
    const st = s && s.state;
    _sub2.call(this, idx);
    if (GameState.isWarmSeason() && st === 'ready' && s.state === 'empty') CookArt.popup(document.getElementById(`sub2Slot_${idx}`), '완성 +1', 'ok');
  };

  // ---------- 보온 트레이: 픽셀 음식 아이콘 ----------
  // 칸이 좁아서 짧은 이름으로 (여름에는 여섯 칸)
  const TRAY_NAME = { redbean: '팥', cream: '슈', pizza: '피자', octopus: '문어', shrimp: '새우', odeng: '어묵', hotteok: '호떡', melon: '메론', straw: '딸기', choco: '초코', icecream: '콘' };
  ShopScene.renderVisualTray = function () {
    const box = document.getElementById('visualTrayContainer');
    if (!box) return;
    const maxTray = this.getTrayMax();
    const keys = this.getTodayTrayMenuKeys();
    box.innerHTML = `<div class="warm-tray" style="grid-template-columns:repeat(${keys.length}, 1fr);">${keys.map((k) => {
      const cnt = this.tray[k] || 0;
      return `<div class="warm-cell ${cnt > 0 ? 'has' : ''}">
        ${CookArt.foodImgTag(k, 'warm-ico')}
        <span class="warm-cnt">${cnt}</span>
        <span class="warm-name">${TRAY_NAME[k] || this.MENU_META[k].label}</span>
      </div>`;
    }).join('')}</div>`;
  };
})();

/* =========================================================
   주문서 카드: 픽셀 음식 아이콘 + 인내심 막대 (손님 4자리)
   ========================================================= */
(function () {
  ShopScene.renderCustomerOrders = function () {
    const box = document.getElementById('customerOrdersBox');
    if (!box) return;
    let html = '';
    for (let i = 0; i < this.MAX_CUSTOMERS; i++) {
      const c = this.customers[i];
      if (!c) { html += `<div class="ocard empty"></div>`; continue; }
      const items = Object.keys(c.order).filter((k) => c.order[k] > 0).map((k) =>
        `<span class="oitem">${CookArt.foodImgTag(k, 'oico')}<b>×${c.order[k]}</b></span>`).join('');
      if (c.isGivingUp) {
        html += `<div class="ocard leaving" id="orderCard_${i}">
          <div class="ocard-items">${items}</div>
          <div class="ocard-tag" id="orderActionTag_${i}">돌아가요…</div>
          <span id="orderPatience_${i}" hidden></span>
        </div>`;
        continue;
      }
      const ready = this.canFulfillOrder(c.order);
      const pat = Math.max(0, Math.ceil(c.patience));
      html += `<div class="ocard ${ready ? 'ready' : ''}" id="orderCard_${i}" onpointerdown="ShopScene.serveCustomer(${i})">
        <div class="ocard-items">${items}</div>
        <div class="ocard-pat"><i id="orderPatience_${i}" class="${pat <= 35 ? 'low' : ''}" style="width:${pat}%"></i></div>
        <div class="ocard-tag" id="orderActionTag_${i}">${ready ? '👆 건네기' : ''}</div>
      </div>`;
    }
    box.innerHTML = html;
  };

  ShopScene.updateOrderButtonsStateOnly = function () {
    this.customers.forEach((c, i) => {
      if (c.isGivingUp) return;
      const cardEl = document.getElementById(`orderCard_${i}`);
      const patEl = document.getElementById(`orderPatience_${i}`);
      const tagEl = document.getElementById(`orderActionTag_${i}`);
      if (!cardEl || !patEl || !tagEl) return;
      const ready = this.canFulfillOrder(c.order);
      cardEl.className = `ocard ${ready ? 'ready' : ''}`;
      const pat = Math.max(0, Math.ceil(c.patience));
      patEl.style.width = pat + '%';
      patEl.className = pat <= 35 ? 'low' : '';
      tagEl.textContent = ready ? '👆 건네기' : '';
    });
  };
})();
