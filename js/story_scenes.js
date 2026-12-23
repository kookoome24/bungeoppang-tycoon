/* =========================================================
   js/story_scenes.js — 이야기 장면 (프롤로그 · 엔딩)
   ---------------------------------------------------------
   - 장면 그림은 160×90칸 도트 (1칸 = 6px) → 960×540 캔버스에 크게
   - 고양이는 사용자가 직접 그린 그림(img/cats/*.png)을 그대로 줄여서 올림
   - 아래 대사 상자: 한 글자씩 나오고, 화면을 누르면 다음 대사 (글자가 나오는 중이면 한 번에 다 보여 줌)
   - 오른쪽 위 "건너뛰기"
   StoryScenes.play('prologue' | 'ending' | 'm:추억id', 끝나면 할 일)
   ========================================================= */
const StoryScenes = (() => {
  const W = 160, H = 90, SH = 9, CELL = 6;   // SH: 대사 상자에 가리지 않게 장면을 위로 올리는 칸 수
  const { O, ramp, mix, layer, put, rect, ellipse, roundBox, union, paint } = PX;

  // 오른쪽 위에서 빛 받게 칠하기 (마스크를 좌우로 뒤집어 칠한 뒤 다시 뒤집어 붙임)
  function paintR(w, h, mask, rp, opt) {
    const [c, g] = layer(w, h);
    paint(g, w, h, (x, y) => mask(w - 1 - x, y), rp, opt);
    const [c2, g2] = layer(w, h);
    g2.translate(w, 0); g2.scale(-1, 1); g2.drawImage(c, 0, 0);
    return c2;
  }
  const inPoly = (pts, x, y) => {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };

  // 고양이: 사용자가 그린 고양이를 장면 도트 크기로 다시 찍은 그림 (js/cat_pixel.js)
  const Z4 = ["####", "..#.", ".#..", "####"];
  function drawZz(ctx, x, y, n) {
    for (let i = 0; i < n; i++) Z4.forEach((row, ry) => { for (let rx = 0; rx < 4; rx++) if (row[rx] === "#") put(ctx, x + i * 4 + rx, y - i * 4 + ry, "#fff4d6"); });
  }

  // ───────── 할머니의 붕어빵 트럭 (옆모습 · 86×52칸) ─────────
  // lit: 장사 중(창 안 불빛·차양 선명) / 꺼진 채 차고에 세워 둔 모습
  function buildTruck(lit) {
    const w = 86, h = 52, [c, g] = layer(w, h);
    const CREAM = lit ? '#f4e4bc' : '#e8d8b4', R = ramp(CREAM);
    const cab = union(roundBox(4, 17, 25, 27, 5), roundBox(1, 29, 12, 15, 2));
    const box = roundBox(27, 9, 57, 35, 2);
    g.drawImage(paintR(w, h, union(cab, box), R), 0, 0);
    for (let y = 18; y < 43; y++) put(g, 28, y, R.s);
    const glass = ramp('#6a5a7e');
    for (let y = 20; y < 29; y++) for (let x = 5; x < 11; x++) if (x >= 5 + Math.floor((29 - y) * 0.35)) put(g, x, y, y < 23 ? glass.l : glass.s);
    g.drawImage(paintR(15, 11, roundBox(1, 1, 13, 9, 1), glass, { invert: true }), 12, 19);
    put(g, 22, 21, '#d8cce8'); put(g, 21, 22, '#d8cce8'); put(g, 20, 23, '#d8cce8'); put(g, 23, 21, '#f0b8a0');
    for (let y = 19; y < 42; y++) put(g, 11, y, R.s);
    for (let x = 11; x < 28; x++) put(g, x, 41, R.s);
    rect(g, 23, 31, 3, 1, '#8a7a7e'); put(g, 23, 32, R.d);
    rect(g, 1, 22, 2, 4, '#5a4a52'); put(g, 3, 24, '#5a4a52');
    g.drawImage(paintR(5, 5, ellipse(2.5, 2.5, 2, 2), ramp(lit ? '#fff4c8' : '#ffe6a0')), 1, 31);
    rect(g, 1, 36, 2, 1, '#e8a040');
    rect(g, 0, 40, 14, 3, '#9a92a2'); rect(g, 0, 40, 14, 1, '#c8c0cc'); rect(g, 0, 42, 14, 1, '#6a6070');
    const red1 = lit ? '#d0583e' : '#b8583e', red2 = lit ? '#a8402e' : '#9a4a38';
    for (let x = 5; x < 84; x++) { if (x === 27) continue; put(g, x, 36, red1); put(g, x, 37, red2); }
    // 판매 창
    if (lit) {
      for (let y = 18; y < 31; y++) for (let x = 34; x < 74; x++) put(g, x, y, y < 21 ? '#ffd890' : y < 27 ? '#f8b860' : '#e09048');
      rect(g, 33, 17, 42, 1, O); rect(g, 33, 31, 42, 1, O); rect(g, 33, 17, 1, 15, O); rect(g, 74, 17, 1, 15, O);
      rect(g, 44, 18, 1, 2, '#3a2418'); rect(g, 43, 20, 3, 2, '#fff8d8'); put(g, 44, 22, '#ffe6a0');   // 켜진 백열등
      rect(g, 36, 27, 36, 2, '#5a4a52'); for (let k = 0; k < 4; k++) rect(g, 38 + k * 8, 26, 5, 1, '#c8803a');   // 틀 위 붕어빵
      for (let k = 0; k < 3; k++) { rect(g, 56 + k * 5, 23, 3, 2, '#d89048'); put(g, 56 + k * 5, 23, '#f0b868'); }  // 진열한 붕어빵
    } else {
      g.drawImage(paintR(42, 16, roundBox(1, 1, 40, 14, 1), ramp('#3e2c3a'), { invert: true }), 33, 17);
      rect(g, 44, 18, 1, 2, '#2e1c28'); rect(g, 43, 20, 3, 2, '#8a7a6a');
      rect(g, 36, 27, 36, 2, '#5a4a52'); for (let k = 0; k < 4; k++) rect(g, 38 + k * 8, 26, 5, 1, '#7a6a72');
    }
    // 차양
    for (let x = 32; x < 76; x++) for (let y = 13; y < 17; y++) put(g, x, y, Math.floor((x - 32) / 4) % 2 ? '#efe2c2' : (lit ? '#e05a46' : '#c8604a'));
    for (let x = 32; x < 76; x++) put(g, x, 12, O);
    for (let x = 32; x < 76; x++) { const k = (x - 32) % 4; if (k === 1 || k === 2) put(g, x, 17, Math.floor((x - 32) / 4) % 2 ? '#c8b894' : '#a84e3e'); }
    for (let x = 32; x < 76; x++) put(g, x, 16, '#3a2418');
    // 판매대 선반
    rect(g, 32, 31, 44, 2, '#b89470'); rect(g, 32, 31, 44, 1, '#d8b890'); rect(g, 32, 33, 44, 1, '#6a4a3a');
    for (let y = 11; y < 42; y++) put(g, 79, y, R.s);
    rect(g, 82, 33, 2, 3, '#c8483a'); put(g, 82, 33, '#f07a6a');
    if (!lit) [[34, 40], [35, 40], [60, 39], [61, 40], [16, 38], [70, 10], [71, 10]].forEach(([x, y]) => put(g, x, y, mix(CREAM, '#a8886a', 0.45)));
    // 지붕 간판
    rect(g, 42, 7, 2, 3, O); rect(g, 68, 7, 2, 3, O);
    g.drawImage(paintR(34, 10, roundBox(1, 1, 32, 8, 2), ramp(lit ? '#e0703e' : '#c8603e')), 39, 0);
    g.drawImage(PX.fishBread('#e0a040'), 0, 0, 34, 22, 42, 1, 15, 9);
    rect(g, 59, 3, 8, 1, '#f6e2b0'); rect(g, 59, 5, 6, 1, '#f6e2b0');
    // 차 밑 · 가스통 · 바퀴
    rect(g, 6, 43, 76, 3, '#2a1c26');
    g.drawImage(paintR(12, 6, roundBox(1, 1, 10, 4, 2), ramp('#9aa0aa')), 40, 41);
    [[18, 45], [69, 45]].forEach(([cx, cy]) => {
      for (let y = cy - 9; y <= cy; y++) for (let x = cx - 9; x <= cx + 9; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= 8.5) put(g, x, y, '#2a1c26');
      g.drawImage(paintR(14, 14, ellipse(7, 7, 6.5, 6.5), ramp('#3e3242')), cx - 7, cy - 7);
      g.drawImage(paintR(8, 8, ellipse(4, 4, 3, 3), ramp('#a8a0b0')), cx - 4, cy - 4);
      put(g, cx, cy, '#5a5262');
    });
    return c;
  }

  // 모서리를 어둡게 (3단계로 끊어서 도트 느낌 유지)
  function vignette(ctx, strength = 0.22) {
    ctx.fillStyle = `rgba(20,8,28,${strength})`;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = Math.hypot((x - 86) / 92, (y - 46) / 58);
      const lv = d > 1.15 ? 3 : d > 1.0 ? 2 : d > 0.88 ? 1 : 0;
      for (let k = 0; k < lv; k++) ctx.fillRect(x, y, 1, 1);
    }
  }

  // ═════════ 프롤로그 「할머니의 차고」 ═════════
  function buildPrologue() {
    const FLOOR = 71;
    const [bg, b] = layer(W, H + SH);
    const DOOR = { x0: 114, x1: 157, y0: 10, y1: FLOOR };
    const sky = ['#57307e', '#7e3c8a', '#aa4686', '#d45c78', '#f07e6a', '#f89466', '#fcaa6a', '#fec078', '#ffd08a'];
    for (let y = DOOR.y0; y < DOOR.y1; y++) {
      const t = (y - DOOR.y0 - 6) / (DOOR.y1 - DOOR.y0 - 20);
      rect(b, DOOR.x0, y, DOOR.x1 - DOOR.x0, 1, sky[Math.max(0, Math.min(sky.length - 1, Math.floor(t * sky.length)))]);
    }
    for (let y = 0; y < H; y++) for (let x = DOOR.x0; x < DOOR.x1; x++) {
      const d = Math.hypot(x + 0.5 - 138, y + 0.5 - 56);
      if (d <= 7.5) put(b, x, y, d <= 5.5 ? '#fff4d6' : '#ffe0a0');
    }
    const town = [[114, 60], [118, 57], [123, 59], [127, 54], [132, 58], [141, 55], [146, 59], [150, 56], [154, 60]];
    for (let x = DOOR.x0; x < DOOR.x1; x++) {
      let top = 62; town.forEach(([tx, ty], i) => { const nx = (town[i + 1] || [999])[0]; if (x >= tx && x < nx) top = ty; });
      rect(b, x, top, 1, FLOOR - top, '#6a3466');
      if (x % 4 === 1 && top < 60) put(b, x, top + 2, '#ffd890');
    }
    rect(b, 150, 28, 1, 34, '#4a2a4e'); rect(b, 147, 31, 7, 1, '#4a2a4e');
    for (let x = DOOR.x0; x < DOOR.x1; x++) put(b, x, Math.round(31 + Math.sin((x - 114) / 40 * Math.PI) * 4), '#4a2a4e');
    rect(b, DOOR.x0, 64, DOOR.x1 - DOOR.x0, FLOOR - 64, '#5a2e5e');
    const WAINS = 50;
    for (let y = 0; y < FLOOR; y++) for (let x = 0; x < W; x++) {
      if (x >= DOOR.x0 && x < DOOR.x1 && y >= DOOR.y0) continue;
      let col;
      if (y < WAINS) {
        const k = x % 4;
        col = k === 0 ? '#3e3040' : k === 1 ? '#58465a' : '#4c3c4e';
        if ((x * 5 + 3) % 31 < 2 && y > 8 && y < 8 + (x * 7) % 30) col = mix(col, '#7a4a3a', 0.35);
      } else {
        const row = Math.floor((y - WAINS) / 5), off = row % 2 ? 6 : 0;
        col = (y - WAINS) % 5 === 0 || (x + off) % 12 === 0 ? '#3a2c38' : '#4e4048';
      }
      put(b, x, y, col);
    }
    rect(b, 0, WAINS - 1, DOOR.x0, 1, '#2e2230');
    rect(b, 0, 0, W, 3, '#2e2230'); rect(b, 0, 3, W, 1, '#4a3a4c');
    for (let x = 4; x < DOOR.x0; x += 22) { for (let i = 0; i < 6; i++) put(b, x + i, 3 + Math.floor(i / 2), '#2e2230'); }
    rect(b, DOOR.x0 - 3, DOOR.y0 - 4, 3, FLOOR - DOOR.y0 + 4, '#5a5262'); rect(b, DOOR.x0 - 1, DOOR.y0, 1, FLOOR - DOOR.y0, '#7a7282');
    rect(b, DOOR.x1, DOOR.y0 - 4, 3, FLOOR - DOOR.y0 + 4, '#5a5262');
    rect(b, DOOR.x0 - 3, DOOR.y0 - 5, DOOR.x1 - DOOR.x0 + 6, 5, '#4a4252'); rect(b, DOOR.x0 - 3, DOOR.y0 - 5, DOOR.x1 - DOOR.x0 + 6, 1, '#6a6272');
    for (let y = DOOR.y0; y < DOOR.y0 + 7; y++) rect(b, DOOR.x0, y, DOOR.x1 - DOOR.x0, 1, y % 2 ? '#7a6a7e' : '#9a8a9a');
    rect(b, DOOR.x0, DOOR.y0 + 7, DOOR.x1 - DOOR.x0, 1, O);
    rect(b, DOOR.x0 + 18, DOOR.y0 + 6, 6, 1, '#5a4a5e');
    b.save(); b.translate(0, 6);
    rect(b, 4, 9, 30, 20, '#7a5a42'); rect(b, 5, 10, 28, 18, '#9a7452');
    for (let y = 12; y < 27; y += 3) for (let x = 7; x < 32; x += 3) put(b, x, y, '#6a4a36');
    rect(b, 8, 12, 1, 9, '#a8aeb8'); rect(b, 7, 20, 3, 3, '#a8aeb8'); put(b, 8, 21, '#6a707a');
    rect(b, 13, 12, 1, 8, '#7a4e30'); rect(b, 11, 12, 5, 2, '#8a9098');
    rect(b, 19, 11, 1, 7, '#9aa0aa'); b.drawImage(paintR(5, 4, ellipse(2.5, 1.5, 2.2, 1.6), ramp('#b8bec8')), 17, 18);
    rect(b, 25, 11, 1, 8, '#9aa0aa'); rect(b, 24, 19, 3, 3, '#8a9098');
    for (let i = 0; i < 7; i++) put(b, 29 + Math.round(Math.sin(i) * 1), 12 + i, '#c8604a');
    rect(b, 28, 19, 3, 2, '#c8604a');
    rect(b, 101, 25, 12, 14, '#3a2418'); rect(b, 102, 26, 10, 12, '#d8c8a8'); rect(b, 102, 26, 10, 3, '#b8584a');
    for (let i = 0; i < 9; i++) put(b, 103 + (i % 3) * 3, 31 + Math.floor(i / 3) * 2, '#8a7a6a');
    rect(b, 62, -3, 1, 10, '#2e2230'); rect(b, 82, -3, 1, 10, '#2e2230');
    rect(b, 58, 7, 28, 2, '#5a5262'); rect(b, 59, 9, 26, 1, '#c8c0b0');
    b.restore();
    rect(b, 88, 26, 22, 2, '#6a5262'); rect(b, 88, 28, 22, 1, '#3a2c38'); put(b, 90, 29, '#3a2c38'); put(b, 107, 29, '#3a2c38');
    [[89, 19, 5, 7, '#c8604a'], [95, 21, 4, 5, '#5a86c8'], [100, 18, 4, 8, '#d8a050'], [105, 22, 4, 4, '#7aa86a']].forEach(([x, y, w, h, c]) => {
      b.drawImage(paintR(w + 2, h + 2, roundBox(1, 1, w, h, 0.5), ramp(c)), x - 1, y - 1);
    });
    for (let y = FLOOR; y < H + SH; y++) for (let x = 0; x < W; x++) {
      let col = (y - FLOOR) < 2 ? '#3a2834' : '#463240';
      if ((x * 7 + y * 13) % 37 === 0) col = '#3e2c38';
      const seam = Math.round(x + (y - FLOOR) * ((x - 80) / 40));
      if (seam % 40 === 0 && y > FLOOR + 2) col = '#3a2834';
      put(b, x, y, col);
    }
    rect(b, 0, FLOOR, W, 1, '#2e1c28');
    [[44, FLOOR + 6, 9, 2], [70, FLOOR + 9, 5, 1.4], [30, FLOOR + 12, 4, 1]].forEach(([cx, cy, rx, ry]) => {
      for (let y = -3; y <= 3; y++) for (let x = -rx - 1; x <= rx + 1; x++) if ((x / rx) ** 2 + (y / ry) ** 2 <= 1) put(b, cx + x, cy + y, '#33232f');
    });
    for (let x = 4; x < 108; x++) if (x % 9 < 6) put(b, x, FLOOR + 16, '#6a5a4e');
    [0, 1, 2].forEach((i) => {
      const ty = FLOOR - 5 - i * 5;
      b.drawImage(paintR(16, 6, roundBox(1, 1, 14, 4, 2), ramp('#5a4a5e')), -2, ty);
      rect(b, 0, ty + 3, 12, 1, '#2a1c26'); rect(b, 2, ty + 1, 8, 1, '#7a6a7e');
    });

    const truck = buildTruck(false);
    const bench = (() => {
      const w = 26, h = 20, [c, g] = layer(w, h);
      g.drawImage(paintR(w, 6, roundBox(1, 1, 24, 4, 1), ramp('#8a5a3a')), 0, 8);
      rect(g, 3, 13, 2, 7, '#5a3a2a'); rect(g, 21, 13, 2, 7, '#5a3a2a'); rect(g, 3, 16, 20, 1, '#4a2e24');
      g.drawImage(paintR(12, 5, roundBox(1, 1, 10, 3, 0.5), ramp('#b8483a')), 3, 5);
      rect(g, 4, 8, 10, 1, '#f0e0c0'); rect(g, 6, 6, 4, 1, '#f6e8c8'); put(g, 12, 5, '#e8c878'); put(g, 12, 4, '#e8c878');
      g.drawImage(paintR(9, 9, roundBox(1, 1, 7, 7, 0.5), ramp('#7a4e30')), 16, 0);
      rect(g, 18, 2, 5, 5, '#d8b890'); rect(g, 18, 5, 5, 2, '#c8a07a');
      put(g, 19, 3, '#8a6a50'); put(g, 19, 4, '#a07a5a'); put(g, 21, 4, '#8a6a50');
      rect(g, 20, 9, 1, 1, '#5a3a2a');
      return c;
    })();
    const BEAM = [[DOOR.x0, DOOR.y0 + 8], [DOOR.x0, FLOOR], [98, H + SH], [56, H + SH], [66, 58]];
    const beamMask = [];
    for (let y = 0; y < H + SH; y++) for (let x = 0; x < DOOR.x0; x++) if (inPoly(BEAM, x + 0.5, y + 0.5)) beamMask.push([x, y]);
    const look = { hairStyle: 'short', hair: '#4a2e2a', top: '#d88a48', pants: '#3e3a5c', skin: '#f8cf98' };
    const hero = PX.character(look), heroB = PX.character({ ...look, frame: 1 });
    const motes = Array.from({ length: 26 }, () => ({ x: 66 + Math.random() * 48, y: 20 + Math.random() * 60, s: 0.02 + Math.random() * 0.04, p: Math.random() * 6.28 }));

    return {
      draw(ctx, tick) {
        ctx.save(); ctx.translate(0, -SH);
        ctx.drawImage(bg, 0, 0);
        PX.groundShadow(ctx, 57, FLOOR + 2, 44, 2.2);
        ctx.drawImage(truck, 14, FLOOR + 2 - 52);
        PX.groundShadow(ctx, 123, FLOOR + 1, 12, 1.4);
        ctx.drawImage(bench, 110, 52);
        PX.groundShadow(ctx, 104, FLOOR + 1, 5, 1);
        ctx.drawImage(Math.floor(tick / 40) % 2 ? heroB : hero, 98, 54);
        // 문 앞 노을빛 바닥에서 동그랗게 자는 삼색이
        const cat = CatPixel.get("calico", 10);
        if (cat) { PX.groundShadow(ctx, 128 + cat.width / 2, FLOOR + 1, cat.width / 2 - 1, 1); ctx.drawImage(cat, 128, FLOOR + 2 - cat.height); drawZz(ctx, 128 + cat.width - 4, FLOOR - cat.height - 3, Math.floor(tick / 30) % 3 + 1); }
        const pulse = 0.2 + Math.sin(tick / 50) * 0.02;
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = `rgba(255,150,90,${pulse})`;
        beamMask.forEach(([x, y]) => ctx.fillRect(x, y, 1, 1));
        ctx.fillStyle = 'rgba(255,190,120,0.16)';
        beamMask.forEach(([x, y]) => { if (y >= FLOOR) ctx.fillRect(x, y, 1, 1); });
        ctx.restore();
        const tw = Math.floor(tick / 12) % 8;
        if (tw < 3) { const c = tw === 1 ? '#fffbea' : '#ffe6a0'; put(ctx, 119, 55, c); if (tw === 1) { put(ctx, 118, 55, '#ffe6a0'); put(ctx, 120, 55, '#ffe6a0'); put(ctx, 119, 54, '#ffe6a0'); put(ctx, 119, 56, '#ffe6a0'); } }
        motes.forEach((m) => {
          m.y -= m.s; m.x -= m.s * 0.6; if (m.y < 18) { m.y = 82; m.x = 66 + Math.random() * 48; }
          const x = Math.round(m.x), y = Math.round(m.y);
          if (!inPoly(BEAM, x + 0.5, y + 0.5)) return;
          if (Math.sin(tick / 20 + m.p) > -0.2) put(ctx, x, y, Math.sin(tick / 9 + m.p) > 0.5 ? '#fff4d6' : '#ffd8a0');
        });
        ctx.restore();
        vignette(ctx);
      },
      lines: [
        { who: 'me', text: '할머니가 떠난 뒤, 처음으로 차고 셔터를 올렸다.' },
        { who: 'me', text: '먼지 쌓인 트럭 위로, 노을빛이 천천히 내려앉았다.' },
        { who: 'me', text: '어릴 때 나는, 이 트럭 옆에서 갓 구운 붕어빵을 호호 불며 자랐다.' },
        { who: 'me', text: '"어서 오세요!" 할머니 목소리가 아직도 들리는 것 같다.' },
        { who: 'me', text: '문 앞에는 고양이 한 마리가 잠들어 있었다. 할머니가 밥을 챙겨 주던 아이다.' },
        { who: 'me', text: '작업대 위에, 낡은 수첩 한 권이 놓여 있었다.' },
        { who: 'book', text: '「반죽은 서두르지 말고, 손님 얼굴은 꼭 기억하렴.」' },
        { who: 'me', text: '그 뒤로는, 빈 장이 한참 남아 있었다.' },
        { who: 'me', text: '할머니, 남은 장은 제가 채워 볼게요.' },
        { who: 'me', text: '오늘, 다시 붕어빵을 굽는다.' }
      ]
    };
  }

  // ═════════ 엔딩 「노을 해변」 ═════════
  function buildEnding() {
    const HZ = 42, SAND = 58, FLOOR = 79;   // 수평선 · 모래 시작 · 트럭 바퀴가 닿는 줄
    const [bg, b] = layer(W, H + SH);
    // 하늘: 위는 보랏빛, 수평선 가까이 금빛 (띠마다 섞인 점으로 경계를 부드럽게)
    const sky = ['#3a2a6a', '#4e2e7a', '#6e3a86', '#9a4688', '#c4547e', '#e2687a', '#f2846a', '#f8a064', '#fcbc6c', '#ffd47e'];
    for (let y = 0; y < HZ; y++) for (let x = 0; x < W; x++) {
      const t = y / HZ * (sky.length - 1), i = Math.floor(t), f = t - i;
      const dither = ((x + y * 2) % 4) / 4;
      put(b, x, y, sky[Math.min(sky.length - 1, i + (f > 0.5 + dither * 0.5 ? 1 : 0))]);
    }
    // 별 몇 개 (위쪽 보랏빛 하늘)
    [[12, 3], [30, 7], [51, 2], [74, 5], [96, 3], [141, 6], [152, 2]].forEach(([x, y]) => put(b, x, y, '#e8d8f8'));
    // 길게 깔린 노을 구름
    [[8, 16, 34], [20, 19, 22], [96, 13, 44], [110, 17, 30], [52, 24, 26], [128, 27, 24]].forEach(([x, y, w]) => {
      rect(b, x, y, w, 1, '#f6a6a0'); rect(b, x + 3, y + 1, w - 6, 1, '#d87a8a'); put(b, x - 1, y, '#e88a94');
    });
    // 해: 수평선에 반쯤 걸림
    const SX = 112, SY = HZ;
    for (let y = SY - 13; y < SY; y++) for (let x = SX - 13; x <= SX + 13; x++) {
      const d = Math.hypot(x + 0.5 - SX, y + 0.5 - SY);
      if (d <= 12) put(b, x, y, d <= 9 ? '#fff2c8' : d <= 11 ? '#ffe09a' : '#ffc878');
    }
    // 먼 섬 (왼쪽)
    for (let x = 0; x < 46; x++) { const top = Math.round(HZ - 4 - Math.sin(x / 46 * Math.PI) * 5 + (x % 7 === 0 ? 1 : 0)); rect(b, x, top, 1, HZ - top, '#5a2e6a'); }
    rect(b, 24, HZ - 11, 1, 3, '#5a2e6a'); put(b, 24, HZ - 12, '#ffd890');   // 섬 등대
    // 바다
    for (let y = HZ; y < SAND; y++) for (let x = 0; x < W; x++) {
      const t = (y - HZ) / (SAND - HZ);
      let col = t < 0.3 ? '#8a4a8a' : t < 0.65 ? '#6a3a7e' : '#52326e';
      if ((x * 3 + y * 7) % 23 === 0) col = '#9a5a96';
      put(b, x, y, col);
    }
    rect(b, 0, HZ, W, 1, '#c86a8a');
    // 모래사장 (물가는 젖은 모래)
    for (let y = SAND; y < H + SH; y++) for (let x = 0; x < W; x++) {
      const wet = y < SAND + 3;
      let col = wet ? '#b8786e' : (y < SAND + 10 ? '#e0a07a' : '#d0906e');
      if (!wet && (x * 11 + y * 5) % 29 === 0) col = '#f0b88a';
      if (!wet && (x * 7 + y * 13) % 41 === 0) col = '#b87a62';
      put(b, x, y, col);
    }
    for (let x = 0; x < W; x++) put(b, x, SAND, '#f4d8c8');   // 밀려온 물거품 줄
    // 야시장 기둥 (전구 줄을 매단)
    [[4, 8], [156, 10]].forEach(([x, top]) => { rect(b, x, top, 2, FLOOR - top, '#3a2430'); rect(b, x, top, 1, FLOOR - top, '#5a3a48'); });

    // 전구 줄 (기둥 사이에 늘어진 곡선)
    const bulbs = [];
    const wire = (x0, y0, x1, y1, sag) => {
      for (let x = x0; x <= x1; x++) {
        const t = (x - x0) / (x1 - x0), y = Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag);
        put(b, x, y, '#2a1a2a');
        if ((x - x0) % 9 === 4) bulbs.push([x, y + 1]);
      }
    };
    wire(5, 9, 80, 12, 7); wire(80, 12, 156, 11, 6);

    const truck = buildTruck(true);
    const L = (o) => PX.character(o);
    const heroLook = { hairStyle: 'short', hair: '#4a2e2a', top: '#d88a48', pants: '#3e3a5c', skin: '#f8cf98', apron: true, apronColor: '#f6ecd6' };
    const hero = L(heroLook), heroB = L({ ...heroLook, frame: 1 });
    const guests = [
      { img: L({ hairStyle: 'long', hair: '#2a1e2a', top: '#7aa86a', pants: '#4a3a5a', flip: true }), x: 100, bob: 0 },
      { img: L({ hairStyle: 'cap', capColor: '#4a8ad8', hair: '#3a2a22', top: '#e2483a', pants: '#3e3a5c', kid: true, flip: true }), x: 112, bob: 17 },
      { img: L({ hairStyle: 'bun', hair: '#d8d0c8', top: '#9a6ad0', pants: '#5a4a52', scarf: '#e2483a', flip: true }), x: 123, bob: 31 }
    ];
    const steam = Array.from({ length: 10 }, (_, i) => ({ x: 44 + i * 3, y: 12 - (i * 3) % 12, p: i }));
    const sparkles = Array.from({ length: 18 }, () => ({ x: SX - 6 + Math.random() * 12, y: HZ + 1 + Math.random() * 14, p: Math.random() * 6.28 }));

    return {
      draw(ctx, tick) {
        ctx.save(); ctx.translate(0, -SH);
        ctx.drawImage(bg, 0, 0);
        // 물 위 햇빛 길 (위아래로 일렁이는 짧은 줄)
        for (let y = HZ + 1; y < SAND; y++) {
          const t = (y - HZ) / (SAND - HZ), half = Math.round(3 + t * 9);
          for (let x = SX - half; x <= SX + half; x++) {
            if ((y - HZ) % 2 === 0) continue;   // 한 줄 건너 한 줄: 가로로 길게 일렁이는 빛
            const on = Math.sin(x * 0.5 + y * 2.1 + tick / 16) > -0.1 + t * 0.35;
            if (on) put(ctx, x, y, t < 0.35 ? '#ffe8b0' : t < 0.7 ? '#ffc888' : '#f09878');
          }
        }
        sparkles.forEach((s) => { if (Math.sin(tick / 10 + s.p) > 0.8) put(ctx, Math.round(s.x), Math.round(s.y), '#fffbea'); });
        // 파도: 물가로 천천히 밀려왔다 빠지는 거품
        const wv = Math.round(Math.sin(tick / 60) * 1.5);
        for (let x = 0; x < W; x++) if ((x + Math.floor(tick / 8)) % 11 < 7) put(ctx, x, SAND + 1 + wv, '#f8e4d8');
        // 전구 (차례로 깜빡)
        bulbs.forEach(([x, y], i) => {
          const on = (Math.floor(tick / 25) + i) % 5 !== 0;
          const c = ['#ffd860', '#ff8a6a', '#9ae0a0', '#ffd860', '#a8c8ff'][i % 5];
          put(ctx, x, y, on ? c : mix(c, '#3a2430', 0.5)); put(ctx, x, y + 1, on ? mix(c, '#fff8e0', 0.4) : mix(c, '#3a2430', 0.6));
          if (on) { ctx.fillStyle = 'rgba(255,220,140,0.18)'; ctx.fillRect(x - 1, y - 1, 3, 4); }
        });
        // 트럭 + 판매 창 불빛이 모래에 번짐
        PX.groundShadow(ctx, 50, FLOOR + 2, 44, 2.2);
        ctx.fillStyle = 'rgba(255,200,120,0.18)'; ctx.fillRect(28, FLOOR + 3, 50, 5);
        ctx.drawImage(truck, 7, FLOOR + 2 - 52);
        // 김 (판매 창 위로 모락모락)
        steam.forEach((s) => {
          const yy = ((s.y - tick * 0.06) % 14 + 14) % 14;
          const x = Math.round(s.x + Math.sin(tick / 30 + s.p) * 1.5), y = Math.round(FLOOR - 52 + 2 + 16 - yy);
          if (yy < 11) put(ctx, x, y, yy < 5 ? '#fff4e8' : '#f0d8d0');
        });
        // 주인공 (판매대 옆) · 줄 선 손님들
        PX.groundShadow(ctx, 92, FLOOR + 1, 5, 1);
        ctx.drawImage(Math.floor(tick / 40) % 2 ? heroB : hero, 86, FLOOR - 17);
        guests.forEach((g) => {
          PX.groundShadow(ctx, g.x + 6, FLOOR + 1, 5, 1);
          const hop = Math.floor((tick + g.bob) / 45) % 4 === 0 ? 1 : 0;
          ctx.drawImage(g.img, g.x, FLOOR - 17 - hop + (g.img.height < 18 ? 1 : 0));
        });
        // 붕어빵 봉투를 받아 든 아이 손 위로 하트
        if (Math.floor(tick / 50) % 3 === 0) { const hy = FLOOR - 22 - (tick % 50) / 12; put(ctx, 118, Math.round(hy), '#ff8aa8'); put(ctx, 120, Math.round(hy), '#ff8aa8'); rect(ctx, 118, Math.round(hy) + 1, 3, 1, '#ff8aa8'); put(ctx, 119, Math.round(hy) + 2, '#ff8aa8'); }
        // 줄 끝에 앉아 함께 노을을 보는 턱시도냥이와 치즈냥이
        [["tuxedo", 136], ["cheese", 148]].forEach(([k, cx]) => {
          const c = CatPixel.get(k, 12); if (!c) return;
          PX.groundShadow(ctx, cx + c.width / 2, FLOOR + 1, c.width / 2 - 1, 1);
          ctx.drawImage(c, cx, FLOOR + 2 - c.height);
        });
        ctx.restore();
        vignette(ctx, 0.18);
      },
      lines: [
        { who: 'me', text: '노을 해변. 할머니가 수첩 첫 장에 그려 둔, 바로 그 바다.' },
        { who: 'me', text: '오늘도 마지막 반죽을 부었다. 트럭 앞에는 줄이 길다.' },
        { who: 'guest', text: '"엄마, 여기 붕어빵 진짜 맛있대!"' },
        { who: 'me', text: '수첩은 어느새 빈 장이 거의 남지 않았다.' },
        { who: 'me', text: '할머니, 보고 계세요? 할머니 트럭이… 오늘도 노을을 싣고 달렸어요.' },
        { who: 'me', text: '그때, 수첩 뒤표지 안쪽에서 무언가 툭 떨어졌다.' }
      ]
    };
  }

  const BUILD = { prologue: buildPrologue, ending: buildEnding };
  const TITLE = { prologue: ['프롤로그', '할머니의 차고'], ending: ['에필로그', '노을 해변'] };

  // ───────── 재생기 ─────────
  // key 가 'm:…' 이면 추억 장면 (그림은 js/memory_scenes.js, 대사는 js/story.js)
  function play(key, onDone, tag) {
    const old = document.getElementById('storyScene'); if (old) old.remove();
    const mem = !BUILD[key];
    const sc = mem ? { ...MemoryScenes[key](), lines: StoryBook.sceneLines(key) } : BUILD[key]();
    const [label, name] = mem ? [tag || '추억 조각', StoryBook.titleOf(key)] : TITLE[key];
    const host = document.getElementById('gameViewport') || document.body;
    const wrap = document.createElement('div');
    wrap.id = 'storyScene';
    wrap.innerHTML = `
      <div class="ss-stage">
        <canvas class="ss-cvs" width="${W * CELL}" height="${H * CELL}"></canvas>
        <div class="ss-talk hidden"><div class="ss-name"></div><span class="ss-line"></span><span class="ss-next">▼</span></div>
      </div>
      <div class="ss-title"><small>${label}</small>${name}</div>
      <button type="button" class="ss-skip">건너뛰기 ▶▶</button>`;
    host.appendChild(wrap);
    const cvs = wrap.querySelector('.ss-cvs'), big = cvs.getContext('2d');
    const [buf, bctx] = layer(W, H);
    const talk = wrap.querySelector('.ss-talk'), nameEl = wrap.querySelector('.ss-name'), lineEl = wrap.querySelector('.ss-line');
    const me = GameState.playerName || '나';
    const WHO = { me, book: '할머니의 수첩', guest: '손님' };

    let tick = 0, alive = true, li = -1, ci = 0, typing = false, typeT = null, ending = false;
    const frame = () => {
      if (!alive || !wrap.isConnected) return;
      tick++;
      bctx.clearRect(0, 0, W, H);
      sc.draw(bctx, tick);
      big.imageSmoothingEnabled = false;
      big.drawImage(buf, 0, 0, W * CELL, H * CELL);
      requestAnimationFrame(frame);
    };
    frame();

    const typeNext = () => {
      const s = sc.lines[li].text;
      if (ci <= s.length) { lineEl.textContent = s.slice(0, ci++); typeT = setTimeout(typeNext, 55); }
      else { typing = false; talk.classList.add('done'); }
    };
    const next = () => {
      if (ending) return;
      if (typing) { clearTimeout(typeT); lineEl.textContent = sc.lines[li].text; typing = false; talk.classList.add('done'); return; }
      li++;
      if (li >= sc.lines.length) return finish();
      const L = sc.lines[li];
      nameEl.textContent = WHO[L.who] || me;
      talk.className = 'ss-talk who-' + L.who;
      ci = 0; typing = true; typeNext();
      SoundManager.playSFX && SoundManager.playSFX('click');
    };
    const finish = () => {
      if (ending) return; ending = true;
      clearTimeout(typeT);
      wrap.classList.add('ss-out');
      setTimeout(() => { alive = false; wrap.remove(); if (onDone) onDone(); }, 700);
    };

    // 제목 → 첫 대사
    setTimeout(() => { if (!ending && li < 0) { wrap.querySelector('.ss-title').classList.add('gone'); talk.classList.remove('hidden'); next(); } }, 2200);
    wrap.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.ss-skip')) return;
      if (li < 0) { wrap.querySelector('.ss-title').classList.add('gone'); talk.classList.remove('hidden'); next(); return; }
      next();
    });
    wrap.querySelector('.ss-skip').addEventListener('click', finish);
  }

  return { play, kit: { W, H, paintR, buildTruck, vignette, drawZz } };
})();
