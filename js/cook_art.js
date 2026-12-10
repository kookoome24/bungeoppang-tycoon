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
  sparkle(g, x, y) {
    const c = '#fffbe6';
    this.px(g, x, y, c); this.px(g, x - 1, y, c); this.px(g, x + 1, y, c); this.px(g, x, y - 1, c); this.px(g, x, y + 1, c);
  },

  /* ---------------- 🐟 붕어빵 ---------------- */
  fishMask(dx, dy) {
    return (x, y) => {
      x -= dx; y -= dy;
      const body = ((x - 13) / 11) ** 2 + ((y - 10) / 7.5) ** 2 <= 1;
      const tail = x >= 22 && x <= 30 && Math.abs(y - 10) <= 1.5 + (x - 22) * 0.8 && !(x >= 29 && Math.abs(y - 10) < 2);
      const fin = x >= 11 && x <= 19 && y >= 1 && y <= 3 && y >= 1 + Math.abs(x - 15) * 0.55;
      return body || tail || fin;
    };
  },
  drawCavity(g, mask) {
    this.shape(g, mask, { b: '#2e2428', s: '#221a1e', h: '#3e3236' }, { outline: '#6a5650', invert: true });
  },
  drawFish(g, side, lv, filling, opts) {
    const o = opts || {};
    const dx = 1, dy = 3;
    const mask = this.fishMask(dx, dy);
    if (!o.noCavity) this.drawCavity(g, this.fishMask(dx, dy));
    const pal = this.BAKE[lv];
    this.shape(g, mask, pal, { outline: o.noCavity ? this.OUT : null });
    if (side === 'A') {
      // 반죽 위 거품
      if (lv <= 1) [[8, 8], [17, 7], [20, 12], [11, 14]].forEach(([x, y]) => this.px(g, x + dx, y + dy, pal.h));
      if (filling) {
        const fc = this.FILL[filling] || '#5a2018';
        for (let y = 8; y <= 12; y++) for (let x = 10; x <= 17; x++) {
          if (((x - 13.5) / 3.8) ** 2 + ((y - 10) / 2.4) ** 2 <= 1) this.px(g, x + dx, y + dy, fc);
        }
        this.px(g, 12 + dx, 9 + dy, 'rgba(255,255,255,0.45)');
      }
    } else {
      // 뒤집힌 앞면: 눈·입·아가미·비늘·꼬리 결
      const dk = lv >= 5 ? '#1a0e08' : pal.s;
      // 눈: 검은 눈동자 대신 틀에 눌려 생긴 동그란 볼록 자국 (스타일 가이드의 붕어빵과 같게)
      [[5, 7, dk], [6, 7, dk], [4, 8, dk], [5, 8, pal.h], [6, 8, pal.b], [7, 8, dk], [5, 9, dk], [6, 9, dk]].forEach(([x, y, c]) => this.px(g, x + dx, y + dy, c));
      this.px(g, 3 + dx, 11 + dy, dk); this.px(g, 4 + dx, 11 + dy, dk);
      for (let y = 6; y <= 14; y++) this.px(g, 9 + dx + (Math.abs(y - 10) > 2 ? 1 : 0), y + dy, dk);
      for (let y = 7; y <= 13; y += 3) for (let x = 12; x <= 20; x += 3) {
        this.px(g, x + dx, y + dy, dk); this.px(g, x + 1 + dx, y + 1 + dy, dk); this.px(g, x + 2 + dx, y + dy, dk);
      }
      [[24, 8], [26, 7], [24, 12], [26, 13], [28, 6], [28, 14]].forEach(([x, y]) => this.px(g, x + dx, y + dy, dk));
    }
    if (o.bite) {
      const fc = this.FILL[o.bite] || '#5a2018';
      for (let y = 4; y <= 12; y++) for (let x = 0; x <= 6; x++) {
        const d = ((x - 1) ** 2 + (y - 8) ** 2);
        if (d <= 10) g.clearRect(x + dx, y + dy, 1, 1);
        else if (d <= 16 && mask(x + dx, y + dy)) this.px(g, x + dx, y + dy, fc);
      }
    }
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

  /* ---------------- 🍢 어묵 트레이 ---------------- */
  drawOdengCell(g, state, frame) {
    // 스테인리스 칸 + 육수
    this.rect(g, 1, 2, 32, 21, '#7c818c');
    this.rect(g, 2, 3, 30, 19, '#c9ced6');
    this.rect(g, 3, 5, 28, 16, '#b0703a');
    this.rect(g, 3, 5, 28, 2, '#d0924e');
    this.rect(g, 3, 17, 28, 4, '#97592a');
    const bub = frame ? [[6, 8], [27, 13], [14, 18], [22, 9]] : [[8, 12], [25, 8], [11, 17], [19, 14]];
    bub.forEach(([x, y]) => { this.px(g, x, y, '#e8b878'); this.px(g, x + 1, y, '#f2cc90'); });
    if (state === 'empty') return;
    const ready = state === 'ready';
    // 꼬치 막대
    for (let i = 0; i <= 20; i++) this.px(g, 6 + i, 21 - Math.round(i * 0.85), '#e0bb84');
    // 지그재그로 접힌 어묵
    const c = ready ? { b: '#dca462', s: '#b87a3a', h: '#f2c88a' } : { b: '#efd6a6', s: '#d4b47c', h: '#fbebc8' };
    [[9, 14], [14, 10], [19, 6]].forEach(([x, y], k) => {
      const w = 7, h = 5;
      this.rect(g, x - 1, y - 1, w + 2, h + 2, this.OUT);
      this.rect(g, x, y, w, h, c.b);
      this.rect(g, x, y, w, 1, c.h);
      this.rect(g, x, y + h - 1, w, 1, c.s);
      if (k % 2) this.rect(g, x + 2, y + 2, 3, 1, c.s);
    });
    // 육수에 잠긴 부분
    g.fillStyle = 'rgba(151,89,42,0.55)'; g.fillRect(3, 17, 28, 4);
    if (ready) { this.px(g, 13 + frame, 3, 'rgba(255,255,255,0.8)'); this.px(g, 14, 2, 'rgba(255,255,255,0.8)'); this.px(g, 22 - frame, 2, 'rgba(255,255,255,0.8)'); }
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
  img(key, drawFn) {
    if (!this.cache[key]) {
      const [c, g] = this.mk();
      drawFn(g);
      this.cache[key] = c.toDataURL();
    }
    return this.cache[key];
  },

  // 판매용 완성품 아이콘 (트레이·주문서·손님 말풍선 공용)
  foodIcon(key) {
    return this.img('icon|' + key, (g) => {
      if (['redbean', 'cream', 'pizza'].includes(key)) this.drawFish(g, 'B', 3, null, { noCavity: true, bite: key });
      else if (key === 'octopus' || key === 'shrimp') this.drawTako(g, 'B', 3, null, { noCavity: true, topping: key });
      else if (key === 'odeng') this.drawOdengIcon(g);
      else if (key === 'hotteok') this.drawHotteok(g, 'B', 3, true, { noCavity: true, syrup: true });
      else if (['melon', 'straw', 'choco'].includes(key)) this.drawBingsu(g, 'ready', 100, key);
      else if (key === 'icecream') this.drawCone(g, 'ready', 100);
    });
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
    if (grid && grid.firstElementChild) { const c = grid.firstElementChild; const k = Math.max(1, Math.floor(Math.min(c.clientWidth / 34, c.clientHeight / 24))); grid.style.setProperty('--ck', k); }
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
          : CookArt.drawCavity(g, CookArt.fishMask(1, 3));
      } else if (m.state === 'failed' || m.state === 'burnt') {
        const burnt = m.state === 'burnt';
        key = `${kind}|${m.state}|${fr}`;
        fn = (g) => {
          if (isTako) CookArt.drawTako(g, 'B', burnt ? 6 : 5, null); else CookArt.drawFish(g, 'B', burnt ? 6 : 5, null);
          CookArt.smoke(g, fr, burnt);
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
          if (smoky) CookArt.smoke(g, fr, lv >= 5);
          if (spark) CookArt.sparkle(g, isTako ? 24 : 21, 6);
        };
        if (m.justFlipped) { m.justFlipped = false; slotEl.classList.add('flip-anim'); }
      }
      CookArt.setImg(visEl, CookArt.img(key, fn));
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
        <span class="warm-name">${this.MENU_META[k].label}</span>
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
    for (let i = 0; i < 4; i++) {
      const c = this.customers[i];
      if (!c) { html += `<div class="ocard empty"><span>빈자리</span></div>`; continue; }
      const items = Object.keys(c.order).filter((k) => c.order[k] > 0).map((k) =>
        `<span class="oitem">${CookArt.foodImgTag(k, 'oico')}<b>×${c.order[k]}</b></span>`).join('');
      if (c.isGivingUp) {
        html += `<div class="ocard leaving" id="orderCard_${i}">
          <div class="ocard-items">${items}</div>
          <div class="ocard-tag" id="orderActionTag_${i}">재료가 없어 돌아가요</div>
          <span id="orderPatience_${i}" hidden></span>
        </div>`;
        continue;
      }
      const ready = this.canFulfillOrder(c.order);
      const pat = Math.max(0, Math.ceil(c.patience));
      html += `<div class="ocard ${ready ? 'ready' : ''}" id="orderCard_${i}" onpointerdown="ShopScene.serveCustomer(${i})">
        <div class="ocard-items">${items}</div>
        <div class="ocard-pat"><i id="orderPatience_${i}" class="${pat <= 35 ? 'low' : ''}" style="width:${pat}%"></i></div>
        <div class="ocard-tag" id="orderActionTag_${i}">${ready ? '👆 터치해서 건네기' : '굽는 중...'}</div>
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
      tagEl.textContent = ready ? '👆 터치해서 건네기' : '굽는 중...';
    });
  };
})();
