/* =========================================================
   js/memory_scenes.js — 수첩 '추억' 15개의 업적 장면 그림
   ---------------------------------------------------------
   - 프롤로그·엔딩(js/story_scenes.js)과 같은 160×90칸 도트, 같은 트럭·사람·고양이 틀
   - 대사 상자가 아래쪽을 가리므로 중요한 그림은 위에서 66줄 안에 둠 (발이 닿는 줄 FL)
   - 붕어빵은 사용자가 그린 도트(FISH_SPRITE)를 필요한 크기로 줄여서 사용
   - 대사는 js/story.js 의 추억 글을 그대로 씀 (여기에는 그림만)
   MemoryScenes['m:first_day']() → { draw(ctx, tick) }
   ========================================================= */
const MemoryScenes = (() => {
  const { W, H, paintR, buildTruck, vignette, drawZz } = StoryScenes.kit;
  const { O, ramp, mix, layer, put, rect, ellipse, roundBox, union, paint, groundShadow } = PX;
  const FL = 64;   // 사람 발 · 트럭 바퀴가 닿는 줄

  // ───────── 공용 도구 ─────────
  const rng = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const made = {};   // 한 번 칠한 그림은 다시 칠하지 않고 꺼내 씀 (휴대폰에서 가볍게)
  const keep = (id, make) => made[id] || (made[id] = make());
  const box = (g, x, y, w, h, r, col, opt) => g.drawImage(keep(`b${w},${h},${r},${col},${JSON.stringify(opt)}`, () => paintR(w + 2, h + 2, roundBox(1, 1, w, h, r), ramp(col), opt)), x - 1, y - 1);
  const oval = (g, cx, cy, rx, ry, col, opt) => { const w = Math.ceil(rx * 2) + 2, h = Math.ceil(ry * 2) + 2; g.drawImage(keep(`o${rx},${ry},${col},${JSON.stringify(opt)}`, () => paintR(w, h, ellipse(w / 2, h / 2, rx, ry), ramp(col), opt)), Math.round(cx - w / 2), Math.round(cy - h / 2)); };
  const glow = (g, cx, cy, r, rgb, a) => { g.fillStyle = `rgba(${rgb},${a})`; [1, 0.7, 0.42].forEach((k) => { const R = r * k; for (let y = -Math.ceil(R); y <= R; y++) { const hw = Math.round(Math.sqrt(Math.max(0, R * R - y * y))); if (hw) g.fillRect(Math.round(cx) - hw, Math.round(cy) + y, hw * 2, 1); } }); };

  // 띠 사이를 점으로 섞은 하늘
  function sky(b, y0, y1, cols) {
    for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) {
      const t = (y - y0) / (y1 - y0) * (cols.length - 1), i = Math.floor(t), f = t - i;
      put(b, x, y, cols[Math.min(cols.length - 1, i + (f > 0.45 + ((x + y * 2) % 4) / 8 ? 1 : 0))]);
    }
  }
  const stars = (b, n, y1, seed) => { const r = rng(seed); for (let i = 0; i < n; i++) put(b, Math.floor(r() * W), Math.floor(r() * y1), r() < 0.3 ? '#fff8e8' : '#b8a8d8'); };
  const streak = (b, x, y, w, hi, lo) => { rect(b, x, y, w, 1, hi); rect(b, x + 3, y + 1, w - 6, 1, lo); };
  function puff(b, x, y, s, hi, lo) {   // 뭉게구름
    [[0, 0, 5], [6, -3, 6], [13, -2, 5], [18, 1, 4]].forEach(([dx, dy, r]) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r * s && y + dy + j < y + 4) put(b, x + dx + i, y + dy + j, j > r * 0.2 ? lo : hi); });
  }
  function sun(b, cx, cy, r, c1, c2, yMax) {
    for (let y = cy - r - 2; y <= Math.min(yMax, cy + r + 2); y++) for (let x = cx - r - 2; x <= cx + r + 2; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d <= r + 2) put(b, x, y, d <= r ? c1 : c2); }
  }
  // 멀리 보이는 동네 지붕 (불 켜진 창)
  function town(b, base, lo, hi, col, win, seed, snow) {
    const r = rng(seed); let x = -3;
    while (x < W) {
      const w = 9 + Math.floor(r() * 9), h = lo + Math.floor(r() * (hi - lo)), top = base - h;
      rect(b, x, top, w, h, col); rect(b, x, top, w, 1, mix(col, '#ffe0c0', 0.16)); rect(b, x + w - 1, top, 1, h, mix(col, '#1a1030', 0.25)); if (snow) { rect(b, x, top - 1, w, 2, '#eef2fc'); rect(b, x + 2, top + 1, 3, 1, '#c8d0e8'); }
      if (r() < 0.4) { rect(b, x + 2, top - 3, 1, 3, col); }
      if (win) for (let yy = top + 3; yy < base - 2; yy += 4) for (let xx = x + 2; xx < x + w - 2; xx += 3) if (r() < 0.5) put(b, xx, yy, win);
      x += w;
    }
  }
  // 보도블록 + 차도
  function street(b, y0, cA, cB, road) {
    for (let y = y0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = y - y0; let col = d < 7 ? cA : cB;
      if (d === 0) col = mix(cA, '#fff4d8', 0.25);
      else if (d < 7 && (d === 3 || (x + (d > 3 ? 5 : 0)) % 10 === 0)) col = mix(cA, '#2a1a30', 0.2);
      if (d >= 7 && road) col = d === 7 ? mix(road, '#fff4d8', 0.25) : (x * 7 + y * 13) % 41 === 0 ? mix(road, '#fff4d8', 0.1) : road;
      put(b, x, y, col);
    }
  }
  function lampPost(b, x, top, on) {
    rect(b, x, top, 2, FL - top, '#3a2a40'); rect(b, x, top, 1, FL - top, '#5a4660');
    rect(b, x - 5, top, 7, 1, '#3a2a40'); rect(b, x - 7, top + 1, 5, 2, on ? '#fff0b8' : '#8a7a90'); rect(b, x - 8, top, 7, 1, '#3a2a40');
    rect(b, x - 1, FL - 2, 4, 2, '#3a2a40');
  }
  function tree(b, x, base, h, r, col, seed) {
    const g = rng(seed);
    rect(b, x - 1, base - h, 3, h, '#6a4636'); rect(b, x + 1, base - h, 1, h, '#4a2e2c');
    const cx = r * 1.7 + 2, cy = r * 1.35 + 2, blobs = [ellipse(cx, cy, r, r * 0.85), ellipse(cx - r * 0.8, cy + r * 0.25, r * 0.7, r * 0.6), ellipse(cx + r * 0.8, cy + r * 0.2, r * 0.72, r * 0.62), ellipse(cx + r * 0.1, cy - r * 0.45, r * 0.72, r * 0.62)];
    const w = Math.ceil(cx * 2), hh = Math.ceil(cy * 2), rp = ramp(col), m = union(...blobs);
    const c = paintR(w, hh, m, rp, { outline: mix(col, '#3a1a34', 0.55) }), gg = c.getContext('2d');
    for (let i = 0; i < r * 9; i++) { const px = Math.floor(g() * w), py = Math.floor(g() * hh); if (m(w - 1 - px, py) && m(w - 2 - px, py)) rect(gg, px, py, 2, 1, g() < 0.55 ? rp.l : rp.s); }
    b.drawImage(c, Math.round(x - cx + 1), Math.round(base - h - cy * 1.1));
  }
  function bunting(b, x0, y0, x1, y1, sag, cols) {
    for (let x = x0; x <= x1; x++) {
      const t = (x - x0) / (x1 - x0), y = Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag);
      put(b, x, y, '#4a2a3a');
      if ((x - x0) % 7 === 2) { const c = cols[Math.floor((x - x0) / 7) % cols.length]; rect(b, x, y + 1, 4, 1, c); rect(b, x, y + 2, 3, 1, c); put(b, x + 1, y + 3, c); }
    }
  }

  // ───────── 붕어빵 (사용자가 그린 도트를 줄여서) ─────────
  const fishCache = {};
  function fish(w, kind = 'gold') {
    const id = w + kind; if (fishCache[id]) return fishCache[id];
    const S = FISH_SPRITE, k = S.W / w, h = Math.round(S.H / k), [c, g] = layer(w, h), cells = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const cnt = {}; let on = 0, tot = 0;
      for (let j = Math.floor(y * k); j < Math.max(Math.floor(y * k) + 1, Math.floor((y + 1) * k)) && j < S.H; j++) for (let i = Math.floor(x * k); i < Math.max(Math.floor(x * k) + 1, Math.floor((x + 1) * k)) && i < S.W; i++) {
        tot++; const ch = S.ROWS[j][i]; if (ch && ch !== '.') { on++; const v = parseInt(ch, 16); cnt[v] = (cnt[v] || 0) + 1; }
      }
      let best = -1; if (on >= tot * 0.45) Object.keys(cnt).forEach((v) => { if (best < 0 || cnt[v] > cnt[best]) best = +v; });
      cells.push(best);
    }
    const tint = (v) => { const col = S.PAL[v]; return kind === 'burnt' ? mix(col, '#1e1418', 0.78) : kind === 'iron' ? mix(['#2a2832', '#34323e', '#403e4c', '#4c4a5a', '#5a5868', '#686678', '#74728a', '#8a889c'][v >> 1], '#3a3040', 0.1) : col; };
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : cells[y * w + x]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = at(x, y); if (v < 0) continue;
      const edge = at(x - 1, y) < 0 || at(x + 1, y) < 0 || at(x, y - 1) < 0 || at(x, y + 1) < 0;
      put(g, x, y, edge ? tint(0) : tint(v));
    }
    return (fishCache[id] = c);
  }

  // 큰 도트 그림을 작은 칸으로 다시 찍기 (칸마다 가장 많은 색 하나, 짙은 선은 조금 더 살림)
  function shrink(src, [cx, cy, cw, ch], k) {
    const w = Math.round(cw * k), h = Math.round(ch * k), [c, g] = layer(w, h), d = src.getContext('2d').getImageData(cx, cy, cw, ch).data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const cnt = {}; let on = 0, tot = 0;
      for (let j = Math.floor(y / k); j < Math.min(ch, Math.max(Math.floor(y / k) + 1, Math.ceil((y + 1) / k))); j++) for (let i = Math.floor(x / k); i < Math.min(cw, Math.max(Math.floor(x / k) + 1, Math.ceil((x + 1) / k))); i++) { const p = (j * cw + i) * 4; tot++; if (d[p + 3] < 200) continue; on++; const key = `rgb(${d[p]},${d[p + 1]},${d[p + 2]})`; cnt[key] = (cnt[key] || 0) + (d[p] + d[p + 1] + d[p + 2] < 200 ? 1.15 : 1); }
      if (on < tot * 0.4) continue; put(g, x, y, Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]);
    }
    return c;
  }

  // ───────── 사람 ─────────
  const P = (o) => PX.character(o);
  const HERO = { hairStyle: 'short', hair: '#4a2e2a', top: '#d88a48', pants: '#3e3a5c', skin: '#f8cf98', apron: true, apronColor: '#f6ecd6' };
  const GRANNY = { hairStyle: 'bun', hair: '#d8d0c8', top: '#9a6ad0', pants: '#5a4a52', apron: true, apronColor: '#f6ecd6' };
  const FIRST = { hairStyle: 'pony', hair: '#7a4a2e', top: '#5a9ac8', pants: '#4a3a5a', band: '#e2483a' };   // 첫날의 첫 손님 (천 번째 장면에도 같은 사람)
  function folk(ctx, tick, look, x, seed = 0, y = FL) {
    const f = Math.floor((tick + seed * 17) / 42) % 2, img = P(f ? { ...look, frame: 1 } : look);
    groundShadow(ctx, x + 6, y + 1, 5, 1); ctx.drawImage(img, x, y + 1 - img.height);
  }
  // 트럭 창 안에 선 사람 (판매대 뒤라 윗몸만)
  function inWindow(ctx, tick, look, tx, ty, dx, seed = 0) {
    ctx.save(); ctx.beginPath(); ctx.rect(tx + 34, ty + 18, 40, 13); ctx.clip();
    ctx.drawImage(P(look), tx + 34 + dx, ty + 17 + (Math.floor((tick + seed) / 42) % 2)); ctx.restore();
  }
  function bag(ctx, x, y) {   // 손에 든 작은 봉투
    rect(ctx, x, y, 6, 7, O); rect(ctx, x + 1, y + 1, 4, 5, '#f0dcae'); rect(ctx, x + 4, y + 1, 1, 5, '#d0b484'); rect(ctx, x + 1, y - 2, 3, 3, '#d8903c'); put(ctx, x + 1, y - 2, '#f6c468'); put(ctx, x + 2, y + 3, '#c8603e'); put(ctx, x + 3, y + 3, '#c8603e');
  }
  function heart(ctx, x, y, c = '#ff7a98') { rect(ctx, x, y, 2, 1, c); rect(ctx, x + 3, y, 2, 1, c); rect(ctx, x, y + 1, 5, 1, c); rect(ctx, x + 1, y + 2, 3, 1, c); put(ctx, x + 2, y + 3, c); put(ctx, x, y, '#ffc8d0'); }
  const floatHeart = (ctx, tick, x, y, off = 0) => { const t = (tick + off) % 110; if (t < 70) heart(ctx, Math.round(x + Math.sin(t / 12) * 1.5), Math.round(y - t / 9)); };
  const bubbleCache = {};
  function bubble(ctx, x, y, w, h, tailX) {
    const id = `${w},${h}`; const c = bubbleCache[id] || (bubbleCache[id] = (() => { const [cc, g] = layer(w + 2, h + 2); paint(g, w + 2, h + 2, roundBox(1, 1, w, h, 3), { d: '#e8d8b8', s: '#f4e8cc', b: '#fff8e4', l: '#fffdf4', h: '#ffffff' }, { flat: true }); return cc; })());
    ctx.drawImage(c, x - 1, y - 1);
    if (tailX !== undefined) { rect(ctx, tailX, y + h - 1, 3, 1, '#fff8e4'); put(ctx, tailX - 1, y + h, O); rect(ctx, tailX, y + h, 2, 1, '#fff8e4'); put(ctx, tailX + 2, y + h, O); put(ctx, tailX, y + h + 1, O); put(ctx, tailX + 1, y + h + 1, O); }
  }
  const spark = (ctx, tick, x, y, off = 0, c = '#fffbea') => { const t = Math.floor((tick + off) / 7) % 9; if (t > 2) return; put(ctx, x, y, c); if (t === 1) { put(ctx, x - 1, y, c); put(ctx, x + 1, y, c); put(ctx, x, y - 1, c); put(ctx, x, y + 1, c); put(ctx, x - 2, y, '#ffe6a0'); put(ctx, x + 2, y, '#ffe6a0'); put(ctx, x, y - 2, '#ffe6a0'); put(ctx, x, y + 2, '#ffe6a0'); } };
  function steam(ctx, tick, x, y, n, c1 = '#fff4e8', c2 = '#e8d0c8', hgt = 13) {
    for (let i = 0; i < n; i++) { const t = ((tick * 0.07 + i * 4.3) % hgt); put(ctx, Math.round(x + (i % 3) * 3 + Math.sin(tick / 26 + i * 2 + t * 0.4) * 1.6), Math.round(y - t), t < hgt * 0.5 ? c1 : c2); }
  }
  // 날리는 것들 (눈 · 꽃잎 · 낙엽 · 색종이)
  function drift(n, cols, vy, vx, seed, big) {
    const r = rng(seed), L = Array.from({ length: n }, () => ({ x: r() * W, y: r() * 72, s: 0.6 + r() * 0.8, p: r() * 6.28, c: cols[Math.floor(r() * cols.length)] }));
    return (ctx, tick, yMax = 72) => L.forEach((o) => {
      const y = (o.y + tick * vy * o.s) % yMax, x = (((o.x + tick * vx * o.s + Math.sin(tick / 30 + o.p) * 2) % W) + W) % W;
      ctx.fillStyle = o.c; ctx.fillRect(Math.round(x), Math.round(y), big && o.s > 1 ? 2 : 1, big && o.s > 1.2 && Math.sin(tick / 9 + o.p) > 0 ? 2 : 1);
    });
  }
  const truckAt = (ctx, img, x) => { groundShadow(ctx, x + 43, FL + 1, 44, 2.2); ctx.drawImage(img, x, FL + 1 - 52); };
  const TY = FL + 1 - 52;   // 트럭 그림의 윗줄

  // ───────── 손 (가까이서 본 장면) ─────────
  // 왼쪽에서 뻗은 팔: 소매 + 손등 + 손가락. flip 이면 오른쪽에서
  function arm(ctx, x, y, len, flip, sleeve = '#d88a48') {
    const w = len + 26, h = 18, c = keep(`arm${len}${sleeve}`, () => {
    const [c, g] = layer(w, h);
    g.drawImage(paintR(len + 2, 16, roundBox(-3, 2, len + 3, 12, 2), ramp(sleeve)), 0, 0);
    g.drawImage(paintR(6, 16, roundBox(1, 1, 4, 14, 1), ramp(mix(sleeve, '#fff2cc', 0.25))), len - 3, 0);
    const skin = ramp('#f8cf98'), m = union(ellipse(8, 7, 7.2, 5.4), roundBox(9, 2, 11, 3.6, 1.8), roundBox(10, 5.4, 12, 3.6, 1.8), roundBox(9, 8.8, 10, 3.4, 1.7));
    const [c2, g2] = layer(25, 15); paint(g2, 25, 15, m, skin);
    [[12, 5], [13, 5], [14, 5], [15, 5], [12, 9], [13, 9], [14, 9], [15, 9]].forEach(([px, py]) => put(g2, px, py, skin.d));
    g.drawImage(c2, len, 1);
    return c; });
    ctx.save(); if (flip) { ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.drawImage(c, 0, 0); } else ctx.drawImage(c, x, y); ctx.restore();
  }
  const planks = (b, y0, y1, col, step = 9) => { for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) { const d = (y - y0) % step, row = Math.floor((y - y0) / step); put(b, x, y, d === 0 ? mix(col, '#2a1420', 0.4) : (x + row * 37) % 61 === 0 ? mix(col, '#2a1420', 0.3) : d === 1 ? mix(col, '#fff2cc', 0.14) : (x * 3 + y * 17 + row * 5) % 47 < 5 ? mix(col, '#2a1420', 0.1) : col); } };

  const DUSK = ['#3e2a6e', '#5e347e', '#8a4088', '#ba4e82', '#e2687a', '#f48c68', '#fcb068', '#ffd084'];
  const S = {};

  // 1. 첫 장사 — 연기 나는 창, 웃어 주는 첫 손님
  S.first_day = () => {
    const [bg, b] = layer(W, H);
    sky(b, 0, 60, DUSK); streak(b, 96, 14, 34, '#f6a6a0', '#d87a8a'); streak(b, 124, 21, 26, '#f6a6a0', '#d87a8a'); streak(b, 4, 6, 30, '#b8689a', '#94508e');
    sun(b, 128, 46, 9, '#fff2c8', '#ffd890', 58); town(b, FL, 9, 22, '#6a3466', '#ffd890', 11); street(b, FL - 3, '#a87a80', '#6a4a68', '#5a4060'); lampPost(b, 152, 22, true);
    const truck = buildTruck(true), leaf = drift(9, ['#e8883e', '#c8503a', '#f0b048'], 0.1, -0.09, 3, true);
    return { draw(ctx, tick) {
      ctx.drawImage(bg, 0, 0); glow(ctx, 147, 25, 10, '255,224,140', 0.12);
      truckAt(ctx, truck, 6); inWindow(ctx, tick, HERO, 6, TY, 14);
      // 태운 반죽 연기
      for (let i = 0; i < 14; i++) { const t = (tick * 0.09 + i * 2.1) % 26, r = 2 + Math.floor(t / 6); ctx.fillStyle = t < 9 ? 'rgba(46,34,50,.85)' : t < 18 ? 'rgba(78,60,82,.7)' : 'rgba(120,96,118,.45)'; ctx.fillRect(Math.round(70 + Math.sin(tick / 40 + i) * 2 + t * 0.35), Math.round(36 - t), r + 1, r); }
      ctx.drawImage(fish(11, 'burnt'), 67, TY + 25); ctx.drawImage(fish(11, 'burnt'), 40, TY + 25);
      folk(ctx, tick, { ...FIRST, flip: true }, 98, 1); bag(ctx, 97, FL - 8); floatHeart(ctx, tick, 103, FL - 22); floatHeart(ctx, tick, 99, FL - 20, 55);
      leaf(ctx, tick); vignette(ctx);
    } };
  };

  // 가까이서 본 치즈냥이: 줄이면서 뭉개진 얼굴을 원본 그림 자리에 맞춰 다시 찍음 (까만 눈 + 흰 반짝임 · 분홍 코 · 분홍 귀)
  function cheeseBig(blink) {
    const src = CatPixel.get('cheese', 36); if (!src) return null;
    return keep('cheeseBig' + blink, () => {
      const [c, g] = layer(src.width, src.height), dots = (col, list) => list.forEach(([x, y]) => put(g, x, y, col));
      g.drawImage(src, 0, 0);
      dots('#f0a498', [[4, 3], [4, 4], [5, 4], [4, 5], [5, 5], [15, 4], [15, 5], [15, 6], [14, 6]]); dots('#d8786c', [[5, 3], [4, 6], [14, 5], [15, 7]]);
      dots('#fbdca4', [[4, 7], [5, 7], [6, 7], [7, 7], [8, 8], [8, 9], [8, 10], [4, 11], [5, 11], [6, 11], [9, 8], [10, 8], [11, 8], [12, 8], [9, 9], [9, 10], [13, 9], [13, 10], [10, 12], [11, 12], [12, 12]]);
      [[5, 8], [10, 9]].forEach(([x, y]) => {
        if (blink) { rect(g, x, y, 3, 3, '#eebb7c'); rect(g, x, y + 1, 3, 1, '#4a2a1c'); return; }
        rect(g, x, y, 3, 3, '#2c1a18'); put(g, x, y, '#ffffff'); put(g, x + 2, y + 2, '#9a6430');
      });
      rect(g, 4, 13, 9, 2, '#fbeed6'); dots('#f08c88', [[7, 12], [8, 12], [9, 12]]); dots('#c06054', [[8, 13], [7, 14], [9, 14]]);
      return c;
    });
  }

  // 2. 트럭 옆 고양이 — 밥그릇을 내려놓는 손 (가까이)
  S.cat = () => {
    const [bg, b] = layer(W, H);
    // 가까이서 본 트럭 옆면과 바퀴
    sky(b, 0, 56, ['#5e347e', '#8a4088', '#ba4e82', '#e2687a', '#f48c68', '#fcb068']); town(b, 58, 12, 30, '#6a3466', '#ffd890', 23);
    const cream = ramp('#f4e4bc'); rect(b, 0, 0, 70, 47, cream.b); rect(b, 0, 0, 70, 2, cream.l); rect(b, 66, 0, 4, 47, cream.s); rect(b, 70, 0, 1, 48, O);
    rect(b, 0, 24, 70, 5, '#d0583e'); rect(b, 0, 29, 70, 2, '#a8402e'); rect(b, 0, 40, 70, 7, cream.s); rect(b, 0, 47, 71, 1, O); rect(b, 0, 48, 70, 6, '#2a1c26');
    for (let x = 6; x < 66; x += 12) put(b, x, 36, cream.d);
    oval(b, 24, 48, 19, 19, '#3e3242'); oval(b, 24, 48, 9.5, 9.5, '#a8a0b0'); oval(b, 24, 48, 3.5, 3.5, '#6a6272');
    [[24, 42], [18, 48], [30, 48], [24, 54]].forEach(([x, y]) => put(b, x, y, '#4a4252'));
    street(b, 58, '#a87a80', '#6a4a68', null); for (let x = 0; x < W; x++) for (let y = 65; y < H; y++) put(b, x, y, (x * 7 + y * 13) % 41 === 0 ? '#8a6278' : '#7a566c');
    return { draw(ctx, tick) {
      ctx.drawImage(bg, 0, 0);
      const cat = cheeseBig(tick % 190 < 9 ? 1 : 0), nod = Math.floor(tick / 55) % 4 === 0 ? 1 : 0;
      if (cat) { groundShadow(ctx, 112 + cat.width / 2, 66, cat.width / 2, 2); ctx.drawImage(cat, 112, 67 - cat.height + nod); }
      // 밥그릇 + 붕어빵
      groundShadow(ctx, 92, 67, 14, 1.8); ctx.drawImage(fish(18), 83, 50);
      oval(ctx, 92, 60, 13, 3, '#7a4a3a', { invert: true }); ctx.drawImage(fish(18), 0, 0, 18, 7, 83, 53, 18, 7);
      ctx.drawImage(keep('catbowl', () => { const [bw, g] = layer(30, 11); paint(g, 30, 11, (x, y) => y >= 1 && y <= 9 && Math.abs(x + 0.5 - 15) <= 13.5 - (y - 1) * 0.55, ramp('#5a9ac8')); rect(g, 3, 4, 24, 1, '#f6ecd6'); return bw; }), 77, 58);
      steam(ctx, tick, 88, 49, 5); arm(ctx, -2, 53, 62, false);
      floatHeart(ctx, tick, 122, 24); floatHeart(ctx, tick, 134, 27, 60); vignette(ctx, 0.12);
    } };
  };

  // 3. 반짝이는 철판 — 닦인 자리에 드러난 할머니 글씨
  S.clean = () => {
    const [bg, b] = layer(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) put(b, x, y, (x * 5 + y * 11) % 53 === 0 ? '#5e5a6c' : (y % 6 === 0 && (x + y) % 17 < 9) ? '#565264' : '#4e4a5c');
    rect(b, 0, 0, W, 3, '#2a2432'); rect(b, 0, 3, W, 1, '#8a869a');
    // 붕어빵 틀 세 칸 (쇠로 된 움푹한 자리)
    [6, 57, 108].forEach((x) => { box(b, x, 7, 46, 30, 3, '#3e3a4a', { invert: true }); b.drawImage(fish(40, 'iron'), x + 3, 10); });
    rect(b, 0, 41, W, 1, '#2e2a38'); rect(b, 0, 42, W, 1, '#75718a');
    box(b, 8, 45, 116, 20, 2, '#6e6a80', { flat: true });
    const T = Opening.textMask('서두르지 말 것.', 16);
    let fx = Math.round(66 - T.w / 2);
    for (let y = 0; y < T.h; y++) for (let x = 0; x < T.w; x++) if (T.m[y][x]) { put(b, fx + x + 1, 45 + y + 1, '#a8a4bc'); }
    for (let y = 0; y < T.h; y++) for (let x = 0; x < T.w; x++) if (T.m[y][x]) put(b, fx + x, 45 + y, '#2a2434');
    const r = rng(5), soot = Array.from({ length: 460 }, () => [Math.floor(r() * W), 4 + Math.floor(r() * 62), 1 + Math.floor(r() * 4), r()]);
    return { draw(ctx, tick) {
      ctx.drawImage(bg, 0, 0);
      // 왼쪽부터 닦여 나가는 그을음 (수세미를 따라)
      const p = Math.min(1, tick / 260), sx = 10 + p * 118 + Math.sin(tick / 9) * (p < 1 ? 5 : 0.8), sy = 50 + Math.sin(tick / 13) * (p < 1 ? 5 : 1);
      soot.forEach(([x, y, s, q]) => { if (x > sx + 12 + q * 10 && y > 40) { ctx.fillStyle = q < 0.5 ? '#2a1e26' : '#3a2a30'; ctx.fillRect(x, y, s + 1, s); } else if (y < 40 && x > 130 + q * 40) { ctx.fillStyle = 'rgba(42,30,38,.7)'; ctx.fillRect(x, y, s, s); } });
      // 빛이 쓸고 지나감
      const gx = (tick * 1.1) % 260 - 40; ctx.fillStyle = 'rgba(255,244,214,.16)'; for (let y = 4; y < 66; y++) { ctx.fillRect(Math.round(gx - y * 0.5), y, 7, 1); ctx.fillRect(Math.round(gx - y * 0.5) + 10, y, 2, 1); }
      // 거품 · 수세미 · 손
      for (let i = 0; i < 12; i++) { const a = i * 2.4, bx = sx + 12 + Math.cos(a) * (11 + i % 4), by = sy + 6 + Math.sin(a) * 7; ctx.fillStyle = i % 3 ? '#fff8f0' : '#d8e4f0'; ctx.fillRect(Math.round(bx), Math.round(by), 1 + i % 2, 1 + i % 2); }
      box(ctx, Math.round(sx), Math.round(sy), 24, 13, 2, '#f2c040'); rect(ctx, Math.round(sx) + 1, Math.round(sy) + 9, 22, 3, '#4a9a5a');
      arm(ctx, Math.round(sx) + 6, Math.round(sy) - 3, 70, true);
      spark(ctx, tick, 22, 47, 0); spark(ctx, tick, 40, 20, 20); spark(ctx, tick, 78, 14, 41); spark(ctx, tick, 60, 60, 33); vignette(ctx, 0.16);
    } };
  };

  // 4. 쉰 번의 인사 — 옆에 할머니가 함께 서 있는 것 같은 밤
  S.served_50 = () => {
    const [bg, b] = layer(W, H);
    sky(b, 0, 56, ['#1c1a48', '#241f56', '#322866', '#463276', '#5e3e82', '#7a4a86']); stars(b, 46, 40, 8); sun(b, 24, 13, 5, '#fff4d0', '#e8dcb8', 40); rect(b, 24, 9, 4, 5, '#241f56'); sun(b, 27, 11, 3, '#241f56', '#241f56', 40);
    town(b, FL, 12, 28, '#2e2456', '#ffcf78', 31); street(b, FL - 3, '#6e5a7e', '#44385e', '#3a3050'); lampPost(b, 20, 24, true);
    const truck = buildTruck(true);
    return { draw(ctx, tick) {
      ctx.drawImage(bg, 0, 0); glow(ctx, 15, 27, 12, '255,220,130', 0.12); glow(ctx, 112, 42, 26, '255,190,100', 0.08);
      truckAt(ctx, truck, 58);
      ctx.save(); ctx.globalAlpha = 0.5 + Math.sin(tick / 40) * 0.12; inWindow(ctx, tick, { ...GRANNY, flip: true }, 58, TY, 23, 20); ctx.restore();
      inWindow(ctx, tick, { ...HERO, flip: true }, 58, TY, 6);
      // 흔드는 손
      const up = Math.floor(tick / 14) % 2; rect(ctx, 97 - up, TY + 22, 2, 5, '#f8cf98'); rect(ctx, 96 - up * 2, TY + 20, 3, 3, '#f8cf98'); put(ctx, 96 - up * 2, TY + 22, '#e0a070');
      bubble(ctx, 66, 5, 28, 13, 86); heart(ctx, 71, 9); rect(ctx, 79, 11, 2, 2, '#e08a3e'); rect(ctx, 83, 11, 2, 2, '#e08a3e'); rect(ctx, 87, 11, 2, 2, '#e08a3e');
      folk(ctx, tick, { hairStyle: 'cap', capColor: '#4a8ad8', hair: '#3a2a22', top: '#e2b83a', kid: true }, 45, 2); folk(ctx, tick, { hairStyle: 'long', hair: '#2a1e2a', top: '#c85a7a', pants: '#4a3a5a', jacket: true }, 31, 4);
      folk(ctx, tick, { hairStyle: 'short', hair: '#6a6a72', top: '#5a7a5a', pants: '#3a3448', scarf: '#d8a050' }, 5, 1);
      floatHeart(ctx, tick, 49, 42, 30); steam(ctx, tick, 118, TY + 12, 6); vignette(ctx, 0.2);
    } };
  };

  // 5. 봉투 접는 손 (가까이)
  S.served_333 = () => {
    const [bg, b] = layer(W, H);
    planks(b, 0, 40, '#7a4e3e', 10);
    // 벽: 작은 창밖 노을 · 선반
    box(b, 10, 5, 36, 25, 1, '#5a3428'); for (let y = 7; y < 28; y++) rect(b, 12, y, 32, 1, DUSK[Math.min(7, Math.floor((y - 5) / 3))]); town2(b, 12, 44, 28); rect(b, 27, 7, 1, 21, '#5a3428'); rect(b, 12, 17, 32, 1, '#5a3428');
    rect(b, 102, 18, 52, 3, '#a8703e'); rect(b, 102, 21, 52, 1, '#4a2a20'); [[106, '#c8604a'], [118, '#d8a050'], [130, '#7aa86a'], [142, '#5a86c8']].forEach(([x, c]) => { box(b, x, 7, 8, 10, 1, c); rect(b, x + 1, 6, 6, 1, '#f0e0c0'); rect(b, x + 2, 11, 4, 3, '#f6ecd6'); });
    planks(b, 40, H, '#b8804e', 13); rect(b, 0, 39, W, 1, '#4a2a20'); rect(b, 0, 40, W, 1, '#e0ae74');
    // 접어 둔 봉투 더미
    for (let i = 0; i < 9; i++) { const y = 61 - i * 3, x = 6 + (i % 3); rect(b, x - 1, y - 1, 32, 4, O); rect(b, x, y, 30, 2, i % 2 ? '#f0dcae' : '#e4cc98'); rect(b, x, y + 1, 30, 1, '#c8a878'); }
    // 다 구운 붕어빵 쟁반
    box(b, 120, 50, 38, 14, 3, '#8a6a5a'); [[121, 45], [130, 49], [124, 53]].forEach(([x, y]) => b.drawImage(fish(25), x, y - 4));
    const paper = (() => { const [c, g] = layer(48, 48), R = ramp('#f0dcae');
      paint(g, 48, 48, (x, y) => y >= 5 && y <= 45 && x >= 3 + (y < 12 ? 1 : 0) && x <= 44 - (y < 12 ? 1 : 0), R, { flat: true });
      rect(g, 36, 12, 8, 33, R.s); for (let y = 13; y < 45; y++) if (y % 2) put(g, 36, y, R.d); g.drawImage(fish(28), 6, 19); rect(g, 13, 39, 14, 1, '#c8603e'); return c; })();
    return { draw(ctx, tick) {
      ctx.drawImage(bg, 0, 0); groundShadow(ctx, 79, 64, 27, 2);
      ctx.drawImage(paper, 55, 19);
      // 접히는 윗부분 (한 번 · 한 번 더)
      const k = Math.floor(tick / 40) % 4, fh = [2, 5, 8, 8][k], R = ramp('#f0dcae');
      rect(ctx, 58, 23, 43, fh + 2, O); rect(ctx, 59, 24, 41, fh, R.l); rect(ctx, 59, 24 + fh - 1, 41, 1, R.s); if (k >= 2) rect(ctx, 59, 27, 41, 1, R.s);
      const d = k === 3 ? 0 : 1; arm(ctx, -8, 21 + (k > 0 ? 3 : 0) - d, 52, false); arm(ctx, 88, 21 + (k > 0 ? 3 : 0) - d, 52, true);
      steam(ctx, tick, 132, 42, 6); if (k === 3) { spark(ctx, tick, 60, 20, 0); spark(ctx, tick, 99, 21, 22); } vignette(ctx);
    } };
  };
  function town2(b, x0, x1, base) { [[0, 6], [7, 10], [13, 5], [20, 9], [27, 6]].forEach(([dx, h]) => { rect(b, x0 + dx, base - h, Math.min(8, x1 - x0 - dx), h, '#5e2e60'); put(b, x0 + dx + 2, base - h + 2, '#ffd890'); }); }

  // 6. 첫눈 — 골목 끝까지 선 줄
  S.winter = () => {
    const [bg, b] = layer(W, H);
    sky(b, 0, 56, ['#2a2c5e', '#363a70', '#4a4c84', '#666498', '#8880aa', '#aa9cb8']); town(b, FL, 14, 32, '#3c3866', '#ffd890', 41, true);
    street(b, FL - 3, '#dfe4f2', '#c4cce2', '#aab4d0'); { const r = rng(3); for (let i = 0; i < 120; i++) rect(b, Math.floor(r() * W), FL + 5 + Math.floor(r() * 20), 1 + Math.floor(r() * 3), 1, '#c8d2e8'); }
    lampPost(b, 70, 20, true); rect(b, 61, 19, 10, 1, '#f4f8ff');
    [[120, 7], [143, 9]].forEach(([x, r]) => { rect(b, x, FL - 26, 2, 24, '#5a4650'); tree(b, x, FL - 3, 18, r, '#d8e0f0', x); });
    const truck = buildTruck(true), tg = truck.getContext('2d'); rect(tg, 28, 9, 11, 1, '#f4f8ff'); rect(tg, 73, 9, 11, 1, '#f4f8ff'); for (let x = 32; x < 76; x++) if (x % 7 < 5) rect(tg, x, 12, 1, 2, '#f4f8ff'); rect(tg, 40, 0, 32, 2, '#f4f8ff'); rect(tg, 6, 17, 20, 2, '#f4f8ff');
    const Q = [['long', '#2a1e2a', '#c85a7a', '#f2c860'], ['cap', '#3a2a22', '#5a7ac8', '#e2483a', 1], ['short', '#4a3228', '#5a7a5a', '#d8a050'], ['bun', '#d8d0c8', '#8a5ab0', '#e2483a'], ['bob', '#3a2028', '#d8784a', '#7ab8d8'], ['short', '#2a2430', '#4a4a6a', '#c85a5a'], ['pony', '#7a4a2e', '#4a9a8a', '#f0e0c0', 1], ['cap', '#3a2a22', '#a8583e', '#5a9ac8']];
    const far = drift(46, ['#d8e0f4', '#b8c4e4'], 0.16, -0.05, 7), near = drift(34, ['#ffffff', '#f0f6ff'], 0.3, -0.1, 9, true);
    return { draw(ctx, tick) {
      ctx.drawImage(bg, 0, 0); far(ctx, tick, 66); glow(ctx, 65, 23, 13, '255,226,150', 0.12);
      truckAt(ctx, truck, -24); inWindow(ctx, tick, { ...HERO, scarf: '#e2483a' }, -24, TY, 16); steam(ctx, tick, 28, TY + 14, 9, '#ffffff', '#d8dcf0', 20);
      Q.forEach(([hs, hair, top, sc, kid], i) => folk(ctx, tick, { hairStyle: hs, hair, top, scarf: sc, capColor: '#e2483a', jacket: true, kid: !!kid, flip: true }, 62 + i * 12, i));
      Q.forEach((q, i) => { if ((Math.floor(tick / 30) + i * 3) % 7 === 0) { const x = 61 + i * 12; ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(x - 1, FL - 10, 2, 1); ctx.fillRect(x - 3, FL - 11, 2, 1); } });   // 입김
      near(ctx, tick, 90); vignette(ctx, 0.18);
    } };
  };

  // 7. 기억하는 얼굴 — 누가 무얼 좋아하는지
  S.served_555 = () => {
    const [bg, b] = layer(W, H);
    sky(b, 0, 56, ['#5aa0c8', '#7ab4d0', '#a0c8d4', '#c8d8cc', '#ecdcb0', '#fbd898']); puff(b, 98, 10, 1, '#fff8ec', '#e8dcd8'); puff(b, 6, 9, 1, '#fff8ec', '#e8dcd8');
    town(b, FL, 12, 26, '#a87a72', '#ffe8b0', 57); tree(b, 152, FL - 3, 16, 10, '#e08a3a', 4); street(b, FL - 3, '#d8b490', '#a8886e', '#8a7470');
    const truck = buildTruck(true), leaf = drift(8, ['#e8883e', '#d0603a', '#f0b048'], 0.12, -0.1, 13, true);
    const half = (ctx, x, y, col) => { ctx.drawImage(fish(16), x, y); rect(ctx, x + 5, y + 4, 5, 3, O); rect(ctx, x + 6, y + 4, 3, 3, col); put(ctx, x + 6, y + 4, mix(col, '#fff8e0', 0.4)); };
    return { draw(ctx, tick) {
      ctx.drawImage(bg, 0, 0); truckAt(ctx, truck, -6); inWindow(ctx, tick, HERO, -6, TY, 20); steam(ctx, tick, 34, TY + 12, 5);
      folk(ctx, tick, { hairStyle: 'short', hair: '#c8c4c0', top: '#6a7a5a', pants: '#4a4452', jacket: true, flip: true }, 86, 0);
      folk(ctx, tick, { hairStyle: 'cap', capColor: '#f2b83a', hair: '#3a2a22', top: '#5aa0d8', kid: true, flip: true }, 110, 2);
      folk(ctx, tick, { hairStyle: 'long', hair: '#3a2028', top: '#d86a8a', pants: '#4a3a5a', flip: true }, 131, 5);
      const n = Math.min(3, 1 + Math.floor(tick / 70));
      [[80, 20, 90, '#7a2e24'], [103, 27, 115, '#f8dc78'], [127, 18, 137, '#7a2e24']].slice(0, n).forEach(([x, y, tx, col], i) => { const bob = Math.floor((tick + i * 20) / 45) % 2; bubble(ctx, x, y + bob, 22, 15, tx); half(ctx, x + 3, y + 3 + bob, col); });
      leaf(ctx, tick); vignette(ctx, 0.07);
    } };
  };

  // 8. 봄날의 사진 — 벚꽃 아래 찰칵
  S.spring = () => {
    const [bg, b] = layer(W, H);
    sky(b, 0, 56, ['#8ac8e8', '#a4d4ea', '#c0e0ea', '#dce8e4', '#f6e6dc', '#fbdcd4']); puff(b, 62, 9, 1, '#ffffff', '#e4ecf4');
    for (let x = 0; x < W; x++) { const t = Math.round(48 + Math.sin(x / 22) * 4 + Math.sin(x / 9) * 1.5); rect(b, x, t, 1, FL - t, '#9ac88a'); put(b, x, t, '#c0e0a4'); if ((x * 7) % 11 < 4) put(b, x, t + 5, '#f0b8c8'); }
    street(b, FL - 3, '#e4ccb4', '#b8d090', null); for (let i = 0; i < 90; i++) put(b, (i * 37) % W, FL - 2 + (i * 11) % 28, i % 3 ? '#f8b8cc' : '#ffdce4');
    tree(b, 10, FL - 2, 26, 15, '#f6a8c0', 2); tree(b, 146, FL - 2, 24, 17, '#f8b4c8', 9);
    const truck = buildTruck(true), petal = drift(38, ['#ffc4d4', '#ffe0e8', '#f8a0bc'], 0.13, -0.14, 17, true);
    return { draw(ctx, tick) {
      ctx.drawImage(bg, 0, 0); truckAt(ctx, truck, 18); inWindow(ctx, tick, HERO, 18, TY, 14);
      const hop = (i) => ((Math.floor(tick / 12) + i * 3) % 12 < 2 ? 2 : 0);
      [[40, { hairStyle: 'cap', capColor: '#5a9ad8', hair: '#3a2a22', top: '#f2c040', kid: true }], [56, { hairStyle: 'pony', hair: '#5a3226', top: '#e86a8a', kid: true, band: '#fff0f4' }], [72, { hairStyle: 'bob', hair: '#2a1e2a', top: '#6ab88a', kid: true }]].forEach(([x, l], i) => {
        const y = FL + 3 - hop(i); groundShadow(ctx, x + 6, FL + 4, 5, 1); ctx.drawImage(P(l), x, y + 1 - 18);
        rect(ctx, x + 10, y - 8, 1, 3, '#f8cf98'); put(ctx, x + 9, y - 9, '#f8cf98'); put(ctx, x + 11, y - 9, '#f8cf98');   // 브이
      });
      // 사진 찍는 사람
      folk(ctx, tick, { hairStyle: 'long', hair: '#4a2e2a', top: '#8a7ac8', pants: '#4a3a5a', flip: true }, 114, 3, FL + 2);
      rect(ctx, 110, FL - 7, 7, 5, O); rect(ctx, 111, FL - 6, 5, 3, '#6a6478'); rect(ctx, 110, FL - 6, 2, 3, '#a8d8f0');
      const f = tick % 170; if (f > 100 && f < 108) { ctx.fillStyle = `rgba(255,255,255,${0.75 - (f - 100) * 0.09})`; ctx.fillRect(0, 0, W, H); } if (f > 98 && f < 112) { rect(ctx, 104, FL - 5, 5, 1, '#ffffff'); rect(ctx, 106, FL - 7, 1, 5, '#ffffff'); }
      petal(ctx, tick, 90); vignette(ctx, 0.06);
    } };
  };

  // 9. 얼음 가는 소리 — 한여름 빙수 기계
  S.summer = () => {
    const [bg, b] = layer(W, H);
    sky(b, 0, 56, ['#3a8ad0', '#4a9edc', '#66b4e4', '#8accec', '#b4e0f0', '#d8f0f0']); puff(b, 100, 20, 1.2, '#ffffff', '#cfe4f4'); puff(b, 116, 14, 1.4, '#ffffff', '#cfe4f4'); puff(b, 132, 22, 1.1, '#ffffff', '#cfe4f4'); sun(b, 88, 9, 5, '#fff8d0', '#ffec9a', 30);
    for (let x = 0; x < W; x++) { const t = Math.round(44 + Math.sin(x / 17 + 1) * 5 + Math.sin(x / 7) * 1.5); rect(b, x, t, 1, FL - t, '#4a9a5e'); put(b, x, t, '#7ac07a'); if ((x * 5) % 13 < 5) put(b, x, t + 4, '#3a7e52'); }
    street(b, FL - 3, '#ecd8a8', '#d0b888', null);
    // 해바라기
    [[144, 34], [152, 28], [137, 42]].forEach(([x, y]) => { rect(b, x, y, 1, FL - y, '#3a7a42'); rect(b, x - 3, y + 11, 3, 2, '#4a9a4e'); rect(b, x + 1, y + 15, 3, 2, '#4a9a4e'); oval(b, x + 0.5, y, 5, 5, '#f8c030'); oval(b, x + 0.5, y, 2.4, 2.4, '#7a4a2a'); });
    const truck = buildTruck(true);
    const machine = (() => { const [c, g] = layer(26, 34); box(g, 3, 28, 20, 4, 1, '#c83a3a'); box(g, 3, 3, 5, 26, 1, '#d84848'); box(g, 3, 2, 20, 5, 1, '#e85a4e'); rect(g, 15, 6, 2, 4, '#9aa0aa'); box(g, 11, 9, 10, 8, 1, '#c8ecff'); rect(g, 13, 10, 2, 3, '#ffffff'); rect(g, 10, 18, 12, 2, '#8a90a0'); return c; })();
    const bowl = (ctx, x, y, syr) => { oval(ctx, x + 7, y + 3, 6, 5, '#f4fbff'); rect(ctx, x + 3, y - 1, 8, 2, syr); rect(ctx, x + 2, y + 1, 3, 2, syr); rect(ctx, x + 9, y + 1, 2, 3, syr); rect(ctx, x, y + 5, 14, 1, O); rect(ctx, x + 1, y + 6, 12, 3, '#7ac8d8'); rect(ctx, x + 3, y + 9, 8, 1, '#4a98ac'); put(ctx, x + 6, y - 3, '#e2384a'); put(ctx, x + 7, y - 3, '#e2384a'); put(ctx, x + 6, y - 2, '#e2384a'); };
    return { draw(ctx, tick) {
      ctx.drawImage(bg, 0, 0); truckAt(ctx, truck, -34);
      // 앞에 내놓은 탁자
      folk(ctx, tick, { ...HERO, apronColor: '#d8f0f0' }, 53, 0, FL); ctx.save(); ctx.translate(13, 0);
      groundShadow(ctx, 73, FL + 4, 24, 1.6); box(ctx, 52, 51, 42, 4, 1, '#c89058'); rect(ctx, 55, 56, 3, 11, '#7a4e30'); rect(ctx, 88, 56, 3, 11, '#7a4e30');
      const sh = Math.floor(tick / 4) % 2; ctx.drawImage(machine, 55 + (sh && tick % 90 < 60 ? 1 : 0), 18);
      const a = tick % 90 < 60 ? tick / 6 : 0, hx = 80 + Math.cos(a) * 4, hy = 23 + Math.sin(a) * 4; rect(ctx, 78, 22, 3, 2, '#8a90a0'); rect(ctx, Math.round(hx) - 1, Math.round(hy) - 1, 3, 3, '#f2c040');
      bowl(ctx, 64, 41, '#5ac878'); bowl(ctx, 80, 41, '#f06a80');
      for (let i = 0; i < 9; i++) { const t = (tick * 0.22 + i * 1.3) % 9; put(ctx, 67 + (i * 5) % 8, Math.round(37 + t * 0.45), '#ffffff'); } ctx.restore();
      // 몰려오는 아이들
      [[109, { hairStyle: 'cap', capColor: '#e2483a', hair: '#3a2a22', top: '#ffffff' }], [122, { hairStyle: 'pony', hair: '#5a3226', top: '#f2a03a', band: '#5a9ad8' }], [136, { hairStyle: 'bob', hair: '#2a1e2a', top: '#6ac0b8' }]].forEach(([x, l], i) => {
        const st = Math.floor((tick + i * 7) / 9) % 2, run = Math.max(0, 40 - tick * 0.5 + i * 9), img = P({ ...l, kid: true, flip: true, walk: run > 0 && st === 1 });
        const X = Math.round(x + run), jump = run <= 0 && (Math.floor(tick / 12) + i * 2) % 7 === 0 ? 2 : 0; groundShadow(ctx, X + 6, FL + 3, 5, 1); ctx.drawImage(img, X, FL + 3 - 18 - jump);
      });
      floatHeart(ctx, tick, 116, 42, 20); floatHeart(ctx, tick, 129, 43, 75); vignette(ctx, 0.06);
    } };
  };

  // 10. 새 트럭 냄새 — 새 운전석에 옮겨 단 붕어빵 방향제
  S.tier2 = () => {
    const [bg, b] = layer(W, H), HZ = 38;
    sky(b, 0, HZ, DUSK); sun(b, 52, 36, 8, '#fff2c8', '#ffd890', HZ); streak(b, 14, 18, 34, '#f6a6a0', '#d87a8a'); streak(b, 58, 24, 24, '#f6a6a0', '#d87a8a'); town(b, HZ + 1, 3, 11, '#6a3466', '#ffd890', 71);
    for (let y = HZ; y < 60; y++) { const t = (y - HZ) / 22, c = 62, hw = 4 + t * 62; rect(b, 0, y, W, 1, y % 3 ? '#7a4a72' : '#84527a'); rect(b, Math.round(c - hw), y, Math.round(hw * 2), 1, '#54405e'); rect(b, Math.round(c - hw), y, 1 + Math.round(t * 2), 1, '#f0d8b0'); rect(b, Math.round(c + hw), y, 1 + Math.round(t * 2), 1, '#f0d8b0'); }
    // 창틀 · 햇빛 가리개 · 기둥
    rect(b, 0, 0, W, 6, '#4a3c50'); rect(b, 0, 6, W, 1, O); box(b, 14, 1, 48, 7, 2, '#c8b08c'); box(b, 104, 1, 48, 7, 2, '#c8b08c');
    for (let y = 0; y < 60; y++) { const w = Math.round(9 - y * 0.08); rect(b, 0, y, w, 1, '#4a3c50'); put(b, w, y, O); rect(b, W - w, y, w, 1, '#3e3246'); put(b, W - w - 1, y, O); }
    // 계기판
    const dash = ramp('#8a5a6a'); for (let x = 0; x < W; x++) { const t = Math.round(50 - Math.sin(x / W * Math.PI) * 3); rect(b, x, t, 1, H - t, dash.b); put(b, x, t, O); put(b, x, t + 1, dash.l); rect(b, x, t + 9, 1, H, dash.s); }
    box(b, 34, 48, 34, 12, 4, '#3a2c3e'); [[43, 54], [59, 54]].forEach(([x, y]) => { oval(b, x, y, 4.5, 4.5, '#f6ecd6', { flat: true }); rect(b, x, y - 3, 1, 3, '#e2483a'); });
    box(b, 90, 52, 30, 11, 1, '#4a3a4e'); rect(b, 92, 54, 17, 6, '#ffb860'); rect(b, 94, 56, 13, 1, '#a85a2a'); rect(b, 112, 54, 5, 2, '#e8c878'); rect(b, 112, 58, 5, 2, '#c8604a'); box(b, 128, 53, 24, 8, 1, '#6a4454');
    // 새 차 비닐 · 리본
    const wheel = (() => { const [c, g] = layer(64, 64), ring = (x, y) => { const d = Math.hypot(x + 0.5 - 32, y + 0.5 - 32); return (d <= 30 && d >= 25) || (d < 26 && Math.abs(y - 34) < 2.6) || (Math.abs(x + 0.5 - 32) < 2.6 && y > 32 && d < 26) || d < 8; }; paint(g, 64, 64, ring, ramp('#5a3a3e')); g.drawImage(fish(11), 27, 29); return c; })();
    return { draw(ctx, tick) {
      ctx.drawImage(bg, 0, 0);
      for (let i = 0; i < 4; i++) { const t = ((i / 4 + tick * 0.004) % 1), y = HZ + 1 + t * t * 14; rect(ctx, 62 - Math.round(t * 1.5), Math.round(y), 1 + Math.round(t * 3), 1 + Math.round(t * 2), '#ffe6b0'); }
      ctx.drawImage(wheel, 19, 43);
      // 거울 + 방향제
      rect(ctx, 81, 4, 2, 6, O); box(ctx, 66, 8, 32, 9, 3, '#5a4a62'); rect(ctx, 68, 10, 28, 5, '#e8a088'); rect(ctx, 68, 10, 14, 2, '#ffd0a0'); rect(ctx, 88, 12, 6, 3, '#a8627a');
      const an = Math.sin(tick / 26) * 0.16, L = 13, x0 = 82, y0 = 18; for (let i = 0; i <= L; i++) put(ctx, Math.round(x0 + Math.sin(an) * i), y0 + i, '#e2483a');
      const ex = Math.round(x0 + Math.sin(an) * L * 1.2), ey = y0 + L; ctx.drawImage(fish(30), ex - 15, ey - 1); rect(ctx, ex - 1, ey - 2, 3, 2, '#e2483a');
      for (let i = 0; i < 6; i++) { const t = (tick * 0.05 + i * 3) % 16; ctx.fillStyle = `rgba(255,236,190,${0.8 - t * 0.045})`; ctx.fillRect(Math.round(ex + 18 + t + Math.sin(i + tick / 20) * 1.5), Math.round(ey + 6 - t * 0.7 + (i % 3) * 3), 1, 1); }
      spark(ctx, tick, 118, 51, 0); spark(ctx, tick, 28, 50, 30); spark(ctx, tick, ex - 10, ey + 3, 44); vignette(ctx, 0.2);
    } };
  };

  // 11. 소문 — 반짝이는 밤거리, 줄 선 사람들의 이야기
  S.rep100 = () => {
    const [bg, b] = layer(W, H);
    sky(b, 0, 56, ['#1e1846', '#2c1f5a', '#44286e', '#66327c', '#8e4084', '#b85486']); stars(b, 24, 24, 5); town(b, FL, 20, 44, '#2c2050', '#ffcf78', 83);
    [[6, 30, 4, 15, '#ff6a9a'], [38, 26, 9, 5, '#6ae0e8'], [61, 34, 4, 12, '#ffd060'], [148, 20, 5, 16, '#8af0a0']].forEach(([x, y, w, h, c]) => { rect(b, x - 1, y - 1, w + 2, h + 2, mix(c, '#2a1440', 0.7)); rect(b, x, y, w, h, mix(c, '#2a1440', 0.35)); for (let i = 1; i < Math.max(w, h) - 1; i += 2) put(b, w > h ? x + i : x + Math.floor(w / 2), w > h ? y + 2 : y + i, c); });
    street(b, FL - 3, '#7a5a86', '#4a3866', '#3e3058');
    const truck = buildTruck(true);
    const Q = [[1, 'cap', '#3a2a22', '#4a8a6a', false], [14, 'long', '#2a1e2a', '#d85a7a', true], [27, 'short', '#4a3228', '#5a7ac8', false], [40, 'bun', '#8a4a2e', '#e8a03a', true], [52, 'bob', '#3a2028', '#8a6ad0', false], [66, 'short', '#6a6a72', '#c8604a', false]];
    const icon = [(c, x, y) => c.drawImage(fish(19), x + 3, y + 2), (c, x, y) => { c.drawImage(truck, 0, 0, 86, 52, x + 2, y + 1, 21, 12); }, (c, x, y) => { heart(c, x + 4, y + 4); heart(c, x + 13, y + 3); heart(c, x + 9, y + 8); }];
    return { draw(ctx, tick) {
      ctx.drawImage(bg, 0, 0); glow(ctx, 134, 42, 28, '255,190,100', 0.08); truckAt(ctx, truck, 80); inWindow(ctx, tick, { ...HERO, flip: true }, 80, TY, 12); steam(ctx, tick, 132, TY + 12, 6);
      Q.forEach(([x, hs, hair, top, flip], i) => folk(ctx, tick, { hairStyle: hs, hair, top, pants: i % 2 ? '#4a3a5a' : '#3a3650', capColor: '#e2b83a', flip, jacket: i % 3 === 0 }, x, i));
      [[3, 20, 9, 0], [28, 10, 36, 1], [54, 21, 60, 2]].forEach(([x, y, tx, k]) => { const t = tick - k * 45; if (t < 0) return; const bob = Math.floor((tick + k * 25) / 40) % 2; bubble(ctx, x, y + bob, 25, 14, tx); icon[k](ctx, x, y + bob); });
      vignette(ctx, 0.2);
    } };
  };

  // 12. 천 번째 손님 — 첫날과 같은 노을, 같은 손님
  const DIG = { 1: ['.#.', '##.', '.#.', '.#.', '###'], 0: ['###', '#.#', '#.#', '#.#', '###'] };
  S.served_1000 = () => {
    const [bg, b] = layer(W, H);
    sky(b, 0, 60, DUSK); streak(b, 96, 22, 34, '#f6a6a0', '#d87a8a'); sun(b, 136, 46, 9, '#fff2c8', '#ffd890', 58); town(b, FL, 9, 22, '#6a3466', '#ffd890', 11); street(b, FL - 3, '#a87a80', '#6a4a68', '#5a4060'); lampPost(b, 154, 6, true);
    bunting(b, 70, 14, 148, 8, 8, ['#e2483a', '#f2c860', '#5aa0d8', '#f6ecd6']);
    box(b, 95, 4, 36, 16, 2, '#f6ecd6', { flat: true }); [...'1000'].forEach((d, i) => DIG[d].forEach((row, y) => { for (let x = 0; x < 3; x++) if (row[x] === '#') rect(b, 98 + i * 8 + x * 2, 7 + y * 2, 2, 2, i % 2 ? '#e07a34' : '#d0483a'); }));
    const truck = buildTruck(true), conf = drift(40, ['#ff7a8a', '#ffd860', '#7ad8e0', '#a0e08a', '#fff4d8'], 0.2, -0.04, 21, true);
    return { draw(ctx, tick) {
      ctx.drawImage(bg, 0, 0); truckAt(ctx, truck, -2); steam(ctx, tick, 40, TY + 12, 5);
      folk(ctx, tick, HERO, 88, 0); folk(ctx, tick, { ...FIRST, scarf: '#f2c860', flip: true }, 109, 1); const up = Math.floor(tick / 45) % 2;
      bag(ctx, 101, FL - 9 - up); ctx.drawImage(fish(13), 97, FL - 24 - up);   // 하나 더!
      spark(ctx, tick, 96, FL - 24, 0); spark(ctx, tick, 111, FL - 20, 25);
      [[127, { hairStyle: 'cap', capColor: '#5a9ad8', hair: '#3a2a22', top: '#e2b83a', kid: true }], [141, { hairStyle: 'bun', hair: '#d8d0c8', top: '#9a6ad0' }]].forEach(([x, l], i) => { const j = (Math.floor(tick / 10) + i * 3) % 8 === 0 ? 2 : 0; groundShadow(ctx, x + 6, FL + 1, 5, 1); const im = P({ ...l, flip: true }); ctx.drawImage(im, x, FL + 1 - im.height - j); });
      floatHeart(ctx, tick, 113, FL - 22, 40); conf(ctx, tick, 74); vignette(ctx, 0.18);
    } };
  };

  // 13. 한 바퀴 — 창밖은 다시 가을, 두툼해진 수첩
  S.year2 = () => {
    const [bg, b] = layer(W, H);
    planks(b, 0, 50, '#5e4450', 12);
    // 큰 창
    box(b, 42, 3, 78, 42, 1, '#8a5a3a'); for (let y = 6; y < 43; y++) for (let x = 45; x < 117; x++) { const t = (y - 6) / 37 * 7, i = Math.floor(t); put(b, x, y, DUSK[Math.min(7, i + (t - i > 0.4 + ((x + y * 2) % 4) / 8 ? 1 : 0))]); }
    b.save(); b.beginPath(); b.rect(45, 6, 72, 37); b.clip(); sun(b, 66, 32, 7, '#fff2c8', '#ffd890', 42); for (let x = 45; x < 117; x++) { const t = Math.round(37 + Math.sin(x / 9) * 2); rect(b, x, t, 1, 8, '#8a4458'); } tree(b, 102, 44, 16, 13, '#e8803a', 6); tree(b, 50, 44, 9, 7, '#d0583a', 8); b.restore();
    rect(b, 80, 6, 2, 37, '#8a5a3a'); rect(b, 45, 23, 72, 2, '#8a5a3a'); rect(b, 40, 45, 82, 3, '#a8703e'); rect(b, 40, 48, 82, 1, O);
    // 벽 사진들 (지나온 계절)
    [[8, 8, '#d8e4f4', '#8a9ac8'], [23, 14, '#ffd0dc', '#9ac88a'], [9, 27, '#8accec', '#ecd8a8']].forEach(([x, y, c1, c2]) => { rect(b, x - 1, y - 1, 14, 15, O); rect(b, x, y, 12, 13, '#fff8e8'); rect(b, x + 1, y + 1, 10, 6, c1); rect(b, x + 1, y + 6, 10, 3, c2); rect(b, x + 3, y + 4, 5, 3, '#f4e4bc'); rect(b, x + 3, y + 4, 5, 1, '#e05a46'); rect(b, x + 5, y - 1, 2, 2, '#e2483a'); });
    rect(b, 130, 8, 22, 24, O); rect(b, 131, 9, 20, 22, '#f6ecd6'); rect(b, 131, 9, 20, 5, '#c8583e'); for (let i = 0; i < 20; i++) { put(b, 133 + (i % 5) * 4, 17 + Math.floor(i / 5) * 3, '#a8907a'); } rect(b, 144, 25, 3, 3, '#e2483a');
    planks(b, 50, H, '#a86e44', 14); rect(b, 0, 50, W, 1, '#d8a26a'); rect(b, 0, 49, W, 1, O);
    const book = (() => { const [c, g] = layer(62, 30);   // 두툼한 수첩 (옆에서 비스듬히)
      box(g, 2, 21, 57, 6, 2, '#8a3a2e'); for (let y = 10; y < 21; y++) { rect(g, 4 + (y % 2), y, 53, 1, y % 2 ? '#f6e8c8' : '#d8c094'); } rect(g, 3, 9, 1, 12, O); rect(g, 57, 10, 1, 11, O);
      box(g, 1, 3, 58, 7, 2, '#b8483a'); rect(g, 12, 5, 22, 1, '#f0c878'); rect(g, 12, 7, 14, 1, '#f0c878'); rect(g, 50, 3, 3, 26, '#e8b84a'); rect(g, 50, 3, 1, 26, '#f8dc88');
      [[56, 12, '#5aa0d8'], [56, 15, '#f2c860'], [56, 18, '#7ab86a']].forEach(([x, y, k]) => rect(g, x, y, 5, 2, k)); g.drawImage(fish(13), 36, 0); return c; })();
    const leaf = drift(7, ['#e8883e', '#d0503a', '#f0b048'], 0.09, -0.12, 31, true);
    return { draw(ctx, tick) {
      ctx.drawImage(bg, 0, 0); ctx.save(); ctx.beginPath(); ctx.rect(45, 6, 72, 37); ctx.clip(); leaf(ctx, tick, 46); ctx.restore(); rect(ctx, 80, 6, 2, 37, '#8a5a3a');
      ctx.fillStyle = 'rgba(255,180,100,.13)'; for (let y = 50; y < 76; y++) ctx.fillRect(38 - (y - 50), y, 74, 1);
      groundShadow(ctx, 80, 65, 33, 2); ctx.drawImage(book, 49, 36);
      // 찻잔 · 낙엽 · 자는 고양이
      groundShadow(ctx, 26, 64, 9, 1.4); box(ctx, 18, 54, 14, 10, 2, '#f0e4d0'); rect(ctx, 32, 57, 3, 4, '#c8b89a'); rect(ctx, 20, 55, 10, 1, '#8a4a2a'); rect(ctx, 21, 59, 6, 2, '#e07a4a'); steam(ctx, tick, 21, 52, 5);
      [[42, 63, '#e8883e'], [113, 58, '#d0503a'], [116, 60, '#f0b048']].forEach(([x, y, c]) => { rect(ctx, x, y, 4, 2, c); rect(ctx, x + 1, y - 1, 2, 4, c); put(ctx, x + 4, y + 2, '#7a3a24'); });
      const cat = CatPixel.get('calico', 16); if (cat) { groundShadow(ctx, 122 + cat.width / 2, 65, cat.width / 2, 1.6); ctx.drawImage(cat, 122, 66 - cat.height); drawZz(ctx, 122 + cat.width - 4, 46, Math.floor(tick / 30) % 3 + 1); }
      vignette(ctx, 0.2);
    } };
  };

  // 14. 꿈의 트럭 — 수첩 속 그림과 진짜 트럭
  S.tier4 = () => {
    const [bg, b] = layer(W, H);
    for (let y = 0; y < FL - 3; y++) for (let x = 0; x < W; x++) put(b, x, y, x % 5 === 0 ? '#2e2648' : x % 5 === 1 ? '#443a62' : '#3a3156');
    rect(b, 0, 0, W, 3, '#221c38'); [[52, 20], [106, 28]].forEach(([x, w]) => { rect(b, x + 5, 3, 1, 3, '#221c38'); rect(b, x + w - 5, 3, 1, 3, '#221c38'); rect(b, x, 6, w, 2, '#6a6284'); rect(b, x + 1, 8, w - 2, 1, '#fff4c8'); });
    bunting(b, 0, 11, 159, 11, 4, ['#e2483a', '#f2c860', '#5aa0d8', '#f6ecd6']);
    for (let y = FL - 3; y < H; y++) for (let x = 0; x < W; x++) put(b, x, y, y === FL - 3 ? '#221c38' : (x * 7 + y * 13) % 43 === 0 ? '#5e5678' : '#4e4668');
    // 4단계 트럭: 게임 속 진짜 트럭 그림
    const big = Art.layer(260, 270), sign = document.createElement('canvas'); sign.width = 64; sign.height = 24; const sg = sign.getContext('2d'); sg.fillStyle = '#2a1430'; sg.fillRect(0, 0, 64, 24); sg.drawImage(fish(36), 14, 1);
    Art.drawTruck(big.getContext('2d'), 14, 200, Art.PALETTES.day, { body: '#f4ebd0', stripe: '#d0483a', sign, tier: 4 });
    const crop = (() => { const d = big.getContext('2d').getImageData(0, 0, 260, 270).data; let x0 = 260, x1 = 0, y0 = 270, y1 = 0; for (let y = 0; y < 270; y++) for (let x = 0; x < 260; x++) if (d[(y * 260 + x) * 4 + 3] > 200) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, y0, x1 - x0 + 1, y1 - y0 + 1]; })();
    const mine = shrink(big, crop, 86 / crop[2]);
    // 수첩 (펼친 장 + 색연필로 그린 같은 트럭)
    const book = (() => { const [c, g] = layer(58, 46); box(g, 1, 3, 55, 41, 2, '#8a3a2e'); rect(g, 4, 5, 49, 37, '#f8ecd2'); for (let y = 10; y < 42; y += 5) rect(g, 4, y, 49, 1, '#e8d4ac'); rect(g, 4, 5, 2, 37, '#e2c9a0');
      const k = 42 / crop[2], hh = Math.round(crop[3] * k), [s, t] = layer(42, hh); t.imageSmoothingEnabled = false; t.drawImage(big, crop[0], crop[1], crop[2], crop[3], 0, 0, 42, hh); const im = t.getImageData(0, 0, 42, hh), d = im.data;
      const lum = (i) => (i < 0 || i >= d.length || d[i + 3] < 200 ? 999 : d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11), out = [];
      for (let y = 0; y < hh; y++) for (let x = 0; x < 42; x++) { const i = (y * 42 + x) * 4; if (lum(i) === 999) continue; const edge = x === 0 || x === 41 || y === 0 || y === hh - 1 || lum(i - 4) === 999 || lum(i + 4) === 999 || lum(i - 168) === 999 || lum(i + 168) === 999, dark = lum(i) < 80; out.push([x, y, edge || dark ? '#4a5aa0' : d[i] > d[i + 2] + 60 && lum(i) < 170 ? '#e08a7a' : (x + y) % 3 === 0 ? '#e8dcc0' : null]); }
      out.forEach(([x, y, col]) => { if (col) put(g, 7 + x, 38 - hh + y, col); }); rect(g, 10, 40, 30, 1, '#4a5aa0'); return c; })();
    return { draw(ctx, tick) {
      ctx.drawImage(bg, 0, 0); glow(ctx, 112, 34, 40, '255,220,140', 0.06);
      const x = W - 2 - mine.width; groundShadow(ctx, x + mine.width / 2, FL + 1, mine.width / 2, 2); ctx.drawImage(mine, x, FL + 2 - mine.height);
      // 리본 대신 반짝임
      [[x + 12, 26], [x + 48, 18], [x + 80, 40], [x + 30, 50]].forEach(([sx, sy], i) => spark(ctx, tick, sx, sy, i * 16));
      const bob = Math.floor(tick / 60) % 2; ctx.drawImage(book, 2, 19 + bob); folk(ctx, tick, HERO, 57, 0, FL + 2); rect(ctx, 68, FL - 7, 2, 2, '#f8d860'); rect(ctx, 70, FL - 6, 3, 1, '#f8d860'); put(ctx, 72, FL - 5, '#f8d860'); spark(ctx, tick, 70, FL - 9, 8);   // 새 트럭 열쇠
      vignette(ctx, 0.2);
    } };
  };

  // 15. 만 번째 붕어빵 — 할머니 몫으로 올려놓은 하나
  S.served_9999 = () => {
    const [bg, b] = layer(W, H);
    sky(b, 0, 48, ['#1e1a4a', '#2e225c', '#4a2c6e', '#74387e', '#a84c82', '#dc6c78', '#f69a68', '#ffcc80']); stars(b, 40, 24, 12); streak(b, 96, 27, 30, '#f0a09a', '#c86a86'); streak(b, 22, 33, 26, '#f0a09a', '#c86a86'); town(b, 50, 4, 13, '#4a2858', '#ffd890', 91);
    // 창틀 · 차양 · 창턱
    for (let x = 0; x < W; x++) { const c = Math.floor(x / 10) % 2; rect(b, x, 0, 1, 7, c ? '#efe2c2' : '#d0503e'); const k = x % 10; if (k > 0 && k < 9) rect(b, x, 7, 1, k > 1 && k < 8 ? 2 : 1, c ? '#c8b894' : '#a84030'); }
    rect(b, 0, 0, 8, 52, '#7a4a34'); rect(b, 8, 9, 1, 42, O); rect(b, W - 8, 0, 8, 52, '#6a3e2e'); rect(b, W - 9, 9, 1, 42, O);
    planks(b, 50, H, '#a86e44', 16); rect(b, 0, 49, W, 1, O); rect(b, 0, 50, W, 2, '#e0ae74');
    // 할머니 사진 액자
    const fr = (() => { const [c, g] = layer(26, 32); box(g, 1, 1, 23, 29, 1, '#8a5a34'); rect(g, 4, 4, 18, 24, O); rect(g, 5, 5, 16, 22, '#f0d8b0'); rect(g, 5, 18, 16, 9, '#e0b88a'); g.save(); g.beginPath(); g.rect(5, 5, 16, 22); g.clip(); const im = P(GRANNY); g.drawImage(im, 7, 10); g.restore(); return c; })();
    const twk = [[30, 14], [58, 12], [74, 19], [120, 13], [138, 20], [100, 16]];
    return { draw(ctx, tick) {
      ctx.drawImage(bg, 0, 0); twk.forEach(([x, y], i) => spark(ctx, tick, x, y, i * 13));
      const f = tick % 420; if (f < 26) { for (let i = 0; i < 7; i++) put(ctx, Math.round(40 + f * 2 - i * 2), Math.round(12 + f * 0.6 - i * 0.6), i < 2 ? '#fffbea' : '#d8c8f0'); }   // 별똥별
      glow(ctx, 82, 48, 34, '255,206,130', 0.07);
      groundShadow(ctx, 26, 62, 13, 1.6); ctx.drawImage(fr, 13, 31);
      // 접시 위 붕어빵 (사용자가 그린 그림 크게)
      groundShadow(ctx, 84, 65, 34, 2.2); oval(ctx, 84, 61, 33, 5, '#f6f0e4'); oval(ctx, 84, 60, 26, 3, '#dcd4c8', { flat: true, outline: '#c8beb0' }); ctx.drawImage(fish(52), 58, 30);
      steam(ctx, tick, 76, 30, 9, '#fff4e8', '#f0c8b8', 18);
      // 김이 하트로
      const t = tick % 200; if (t > 60 && t < 170) { ctx.save(); ctx.globalAlpha = Math.min(1, (170 - t) / 40); heart(ctx, 84 + Math.round(Math.sin(t / 14) * 2), Math.round(22 - (t - 60) / 12), '#ffb0b8'); ctx.restore(); }
      // 작은 등불
      groundShadow(ctx, 138, 63, 8, 1.4); const fl = Math.floor(tick / 9) % 3; glow(ctx, 138, 51, 15 + fl, '255,200,110', 0.09); box(ctx, 131, 44, 13, 17, 2, '#5a4a52'); rect(ctx, 133, 47, 9, 11, '#ffc868'); rect(ctx, 136, 50 - (fl === 1 ? 1 : 0), 3, 6, '#fff4c8'); rect(ctx, 134, 42, 7, 2, '#3a2a32'); rect(ctx, 135, 39, 5, 1, '#3a2a32'); put(ctx, 134, 40, '#3a2a32'); put(ctx, 140, 40, '#3a2a32'); put(ctx, 134, 41, '#3a2a32'); put(ctx, 140, 41, '#3a2a32');
      vignette(ctx, 0.2);
    } };
  };

  const out = {};
  Object.keys(S).forEach((k) => { out['m:' + k] = S[k]; });
  return out;
})();
