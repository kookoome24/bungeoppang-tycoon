/* =========================================================
   js/cat_pixel.js — 사용자가 그린 고양이를 게임 도트 크기로 옮기기
   ---------------------------------------------------------
   원본(img/cats/*.png)은 그림이 촘촘해서 게임 속 굵은 도트와 어울리지 않음
   → 칸마다 가장 많이 쓰인 색 하나만 골라 굵은 도트로 다시 찍고,
     게임 그림처럼 바깥에 1칸 짙은 테두리를 두름 (빛은 왼쪽 위)
   CatPixel.get('cheese' | 'tuxedo' | 'calico', 몸 높이칸) → 캔버스 (테두리 포함 +2칸)
   ========================================================= */
const CatPixel = (() => {
  const INK = { cheese: '#5a2c18', tuxedo: '#1a1420', calico: '#3a2418' };
  const imgs = {}, pal = {}, cache = {};
  ['cheese', 'tuxedo', 'calico'].forEach((k) => { const im = new Image(); im.src = `img/cats/cat_${k}.png`; imgs[k] = im; });

  const lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  const dist = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

  function source(key) {
    const im = imgs[key]; if (!im || !im.complete || !im.naturalWidth) return null;
    if (pal[key]) return pal[key];
    const w = im.naturalWidth, h = im.naturalHeight;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, w, h).data;
    // 고양이 색을 8가지로 묶기 (비슷한 색끼리)
    const px = [];
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) px.push([d[i], d[i + 1], d[i + 2]]);
    const K = 7, cent = [];
    const sorted = px.slice().sort((a, b) => lum(a) - lum(b));
    for (let k = 0; k < K; k++) cent.push(sorted[Math.floor((k + 0.5) / K * sorted.length)].slice());
    for (let it = 0; it < 10; it++) {
      const sum = cent.map(() => [0, 0, 0, 0]);
      px.forEach((p) => { let bi = 0, bd = 1e9; cent.forEach((c2, j) => { const dd = dist(p, c2); if (dd < bd) { bd = dd; bi = j; } }); const s = sum[bi]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; });
      sum.forEach((s, j) => { if (s[3]) cent[j] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
    }
    const idx = new Int8Array(w * h).fill(-1);
    for (let i = 0, p = 0; i < d.length; i += 4, p++) {
      if (d[i + 3] <= 128) continue;
      const q = [d[i], d[i + 1], d[i + 2]]; let bi = 0, bd = 1e9;
      cent.forEach((c2, j) => { const dd = dist(q, c2); if (dd < bd) { bd = dd; bi = j; } });
      idx[p] = bi;
    }
    return (pal[key] = { w, h, idx, cent: cent.map((c2) => c2.map(Math.round)) });
  }

  function get(key, bodyH) {
    const id = key + ':' + bodyH;
    if (cache[id]) return cache[id];
    const s = source(key); if (!s) return null;
    const bw = Math.max(1, Math.round(s.w * bodyH / s.h)), sx = s.w / bw, sy = s.h / bodyH;
    const dark = s.cent.map((c) => lum(c) < 60);
    const cells = new Int8Array(bw * bodyH).fill(-1);
    for (let cy = 0; cy < bodyH; cy++) for (let cx = 0; cx < bw; cx++) {
      const x0 = Math.floor(cx * sx), x1 = Math.max(x0 + 1, Math.floor((cx + 1) * sx));
      const y0 = Math.floor(cy * sy), y1 = Math.max(y0 + 1, Math.floor((cy + 1) * sy));
      const cnt = new Array(s.cent.length).fill(0); let tot = 0, on = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { tot++; const v = s.idx[y * s.w + x]; if (v >= 0) { on++; cnt[v]++; } }
      if (on < tot * 0.45) continue;
      let best = 0; cnt.forEach((n, j) => { if (n > cnt[best]) best = j; });
      // 눈·줄무늬 같은 작은 짙은 부분은 사라지지 않게 먼저 살림
      let dk = -1, dn = 0; cnt.forEach((n, j) => { if (dark[j] && n > dn) { dn = n; dk = j; } });
      if (dk >= 0 && !dark[best] && dn >= on * 0.3) best = dk;
      cells[cy * bw + cx] = best;
    }
    // 홀로 튄 점 정리: 사방이 다른 색인 칸은 주변에 가장 많은 색으로 (짙은 눈·코는 그대로 둠)
    for (let pass = 0; pass < (bodyH < 24 ? 2 : 1); pass++) {
      const src = cells.slice();
      for (let y = 0; y < bodyH; y++) for (let x = 0; x < bw; x++) {
        const v = src[y * bw + x]; if (v < 0 || dark[v]) continue;
        const nb = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].map(([xx, yy]) => (xx < 0 || yy < 0 || xx >= bw || yy >= bodyH ? -1 : src[yy * bw + xx])).filter((n) => n >= 0);
        if (nb.length < 3 || nb.includes(v)) continue;
        const tally = {}; nb.forEach((n) => { tally[n] = (tally[n] || 0) + 1; });
        const top = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0];
        if (tally[top] >= 2) cells[y * bw + x] = +top;
      }
    }
    const W = bw + 2, H = bodyH + 2;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const at = (x, y) => (x < 0 || y < 0 || x >= bw || y >= bodyH ? -1 : cells[y * bw + x]);
    const hex = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
    for (let y = -1; y <= bodyH; y++) for (let x = -1; x <= bw; x++) {
      const v = at(x, y);
      if (v < 0) {
        if (at(x - 1, y) >= 0 || at(x + 1, y) >= 0 || at(x, y - 1) >= 0 || at(x, y + 1) >= 0) { g.fillStyle = INK[key]; g.fillRect(x + 1, y + 1, 1, 1); }
        continue;
      }
      let c = s.cent[v];
      // 왼쪽 위 가장자리는 살짝 밝게, 오른쪽 아래 가장자리는 살짝 어둡게 (게임 그림과 같은 빛 방향)
      if (!dark[v]) {
        if (at(x - 1, y) < 0 || at(x, y - 1) < 0) c = c.map((ch) => Math.min(255, ch + (255 - ch) * 0.18));
        else if (at(x + 1, y) < 0 || at(x, y + 1) < 0) c = c.map((ch) => ch * 0.82);
      }
      g.fillStyle = hex(c); g.fillRect(x + 1, y + 1, 1, 1);
    }
    return (cache[id] = cv);
  }

  const ready = (key) => Boolean(source(key));
  return { get, ready, INK };
})();
