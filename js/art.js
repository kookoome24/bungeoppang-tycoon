/* =========================================================
   js/art.js — 노을빛 붕어빵 타이쿤 공용 "아트 키트"
   - 모든 화면이 같은 색감·같은 도트 밀도로 그려지도록 모아 둔 그림 도구
   - 480×270 저해상도 캔버스에 그린 뒤 화면에 맞게 확대(픽셀 유지)
   - 하늘 팔레트 4종(새벽·낮·노을·밤) + 팔레트 섞기(실시간 하늘 변화용)
   - 거리 장면(StreetScene): 먼 도시 → 강 → 건너편 인도 → 도로 → 앞 인도 깊이 순서
   ========================================================= */
const Art = (() => {
  const W = 480, H = 270;

  // ===== 깊이(앞뒤) 기준선: 모든 사람·물건은 이 땅 위에 섭니다 =====
  const LINES = {
    HZ: 184,      // 수평선 = 먼 도시 바닥 = 강물 윗선
    RAIL: 198,    // 강변 난간 윗선
    WALL: 206,    // 강둑 낮은 벽 (206~212)
    FS: 212,      // 건너편 인도 시작
    BB: 218,      // 앞 건물 바닥선
    FS_FEET: 226, // 건너편 인도를 걷는 사람 발 위치
    CURB1: 228,   // 건너편 인도 턱
    ROAD: 230,    // 도로 (230~252)
    CURB2: 252,   // 앞 인도 턱
    NS: 254,      // 앞 인도 (254~270)
    NS_FEET: 266  // 앞 인도에 선 사람 발 위치
  };

  // ===== 기본 도구 =====
  const mk = (s0) => { let s = s0 | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  const h2 = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => { const A = h2(a), B = h2(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const R = (c, x, y, w, h, col) => { if (w <= 0 || h <= 0) return; c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const P = (c, x, y, col) => R(c, x, y, 1, 1, col);
  function circle(c, cx, cy, r, col) { for (let dy = -r; dy <= r; dy++) { const hw = Math.floor(Math.sqrt(r * r - dy * dy + r * 0.6)); R(c, cx - hw, cy + dy, hw * 2 + 1, 1, col); } }
  function ring(c, cx, cy, r, col) { for (let a = 0; a < 6.283; a += 0.025) P(c, Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), col); }
  function line(c, x0, y0, x1, y1, col) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) P(c, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), col); }
  function wire(c, x0, y0, x1, y1, sag, col) { const n = Math.abs(x1 - x0); for (let i = 0; i <= n; i++) { const t = i / n; P(c, Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)), col); } }
  // 외곽선 있는 도트 스프라이트: 1px 테두리 → 본색
  function outlined(c, rects, oc) { rects.forEach(([x, y, w, h]) => R(c, x - 1, y - 1, w + 2, h + 2, oc)); rects.forEach(([x, y, w, h, col]) => R(c, x, y, w, h, col)); }
  const layer = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // 2배로 촘촘한 바탕. 좌표는 그대로 쓰고, 글자만 원래 도트 크기(16점)로 또렷하게 나옴
  const layer2 = (w, h) => {
    const c = layer(w * 2, h * 2), g = c.getContext('2d'), put = g.fillText;
    g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false; c.logicalW = w;
    g.fillText = (s, x, y) => put.call(g, s, Math.round(x * 2) / 2, Math.round(y * 2) / 2);
    return c;
  };
  const alpha = (c, a, fn) => { const prev = c.globalAlpha; c.globalAlpha = a; fn(); c.globalAlpha = prev; };

  // ===== 하늘 팔레트 4종 =====
  const PALETTES = {
    dawn: {
      name: 'dawn',
      sky: ['#2b2f5e', '#3c3f74', '#565287', '#76649a', '#9a77a6', '#bf8aac', '#df9fae', '#f2b5aa', '#f9c9a6', '#fcdcaa', '#fde9bc'],
      sun: '#fff6dc', sunRim: '#ffe2b0', sunX: 96, sunY: 150, sunR: 22, sunGlow: 0.16, moon: 0,
      cloud: '#e8a8b8', cloudTop: '#b98aa8', cloudLit: '#fff0d8', streak: ['#ffe0c8', '#f6c4c0'],
      farfar: '#a993b8', far: '#8a7aa8', farDeep: '#75679a', farWin: '#ffe2a0', farWinRate: 0.05,
      mid: '#5a5488', midRim: '#7a70a2', midDark: '#48437a',
      near: ['#2c2a4e', '#322f56', '#272546'], nearRim: '#5a5486', nearDark: '#1b1a36', ledge: '#3e3a66',
      glass: '#4a4f86', glassHi: '#9aa6d6', rail: '#56508a', ac: '#9a94c0',
      water: '#5a5a92', waterHi: '#fff0d0', waterLo: '#7a76aa',
      win: ['#ffe2a0', '#ffd27a', '#fff0c8'], winRate: 0.12,
      wall: '#3a3862', wallLine: '#4a4874', side: '#5e5a8a', sideLine: '#6e6a9a', curb: '#8a86b2', curbD: '#45426e',
      road: '#34325a', roadDot: '#3e3c66', lane: '#7a76a6', near2: '#6a6696', near2Line: '#7a76a6',
      tree: '#24224a', treeMid: '#34325e', treeHi: '#f29ab0', treeHi2: '#ffc6c6', trunk: '#302c4e',
      wire: '#1a1830', glow: '#ffcf8a', stars: 0, neon: 0.25, signAlpha: 0.7, tint: '#5a5a92', tintAmt: 0.12, lampGlow: 0.4, glassTruck: '#f6c4b8', glassTruckL: '#fff0e6'
    },
    day: {
      name: 'day',
      sky: ['#3f7fd0', '#4a8ad6', '#5795dc', '#64a0e0', '#72abe4', '#80b5e8', '#8fbfec', '#9fc9ef', '#b0d3f2', '#c2ddf4', '#d4e7f6'],
      sun: '#fffbe8', sunRim: '#fff2c0', sunX: 340, sunY: 42, sunR: 16, sunGlow: 0.12, moon: 0,
      cloud: '#f4f6ff', cloudTop: '#cfd8f0', cloudLit: '#ffffff', streak: ['#e8f0ff', '#d8e6fa'],
      farfar: '#a9bddb', far: '#8ea6cc', farDeep: '#7a93bd', farWin: '#dfeaff', farWinRate: 0.0,
      mid: '#62759f', midRim: '#8396bf', midDark: '#52648e',
      near: ['#3d4468', '#444c72', '#363c5e'], nearRim: '#6a77a6', nearDark: '#272c48', ledge: '#4a5480',
      glass: '#6c8cc4', glassHi: '#cfe2ff', rail: '#5a6690', ac: '#b8c2dc',
      water: '#4f7bbf', waterHi: '#ffffff', waterLo: '#78a0d8',
      win: ['#ffe9a8', '#ffd27a', '#fff3cf'], winRate: 0.04,
      wall: '#4a5078', wallLine: '#5a6088', side: '#8a8fae', sideLine: '#9aa0be', curb: '#b4b8d0', curbD: '#5a5f80',
      road: '#45486a', roadDot: '#505476', lane: '#e8e8f0', near2: '#9a9ebc', near2Line: '#a9adc8',
      tree: '#2e4a3e', treeMid: '#3e5e4c', treeHi: '#ff9ab8', treeHi2: '#ffd0dc', trunk: '#4a3a3a',
      wire: '#262a40', glow: '#ffd27a', stars: 0, neon: 0, signAlpha: 0.6, tint: '#ffffff', tintAmt: 0, lampGlow: 0, glassTruck: '#9cc6ec', glassTruckL: '#e8f4ff'
    },
    dusk: {
      name: 'dusk',
      sky: ['#24174a', '#3a2160', '#552a73', '#74347f', '#963f84', '#b84a82', '#d65a7d', '#ec7176', '#f6906e', '#fab26f', '#fdd08a'],
      sun: '#fff4d2', sunRim: '#ffdca0', sunX: 240, sunY: 140, sunR: 30, sunGlow: 0.18, moon: 0,
      cloud: '#c75a86', cloudTop: '#8e417c', cloudLit: '#ffae8e', streak: ['#ffbe96', '#f59a86'],
      farfar: '#b86a95', far: '#93508e', farDeep: '#7a4387', farWin: '#ffcf8a', farWinRate: 0.08,
      mid: '#4d3976', midRim: '#73508c', midDark: '#3d2e63',
      near: ['#211a3a', '#271e42', '#1c1733'], nearRim: '#55376e', nearDark: '#140f26', ledge: '#3a2a58',
      glass: '#2f2a55', glassHi: '#6a5a8f', rail: '#4a3a6a', ac: '#8a7aa6',
      water: '#44336f', waterHi: '#ffd8a0', waterLo: '#6c4c88',
      win: ['#ffd27a', '#ffb066', '#ffe6a6', '#ff9a70'], winRate: 0.28,
      wall: '#2a2146', wallLine: '#3a2d5a', side: '#4a3c6a', sideLine: '#5a4a7c', curb: '#7a6a9a', curbD: '#3a2e56',
      road: '#251e3e', roadDot: '#2f2752', lane: '#6a5a8a', near2: '#5a4a7c', near2Line: '#6c5c90',
      tree: '#1a1430', treeMid: '#2a1f45', treeHi: '#e0607a', treeHi2: '#ff9a8a', trunk: '#2a1e3a',
      wire: '#120d24', glow: '#ffb85c', stars: 0, neon: 0.45, signAlpha: 0.8, tint: '#1a1b4a', tintAmt: 0, lampGlow: 0.7, glassTruck: '#f2a589', glassTruckL: '#ffd2b6'
    },
    night: {
      name: 'night',
      sky: ['#04041a', '#070822', '#0b0c2c', '#0f1136', '#141641', '#1a1c4c', '#212358', '#292a64', '#32316f', '#3c397a', '#474284'],
      sun: '#f6f3e4', sunRim: '#bdbbe2', sunX: 400, sunY: 62, sunR: 11, sunGlow: 0.12, moon: 1,
      cloud: '#2d2d66', cloudTop: '#202052', cloudLit: '#5a5aa4', streak: ['#3e3e86', '#34347a'],
      farfar: '#2e3070', far: '#26285f', farDeep: '#202256', farWin: '#ffd27a', farWinRate: 0.25,
      mid: '#191a48', midRim: '#2b2c66', midDark: '#131440',
      near: ['#0d0d24', '#10102a', '#0b0b20'], nearRim: '#25255a', nearDark: '#07071a', ledge: '#1a1a44',
      glass: '#15163c', glassHi: '#34367a', rail: '#22224e', ac: '#4a4c86',
      water: '#11123a', waterHi: '#cfd2ff', waterLo: '#252664',
      win: ['#ffd27a', '#7ee7ff', '#ff8ad8', '#ffe6a6', '#ffb066'], winRate: 0.52,
      wall: '#121234', wallLine: '#1b1b44', side: '#1e1f4a', sideLine: '#27285a', curb: '#3a3b72', curbD: '#121234',
      road: '#0f0f2a', roadDot: '#16163a', lane: '#34346a', near2: '#24255a', near2Line: '#2e2f6a',
      tree: '#08081a', treeMid: '#10102c', treeHi: '#5a4ab4', treeHi2: '#8a7ae0', trunk: '#0c0c22',
      wire: '#04040e', glow: '#ffb85c', stars: 1, neon: 1, signAlpha: 1, tint: '#1a1b4a', tintAmt: 0.5, lampGlow: 1, glassTruck: '#3a4a8a', glassTruckL: '#6a7ac0'
    }
  };

  // 두 팔레트를 t(0~1)만큼 섞음 → 영업 중 하늘이 아침→노을→밤으로 서서히 변하는 데 사용
  function lerpPalette(a, b, t) {
    const out = { name: t < 0.5 ? a.name : b.name };
    Object.keys(a).forEach((k) => {
      const va = a[k], vb = b[k];
      if (typeof va === 'string' && va[0] === '#' && typeof vb === 'string') out[k] = mix(va, vb, t);
      else if (typeof va === 'number' && typeof vb === 'number') out[k] = va + (vb - va) * t;
      else if (Array.isArray(va) && Array.isArray(vb) && va.length === vb.length && typeof va[0] === 'string') out[k] = va.map((c, i) => mix(c, vb[i], t));
      else out[k] = t < 0.5 ? va : vb;
    });
    return out;
  }

  // 게임 시각(분) → 하늘 팔레트 (06:00 새벽 → 10:00 낮 → 17:00 노을 → 20:00 밤)
  function paletteForTime(mins) {
    const h = mins / 60, P = PALETTES;
    const keys = [[5, P.night], [6.5, P.dawn], [9, P.day], [15.5, P.day], [17.5, P.dusk], [19, P.dusk], [20.5, P.night], [30, P.night]];
    for (let i = 0; i < keys.length - 1; i++) {
      const [h0, p0] = keys[i], [h1, p1] = keys[i + 1];
      if (h >= h0 && h < h1) return p0 === p1 ? p0 : lerpPalette(p0, p1, (h - h0) / (h1 - h0));
    }
    return P.night;
  }

  const tintFn = (p) => (p.tintAmt > 0 ? (col) => mix(col, p.tint, p.tintAmt) : (col) => col);

  // ===== 하늘 =====
  function drawSky(s, p, horizon = LINES.HZ) {
    const n = p.sky.length - 1;
    for (let y = 0; y < horizon; y++) {
      const pos = (y / horizon) * n, i = Math.min(n - 1, Math.floor(pos)), t = pos - i;
      const td = Math.max(0, Math.min(1, (t - 0.3) / 0.4)); // 띠 경계 근처에서만 디더링
      const a = p.sky[i], b = p.sky[i + 1];
      for (let x = 0; x < W; x++) P(s, x, y, td * 16 > BAYER[y % 4][x % 4] ? b : a);
    }
    const isMoon = p.moon > 0.5;
    if (p.sunGlow > 0 && !isMoon) { alpha(s, p.sunGlow, () => circle(s, p.sunX, p.sunY, p.sunR + 16, mix(p.sun, '#ffcf80', 0.3))); alpha(s, p.sunGlow * 0.8, () => circle(s, p.sunX, p.sunY, p.sunR + 9, p.sun)); }
    circle(s, p.sunX, p.sunY, p.sunR + 2, p.sunRim); circle(s, p.sunX, p.sunY, p.sunR, p.sun);
    if (isMoon) { circle(s, p.sunX + 5, p.sunY - 3, p.sunR - 1, p.sky[2]); alpha(s, 0.12, () => circle(s, p.sunX, p.sunY, p.sunR + 8, '#c9c6ff')); }
  }

  // 뭉게구름 이미지 (윗면 그늘 · 아랫면 빛)
  function makeCloud(cl, p) {
    const r2 = mk(cl.s), cv = layer(cl.len + 24, 34), g = cv.getContext('2d'), base = 24;
    const k = 3 + (cl.len / 16 | 0), puffs = [];
    for (let i = 0; i < k; i++) { const mid = Math.abs(i - (k - 1) / 2) / ((k - 1) / 2 || 1); puffs.push([12 + (i + 0.5) * (cl.len / k), base - 3, Math.round(4 + (1 - mid) * 7 + r2() * 3)]); }
    puffs.forEach(([x, y, r]) => circle(g, x, y + 2, r, p.cloudLit));
    puffs.forEach(([x, y, r]) => circle(g, x, y - 1, r, p.cloudTop));
    puffs.forEach(([x, y, r]) => circle(g, x, y, r, p.cloud));
    puffs.forEach(([x, y, r]) => { for (let i = 0; i < r; i++) if (r2() < 0.5) P(g, x - r + (r2() * r * 2 | 0), y + r - 1, p.cloudLit); });
    g.clearRect(0, base + 1, cv.width, 20);
    R(g, 8, base, cl.len + 8, 1, p.cloudLit);
    return cv;
  }

  // ===== 창문 (프레임·커튼·유리 반사) =====
  function drawWindow(c, w, on, p) {
    const { x, y } = w;
    if (w.layer === 'mid') { R(c, x, y, 2, 2, on ? p.win[w.c % p.win.length] : p.midDark); return; }
    R(c, x - 1, y - 1, 7, 8, p.nearDark);
    if (on) {
      const wc = p.win[w.c % p.win.length];
      R(c, x, y, 5, 6, wc); R(c, x, y, 5, 1, mix(wc, '#ffffff', 0.35));
      R(c, x, y + 4, 5, 2, mix(wc, '#b4523a', 0.35));
      if (w.r < 0.08) R(c, x + 2, y + 2, 2, 4, mix(wc, '#3a2040', 0.6));
      R(c, x + 2, y, 1, 6, mix(wc, '#7a3a3a', 0.3));
    } else {
      R(c, x, y, 5, 6, p.glass); P(c, x + 1, y + 1, p.glassHi); P(c, x + 2, y + 2, p.glassHi); P(c, x + 3, y + 3, p.glassHi);
    }
  }

  // ===== 앞 건물 (바닥 = BB, 층별 디테일 + 1층 상가) =====
  function drawNearBuilding(f, nb, p, T, beacons, wins) {
    const BB = LINES.BB, base = p.near[nb.shade];
    const r2 = mk(nb.s), x = nb.x, w = nb.w, top = nb.top;
    R(f, x, top, w, BB - top, base);
    R(f, x, top, 1, BB - top, p.nearRim); R(f, x + w - 2, top, 2, BB - top, p.nearDark);
    R(f, x - 1, top - 2, w + 2, 2, p.ledge); R(f, x - 1, top - 2, w + 2, 1, p.nearRim);
    const cx = x + (w / 2 | 0);
    if (nb.prop === 0) {
      R(f, cx - 7, top - 13, 14, 9, p.ledge); R(f, cx - 7, top - 13, 14, 1, p.nearRim); R(f, cx - 7, top - 10, 14, 1, p.nearDark); R(f, cx - 7, top - 7, 14, 1, p.nearDark);
      R(f, cx - 6, top - 4, 1, 2, p.nearDark); R(f, cx + 5, top - 4, 1, 2, p.nearDark);
    }
    if (nb.prop === 1) { R(f, x + 4, top - 6, 7, 4, p.ac); R(f, x + 13, top - 6, 7, 4, p.ac); P(f, x + 7, top - 4, p.nearDark); P(f, x + 16, top - 4, p.nearDark); }
    if (nb.prop === 2) { R(f, cx, top - 20, 1, 18, p.ledge); R(f, cx - 4, top - 14, 9, 1, p.ledge); R(f, cx - 2, top - 18, 5, 1, p.ledge); beacons.push({ x: cx, y: top - 21 }); }
    if (nb.prop === 3) {
      R(f, x + 4, top - 10, 1, 8, p.ledge); R(f, x + w - 6, top - 10, 1, 8, p.ledge); line(f, x + 4, top - 10, x + w - 6, top - 9, p.ledge);
      for (let i = x + 7; i < x + w - 8; i += 5) R(f, i, top - 9, 3, 4, T(['#ff8ab0', '#7ee7ff', '#fff1d6', '#ffd27a'][(i / 5 | 0) % 4]));
    }
    const floorH = 14, shopTop = BB - 22;
    for (let fy = top + 6, floor = 0; fy + floorH <= shopTop - 2; fy += floorH, floor++) {
      R(f, x, fy + floorH - 2, w - 2, 1, p.ledge);
      const cols = Math.max(1, Math.floor((w - 8) / 9));
      for (let i = 0; i < cols; i++) {
        const wx = x + 5 + i * 9, wy = fy + 3;
        const wn = { x: wx, y: wy, layer: 'near', r: r2(), c: r2() * 5 | 0 }; wins.push(wn); drawWindow(f, wn, wn.r < p.winRate, p);
        if (r2() < 0.18) { R(f, wx + 6, wy + 4, 3, 3, p.ac); P(f, wx + 7, wy + 5, p.nearDark); }
      }
      if (nb.balc && floor % 2 === 1) {
        R(f, x + 3, fy + floorH - 5, w - 7, 1, p.rail); for (let bx = x + 3; bx < x + w - 4; bx += 2) R(f, bx, fy + floorH - 4, 1, 2, p.rail);
        for (let bx = x + 5; bx < x + w - 6; bx += 7) if (r2() < 0.6) { R(f, bx, fy + floorH - 7, 2, 2, T('#4c9a6a')); P(f, bx + (r2() * 2 | 0), fy + floorH - 8, T('#ff7aa2')); }
      }
    }
    if (nb.sign) {
      const sc = ['#ff5a7a', '#3ad1ff', '#ffbe0b', '#7a6bff'][nb.signC], sx = x + w - 9, sy = top + 12;
      if (sy + 30 < shopTop) {
        R(f, sx - 1, sy - 1, 7, 30, p.nearDark); alpha(f, p.signAlpha, () => R(f, sx, sy, 5, 28, sc));
        for (let k = 0; k < 4; k++) { R(f, sx + 1, sy + 2 + k * 7, 3, 1, '#fff1d6'); R(f, sx + 2, sy + 3 + k * 7, 1, 3, '#fff1d6'); R(f, sx + 1, sy + 5 + k * 7, 3, 1, '#fff1d6'); }
        if (p.neon > 0.6) alpha(f, 0.18, () => R(f, sx - 3, sy - 2, 11, 32, sc));
      }
    }
    if (nb.fire) {
      const ex = x + 2;
      for (let fy = top + 8; fy + 28 < shopTop; fy += 14) { R(f, ex, fy + 11, 12, 1, p.rail); line(f, ex + 1, fy + 11, ex + 10, fy + 25, p.rail); for (let k = ex; k < ex + 12; k += 2) R(f, k, fy + 9, 1, 2, p.rail); }
    }
    const awC = ['#c94a5a', '#3a7ab8', '#d98a2a', '#5a8a4a'][nb.signC];
    R(f, x, shopTop - 1, w - 1, 1, p.ledge);
    R(f, x + 2, shopTop, w - 5, 3, T(awC)); for (let k = x + 2; k < x + w - 3; k += 4) R(f, k, shopTop, 2, 3, T('#fff1d6'));
    for (let k = x + 3; k < x + w - 3; k += 4) P(f, k, shopTop + 3, T(awC));
    const doorX = x + w - 14, shopLit = mix(p.win[0], '#ff9a60', 0.3);
    R(f, x + 4, shopTop + 5, doorX - x - 6, BB - shopTop - 7, p.nearDark);
    R(f, x + 5, shopTop + 6, doorX - x - 8, BB - shopTop - 9, shopLit);
    R(f, x + 5, shopTop + 6, doorX - x - 8, 1, mix(shopLit, '#ffffff', 0.5));
    for (let k = x + 9; k < doorX - 4; k += 6) R(f, k, BB - 9, 3, 5, mix(p.win[0], '#7a3a3a', 0.4));
    R(f, doorX - 1, shopTop + 5, 9, BB - shopTop - 5, p.nearDark); R(f, doorX, shopTop + 6, 7, BB - shopTop - 6, mix(p.win[0], '#7a3a3a', 0.15));
    P(f, doorX + 5, BB - 8, p.nearDark);
    R(f, x, BB - 1, w - 1, 1, p.ledge);
  }

  function drawVending(f, x, fy, p, T) {
    const y = fy - 23;
    R(f, x - 1, y - 1, 14, 24, p.nearDark); R(f, x, y, 12, 22, T('#d84a5a')); R(f, x, y, 12, 1, T('#ff7a8a'));
    R(f, x + 2, y + 2, 8, 11, '#e8f6ff'); for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) R(f, x + 2 + k * 2, y + 3 + r * 4, 1, 2, ['#ff5a5a', '#3ad1ff', '#ffbe0b', '#6ad06a'][(r + k) % 4]);
    R(f, x + 3, y + 16, 6, 3, p.nearDark);
    alpha(f, 0.35, () => R(f, x - 1, fy, 14, 2, p.nearDark));
    alpha(f, 0.08 + p.lampGlow * 0.15, () => { R(f, x - 4, fy - 1, 20, 3, '#bfe8ff'); R(f, x - 3, y - 3, 18, 27, '#bfe8ff'); });
  }

  function drawTree(g, t, p, T) {
    const r2 = mk(t.s), ground = H - 3, cy = ground - 26 - t.r;
    R(g, t.x - 1, ground - 26, 3, 24, p.trunk); R(g, t.x - 1, ground - 26, 1, 24, mix(p.trunk, '#ffffff', 0.12));
    line(g, t.x, ground - 22, t.x - 6, ground - 30, p.trunk); line(g, t.x + 1, ground - 20, t.x + 7, ground - 28, p.trunk);
    R(g, t.x - 6, ground - 3, 13, 4, T('#5a4030')); R(g, t.x - 6, ground - 3, 13, 1, T('#7a5a42'));
    circle(g, t.x, cy, t.r, p.tree); circle(g, t.x - 3, cy - 3, t.r - 4, p.treeMid);
    for (let i = 0; i < t.r * 5; i++) { const a = Math.PI + r2() * Math.PI, d = r2() * t.r; P(g, Math.round(t.x + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.85), r2() < 0.7 ? p.treeHi : p.treeHi2); }
  }

  function drawLamp(f, x, p, T) {
    const pole = T('#3a3052'), poleL = T('#5a4e78'), top = 186;
    R(f, x, top + 4, 2, H - top - 6, pole); R(f, x, top + 4, 1, H - top - 6, poleL); R(f, x - 2, H - 4, 6, 4, pole);
    R(f, x + 1, top + 1, 1, 3, pole); R(f, x + 2, top, 5, 1, pole);
    R(f, x + 4, top + 1, 7, 2, pole);
    const on = p.lampGlow > 0.05;
    R(f, x + 5, top + 3, 5, 1, on ? '#fff3cf' : T('#8a86a6')); R(f, x + 6, top + 4, 3, 1, on ? '#ffe2a0' : T('#6a6688'));
    if (on) {
      alpha(f, 0.035 * p.lampGlow, () => { for (let y = top + 5; y < H - 4; y++) { const hw = 2 + ((y - top - 5) * 0.2 | 0); R(f, x + 7 - hw, y, hw * 2, 1, '#ffd27a'); } });
      alpha(f, 0.22 * p.lampGlow, () => R(f, x - 8, H - 6, 30, 3, '#ffd27a'));
    }
  }

  // ===== 붕어 아이콘 =====
  function drawFish(f, x, y, s) {
    if (s < 1) { R(f, x, y + 1, 5, 3, '#f2a93b'); R(f, x + 1, y, 3, 1, '#ffd27a'); R(f, x + 5, y, 2, 5, '#e07b28'); P(f, x + 1, y + 2, '#2a1f3d'); return; }
    R(f, x + 1, y + 1, 11, 7, '#f2a93b'); R(f, x, y + 3, 1, 3, '#f2a93b'); R(f, x + 2, y, 9, 1, '#f2a93b');
    R(f, x + 2, y + 1, 8, 2, '#ffd27a');
    R(f, x + 12, y + 1, 2, 7, '#e07b28'); R(f, x + 14, y, 2, 3, '#e07b28'); R(f, x + 14, y + 6, 2, 3, '#e07b28');
    P(f, x + 3, y + 3, '#2a1f3d'); [[5, 4], [7, 5], [9, 4], [7, 3], [9, 6]].forEach(([dx, dy]) => P(f, x + dx, y + dy, '#c97b2a'));
  }

  // ===== 내 붕어빵 푸드트럭 =====
  // opts: { body, stripe, sign(캔버스: 직접 그린 간판) } — 차고에서 고른 색과 간판이 그대로 반영됨
  // x = 짐칸 왼쪽, gy = 바퀴가 닿는 땅 높이. 반환값: 움직이는 효과(전구·김)를 그릴 좌표
  // 트럭 등급별 크기: 1 꼬마 밴 → 4 대형 트럭 (간판도 함께 커짐)
  const TRUCK_SPECS = {
    // 간판 틀(sbw×sbh) = 차고에서 그리는 간판 도트(40×18 / 52×22 / 64×26 / 80×30) + 테두리 2칸 → 도트 1:1로 선명하게
    1: { bw: 50, top: 221, sbw: 44, sbh: 22 },
    2: { bw: 64, top: 217, sbw: 56, sbh: 26 },
    3: { bw: 78, top: 213, sbw: 68, sbh: 30 },
    4: { bw: 94, top: 208, sbw: 84, sbh: 34 }
  };
  function truckTier(opts) {
    if (opts && opts.tier) return opts.tier;
    try { if (typeof GameState !== 'undefined' && GameState.truck && GameState.truck.tier) return GameState.truck.tier; } catch (e) { /* 무시 */ }
    return 3;
  }
  function truckWidth(tier) { return (TRUCK_SPECS[tier] || TRUCK_SPECS[3]).bw + 34; }

  function drawTruck(f, x, gy, p, opts = {}) {
    const T = tintFn(p);
    const tier = truckTier(opts);
    const S = TRUCK_SPECS[tier] || TRUCK_SPECS[3];
    const bw = S.bw;
    const dy = gy - 264; // 아래 좌표는 gy=264 기준으로 설계됨
    f.save(); f.translate(0, dy);
    const O = T('#1a1326');
    const body = opts.body || '#f4ebd0', stripe = opts.stripe || '#0B4094';
    const cr = T(body), crL = T(mix(body, '#ffffff', 0.55)), crD = T(mix(body, '#6a5030', 0.2));
    const bl = T(stripe), blL = T(mix(stripe, '#ffffff', 0.3)), blD = T(mix(stripe, '#000000', 0.35));
    const cabC = mix(body, '#ece8e0', 0.55), cab = T(cabC), cabL = T(mix(cabC, '#ffffff', 0.6)), cabD = T(mix(cabC, '#6a6050', 0.2));
    const glass = p.glassTruck, glassL = p.glassTruckL;
    const boxT = S.top, boxB = 252, boxR = x + bw;
    const totalW = bw + 34;

    alpha(f, 0.4, () => R(f, x - 8, 263, totalW + 12, 3, '#0a0718'));

    // 지붕 간판: 등급이 오를수록 커짐. 직접 그린 간판이 있으면 그걸, 없으면 붕어 아이콘
    const ay = boxT - 9;
    const sb = { x: x + Math.round((bw - S.sbw) / 2), y: ay - S.sbh, w: S.sbw, h: S.sbh };
    const poleL = sb.x + Math.round(sb.w * 0.18), poleR = sb.x + sb.w - Math.round(sb.w * 0.18) - 2;
    R(f, poleL, sb.y + sb.h, 2, boxT - sb.y - sb.h, O); R(f, poleR, sb.y + sb.h, 2, boxT - sb.y - sb.h, O);
    R(f, sb.x, sb.y, sb.w, sb.h, O); R(f, sb.x + 1, sb.y + 1, sb.w - 2, sb.h - 2, '#2a1f3d');
    if (tier >= 4) { R(f, sb.x - 2, sb.y - 2, sb.w + 4, 1, T('#ffbe0b')); R(f, sb.x - 2, sb.y + sb.h + 1, sb.w + 4, 1, T('#ffbe0b')); }
    if (opts.sign) {
      const sw = opts.sign.width, sh = opts.sign.height, fit = Math.min((sb.w - 4) / sw, (sb.h - 4) / sh);
      const sc = fit >= 1 ? Math.floor(fit) : fit; // 딱 맞으면 1:1 (흐려지지 않게)
      const dw = Math.max(1, Math.round(sw * sc)), dh = Math.max(1, Math.round(sh * sc));
      f.imageSmoothingEnabled = false;
      f.drawImage(opts.sign, sb.x + ((sb.w - dw) / 2 | 0), sb.y + ((sb.h - dh) / 2 | 0), dw, dh);
    } else {
      R(f, sb.x + 2, sb.y + 2, sb.w - 4, 1, '#3e2f58');
      drawFish(f, sb.x + (sb.w / 2 | 0) - 8, sb.y + (sb.h / 2 | 0) - 4, 1);
      if (sb.w >= 50) { drawFish(f, sb.x + 6, sb.y + (sb.h / 2 | 0) - 2, 0.6); drawFish(f, sb.x + sb.w - 13, sb.y + (sb.h / 2 | 0) - 2, 0.6); }
    }

    // 짐칸(판매칸)
    R(f, x - 1, boxT - 1, bw + 2, boxB - boxT + 2, O);
    R(f, x, boxT, bw, boxB - boxT, cr); R(f, x, boxT, bw, 1, crL); R(f, x, boxT, 1, boxB - boxT, crL);
    R(f, boxR - 2, boxT, 2, boxB - boxT, crD); R(f, x, boxB - 2, bw, 2, crD);

    // 판매창 내부 (불빛은 물들이지 않음) — 창 크기에 맞춰 잘라 그림
    const wx = x + 6, wy = boxT + 6, ww = bw - 12, wh = Math.max(12, 239 - wy);
    R(f, wx - 1, wy - 1, ww + 2, wh + 2, O);
    f.save();
    f.beginPath(); f.rect(wx, wy, ww, wh); f.clip();
    const warm = ['#ffd890', '#ffcb7a', '#ffbd6a', '#ffae5c', '#f79c52'];
    for (let i = 0; i < wh; i++) R(f, wx, wy + i, ww, 1, warm[Math.min(warm.length - 1, (i / 4) | 0)]);
    R(f, wx, wy + 5, ww, 1, '#c97b3e'); for (let k = wx + 3; k < wx + ww - 3; k += 5) R(f, k, wy + 2, 2, 3, ['#7ab0e0', '#e86a6a', '#f6e3b0'][(k / 5 | 0) % 3]);
    const gW = Math.min(22, Math.round(ww * 0.4)), gY = wy + wh - 9;
    R(f, wx + 2, gY, gW, 8, '#3a3046'); R(f, wx + 2, gY, gW, 1, '#6a5a80'); R(f, wx + 3, gY + 7, gW - 2, 1, '#2a2236');
    for (let k = 0; k * 5 + 4 <= gW - 1; k++) { const mx = wx + 4 + k * 5; R(f, mx, gY + 2, 4, 3, '#1e1828'); R(f, mx, gY + 2, 3, 2, '#e8a33c'); P(f, mx, gY + 2, '#ffd27a'); P(f, mx + 3, gY + 3, '#c97b2a'); }
    const ox = wx + gW + 6, oy = wy + wh - 17;
    // 사장님 — 손님과 같은 캐릭터 틀 (손님 쪽인 왼쪽을 봄)
    PX.blit(f, PX.character(SELLER_LOOK), ox - 2, oy - 2);
    R(f, ox - 5, oy + 11, 4, 1, '#8a8aa0'); P(f, ox - 5, oy + 10, '#b8b8c8'); // 집게
    if (ww >= 52) {
      const mbx = wx + ww - 20;
      R(f, mbx - 1, wy + 1, 18, 15, '#8a5a32'); R(f, mbx, wy + 2, 16, 13, '#2b2238');
      [['#ffd27a', 4], ['#ff9f63', 7], ['#80ed99', 10]].forEach(([c2, yy]) => { R(f, mbx + 2, wy + yy, 2, 2, c2); R(f, mbx + 5, wy + yy, 5, 1, '#e8e0f0'); R(f, mbx + 11, wy + yy, 3, 1, '#ffd27a'); });
    }
    f.restore();
    R(f, x - 3, wy + wh, bw + 6, 4, O); R(f, x - 2, wy + wh, bw + 4, 2, T('#c98a55')); R(f, x - 2, wy + wh + 2, bw + 4, 1, T('#8a5230'));
    const bottles = bw >= 60 ? [x + 8, x + 16, x + bw - 18] : [x + 6, x + bw - 14];
    bottles.forEach((bx) => { R(f, bx - 1, wy + wh - 6, 6, 7, O); R(f, bx, wy + wh - 5, 4, 6, '#efe0bc'); R(f, bx + 1, wy + wh - 6, 2, 2, '#e8a33c'); });
    R(f, x, 243, bw, 4, bl); R(f, x, 243, bw, 1, blL); R(f, x, 246, bw, 1, blD);
    if (tier >= 3) { R(f, x, 248, bw, 1, T('#ffbe0b')); }
    circle(f, x + bw - 12, 249, 2, T('#ffbe0b')); P(f, x + bw - 13, 249, T('#1a1326'));
    for (let k = x + 6; k < x + bw - 22; k += 3) P(f, k, 250, crD);

    // 운전석(캡)
    const cx0 = boxR + 1, cTop = Math.max(boxT + 4, 222), cBot = 256;
    const right = (y) => (y < cTop + 14 ? cx0 + 22 + Math.floor((y - cTop) * 0.72) : cx0 + 32);
    for (let y = cTop - 1; y <= cBot; y++) { const r = right(Math.max(cTop, y)); R(f, cx0 - 1, y, r - cx0 + 3, 1, O); }
    for (let y = cTop; y < cBot; y++) { const r = right(y); R(f, cx0, y, r - cx0 + 1, 1, y === cTop ? cabL : cab); P(f, r, y, cabD); }
    R(f, cx0, cTop, 1, cBot - cTop, cabL); R(f, cx0, cBot - 3, 33, 3, cabD);
    for (let y = cTop + 2; y < cTop + 13; y++) { const r = right(y) - 2; R(f, cx0 + 13, y, r - cx0 - 12, 1, glass); }
    for (let k = 0; k < 6; k++) P(f, cx0 + 17 + k, cTop + 3 + k, glassL); for (let k = 0; k < 4; k++) P(f, cx0 + 21 + k, cTop + 3 + k, glassL);
    R(f, cx0 + 2, cTop + 2, 9, 10, O); R(f, cx0 + 3, cTop + 3, 7, 8, glass); P(f, cx0 + 4, cTop + 4, glassL); P(f, cx0 + 5, cTop + 5, glassL);
    R(f, cx0 + 12, cTop + 14, 1, cBot - cTop - 17, cabD); R(f, cx0 + 3, cTop + 18, 3, 1, cabD);
    R(f, cx0, 243, 33, 4, bl); R(f, cx0, 243, 33, 1, blL); R(f, cx0, 246, 33, 1, blD);
    R(f, cx0 + 30, 238, 3, 4, '#fff3cf'); R(f, cx0 + 30, 238, 3, 1, '#ffffff');
    alpha(f, 0.1 + p.lampGlow * 0.2, () => R(f, cx0 + 33, 236, 18, 8, '#fff3cf'));
    R(f, cx0 + 24, 249, 10, 4, O); R(f, cx0 + 25, 250, 8, 2, T('#5a5070'));
    R(f, cx0 + 25, cTop + 6, 1, 6, O); R(f, cx0 + 26, cTop + 6, 3, 4, O); R(f, cx0 + 27, cTop + 7, 1, 2, T('#8a8aa0'));

    // 하부 프레임 + 바퀴 (작은 트럭은 바퀴도 작게)
    R(f, x - 1, 252, totalW, 4, O); R(f, x, 252, totalW - 2, 2, T('#3a3046'));
    const wr = tier <= 1 ? 6 : 7;
    const wheels = tier >= 4 ? [[x + 14, 258], [x + 30, 258], [cx0 + 18, 258]] : [[x + 15, 258], [cx0 + 18, 258]];
    wheels.forEach(([wx2, wy2]) => {
      circle(f, wx2, wy2 - 1, wr + 2, O);
      circle(f, wx2, wy2, wr, '#1a1326'); circle(f, wx2, wy2, wr - 3, T('#8a8aa6')); circle(f, wx2, wy2, 2, T('#c8c8dc')); P(f, wx2, wy2, '#1a1326');
      R(f, wx2 - 5, wy2 - 6, 3, 1, T('#3a3450'));
    });

    // 들어 올린 차양막
    const ax = x - 6, aw = bw + 12;
    R(f, ax - 1, ay - 1, aw + 2, 9, O);
    for (let k = 0; k < aw; k += 6) { R(f, ax + k, ay, 3, 7, T('#e2483a')); R(f, ax + k + 3, ay, Math.min(3, aw - k - 3), 7, T('#fff1d6')); }
    R(f, ax, ay, aw, 1, T('#ff7a5a'));
    for (let k = 0; k < aw; k += 6) { R(f, ax + k, ay + 7, 3, 2, T('#e2483a')); P(f, ax + k + 1, ay + 9, T('#e2483a')); if (k + 3 < aw) { R(f, ax + k + 3, ay + 7, Math.min(3, aw - k - 3), 2, T('#fff1d6')); P(f, ax + k + 4, ay + 9, T('#fff1d6')); } }
    line(f, ax + 2, ay + 8, x + 2, wy - 1, O); line(f, ax + aw - 3, ay + 8, x + bw - 2, wy - 1, O);
    f.restore();

    return {
      bulbs: { x: ax, y: ay + 11 + dy, len: aw - 4 },               // 차양막 꼬마전구 줄
      sign: { x: sb.x, y: sb.y + dy, w: sb.w, h: sb.h },             // 간판 테두리 전구
      steam: { x: wx + 3, y: gY + dy - 2, w: Math.max(10, gW - 4) }, // 붕어빵 틀 위 김
      window: { x: wx, y: wy + dy, w: ww, h: wh },                   // 판매창 (손님이 바라보는 곳)
      width: totalW,
      tier
    };
  }

  // 트럭 위 움직이는 효과 (꼬마전구 깜빡임 · 간판 테두리 전구 · 김)
  function drawTruckFx(c, fx, tick, steamList, p) {
    for (let k = 0, i = 0; k < fx.bulbs.len; k += 5, i++) { const on = (i + Math.floor(tick / 14)) % 3 !== 0; P(c, fx.bulbs.x + 2 + k, fx.bulbs.y, on ? ['#ffd27a', '#ff8a6b', '#9fe8ff', '#ffe9a8'][i % 4] : '#5a4a3a'); }
    const s = fx.sign, n = Math.floor((s.w - 2) / 2);
    for (let k = 0; k < n; k++) { const lit = (k + Math.floor(tick / 6)) % 4 === 0, c2 = lit ? '#fff3b0' : '#ffbe0b'; P(c, s.x + 1 + k * 2, s.y + 1, c2); P(c, s.x + s.w - 2 - k * 2, s.y + s.h - 2, c2); }
    if (tick % 4 === 0) steamList.push({ x: fx.steam.x + Math.random() * fx.steam.w, y: fx.steam.y, life: 90 });
    for (let i = steamList.length - 1; i >= 0; i--) {
      const st = steamList[i]; st.y -= 0.16; st.x += Math.sin((st.y + st.x) * 0.15) * 0.12; st.life--;
      if (st.life <= 0) { steamList.splice(i, 1); continue; }
      if (Math.random() < st.life / 90) P(c, st.x, st.y, p.moon > 0.5 ? '#cfd0f6' : '#fff0e6');
    }
  }

  // ===== 사람 (외곽선 도트, 오른쪽을 바라봄) =====
  // o: { legs, top, skin, hair, longHair, bag, hat, kid, holding, phase, walkFrame, flip }
  // 사장님 외모 (트럭 · 마트 · 주방에서 같은 모습)
  const SELLER_LOOK = { hairStyle: 'band', apron: true, top: '#f08a4b', hair: '#4a2e2a', band: '#e2483a', pants: '#5a4a6a', flip: true };
  // 예전 외모 정보(o)를 공통 캐릭터 틀(PX.character)의 외모로 바꿔 줌
  const HAIR_PICK = ['short', 'short', 'bun', 'pony', 'short', 'bob'];
  function pxLook(o) {
    let hs = o.hairStyle;
    if (!hs) {
      const n = Math.floor((o.phase || 0) * 1000) + (o.hair || '').length * 7;
      if (o.hat) hs = 'cap';
      else if (o.longHair) hs = n % 2 ? 'long' : 'bob';
      else hs = o.kid ? (n % 2 ? 'pony' : 'short') : HAIR_PICK[n % HAIR_PICK.length];
    }
    const look = { hairStyle: hs, hair: o.hair, top: o.top, pants: o.legs, skin: o.skin };
    if (o.hat) look.capColor = o.hat;
    if (o.kid) look.kid = true;
    ['scarf', 'jacket', 'band', 'flip'].forEach((k) => { if (o[k]) look[k] = o[k]; });
    if (o.apron) { look.apron = true; if (typeof o.apron === 'string') look.apronColor = o.apron; }
    return look;
  }
  // 사람 한 명 (x = 왼쪽, fy = 발 위치). 손님은 기본으로 오른쪽(트럭 쪽)을 봄
  function person(c, x, fy, o, t) {
    const look = pxLook(o);
    if (o.walkFrame) look.walk = o.walkFrame % 2;            // 걷는 중: 다리 벌림 ↔ 모음
    else look.frame = Math.floor(t / 30 + (o.phase || 0)) % 2; // 서 있을 때: 숨쉬기
    const img = PX.character(look), X = x - 1, top = fy - img.height;
    alpha(c, 0.3, () => R(c, x + 1, fy, 9, 1, '#2a1408'));
    PX.blit(c, img, X, top);
    const fx = (col) => (look.flip ? X + 11 - col : X + col);   // 뒤집힌 캐릭터의 칸 위치
    if (o.bag) { R(c, fx(2) - (look.flip ? 1 : 0), top + 13, 2, 3, o.bag); R(c, fx(2) - (look.flip ? 1 : 0), top + 13, 2, 1, mix(o.bag, '#3e2244', 0.4)); }
    if (o.holding) { const hx = look.flip ? fx(10) - 2 : fx(10); R(c, hx, top + 12, 3, 3, '#efe0bc'); R(c, hx, top + 14, 3, 1, '#d8c49a'); P(c, hx + 1, top + 11, '#e8a33c'); }
  }
  function cat(c, x, y, t) {
    const tail = Math.floor(t / 20) % 3;
    alpha(c, 0.35, () => R(c, x - 1, y, 11, 1, '#0a0718'));
    outlined(c, [[x, y - 5, 7, 5, '#f2d6b0'], [x + 5, y - 9, 5, 5, '#f2d6b0'], [x + 5, y - 10, 1, 1, '#f2d6b0'], [x + 9, y - 10, 1, 1, '#f2d6b0']], '#140e22');
    R(c, x + 1, y - 5, 3, 2, '#e8a060'); P(c, x + 8, y - 7, '#2a1a2e'); P(c, x + 9, y - 6, '#ff9a9a');
    R(c, x - 4, y - 2 - tail, 3, 1, '#140e22'); R(c, x - 4, y - 3 - tail, 1, 2, '#140e22');
  }

  // 무작위 손님 외모 (영업 화면에서 손님마다 다르게)
  const LOOKS = {
    hair: ['#1e1626', '#2b1d2e', '#6a3a2a', '#3a2a2a', '#c98a4a', '#5a4a6a'],
    top: ['#2f4c8a', '#d9b48a', '#ff9a4d', '#7a5ab0', '#4a8a6a', '#c94a5a', '#e8d6b0', '#3a7ab8'],
    legs: ['#2b2f5a', '#3a2a3a', '#3a3a6a', '#2a2a40', '#4a3a2a'],
    skin: ['#f3c9a0', '#f6d2b0', '#e8b890', '#d9a47a'],
    acc: ['#d24a4a', '#ffd23a', '#3ad1ff', '#80ed99']
  };
  function randomLook(seed) {
    const r = mk(seed), pick = (a) => a[(r() * a.length) | 0];
    const o = { hair: pick(LOOKS.hair), top: pick(LOOKS.top), legs: pick(LOOKS.legs), skin: pick(LOOKS.skin), phase: r() * 2 };
    const k = r();
    if (k < 0.2) o.bag = pick(LOOKS.acc); else if (k < 0.35) o.hat = pick(LOOKS.acc); else if (k < 0.5) o.longHair = true;
    if (r() < 0.15) o.kid = true;
    return o;
  }

  // ===== 거리 장면 (타이틀 · 거리 주행 · 영업 화면에서 공용) =====
  // opts: { seed, truck: { x, body, stripe, sign } | null, customers: [...], walker, cat, lampX, poleX, trees }
  function createStreet(opts = {}) {
    const L = LINES, rnd = mk(opts.seed || 20261201);
    const G = { farfar: [], far: [], mid: [], near: [], wins: [], beacons: [], clouds: [], streaks: [], stars: [], birds: [] };
    for (let x = -6; x < W;) { const w = 8 + (rnd() * 16 | 0); G.farfar.push({ x, w, top: 136 + (rnd() * 26 | 0) }); x += w - 2; }
    for (let x = -6; x < W;) { const w = 8 + (rnd() * 18 | 0); G.far.push({ x, w, top: 144 + (rnd() * 28 | 0), ant: rnd() < 0.3, s: rnd() * 1e6 | 0 }); x += w - 1; }
    for (let x = -8; x < W;) { const w = 14 + (rnd() * 22 | 0); G.mid.push({ x, w, top: 152 + (rnd() * 24 | 0), roof: rnd() * 4 | 0, bill: rnd() < 0.18, billC: rnd() * 3 | 0, s: rnd() * 1e6 | 0 }); x += w + (rnd() * 5 | 0) - 1; }
    const nearCluster = (x0, x1) => {
      for (let x = x0; x < x1;) {
        const w = 32 + (rnd() * 30 | 0), ww = Math.min(w, x1 - x + 8);
        G.near.push({ x, w: ww, top: 112 + (rnd() * 48 | 0), prop: rnd() * 4 | 0, shade: rnd() * 3 | 0, balc: rnd() < 0.55, sign: rnd() < 0.5, signC: rnd() * 4 | 0, fire: rnd() < 0.3, s: rnd() * 1e6 | 0 });
        x += ww;
      }
    };
    (opts.nearRanges || [[-6, 168], [322, W + 6]]).forEach(([a, b]) => nearCluster(a, b));
    const trees = opts.trees || [{ x: 22, r: 17, s: 1 }, { x: 78, r: 14, s: 2 }, { x: 452, r: 16, s: 3 }];
    for (let i = 0; i < 7; i++) G.clouds.push({ x: rnd() * W, y: 36 + (rnd() * 72 | 0), len: 44 + (rnd() * 56 | 0), spd: 0.02 + rnd() * 0.035, s: rnd() * 1e6 | 0 });
    for (let i = 0; i < 14; i++) G.streaks.push({ x: rnd() * W, y: 84 + (rnd() * 50 | 0), len: 20 + (rnd() * 80 | 0), spd: 0.012 + rnd() * 0.02, c: rnd() * 2 | 0 });
    for (let i = 0; i < 110; i++) G.stars.push({ x: rnd() * W | 0, y: rnd() * 140 | 0, p: rnd() * 6.28, big: rnd() < 0.08 });

    const scene = {
      pal: null, layers: {}, cloudImgs: [], truckFx: null, steam: [], flicker: new Map(), shimmer: [],
      customers: opts.customers || [],
      walker: opts.walker === false ? null : { x: -10, fy: L.FS_FEET, legs: '#2a2a40', top: '#7a5ab0', skin: '#f3c9a0', hair: '#3a2a2a', walkFrame: 0 },
      showCat: opts.cat !== false,
      truck: opts.truck || null,

      // 팔레트가 바뀔 때만 정적 레이어를 다시 그림
      setPalette(p) {
        this.pal = p; const T = tintFn(p);
        G.wins = []; G.beacons = []; this.flicker.clear();
        const sky = layer(); drawSky(sky.getContext('2d'), p);
        this.cloudImgs = G.clouds.map((cl) => makeCloud(cl, p));

        const back = layer(), b = back.getContext('2d');
        G.farfar.forEach((f) => R(b, f.x, f.top, f.w, L.HZ - f.top, p.farfar));
        G.far.forEach((f) => {
          R(b, f.x, f.top, f.w, L.HZ - f.top, p.far); R(b, f.x, f.top, 1, L.HZ - f.top, p.farDeep);
          if (f.ant) { R(b, f.x + (f.w / 2 | 0), f.top - 9, 1, 9, p.far); G.beacons.push({ x: f.x + (f.w / 2 | 0), y: f.top - 10 }); }
          const r2 = mk(f.s); for (let y = f.top + 3; y < L.HZ - 2; y += 4) for (let x = f.x + 2; x < f.x + f.w - 1; x += 3) if (r2() < p.farWinRate) P(b, x, y, p.farWin);
        });
        const fx = 128, fy = 150, fr = 22;
        ring(b, fx, fy, fr, p.farDeep); ring(b, fx, fy, fr - 1, p.farDeep); ring(b, fx, fy, 5, p.farDeep);
        for (let a = 0; a < 6.283; a += 0.524) { line(b, fx, fy, fx + Math.cos(a) * fr, fy + Math.sin(a) * fr, p.farDeep); const gx = Math.round(fx + Math.cos(a) * (fr + 2)), gy = Math.round(fy + Math.sin(a) * (fr + 2)); R(b, gx - 1, gy, 3, 2, T(['#ff8ab0', '#ffd27a', '#7ee7ff'][Math.round(a * 2) % 3])); }
        line(b, fx, fy, fx - 13, L.HZ, p.farDeep); line(b, fx, fy, fx + 13, L.HZ, p.farDeep); line(b, fx - 1, fy, fx - 14, L.HZ, p.farDeep); line(b, fx + 1, fy, fx + 14, L.HZ, p.farDeep);
        R(b, 372, 110, 3, L.HZ - 110, p.farDeep); for (let y = 112; y < L.HZ - 2; y += 4) line(b, 372, y, 374, y + 3, p.far);
        R(b, 340, 110, 70, 3, p.farDeep); line(b, 373, 100, 342, 110, p.farDeep); line(b, 373, 100, 406, 110, p.farDeep); R(b, 398, 113, 1, 20, p.farDeep); R(b, 396, 133, 5, 3, p.farDeep);
        G.beacons.push({ x: 373, y: 99 });
        R(b, 0, L.HZ, W, L.WALL - L.HZ, p.water);

        const front = layer(), f = front.getContext('2d'), MB = L.HZ + 2;
        G.mid.forEach((m) => {
          R(f, m.x, m.top, m.w, MB - m.top, p.mid); R(f, m.x, m.top, m.w, 1, p.midRim); R(f, m.x, m.top, 1, MB - m.top, p.midRim); R(f, m.x + m.w - 2, m.top, 2, MB - m.top, p.midDark);
          if (m.roof === 1) { R(f, m.x + 3, m.top - 4, 6, 4, p.mid); R(f, m.x + 3, m.top - 4, 6, 1, p.midRim); }
          if (m.roof === 2) { R(f, m.x + (m.w / 2 | 0), m.top - 8, 1, 8, p.mid); G.beacons.push({ x: m.x + (m.w / 2 | 0), y: m.top - 9 }); }
          if (m.roof === 3) { for (let i = 0; i < m.w; i += 2) R(f, m.x + i, m.top - 2, 1, 2, p.mid); }
          const r2 = mk(m.s);
          for (let y = m.top + 4; y < MB - 3; y += 4) for (let x = m.x + 3; x < m.x + m.w - 3; x += 4) { const w = { x, y, layer: 'mid', r: r2(), c: r2() * 5 | 0 }; G.wins.push(w); drawWindow(f, w, w.r < p.winRate, p); }
          if (m.bill) { const bc = ['#ff6ab0', '#62f0ff', '#ffbe0b'][m.billC]; R(f, m.x + 2, m.top + 4, Math.min(12, m.w - 4), 6, p.midDark); alpha(f, p.signAlpha, () => R(f, m.x + 3, m.top + 5, Math.min(10, m.w - 6), 4, bc)); }
          for (let y = MB + 1; y < L.RAIL; y += 2) {
            const cut = r2() * 4 | 0; R(f, m.x + 1 + cut, y, Math.max(1, m.w - 3 - cut * 2), 1, mix(p.water, p.mid, 0.55));
            if (r2() < 0.35 && p.winRate > 0.1) R(f, m.x + 3 + (r2() * (m.w - 6) | 0), y, 2, 1, mix(p.water, p.win[0], 0.45));
          }
        });
        R(f, 0, L.RAIL, W, 1, T('#6a5a8a')); R(f, 0, L.RAIL + 1, W, 1, T('#3a2d58'));
        for (let x = 1; x < W; x += 8) R(f, x, L.RAIL, 2, L.WALL - L.RAIL, T('#4a3d6a'));
        for (let x = 5; x < W; x += 8) R(f, x, L.RAIL + 2, 1, L.WALL - L.RAIL - 2, T('#3a2d58'));
        R(f, 0, L.WALL, W, L.FS - L.WALL, p.wall); R(f, 0, L.WALL, W, 1, p.wallLine);
        for (let x = 0; x < W; x += 12) R(f, x, L.WALL + 1, 1, L.FS - L.WALL - 1, p.wallLine);
        R(f, 0, L.FS, W, L.CURB1 - L.FS, p.side);
        for (let x = 0; x < W; x += 10) R(f, x, L.FS, 1, L.CURB1 - L.FS, p.sideLine);
        R(f, 0, L.FS + 7, W, 1, p.sideLine);
        G.near.forEach((nb) => drawNearBuilding(f, nb, p, T, G.beacons, G.wins));
        alpha(f, 0.35, () => G.near.forEach((nb) => R(f, nb.x, L.BB, nb.w, 2, p.nearDark)));
        if (opts.vendingX !== null) drawVending(f, opts.vendingX || 334, L.BB + 4, p, T);
        R(f, 0, L.CURB1, W, 2, p.curb); R(f, 0, L.CURB1 + 1, W, 1, p.curbD);
        R(f, 0, L.ROAD, W, L.CURB2 - L.ROAD, p.road);
        const rr = mk(5); for (let i = 0; i < 220; i++) P(f, rr() * W | 0, L.ROAD + 1 + (rr() * (L.CURB2 - L.ROAD - 1) | 0), p.roadDot);
        for (let x = 6; x < W; x += 24) R(f, x, L.ROAD + 11, 13, 1, p.lane);
        R(f, 400, L.ROAD + 16, 12, 3, T('#3a3058')); R(f, 401, L.ROAD + 16, 10, 1, T('#4a3e6a'));
        R(f, 0, L.CURB2, W, 2, p.curb); R(f, 0, L.CURB2, W, 1, mix(p.curb, '#ffffff', 0.15));
        R(f, 0, L.NS, W, H - L.NS, p.near2);
        for (let x = 0; x < W; x += 14) R(f, x, L.NS, 1, H - L.NS, p.near2Line);
        R(f, 0, L.NS + 8, W, 1, p.near2Line);

        const truckL = layer();
        if (this.truck) {
          const tc = truckL.getContext('2d');
          alpha(tc, 0.2 * (0.3 + p.lampGlow), () => R(tc, this.truck.x - 6, L.CURB2 - 4, truckWidth(truckTier(this.truck)) - 26, 5, '#ffb85c'));
          this.truckFx = drawTruck(tc, this.truck.x, L.CURB2, p, this.truck);
        }

        const fg = layer(), g2 = fg.getContext('2d');
        trees.forEach((t) => drawTree(g2, t, p, T));
        if (opts.lampX !== null) drawLamp(g2, opts.lampX || 126, p, T);
        const px0 = opts.poleX || 330;
        if (opts.poleX !== null) {
          R(g2, px0, 96, 3, H - 96, p.wire); R(g2, px0 + 1, 96, 1, H - 96, T('#2a2040'));
          R(g2, px0 - 10, 102, 23, 2, p.wire); R(g2, px0 - 8, 110, 19, 2, p.wire);
          [px0 - 10, px0 - 5, px0 + 6, px0 + 11].forEach((x) => R(g2, x, 99, 2, 3, T('#8a7aa6')));
          R(g2, px0 + 4, 116, 7, 10, T('#4a4268')); R(g2, px0 + 4, 116, 7, 1, T('#6a628a')); R(g2, px0 + 6, 126, 1, 4, p.wire);
          for (let y = 140; y < 250; y += 6) R(g2, px0 - 2, y, 2, 1, p.wire);
          R(g2, px0 - 3, H - 3, 9, 3, p.wire);
          wire(g2, px0 - 10, 102, -10, 128, 16, p.wire); wire(g2, px0 - 5, 102, -10, 140, 18, p.wire); wire(g2, px0 - 8, 110, -10, 152, 20, p.wire);
          wire(g2, px0 + 11, 102, 490, 118, 8, p.wire); wire(g2, px0 + 6, 110, 490, 132, 10, p.wire);
        }
        this.layers = { sky, back, front, truck: truckL, fg };
      },

      // 매 프레임: 정적 레이어 + 움직이는 요소
      draw(c, tick) {
        const p = this.pal, Ly = this.layers;
        c.drawImage(Ly.sky, 0, 0);
        if (p.stars > 0.5) G.stars.forEach((st) => { const v = Math.sin(tick * 0.04 + st.p); if (v > 0.1) { P(c, st.x, st.y, v > 0.8 ? '#ffffff' : '#9fa4e0'); if (st.big && v > 0.6) { P(c, st.x - 1, st.y, '#6a6ec0'); P(c, st.x + 1, st.y, '#6a6ec0'); P(c, st.x, st.y - 1, '#6a6ec0'); P(c, st.x, st.y + 1, '#6a6ec0'); } } });
        G.streaks.forEach((s) => { s.x = (s.x + s.spd) % (W + 100); R(c, s.x - 100, s.y, s.len, 1, p.streak[s.c]); });
        G.clouds.forEach((cl, i) => { cl.x += cl.spd; if (cl.x > W + 10) cl.x = -cl.len - 30; c.drawImage(this.cloudImgs[i], Math.round(cl.x) - 12, cl.y - 24); });
        G.birds.forEach((bd) => { bd.x += bd.v; bd.f += 0.12; const up = Math.floor(bd.f) % 2, bx = Math.round(bd.x), by = Math.round(bd.y); P(c, bx, by, p.wire); P(c, bx - 1, by - up, p.wire); P(c, bx + 1, by - up, p.wire); P(c, bx - 2, by - up * 2 + 1, p.wire); P(c, bx + 2, by - up * 2 + 1, p.wire); });
        G.birds = G.birds.filter((bd) => bd.x < W + 6); if (G.birds.length < 4 && Math.random() < 0.004) G.birds.push({ x: -6, y: 46 + Math.random() * 60, v: 0.18 + Math.random() * 0.15, f: Math.random() * 10 });
        c.drawImage(Ly.back, 0, 0);
        if (tick % 8 === 0 || !this.shimmer.length) {
          this.shimmer = [];
          const span = LINES.RAIL - LINES.HZ - 2;
          for (let i = 0; i < 60; i++) { const y = LINES.HZ + 1 + Math.floor(Math.random() * span); const spread = 8 + (y - LINES.HZ) * 5; this.shimmer.push({ x: p.sunX + (Math.random() - 0.5) * spread * 2, y, w: 2 + Math.floor(Math.random() * 7), hi: Math.random() < 0.65 }); }
          for (let i = 0; i < 30; i++) this.shimmer.push({ x: Math.random() * W, y: LINES.HZ + 1 + Math.floor(Math.random() * span), w: 3 + Math.floor(Math.random() * 9), hi: false });
        }
        this.shimmer.forEach((s) => R(c, s.x, s.y, s.w, 1, s.hi ? p.waterHi : p.waterLo));
        c.drawImage(Ly.front, 0, 0);
        if (Math.floor(tick / 40) % 2 === 0) G.beacons.forEach((bc) => P(c, bc.x, bc.y, '#ff4a4a'));
        if (tick % 18 === 0 && G.wins.length) { const w = G.wins[Math.floor(Math.random() * G.wins.length)]; this.flicker.set(w, !(this.flicker.get(w) ?? (w.r < p.winRate))); }
        this.flicker.forEach((on, w) => drawWindow(c, w, on, p));
        if (this.walker) { const wk = this.walker; wk.x += 0.25; if (wk.x > W + 10) wk.x = -12; wk.walkFrame = Math.floor(tick / 10) % 2; person(c, Math.round(wk.x), wk.fy, wk, 0); }
        if (this.showCat) cat(c, (opts.vendingX || 334) + 18, LINES.FS_FEET, tick);
        c.drawImage(Ly.truck, 0, 0);
        if (this.truckFx) drawTruckFx(c, this.truckFx, tick, this.steam, p);
        this.customers.forEach((cu) => person(c, cu.x, cu.fy || LINES.NS_FEET, cu, tick));
        c.drawImage(Ly.fg, 0, 0);
      }
    };
    return scene;
  }

  // 캔버스를 화면에 꽉 차게(픽셀 유지) 맞추는 도우미 — 아래쪽(땅) 기준
  function fitCanvas(cvs, box) {
    const bw = box ? box.clientWidth : innerWidth, bh = box ? box.clientHeight : innerHeight;
    const s = Math.max(bw / W, bh / H);
    cvs.style.width = W * s + 'px'; cvs.style.height = H * s + 'px';
    cvs.style.imageRendering = 'pixelated';
  }

  // ===== 오늘 날씨를 거리 그림에 입히기 (비·소나기·눈: 흐린 하늘 + 구름 + 빗줄기/눈송이) =====
  const _weatherState = {};
  function weatherKind() {
    try {
      const id = GameState.weather && GameState.weather.id;
      if (id === 'rain' || id === 'shower') return 'rain';
      if (id === 'snow') return 'snow';
    } catch (e) { /* 무시 */ }
    return null;
  }
  function drawWeatherOn(g, w, h, tick) {
    const kind = weatherKind();
    if (!kind) return;
    // 흐린 하늘(해를 가림) + 전체적으로 살짝 어둡게
    alpha(g, kind === 'rain' ? 0.6 : 0.35, () => R(g, 0, 0, w, 150, '#5c6380'));
    alpha(g, kind === 'rain' ? 0.16 : 0.08, () => R(g, 0, 150, w, h - 150, '#2e3450'));
    // 천천히 흘러가는 회색 구름
    const r = mk(4242);
    for (let i = 0; i < Math.ceil(w / 55); i++) {
      const cw = 46 + (r() * 60 | 0), cy = 6 + (r() * 46 | 0);
      const cx = Math.round(((r() * (w + 160)) + tick * 0.06 * (1 + (i % 3))) % (w + 160)) - 80;
      alpha(g, 0.75, () => {
        R(g, cx, cy, cw, 9, '#7a809a'); R(g, cx + 7, cy - 5, cw - 18, 6, '#8a90aa');
        R(g, cx + 16, cy - 9, Math.max(8, cw - 40), 5, '#9aa0b8'); R(g, cx + 2, cy + 9, cw - 6, 2, '#646a84');
      });
    }
    // 빗줄기 / 눈송이
    const key = kind + '|' + w;
    let st = _weatherState[key];
    if (!st) {
      st = _weatherState[key] = [];
      const n = kind === 'rain' ? Math.round(w * 0.32) : Math.round(w * 0.2);
      for (let i = 0; i < n; i++) st.push({ x: Math.random() * w, y: Math.random() * h, v: kind === 'rain' ? 3.5 + Math.random() * 2 : 0.3 + Math.random() * 0.4, s: Math.random() < 0.25 ? 2 : 1, p: Math.random() * 6.28 });
    }
    st.forEach((d) => {
      if (kind === 'rain') {
        d.y += d.v; d.x -= d.v * 0.25;
        if (d.y > h) { d.y = -6; d.x = Math.random() * (w + 40); }
        alpha(g, 0.5, () => R(g, Math.round(d.x), Math.round(d.y), 1, 4, '#c8d0f0'));
        if (d.y > h - 30 && d.y < h - 26 && Math.random() < 0.3) R(g, Math.round(d.x) - 1, h - 6 - (Math.random() * 20 | 0), 3, 1, '#9aa6c8');
      } else {
        d.y += d.v; d.p += 0.03;
        if (d.y > h) { d.y = -3; d.x = Math.random() * w; }
        R(g, Math.round(d.x + Math.sin(d.p) * 2), Math.round(d.y), d.s, d.s, '#ffffff');
      }
    });
  }

  return {
    weatherKind, drawWeatherOn,
    W, H, LINES, PALETTES, lerpPalette, paletteForTime, tintFn,
    mk, mix, R, P, circle, ring, line, wire, outlined, layer, alpha,
    drawSky, makeCloud, drawWindow, drawNearBuilding, drawVending, drawTree, drawLamp,
    drawFish, drawTruck, drawTruckFx, truckWidth, TRUCK_SPECS, person, pxLook, SELLER_LOOK, cat, randomLook, createStreet, fitCanvas, layer2
  };
})();
