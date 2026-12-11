/* =========================================================
   js/cab_art.js — 할머니 트럭 운전석 (6단계 새 그림)
   - drive_cockpit.js 의 drawCab 만 바꿔 그림을 새로 그립니다. (규칙·내비는 그대로)
   - 하늘·산·마을과 실내는 시간대가 바뀔 때만 한 번 그려 두고,
     구름 · 길 · 전봇대 · 나무 · 계기판 바늘 · 핸들 · 방향제만 매 프레임 그림
   - 내비 단말기가 오른쪽을 가리므로, 볼거리는 왼쪽 앞유리 · 위쪽 · 계기판에 모음
   ========================================================= */
Object.assign(DriveScene, {
  CAB: { hz: 66, glassTop: 15, glassBot: 97 },
  _B4: [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5],

  // 앞유리 왼쪽 경계 (위쪽은 둥근 모서리)
  cabEdge(y) {
    const top = this.CAB.glassTop, r = 7;
    let xl = 20 + (this.CAB.glassBot - y) * 0.15;
    if (y < top + r) { const dy = top + r - y; xl += r - Math.sqrt(Math.max(0, r * r - dy * dy)); }
    return Math.round(xl);
  },

  // 사용자 붕어빵 그림을 작게 줄인 것 (방향제 · 봉투 · 사진용)
  cabMiniFish(w, h) {
    this._cabFish = this._cabFish || {};
    const key = w + 'x' + h;
    if (this._cabFish[key]) return this._cabFish[key];
    const c = Art.layer(w, h), g = c.getContext('2d');
    if (typeof FISH_SPRITE === 'undefined') return (this._cabFish[key] = c);
    const src = Art.layer(FISH_SPRITE.W, FISH_SPRITE.H), sg = src.getContext('2d');
    FISH_SPRITE.ROWS.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) { const ch = row[x]; if (ch !== '.') { sg.fillStyle = FISH_SPRITE.PAL[parseInt(ch, 16)]; sg.fillRect(x, y, 1, 1); } }
    });
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(src, 1, 1, w - 2, h - 2);
    const im = g.getImageData(0, 0, w, h), d = im.data, solid = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) { const a = d[i * 4 + 3]; solid[i] = a > 100 ? 1 : 0; d[i * 4 + 3] = solid[i] ? 255 : 0; }
    // 바깥 테두리 1칸
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (solid[i]) continue;
      const near = (x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w]);
      if (near) { d[i * 4] = 0x5a; d[i * 4 + 1] = 0x2a; d[i * 4 + 2] = 0x10; d[i * 4 + 3] = 255; }
    }
    g.putImageData(im, 0, 0);
    return (this._cabFish[key] = c);
  },

  /* ---------- 앞유리 너머: 하늘 · 해/달 · 먼 산 · 마을 · 들판 (캐시) ---------- */
  buildCabSky(W, p, night) {
    const A = Art, hz = this.CAB.hz, c = Art.layer(W, 100), g = c.getContext('2d'), B = this._B4;
    const n = p.sky.length - 1;
    for (let y = 0; y < hz; y++) {
      const pos = (y / hz) * n, i = Math.min(n - 1, Math.floor(pos)), f = (pos - i) * 16;
      A.R(g, 0, y, W, 1, p.sky[i]);
      g.fillStyle = p.sky[i + 1];
      for (let x = 0; x < W; x++) if (f > B[(y & 3) * 4 + (x & 3)]) g.fillRect(x, y, 1, 1);
    }
    const rnd = Art.mk(11);
    if (night > 0.5) {
      for (let k = 0; k < 70; k++) { const x = rnd() * W | 0, y = rnd() * (hz - 18) | 0, a = 0.35 + rnd() * 0.65; A.alpha(g, a, () => A.P(g, x, y, '#fff6dc')); }
      const mx = Math.round(W * 0.19), my = 30, bite = p.sky[Math.min(n, Math.floor((26 / hz) * n))];
      A.alpha(g, 0.18, () => Art.circle(g, mx, my, 11, p.sunRim));
      Art.circle(g, mx, my, 6, p.sun); Art.circle(g, mx + 3, my - 2, 5, bite);
    } else {
      const sx = Math.round(W * 0.26), sy = hz - 8;
      A.alpha(g, 0.2, () => Art.circle(g, sx, sy, 20, p.sunRim));
      A.alpha(g, 0.32, () => Art.circle(g, sx, sy, 14, p.sunRim));
      Art.circle(g, sx, sy, 11, p.sunRim); Art.circle(g, sx, sy, 10, p.sun);
      A.alpha(g, 0.5, () => { A.R(g, sx - 6, sy - 6, 4, 1, '#ffffff'); A.R(g, sx - 7, sy - 5, 1, 3, '#ffffff'); });
    }
    // 먼 산 능선
    const ridge = (x) => Math.round(10 + 4 * Math.sin(x * 0.045 + 0.6) + 3 * Math.sin(x * 0.12 + 2) + 1.5 * Math.sin(x * 0.31));
    const ridgeHi = Art.mix(p.farfar, p.sunRim || '#ffffff', 0.25);
    for (let x = 0; x < W; x++) { const h = ridge(x); A.R(g, x, hz - h, 1, h, p.farfar); A.P(g, x, hz - h, ridgeHi); }
    // 마을 지붕 · 창문 불빛
    for (let x = 2; x < W;) {
      const w = 4 + (rnd() * 9 | 0), h = 3 + (rnd() * 8 | 0);
      if (rnd() < 0.75) {
        A.R(g, x, hz - h, w, h, p.far); A.R(g, x, hz - h, w, 1, Art.mix(p.far, '#ffffff', 0.15));
        if (rnd() < 0.4) A.R(g, x + 1, hz - h - 2, Math.max(1, w - 2), 2, p.far);   // 박공지붕
        for (let yy = hz - h + 2; yy < hz - 1; yy += 2) for (let xx = x + 1; xx < x + w - 1; xx += 2)
          if (rnd() < (p.farWinRate || 0.05) * 2 + night * 0.35) A.P(g, xx, yy, p.farWin);
      }
      x += w + (rnd() * 7 | 0);
    }
    // 들판 (지평선 쪽은 안개처럼 흐리게)
    const field = Art.mix(p.road, '#6a8a5a', 0.45);
    for (let y = hz; y < 100; y++) { const t = y - hz; A.R(g, 0, y, W, 1, t < 4 ? Art.mix(field, p.farfar, 0.5 - t * 0.12) : field); }
    this._cabField = field;
    return c;
  },

  // 도트 구름 한 조각
  buildCabCloud(w, p) {
    const h = 9, c = Art.layer(w, h), g = c.getContext('2d'), A = Art;
    const shade = Art.mix(p.cloud, p.sky[2], 0.35);
    for (let x = 0; x < w; x++) {
      const hx = Math.max(1, Math.round(2 + 4.5 * Math.sin(Math.PI * (x + 0.5) / w) + Math.sin(x * 0.7) * 1.2));
      A.R(g, x, h - hx, 1, hx, p.cloud); A.P(g, x, h - hx, p.cloudLit); A.P(g, x, h - 1, shade);
    }
    return c;
  },

  /* ---------- 실내: 천장 · 기둥 · 햇빛가리개 · 백미러 · 대시보드 · 계기판 (캐시) ---------- */
  buildCabInside(W, H, p, night) {
    const A = Art, O = this.O, c = Art.layer(W, H), g = c.getContext('2d');
    const top = this.CAB.glassTop, gb = this.CAB.glassBot, rnd = Art.mk(5);
    const fab = '#56404e', fabHi = '#6c5462', fabSh = '#3e2a38', seal = '#1a1016';

    // 1) 천장 · 앞유리 기둥 (전체 칠하고 유리만 비움)
    A.R(g, 0, 0, W, gb + 1, fab);
    for (let x = 1; x < W; x += 5) A.R(g, x, 4, 3, 1, fabHi);          // 천장 바느질
    A.R(g, 0, 10, W, 1, fabHi); A.R(g, 0, 11, W, 2, fabSh);
    for (let y = top; y <= gb; y++) {
      const xl = this.cabEdge(y), xr = W - xl;
      g.clearRect(xl, y, xr - xl, 1);
      A.P(g, xl - 1, y, seal); A.P(g, xr, y, seal); A.P(g, xl - 3, y, fabHi); A.P(g, xr + 2, y, fabSh);
    }
    { const xl = this.cabEdge(top); A.R(g, xl, top - 1, W - xl * 2, 1, seal); }
    // 유리 반사광 (사선 두 줄)
    A.alpha(g, 0.07, () => {
      for (let y = top; y <= gb; y++) {
        const xl = this.cabEdge(y), xr = W - xl, x1 = Math.round(46 + (gb - y) * 0.9);
        const seg = (x, w) => { const a = Math.max(xl, x), b = Math.min(xr, x + w); if (b > a) A.R(g, a, y, b - a, 1, '#ffffff'); };
        seg(x1, 9); seg(x1 + 14, 3); seg(Math.round(W * 0.72 + (gb - y) * 0.9), 6);
      }
    });

    // 2) 왼쪽 햇빛가리개 + 할머니 사진
    const vx = 36, vw = Math.round(W * 0.25), vy = 12;
    A.R(g, vx - 6, vy + 3, 7, 3, '#8a8e98'); A.R(g, vx - 6, vy + 3, 7, 1, '#c8ccd6');   // 경첩
    Sprites.box(g, vx, vy, vw, 15, '#7a5a66', { hi: '#9a7a84', sh: '#5a3e4a' });
    for (let x = vx + 4; x < vx + vw - 4; x += 3) { A.P(g, x, vy + 3, '#8e6e7a'); A.P(g, x, vy + 11, '#8e6e7a'); }
    {
      const px = vx + vw - 24, py = vy + 1;
      A.alpha(g, 0.35, () => A.R(g, px + 1, py + 2, 16, 14, '#1a0e14'));
      A.R(g, px - 1, py, 17, 15, O); A.R(g, px, py + 1, 15, 13, '#f8f2e4');
      const sky = ['#e8806a', '#f2a070', '#f8c890'];
      for (let k = 0; k < 6; k++) A.R(g, px + 1, py + 2 + k, 13, 1, sky[Math.min(2, k >> 1)]);
      A.R(g, px + 1, py + 8, 13, 2, '#6a4a5a');
      A.R(g, px + 2, py + 5, 7, 3, '#fbf1dc'); A.R(g, px + 2, py + 5, 7, 1, '#e2483a'); A.P(g, px + 3, py + 8, O); A.P(g, px + 7, py + 8, O);
      A.R(g, px + 10, py + 5, 2, 3, '#8a5aa0'); A.P(g, px + 10, py + 4, '#f0f0f0'); A.P(g, px + 11, py + 4, '#f0f0f0');
      A.R(g, px + 12, py + 6, 1, 2, '#3a7a5a');
      A.R(g, px + 2, py + 11, 9, 1, '#c8b898');                    // 사진 밑 글씨 자리
      A.R(g, px + 6, py - 1, 4, 3, '#9aa0aa'); A.R(g, px + 6, py - 1, 4, 1, '#e2e6ec');   // 집게
    }
    // 오른쪽 햇빛가리개 (접힘)
    { const rw = Math.round(W * 0.2), rx = W - 36 - rw; Sprites.box(g, rx, vy, rw, 9, '#7a5a66', { hi: '#9a7a84', sh: '#5a3e4a' }); A.R(g, rx + rw, vy + 2, 6, 3, '#8a8e98'); }

    // 3) 백미러
    const mc = Math.round(W * 0.5), mx0 = mc - 22;
    A.R(g, mc - 1, 4, 3, 9, O); A.R(g, mc, 4, 1, 9, '#5a5060');
    Sprites.box(g, mx0, 12, 44, 12, '#2e2836', { hi: '#4a4256', sh: '#1a1620', o: '#120e16' });
    for (let y = 0; y < 6; y++) A.R(g, mx0 + 3, 15 + y, 38, 1, y < 3 ? Art.mix(p.sky[6] || p.sky[0], '#ffffff', 0.2 + y * 0.05) : '#4a3a48');
    A.R(g, mx0 + 14, 18, 16, 3, '#6a5060'); A.R(g, mx0 + 16, 18, 4, 2, '#fbf1dc'); A.R(g, mx0 + 24, 18, 4, 2, '#fbf1dc');   // 짐칸 창
    A.alpha(g, 0.35, () => A.R(g, mx0 + 5, 15, 6, 1, '#ffffff'));

    // 4) 대시보드 몸통 (계기판 위는 볼록한 차양)
    const hood = (x) => { const t = (x - 55) / 49; return Math.abs(t) >= 1 ? gb : Math.round(gb - 13 * Math.sqrt(1 - t * t)); };
    const lip = Art.mix('#8a6a78', p.sky[Math.min(p.sky.length - 1, 8)], 0.3);
    for (let x = 0; x < W; x++) {
      const ty = hood(x);
      A.R(g, x, ty, 1, 113 - ty, '#4e3442');
      A.P(g, x, ty, O); A.P(g, x, ty + 1, lip); A.P(g, x, ty + 2, '#6e5060');
    }
    for (let k = 0; k < W * 2; k++) { const x = rnd() * W | 0, y = 100 + (rnd() * 12 | 0); if (y > hood(x) + 3) A.P(g, x, y, '#58404e'); }
    A.R(g, 0, 113, W, 1, '#2e1a26');
    // 나무결 장식띠 (할머니 트럭다운 옛날 대시보드)
    A.R(g, 0, 114, W, 1, '#c88a58'); A.R(g, 0, 115, W, 8, '#a0643a'); A.R(g, 0, 123, W, 1, '#6a3a20');
    for (let k = 0; k < W / 3; k++) { const x = rnd() * W | 0, y = 115 + (rnd() * 8 | 0), w = 5 + (rnd() * 16 | 0); A.R(g, x, y, w, 1, rnd() < 0.7 ? '#8a5230' : '#b47648'); }
    A.R(g, 0, 124, W, H - 124, '#3c2632');
    for (let y = 0; y < 34; y++) A.alpha(g, (y / 34) * 0.5, () => A.R(g, 0, H - 34 + y, W, 1, '#140a12'));
    A.R(g, 0, gb, 10, H - gb, '#2e1e28'); A.R(g, 10, gb, 1, H - gb, '#4a3442');   // 왼쪽 문짝

    // 5) 계기판 우묵한 판
    Sprites.box(g, 20, 89, 70, 23, '#1c141c', { o: '#120a10', hi: '#2c2230', sh: '#100a0e' });

    // 6) 대시보드 위 소품: 할머니 레시피 수첩 · 붕어빵 봉투
    {
      const nx = 104;
      A.alpha(g, 0.35, () => A.R(g, nx + 1, 97, 26, 2, '#120a10'));
      for (let r = 0; r < 6; r++) { const xs = nx + Math.round((5 - r) * 0.8); A.R(g, xs - 1, 90 + r, 26, 1, O); A.R(g, xs, 90 + r, 24, 1, r === 0 ? '#b0683e' : '#8a4628'); }
      A.R(g, nx - 1, 96, 26, 2, O); A.R(g, nx, 96, 24, 1, '#f4e4c0'); A.R(g, nx, 97, 24, 1, '#d8c49a');
      A.R(g, nx + 9, 92, 8, 2, '#f4e4c0'); A.P(g, nx + 10, 92, '#8a4628'); A.P(g, nx + 12, 92, '#8a4628'); A.P(g, nx + 14, 93, '#8a4628');
      A.R(g, nx + 18, 96, 2, 7, '#e2483a'); A.P(g, nx + 18, 103, '#a8302a'); A.P(g, nx + 19, 102, '#a8302a');   // 책갈피 끈
    }
    {
      const bx = 133;
      A.alpha(g, 0.35, () => A.R(g, bx + 2, 97, 11, 2, '#120a10'));
      A.R(g, bx - 1, 83, 12, 15, O); A.R(g, bx, 84, 10, 13, '#c89a62'); A.R(g, bx + 8, 84, 2, 13, '#a87a48');
      for (let x = 0; x < 10; x += 2) A.P(g, bx + x, 84, '#e8c088');
      A.R(g, bx + 3, 90, 4, 3, '#e2483a'); A.P(g, bx + 4, 91, '#fbf1dc');
      g.drawImage(this.cabMiniFish(12, 8), bx - 1, 77);
    }
    // 7) 오른쪽 송풍구 · 컵홀더
    {
      const vx2 = W - 29;
      Sprites.box(g, vx2, 101, 22, 11, '#2a2030', { hi: '#3a3040', sh: '#1a1420', o: '#120e16' });
      for (let k = 0; k < 3; k++) A.R(g, vx2 + 3, 103 + k * 3, 16, 1, '#4a4050');
      A.R(g, W - 26, 170, 18, 5, O); A.R(g, W - 25, 171, 16, 3, '#1e1820');
    }

    // 7-2) 옛날 카세트 라디오
    {
      const rx = 100, ry = 128;
      Sprites.box(g, rx, ry, 42, 23, '#2a2030', { hi: '#3e3446', sh: '#18121e', o: '#120e16' });
      A.R(g, rx + 3, ry + 3, 36, 1, '#8a8e98');
      Art.circle(g, rx + 6, ry + 9, 3, O); Art.circle(g, rx + 6, ry + 9, 2, '#c4c8d2'); A.P(g, rx + 5, ry + 8, '#eef0f4');
      Art.circle(g, rx + 35, ry + 9, 3, O); Art.circle(g, rx + 35, ry + 9, 2, '#c4c8d2'); A.P(g, rx + 34, ry + 8, '#eef0f4');
      A.R(g, rx + 11, ry + 14, 20, 3, '#0e0a10'); A.R(g, rx + 11, ry + 14, 20, 1, '#3a3040');
      for (let k = 0; k < 5; k++) { A.R(g, rx + 10 + k * 5, ry + 18, 4, 2, '#e8dcc0'); A.P(g, rx + 10 + k * 5, ry + 19, '#a89a80'); }
    }
    // 8) 밤에는 실내를 어둡게 (유리 부분은 그대로)
    if (night > 0) {
      g.globalCompositeOperation = 'source-atop';
      A.alpha(g, 0.42 * night, () => A.R(g, 0, 0, W, H, '#140c22'));
      g.globalCompositeOperation = 'source-over';
    }

    // 9) 계기판 눈금판 (밤엔 은은하게 불이 들어옴)
    const face = night > 0.5 ? '#ffe6a8' : '#f4ead2';
    [[38, 101, false], [72, 101, true]].forEach(([cx, cy, red]) => {
      Art.circle(g, cx, cy, 12, O); Art.circle(g, cx, cy, 11, '#8a8e98');
      Art.circle(g, cx, cy - 1, 10, '#d8dce4'); Art.circle(g, cx, cy, 9, face);
      for (let a = 2.36; a <= 7.08; a += 0.39) {
        const hot = red && a > 6.2;
        A.P(g, Math.round(cx + Math.cos(a) * 7.5), Math.round(cy + Math.sin(a) * 7.5), hot ? '#e2483a' : '#5a4a40');
      }
      A.R(g, cx - 3, cy + 5, 6, 1, '#c8b898');
    });
    { const rx = 100, ry = 128, lit = night > 0.5 ? '#ffd27a' : '#e8c878';
      A.R(g, rx + 11, ry + 6, 20, 6, '#120a10'); A.R(g, rx + 12, ry + 7, 18, 4, lit);
      for (let x = rx + 13; x < rx + 30; x += 2) A.P(g, x, ry + 7, '#8a6a30');
      A.R(g, rx + 22, ry + 7, 1, 4, '#e2483a'); }
    A.R(g, 53, 94, 4, 15, '#120a10');
    A.R(g, 54, 95, 2, 2, '#5a4a20'); A.R(g, 54, 101, 2, 2, night > 0.5 ? '#5af08a' : '#2a4a30'); A.R(g, 54, 106, 2, 2, '#4a2020');
    return c;
  },

  /* ---------- 움직이는 길 · 전봇대 · 나무 ---------- */
  drawCabRoad(g, W, tick, p) {
    const A = Art, hz = this.CAB.hz, span = 100 - hz, Q = W * 0.26, cx = Math.round(W * 0.22) + 6;
    const field = this._cabField || p.road;
    const furrow = Art.mix(field, '#2a2030', 0.16), gravel = Art.mix(p.road, field, 0.5);
    const sp = 0.0045;
    for (let k = 0; k < 9; k++) { const t = ((k / 9) + tick * sp) % 1, y = Math.round(hz + t * t * span); A.R(g, 0, y, W, 1, furrow); }
    for (let y = hz; y < 100; y++) {
      const f = (y - hz + 0.5) / span;
      const xl = Math.round(cx - 1.5 * f * Q), xr = Math.round(cx + 0.7 * f * Q), ew = Math.max(1, Math.round(f * 3)), sh = Math.round(f * 12);
      A.R(g, xl - sh, y, sh, 1, gravel); A.R(g, xr, y, sh, 1, gravel);
      A.R(g, xl, y, xr - xl, 1, p.road);
      A.R(g, xl, y, ew, 1, '#e8e4dc'); A.R(g, xr - ew, y, ew, 1, '#e8e4dc');
    }
    // 중앙선 (노란 점선)
    for (let k = 0; k < 8; k++) {
      const s0 = ((k / 8) + tick * sp * 1.4) % 1, s1 = Math.min(1.05, s0 + 0.06);
      const y0 = Math.round(hz + s0 * s0 * span), y1 = Math.round(hz + s1 * s1 * span);
      for (let y = y0; y <= y1 && y < 100; y++) { const f = (y - hz) / span, w = Math.max(1, Math.round(f * 4)); A.R(g, Math.round(cx - 0.5 * f * Q) - (w >> 1), y, w, 1, '#f2c040'); }
    }
    // 길가 물건 (먼 것부터)
    const objs = [];
    for (let k = 0; k < 4; k++) objs.push({ t: (((k / 4) + tick * sp) % 1) * 1.25, L: -1.95, kind: 'pole' });
    for (let k = 0; k < 5; k++) objs.push({ t: (((k / 5) + 0.1 + tick * sp) % 1) * 1.25, L: -2.5 - (k % 2) * 0.6, kind: 'tree' });
    for (let k = 0; k < 3; k++) objs.push({ t: (((k / 3) + 0.3 + tick * sp) % 1) * 1.25, L: 1.1, kind: 'tree' });
    objs.sort((a, b) => a.t - b.t);
    const ink = '#2e2230', leaf = Art.mix(p.mid, '#3f7a4a', 0.5), leafHi = Art.mix(leaf, p.cloudLit || '#ffffff', 0.25);
    const poles = [];
    objs.forEach((o) => {
      const f = o.t * o.t, s = f * Q;
      if (s < 1.2) return;
      const bx = Math.round(cx + o.L * s), by = Math.round(hz + f * span), fade = Math.max(0, 1 - o.t * 1.6);
      if (o.kind === 'pole') {
        const h = Math.round(0.9 * s), w = Math.max(1, Math.round(f * 4)), col = Art.mix(ink, p.farfar, fade);
        A.R(g, bx - (w >> 1), by - h, w, h, col);
        const aw = Math.max(2, Math.round(f * 18)); A.R(g, bx - (aw >> 1), by - h + Math.round(h * 0.08), aw, Math.max(1, w >> 1), col);
        poles.push([bx, by - h + Math.round(h * 0.08), col]);
      } else {
        const r = Math.max(1, Math.round(s * 0.085)), th = Math.round(s * 0.1), tw = Math.max(1, Math.round(f * 3));
        A.R(g, bx - (tw >> 1), by - th, tw, th, Art.mix('#4a3028', p.farfar, fade));
        const lc = Art.mix(leaf, p.farfar, fade);
        Art.circle(g, bx, by - th - r + 1, r, lc);
        if (r > 2) { Art.circle(g, bx - Math.round(r * 0.3), by - th - r - Math.round(r * 0.2), Math.max(1, Math.round(r * 0.45)), Art.mix(leafHi, p.farfar, fade)); }
      }
    });
    // 전깃줄
    A.alpha(g, 0.7, () => {
      for (let i = 1; i < poles.length; i++) { const [x1, y1] = poles[i - 1], [x2, y2] = poles[i]; Art.line(g, x1, y1, x2, y2, ink); }
      if (poles.length) { const [x, y] = poles[poles.length - 1]; Art.line(g, x, y, x - 60, y - 6, ink); }
    });
  },

  /* ---------- 핸들 (상아색 옛날 핸들 + 붕어 경적 마크) ---------- */
  drawCabWheel(g, H, tick) {
    const O = this.O, hx = 54, hy = H - 10, R = 40, rot = Math.sin(tick * 0.013) * 0.07;
    const sp = [Math.PI + rot, rot, Math.PI / 2 + rot].map((a) => [Math.cos(a), Math.sin(a)]);
    const kind = (dx, dy) => {
      const d = Math.hypot(dx, dy);
      if (d >= R - 4 && d <= R + 4) return 1;
      if (d <= 13) return 2;
      for (const [c, s] of sp) { const u = dx * c + dy * s, v = -dx * s + dy * c; if (u > 8 && u < R - 2 && Math.abs(v) <= 3.5) return 3; }
      return 0;
    };
    const shadow = [];
    for (let y = hy - R - 5; y < H; y++) for (let x = hx - R - 5; x <= hx + R + 6; x++) {
      const dx = x + 0.5 - hx, dy = y + 0.5 - hy, k = kind(dx, dy);
      if (!k) { if (kind(dx - 2, dy - 3)) shadow.push(x, y); continue; }
      const d = Math.hypot(dx, dy);
      let col;
      if (k === 1) {
        if (d > R + 3 || d < R - 3) col = O;
        else {
          const r = (d - (R - 3)) / 6, ny = dy / d;
          col = r < 0.25 ? '#c4a47a' : (ny < -0.55 && r > 0.35 && r < 0.8) ? '#fff6e0' : ny > 0.25 ? '#d8bc90' : '#ecdcb8';
        }
      } else if (k === 2) {
        col = d > 12.2 ? O : d > 10.5 ? (dy < 0 ? '#e2e6ec' : '#9aa0aa') : dy < -7 ? '#4e3a44' : '#3a2a32';
      } else {
        let v = 9;
        for (const [c, s] of sp) { const u = dx * c + dy * s, vv = -dx * s + dy * c; if (u > 8 && Math.abs(vv) <= 3.5) { v = vv; break; } }
        col = Math.abs(v) > 2.6 ? O : v < -1.2 ? '#eef0f4' : v > 1.2 ? '#7a7e88' : '#c4c8d2';
      }
      g.fillStyle = col; g.fillRect(x, y, 1, 1);
    }
    g.save(); g.globalAlpha = 0.3; g.fillStyle = '#120a10';
    for (let i = 0; i < shadow.length; i += 2) g.fillRect(shadow[i], shadow[i + 1], 1, 1);
    g.restore();
    // 경적 가운데 붕어 마크
    const E = ['..####...', '.######.#', '#########', '.######.#', '..####...'];
    E.forEach((row, ry) => { for (let rx = 0; rx < row.length; rx++) if (row[rx] === '#') { g.fillStyle = rx > 6 ? '#e07b28' : '#f2a93b'; g.fillRect(hx - 5 + rx, hy - 3 + ry, 1, 1); } });
    g.fillStyle = O; g.fillRect(hx - 3, hy - 2, 1, 1);
  },

  drawCab(g, W, H, tick) {
    const A = Art, O = this.O, p = this.timePalette(), night = Math.max(0, Math.min(1, p.moon || 0));
    const key = W + ':' + this._palVer;
    if (this._cabKey !== key) {
      this._cabKey = key;
      this._cabSky = this.buildCabSky(W, p, night);
      this._cabIn = this.buildCabInside(W, H, p, night);
      this._cabClouds = [26, 38, 18].map((w) => this.buildCabCloud(w, p));
    }
    g.clearRect(0, 0, W, H);
    g.drawImage(this._cabSky, 0, 0);
    [[0.08, 19, 0.022], [0.5, 27, 0.016], [0.78, 42, 0.03]].forEach(([fx, y, s], i) => {
      const cl = this._cabClouds[i], loop = W + 60;
      g.drawImage(cl, Math.round(((fx * loop + tick * s) % loop) - cl.width), y);
    });
    this.drawCabRoad(g, W, tick, p);
    g.drawImage(this._cabIn, 0, 0);

    // 계기판 바늘 · 밤 불빛
    if (night > 0.5) A.alpha(g, 0.12, () => { Art.circle(g, 38, 101, 13, '#ffd27a'); Art.circle(g, 72, 101, 13, '#ffd27a'); });
    [[38, 101, 4.3 + Math.sin(tick * 0.02) * 0.12], [72, 101, 4.0 + Math.sin(tick * 0.05) * 0.25]].forEach(([cx, cy, a]) => {
      Art.line(g, cx, cy, Math.round(cx + Math.cos(a) * 7), Math.round(cy + Math.sin(a) * 7), '#e2483a');
      A.R(g, cx - 1, cy - 1, 2, 2, O);
    });

    // 흔들리는 붕어빵 방향제
    const mc = Math.round(W * 0.5), sw = Math.round(Math.sin(tick * 0.05) * 2);
    Art.line(g, mc, 23, mc + sw, 25, O);
    g.drawImage(this.cabMiniFish(14, 9), mc - 7 + sw, 25);

    // 커피 김
    const cx2 = W - 22, cy2 = 171;
    A.R(g, cx2 - 1, cy2 - 17, 12, 17, O); A.R(g, cx2, cy2 - 16, 10, 16, '#fbf1dc'); A.R(g, cx2, cy2 - 11, 10, 5, '#b8742a'); A.R(g, cx2 + 1, cy2 - 10, 2, 3, '#d8944a');
    A.R(g, cx2 - 2, cy2 - 20, 14, 4, O); A.R(g, cx2 - 1, cy2 - 19, 12, 2, '#4a3a40'); A.P(g, cx2 + 7, cy2 - 19, '#1a1016');
    const st = tick % 60;
    if (st < 44) A.alpha(g, 0.55 * (1 - st / 44), () => { A.P(g, cx2 + 6 + (st > 20 ? 1 : 0), cy2 - 22 - (st / 6 | 0), '#ffffff'); A.P(g, cx2 + 3, cy2 - 24 - (st / 8 | 0), '#ffffff'); });

    this.drawCabWheel(g, H, tick);

    // 내비 거치대: DOM 내비 단말기 위치에 맞춰 받침대 그리기
    const navEl = document.getElementById('navDevice'), cvs = document.getElementById('cockpitCanvas');
    if (navEl && cvs) {
      const cr = cvs.getBoundingClientRect(), nr = navEl.getBoundingClientRect();
      if (cr.width > 0) {
        const k = W / cr.width;
        const nx = Math.round((nr.left - cr.left) * k), ny = Math.round((nr.top - cr.top) * k), nw = Math.round(nr.width * k), nh = Math.round(nr.height * k);
        A.alpha(g, 0.35, () => A.R(g, nx + 6, ny + nh, nw - 4, 4, '#0a0610'));
        A.R(g, nx + (nw >> 1) - 5, ny + nh - 2, 10, Math.max(0, H - (ny + nh) + 2), O);
        A.R(g, nx + (nw >> 1) - 4, ny + nh - 2, 8, Math.max(0, H - (ny + nh) + 2), '#3a3040');
        A.R(g, nx + (nw >> 1) - 12, H - 6, 24, 6, O); A.R(g, nx + (nw >> 1) - 11, H - 5, 22, 4, '#3a3040');
      }
    }
  }
});
