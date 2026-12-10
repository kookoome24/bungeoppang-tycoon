/* =========================================================
   js/pixel_kit.js — 게임 전체 공통 도트 규칙 (스타일 가이드 v1)
   ---------------------------------------------------------
   모든 그림이 같은 규칙으로 그려지도록 모아 둔 도구 상자입니다.
   [규칙 1] 외곽선은 한 가지 색(짙은 갈색 O), 굵기 1칸. 새까만색 금지
   [규칙 2] 빛은 항상 왼쪽 위에서 → 오른쪽 아래가 그늘
   [규칙 3] 명암은 5단(진그늘 d · 그늘 s · 기본 b · 밝음 l · 반짝 h)
            그늘은 보랏빛(노을 밤), 밝은 쪽은 따뜻한 노랑으로 살짝 색이 돈다
   [규칙 4] 안쪽 선(주름·무늬·경계)은 외곽선보다 연한 그 물건의 진그늘색
   [규칙 5] 둥근 물건은 수식(마스크)으로 그려 좌우 대칭이 항상 맞게
   [규칙 6] 한 화면 안에서는 도트 크기(배율)를 하나로 통일
   [규칙 7] 바닥 그림자는 납작한 타원 하나 (같은 색 · 같은 투명도)
   ========================================================= */
const PX = (() => {
  const O = '#3a2418';                 // 공통 외곽선
  const SHADOW = 'rgba(42,20,8,0.24)'; // 공통 바닥 그림자

  // ---------- 색 계산 ----------
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const hex2rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rgb2hex = (r, g, b) => '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    let h = 0, s = 0;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = (g - b) / d + (g < b ? 6 : 0); else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
      h *= 60;
    }
    return [h, s, l];
  }
  function hsl2hex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) [r, g, b] = [c, x, 0]; else if (h < 120) [r, g, b] = [x, c, 0]; else if (h < 180) [r, g, b] = [0, c, x];
    else if (h < 240) [r, g, b] = [0, x, c]; else if (h < 300) [r, g, b] = [x, 0, c]; else [r, g, b] = [c, 0, x];
    return rgb2hex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  }
  const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(...A.map((v, i) => v + (B[i] - v) * t)); };
  const hueToward = (h, target, amt) => h + ((((target - h) % 360) + 540) % 360 - 180) * amt;

  // ---------- [규칙 3] 명암 5단 ----------
  const rampCache = {};
  function ramp(base) {
    if (rampCache[base]) return rampCache[base];
    // 그늘 = 보랏빛 밤색을 섞음, 밝음 = 노을빛 크림을 섞음 → 어떤 색이든 같은 분위기의 명암
    return (rampCache[base] = { d: mix(base, '#3e2244', 0.42), s: mix(base, '#4a2a4e', 0.2), b: base, l: mix(base, '#fff2cc', 0.3), h: mix(base, '#fffbea', 0.62) });
  }

  // ---------- 기본 도구 ----------
  function layer(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }
  const put = (g, x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  const rect = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  function blit(ctx, img, x, y, s = 1, flip = false) {
    ctx.imageSmoothingEnabled = false;
    if (!flip) { ctx.drawImage(img, Math.round(x), Math.round(y), img.width * s, img.height * s); return; }
    ctx.save(); ctx.translate(Math.round(x) + img.width * s, Math.round(y)); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, img.width * s, img.height * s); ctx.restore();
  }
  // [규칙 7] 바닥 그림자 (납작한 타원)
  function groundShadow(g, cx, cy, rx, ry) {
    g.fillStyle = SHADOW;
    for (let y = -Math.ceil(ry); y <= Math.ceil(ry); y++) {
      const t = 1 - ((y) / (ry + 0.5)) ** 2; if (t <= 0) continue;
      const hw = Math.round(rx * Math.sqrt(t)); g.fillRect(Math.round(cx - hw), Math.round(cy + y), hw * 2, 1);
    }
  }

  // ---------- [규칙 5] 대칭 모양 (픽셀 중심 기준이라 좌우가 항상 같음) ----------
  const ellipse = (cx, cy, rx, ry) => (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
  const roundBox = (x0, y0, w, h, r) => (x, y) => {
    const px = x + 0.5, py = y + 0.5; if (px < x0 || py < y0 || px > x0 + w || py > y0 + h) return false;
    const qx = Math.max(0, Math.abs(px - (x0 + w / 2)) - (w / 2 - r)), qy = Math.max(0, Math.abs(py - (y0 + h / 2)) - (h / 2 - r));
    return qx * qx + qy * qy <= r * r;
  };
  const union = (...ms) => (x, y) => ms.some((m) => m(x, y));
  const minus = (a, b) => (x, y) => a(x, y) && !b(x, y);

  // ---------- [규칙 1·2·3] 모양 칠하기 ----------
  // mask(x,y): 안쪽인지 / rampAt: 명암 5단(또는 좌표별로 고르는 함수)
  // opt: { outline: 색|null, invert: 오목한 면(안쪽 벽), flat: 평평한 면, spec: [[x,y],...] 반짝 점 }
  function paint(g, w, h, mask, rampAt, opt = {}) {
    const In = (x, y) => x >= 0 && y >= 0 && x < w && y < h && mask(x, y);
    const rp = typeof rampAt === 'function' ? rampAt : () => rampAt;
    const outline = opt.outline === undefined ? O : opt.outline;
    const LIM = 96;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!In(x, y)) {
        if (outline && (In(x - 1, y) || In(x + 1, y) || In(x, y - 1) || In(x, y + 1))) put(g, x, y, outline);
        continue;
      }
      let a = 0; while (a < LIM && In(x - a - 1, y - a - 1)) a++;
      let b = 0; while (b < LIM && In(x + b + 1, y + b + 1)) b++;
      let u = 0; while (u < LIM && In(x, y - u - 1)) u++;
      let v = 0; while (v < LIM && In(x, y + v + 1)) v++;
      let l = 0; while (l < LIM && In(x - l - 1, y)) l++;
      let r = 0; while (r < LIM && In(x + r + 1, y)) r++;
      let t = (a / (a + b + 1)) * 0.5 + (u / (u + v + 1)) * 0.3 + (l / (l + r + 1)) * 0.2;
      if (opt.invert) t = 1 - t;
      if (opt.flat) t = 0.45 + (t - 0.5) * 0.45;
      const R = rp(x, y);
      let col = t < 0.17 ? R.l : t < 0.63 ? R.b : t < 0.88 ? R.s : R.d;
      if (!opt.invert && !opt.flat && u === 0 && t < 0.5) col = R.l;        // 윗면 가장자리는 빛을 받음
      put(g, x, y, col);
    }
    (opt.spec || []).forEach(([x, y]) => { if (In(x, y)) put(g, x, y, rp(x, y).h); });
  }

  // ---------- 손으로 찍는 도트 (문자 1개 = 1칸) ----------
  function fromRows(rows, pal) {
    const h = rows.length, w = rows.reduce((m, r) => Math.max(m, r.length), 0), [c, g] = layer(w, h);
    rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const col = pal[row[x]]; if (col) put(g, x, y, col); } });
    return c;
  }
  function overlayRows(base, over, at = 0) {
    const out = base.slice();
    over.forEach((row, i) => {
      const y = i + at; if (y < 0 || y >= out.length) return;
      const b = out[y].split('');
      for (let x = 0; x < row.length; x++) if (row[x] !== '.') b[x] = row[x] === '_' ? '.' : row[x];
      out[y] = b.join('');
    });
    return out;
  }

  /* =========================================================
     캐릭터 틀 (2등신 · 작은 도트 인형) — 손님과 사장님이 같은 몸을 씀
     참고 그림체: 몸보다 큰 네모 머리 · 검은 테두리 대신 각 재료의 어두운 색으로 모양을 잡음
                · 1칸짜리 세로 눈 · 뒤통수를 덮는 머리카락 · 한 손을 뒤로 뻗은 자세
     12×18칸 (머리 9칸 · 몸 7칸, 위 2칸은 올림머리·모자 자리). 기본은 오른쪽(트럭 쪽)을 봄.
     ========================================================= */
  const E = '............';
  const BODY = [
    E, E, E, E, E,      // 0~4 (머리카락·모자 자리)
    '..KKKKKKKKK.',     // 5 이마
    '..Kkkekkekk.',     // 6 눈 (5, 8번 칸)
    '.KKkkekkekK.',     // 7
    '.KKkkkkkkkK.',     // 8
    '..oKkkkkkKo.',     // 9 턱
    '....oKKKo...',     // 10 목
    '...oLttTTo..',     // 11 어깨
    '..kkLttttTo.',     // 12 뒤로 뻗은 손
    '.KkoLtttTTk.',     // 13 앞손
    '...oLttTTTK.',     // 14 (어린이·숨쉬기 때 뺌)
    '...oTTTTTo..',     // 15
    '...opPoopP..',     // 16 다리
    '...oss.oss..'      // 17 신발
  ];
  const HAIR = {
    short: ['.DHHHHHHHH..', 'DHHHhhHHHHH.', 'DDHHHHHHHHH.', 'DDD.........', '.DD.........', '..D.........', '..D.........'],
    long: ['.DHHHHHHHHD.', 'DHHHhhHHHHHD', 'DDHHHHHHHHHD', 'DDD.......HD', 'DDD.......HD', 'DDD.......HD', 'DDD.......D.', 'DDDo........', 'DDD.........', 'DDo.........', '.D..........'],
    bob: ['.DHHHHHHHHD.', 'DHHHhhHHHHHD', 'DDHHHHHHHHHD', 'DDD.......HD', 'DDD.......HD', 'DDD.......HD', '.DD.......D.'],
    bun: ['...DHHD.....', '..DHhHHD....', '.DHHHHHHHH..', 'DHHHhhHHHHH.', 'DDHHHHHHHHH.', 'DDD.........', '.DD.........', '..D.........', '..D.........'],
    pony: ['.DHHHHHHHH..', 'DHHHhhHHHHH.', 'DDHHHHHHHHH.', 'BDD.........', 'HD..........', 'HD..........', 'D...........'],
    cap: ['..CCCCCC....', '.CCllCCCCC..', 'CClCCCCCCCC.', 'XCCCCCCCXXXX', 'DD.KKKKKKK..', '.DD.........', '..D.........', '..D.........'],
    // 사장님 머리띠 (뒤로 매듭이 날림)
    band: ['.DHHHHHHHH..', 'DHHHhhHHHHH.', 'BBbbbBBBBBB.', 'XBD.........', 'B.D.........', '..D.........', '..D.........']
  };
  const HAIR_AT = { short: 2, long: 2, bob: 2, bun: 0, pony: 2, cap: 1, band: 2 };
  const APRON = ['....a..a....', '....aaaaA...', '....aaaaA...', '....aaaaA...', '....AAAAA...']; // 사장님 앞치마
  const JACKET = ['......d.....', '......d.....', '......d.....', '......d.....'];                // 점퍼 지퍼
  const SCARF = ['...FFffFF...', '...FG.......'];                                              // 목도리
  const charCache = {};
  // look.flip = true 이면 왼쪽(손님 쪽)을 봄
  function character(look = {}) {
    const key = JSON.stringify(look);
    if (charCache[key]) return charCache[key];
    const R = (b) => ({ d: mix(b, '#3e2244', 0.42), s: mix(b, '#4a2a4e', 0.22), b, l: mix(b, '#fff2cc', 0.22) });
    const skin = R(look.skin || '#f8cf98'), hair = R(look.hair || '#5a3a2e'), top = R(look.top || '#5a86c8');
    const pants = R(look.pants || '#3e3a5c'), cap = R(look.capColor || '#e2483a'), band = R(look.band || '#e2483a');
    const apron = R(look.apronColor || '#f6ecd6'), scarf = R(look.scarf || '#e2483a');
    const pal = {
      o: O, s: O, e: '#241a22', k: skin.b, K: mix(skin.b, '#d0603a', 0.32),
      H: hair.b, h: mix(hair.b, '#fff2cc', 0.1), D: hair.s,
      t: top.b, L: top.l, T: top.s, d: top.d, p: pants.b, P: pants.s,
      C: cap.b, l: cap.l, X: look.hairStyle === 'band' ? band.s : cap.s, B: band.b, b: band.l,
      a: apron.b, A: apron.s, F: scarf.b, f: scarf.l, G: scarf.s
    };
    let rows = BODY.slice();
    if (look.apron) rows = overlayRows(rows, APRON, 11);
    if (look.jacket) rows = overlayRows(rows, JACKET, 11);
    if (look.scarf) rows = overlayRows(rows, SCARF, 10);
    const hs = HAIR[look.hairStyle] ? look.hairStyle : 'short';
    rows = overlayRows(rows, HAIR[hs], HAIR_AT[hs]);
    if (look.walk) { rows[16] = '..opP..opP..'; rows[17] = '..os....os..'; } // 걷기: 다리를 벌린 걸음
    if (look.kid) rows = [E].concat(rows.filter((_, i) => i !== 14));
    if (look.frame === 1) rows = [E].concat(rows.slice(0, 14), rows.slice(15)); // 숨쉬기: 윗몸이 1칸 내려옴
    if (look.flip) rows = rows.map((r) => r.split('').reverse().join(''));
    return (charCache[key] = fromRows(rows, pal));
  }  /* =========================================================
     대표 소품
     ========================================================= */
  // 도자기 믹싱볼 (3/4 시점) — 위 테두리와 아래 몸통이 같은 타원 규칙
  // state: 'empty' | 'flour' | 'mixing' | 'ready'
  // opt: { fill: 반죽 색, mound: 밀가루 더미 보이기(기본 true), failed: 실패(볼이 칙칙해짐) }
  function mixingBowl(state = 'ready', tick = 0, opt = {}) {
    const W = 66, H = 40, cx = 33, cy = 10.5, rx = 30, ry = 8, bodyH = 25;
    const [c, g] = layer(W, H);
    const ce = ramp(opt.failed ? '#d8c8b4' : '#f2e4c8'), blue = ramp(opt.failed ? '#8a7a8a' : '#5a86c8');
    groundShadow(g, cx, cy + bodyH + 1.5, 20, 2.2);
    const rimY = (dx) => cy + ry * Math.sqrt(Math.max(0, 1 - (dx / rx) ** 2));
    const bodyHW = (py) => {
      const s = (py - cy) / bodyH; if (s < 0 || s > 1) return -1;
      let hw = rx * Math.pow(1 - Math.pow(s, 2.3), 1 / 2.3);
      if (s > 0.86) hw = Math.max(hw, 12);    // 받침굽
      return hw;
    };
    const body = (x, y) => { const px = x + 0.5, py = y + 0.5, hw = bodyHW(py); return hw >= 0 && Math.abs(px - cx) <= hw; };
    const rim = ellipse(cx, cy, rx, ry);
    const sil = union(body, rim);
    // 줄무늬: 앞 테두리 곡선을 따라 휘어짐
    const rampAt = (x, y) => {
      const dx = x + 0.5 - cx, v = y + 0.5 - rimY(dx);
      if (v > 0 && ((v >= 4 && v < 6.5) || (v >= 9 && v < 10))) return blue;
      return ce;
    };
    const spec = [];
    for (let y = 0; y < H; y++) { const dx = -(rx - 5) + (y - cy) * 0.28, py = y + 0.5; if (py > rimY(dx) + 1.5 && py < rimY(dx) + 8) spec.push([Math.round(cx + dx), y]); }
    paint(g, W, H, sil, rampAt, { spec });
    // 테두리 윗면(입구 둘레) — 평평한 면이라 밝게
    const inner = ellipse(cx, cy, rx - 2.5, ry - 2);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (rim(x, y) && !inner(x, y)) put(g, x, y, y + 0.5 < cy ? ce.b : (x < cx - 6 ? ce.h : ce.l));
    // 안쪽 벽 (오목 → 빛이 반대로)
    paint(g, W, H, inner, ce, { outline: null, invert: true });
    // 입구 안쪽 경계선: 외곽선보다 연한 진그늘색 [규칙 4]
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!inner(x, y) && rim(x, y) && (inner(x + 1, y) || inner(x - 1, y) || inner(x, y + 1) || inner(x, y - 1))) put(g, x, y, ce.d);
    // 내용물
    if (state !== 'empty') {
      const fill = ellipse(cx, cy + 1.2, rx - 5, ry - 3.4);
      const isReady = state === 'ready';
      const bat = ramp(opt.fill || (isReady ? '#f0b85a' : '#f6e2b0'));
      const inFill = (x, y) => fill(x, y) && inner(x, y);
      paint(g, W, H, inFill, bat, { outline: null, flat: true });
      // 표면 가장자리 = 진그늘 한 줄 (모든 액체 공통)
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inFill(x, y) && (!inFill(x, y - 1))) put(g, x, y, bat.s);
      // 거품: 전부 같은 크기 (밝은 1칸 + 아래 그늘 1칸) [규칙: 굵기 통일]
      const BUB = [[-16, 0], [-7, -2], [3, 1], [12, -1], [19, 1], [-11, 2], [8, 3]];
      if (state !== 'flour') BUB.forEach(([bx, by], i) => {
        const x = Math.round(cx + bx + (state === 'mixing' ? Math.round(Math.sin(tick * 0.05 + i) * 2) : 0)), y = Math.round(cy + 1 + by);
        if (inFill(x, y) && inFill(x, y + 1)) { put(g, x, y, bat.h); put(g, x, y + 1, bat.s); }
      });
      if (state === 'mixing') { // 휘젓는 결: 같은 굵기 1칸 곡선
        for (let k = 0; k < 2; k++) for (let s = 0; s < 12; s++) {
          const a = tick * 0.05 + k * 3.1 + s * 0.1, x = Math.round(cx + Math.cos(a) * (10 + k * 7)), y = Math.round(cy + 1.2 + Math.sin(a) * (2 + k));
          if (inFill(x, y)) put(g, x, y, bat.l);
        }
      }
      if (state === 'flour' && opt.mound !== false) { // 밀가루 더미: 같은 규칙(외곽선=진그늘)
        const fl = ramp('#fbf6ea');
        const mound = union(ellipse(cx - 6, cy + 0.5, 7, 3.6), ellipse(cx + 4, cy - 0.5, 8, 4.2), ellipse(cx + 13, cy + 1, 5, 2.8));
        paint(g, W, H, (x, y) => mound(x, y) && inner(x, y + 1), fl, { outline: fl.d });
      }
      if (isReady && !opt.failed) [[-14, -1], [6, -2]].forEach(([dx, dy]) => { const x = cx + dx, y = Math.round(cy + dy); put(g, x, y, '#fffbe8'); put(g, x + 1, y, '#fffbe8'); });
    }
    return c;
  }

  // 짤주머니 — 비스듬히 꼬인 끝 · 묶은 끈 · 비치는 속재료 · 주름 · 금속 깍지
  function pipingBag(fillCol = '#7a2e24') {
    const W = 22, H = 33, cx = 11;
    const [c, g] = layer(W, H);
    const bag = ramp(mix('#f1ece2', fillCol, 0.12)), fill = ramp(fillCol), tie = ramp('#d8483a'), metal = ramp('#b9bfcc');
    // 꼬인 끝: 왼쪽 위로 비스듬히
    const twist = (x, y) => { const py = y + 0.5, px = x + 0.5; if (py < 0.5 || py > 7) return false; const mid = cx - 0.5 - (7 - py) * 0.75; return Math.abs(px - mid) <= (py < 2 ? 2 : 1.3); };
    const hwAt = (py) => {
      if (py < 6.5 || py > 26) return -1;
      if (py < 8.5) return 2.3;                         // 묶은 끈
      if (py < 12) return 2.3 + (py - 8.5) * 1.8;       // 둥근 어깨
      return 8.6 - (py - 12) * (6.4 / 14);              // 깍지까지 좁아짐
    };
    const body = (x, y) => { const hw = hwAt(y + 0.5); return hw > 0 && Math.abs(x + 0.5 - cx) <= hw; };
    const fillTop = (x) => 15 + Math.abs(x + 0.5 - cx) * 0.3;
    const rampAt = (x, y) => { const py = y + 0.5; if (py >= 6.5 && py < 8.5) return tie; if (py > fillTop(x)) return fill; return bag; };
    paint(g, W, H, union(twist, body), (x, y) => (twist(x, y) && !body(x, y) ? bag : rampAt(x, y)), { spec: [[6, 12], [5, 13], [5, 14], [6, 18], [6, 19]] });
    // 꼬임 결 · 주름 (안쪽 선 = 그 면의 그늘색)
    [[7, 2], [8, 4], [9, 6]].forEach(([x, y]) => { if (twist(x, y)) put(g, x, y, bag.s); });
    [[[8, 10], [10, 17]], [[15, 11], [12, 18]], [[10, 20], [11, 24]]].forEach(([[x0, y0], [x1, y1]]) => {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); if (body(x, y)) put(g, x, y, rampAt(x, y).s); }
    });
    for (let x = 0; x < W; x++) { const y = Math.ceil(fillTop(x) - 0.5); if (body(x, y) && body(x, y - 1)) put(g, x, y, fill.l); }
    // 금속 깍지 (별 모양 홈)
    const tip = (x, y) => { const py = y + 0.5; if (py < 25 || py > 31) return false; const hw = 2.7 - (py - 25) * 0.3; return Math.abs(x + 0.5 - cx) <= hw; };
    paint(g, W, H, tip, metal, {});
    for (let y = 26; y < 31; y += 2) put(g, cx - 1, y, metal.d);
    return c;
  }
  // 거품기 — 철사 고리는 1칸 선, 바깥 고리만 외곽선
  function whisk() {
    const W = 16, H = 32, cx = 8, cy = 10, ry = 9.5;
    const [c, g] = layer(W, H);
    const st = ramp('#9ea7ba'), wood = ramp('#d8483a'), metal = ramp('#b9bfcc');
    const top = Math.ceil(cy - ry), bot = 18;
    // 고리 하나 = 줄마다 좌우 한 점씩, 윗줄과 끊기지 않게 이어 줌
    const ring = (rx, colL, colR, outline) => {
      let pl = null, pr = null;
      for (let y = top; y <= bot; y++) {
        const t = 1 - ((y + 0.5 - cy) / ry) ** 2; if (t < 0) continue;
        const hw = rx * Math.sqrt(t), xl = Math.floor(cx - hw), xr = Math.ceil(cx + hw) - 1;
        const spanL = pl === null ? [xl, cx - 1] : [Math.min(xl, pl), Math.max(xl, pl)];
        const spanR = pr === null ? [cx, xr] : [Math.min(xr, pr), Math.max(xr, pr)];
        for (let x = spanL[0]; x <= spanL[1]; x++) { if (outline) { put(g, x - 1, y, O); put(g, x, y - 1, O); } }
        for (let x = spanR[0]; x <= spanR[1]; x++) { if (outline) { put(g, x + 1, y, O); put(g, x, y - 1, O); } }
        for (let x = spanL[0]; x <= spanL[1]; x++) put(g, x, y, colL);
        for (let x = spanR[0]; x <= spanR[1]; x++) put(g, x, y, colR);
        pl = xl; pr = xr;
      }
    };
    ring(6.5, st.b, st.s, true);
    ring(4.2, st.l, st.b, false);
    ring(1.9, st.l, st.s, false);
    // 쇠 고리 묶음 + 손잡이
    paint(g, W, H, roundBox(cx - 3, 17, 6, 3, 1), metal, {});
    paint(g, W, H, roundBox(cx - 2.5, 20, 5, 10.5, 2), wood, { spec: [[cx - 2, 22], [cx - 2, 23], [cx - 2, 24]] });
    put(g, cx, 28, wood.d);
    return c;
  }

  // 밀가루 포대 — 주름진 묶음 입구 · 비스듬한 어깨 · 둥근 바닥 · 밀 이삭 도장
  // opt: { cloth: 포대 색, mark: 도장 색, band: 띠 색 } — 꿀설탕 봉지 등도 같은 모양으로
  function flourSack(opt = {}) {
    const W = 22, H = 27, cx = 11;
    const [c, g] = layer(W, H);
    const cl = ramp(opt.cloth || '#f2ead6'), str = ramp('#a8743e'), wheat = ramp(opt.mark || '#e2a838'), bl = ramp(opt.band || '#5a86c8'), stamp = ramp(mix(opt.cloth || '#f2ead6', '#c8a878', 0.25));
    groundShadow(g, cx, 25, 9.5, 1.4);
    const ruffle = (x, y) => { const py = y + 0.5, px = x + 0.5 - cx; if (py < 1 || py >= 5) return false; if (py < 2) return Math.abs(px) <= 4.5 && (x % 2 === 0); return Math.abs(px) <= 4.5 - (py - 2) * 0.5; };
    const hwBody = (py) => {
      if (py < 6 || py > 24) return -1;
      let hw = py < 11 ? 3.6 + (py - 6) * 1.18 : 9.5;
      if (py > 21.5) hw = 9.5 - ((py - 21.5) ** 2) * 0.95;
      return hw;
    };
    const bodyM = (x, y) => { const hw = hwBody(y + 0.5); return hw > 0 && Math.abs(x + 0.5 - cx) <= hw; };
    paint(g, W, H, union(ruffle, bodyM), cl, { spec: [[5, 11], [4, 12], [4, 13], [4, 14], [4, 15]] });
    // 주름 (어깨에서 퍼지는 진그늘 선)
    [[8, 7], [7, 9], [14, 7], [15, 9]].forEach(([x, y]) => put(g, x, y, cl.s));
    // 끈 묶음
    paint(g, W, H, roundBox(cx - 3.5, 4.5, 7, 2, 0.8), str, { outline: str.d });
    put(g, cx + 3, 7, str.b); put(g, cx + 4, 8, str.s);
    // 밀 이삭 도장 + 파란 띠
    paint(g, W, H, roundBox(cx - 4, 11.5, 8, 7, 1.5), stamp, { outline: stamp.s, flat: true });
    [[0, 12.5], [-1, 13.5], [1, 13.5], [0, 14.5], [-1, 15.5], [1, 15.5], [0, 16.5]].forEach(([dx, y]) => put(g, Math.round(cx - 0.5 + dx), Math.floor(y), dx < 0 ? wheat.l : wheat.b));
    put(g, cx - 1, 17, str.s);
    for (let x = 0; x < W; x++) for (let y = 20; y < 22; y++) if (bodyM(x, y) && bodyM(x + 1, y) && bodyM(x - 1, y)) put(g, x, y, y === 20 ? bl.b : bl.s);
    return c;
  }
  // 유리 물병 — 손잡이 고리 · 주둥이 · 물 높이선
  function waterJug() {
    const W = 17, H = 20;
    const [c, g] = layer(W, H);
    const glass = ramp('#d6eef8'), water = ramp('#7cc8f0');
    groundShadow(g, 7.5, 18.5, 6.5, 1);
    const body = union(roundBox(2, 3, 11, 15, 2.5), (x, y) => { const px = x + 0.5, py = y + 0.5; return py >= 2 && py <= 5 && px >= 1 && px <= 4 && px >= 1 + (py - 2) * 0.4; });
    const handle = minus(roundBox(12, 6, 4, 9, 1.8), roundBox(13, 8, 1.5, 5, 0.5));
    paint(g, W, H, handle, glass, {});
    paint(g, W, H, body, (x, y) => (y >= 8 ? water : glass), { spec: [[4, 6], [4, 7], [4, 9], [4, 10], [4, 11]] });
    for (let x = 3; x < 13; x++) if (body(x, 8) && body(x, 7)) put(g, x, 8, water.l);   // 물 높이선
    rect(g, 5, 3, 7, 1, glass.l);                                                       // 입구 테두리
    return c;
  }
  // 시럽·소스 병 — liquid: 속 색, cap: 뚜껑 색
  function bottle(liquid = '#6ad08a', cap = '#e2483a') {
    const W = 12, H = 19;
    const [c, g] = layer(W, H);
    const glass = ramp('#e2f2f8'), liq = ramp(liquid), lb = ramp('#f6ecd6');
    groundShadow(g, 6, 17.5, 4.5, 0.9);
    paint(g, W, H, roundBox(4, 3, 4, 4, 0.5), glass, {});
    paint(g, W, H, roundBox(1.5, 6, 9, 11.5, 2.2), (x, y) => (y >= 8 ? liq : glass), { spec: [[3, 9], [3, 10], [3, 14]] });
    paint(g, W, H, roundBox(3.5, 0.5, 5, 2.5, 0.6), ramp(cap), {});
    for (let x = 2; x < 10; x++) for (let y = 11; y < 14; y++) put(g, x, y, y === 13 ? lb.s : lb.b);   // 라벨
    put(g, 5, 12, liq.s); put(g, 6, 12, liq.b);
    return c;
  }
  // 우유팩 — 박공 지붕 · 파란 띠
  function carton() {
    const W = 13, H = 20;
    const [c, g] = layer(W, H);
    const wh = ramp('#fbf8f0'), bl = ramp('#5a86c8');
    groundShadow(g, 6.5, 18.5, 5, 0.9);
    const roof = (x, y) => { const px = x + 0.5, py = y + 0.5; return py >= 1.5 && py <= 6 && Math.abs(px - 6.5) <= 1 + (py - 1.5) * 1.05; };
    paint(g, W, H, union(roundBox(1.5, 5.5, 10, 12, 0.6), roof, roundBox(5.5, 0.5, 2, 1.5, 0)), wh, { spec: [[3, 8], [3, 9], [3, 10]] });
    for (let x = 2; x < 11; x++) { put(g, x, 6, wh.s); for (let y = 11; y < 15; y++) put(g, x, y, y === 14 ? bl.s : bl.b); }
    put(g, 6, 12, wh.h); put(g, 7, 12, wh.h); put(g, 6, 13, wh.l);
    return c;
  }
  // 각얼음 한 덩이 (s = 한 변 칸 수)
  function iceCube(s = 5) {
    const [c, g] = layer(s + 2, s + 2);
    paint(g, s + 2, s + 2, roundBox(1, 1, s, s, 1), ramp('#c8ecff'), { spec: [[2, 2], [3, 2], [2, 3]] });
    return c;
  }

  // 붕어빵 (옆모습) — 몸통 · 꼬리 · 지느러미를 한 모양으로, 무늬는 진그늘 선
  function fishBread(base = '#e09a44') {
    const W = 34, H = 22;
    const [c, g] = layer(W, H);
    const r = ramp(base);
    groundShadow(g, 15, 19.5, 12, 1.3);
    const bodyM = ellipse(13.5, 11, 11.5, 7.5);
    const tail = (x, y) => { const px = x + 0.5, py = y + 0.5; return px >= 22 && px <= 31.5 && Math.abs(py - 11) <= 1.6 + (px - 22) * 0.62 && !(px > 29.5 && Math.abs(py - 11) < 1.6); };
    const fin = (x, y) => { const px = x + 0.5, py = y + 0.5; return px >= 10 && px <= 19 && py >= 2.2 && py <= 4.5 && py >= 2.2 + Math.abs(px - 14.5) * 0.45; };
    const sil = union(bodyM, tail, fin);
    paint(g, W, H, sil, r, { spec: [[7, 6], [8, 5], [9, 5], [10, 5]] });
    const ln = r.d;
    // 눈: 검은 눈동자 대신 반죽이 틀에 눌려 생긴 동그란 볼록 자국 (빛 받는 쪽 밝게, 아래쪽 그늘)
    [[5, 8, r.d], [6, 8, r.d], [4, 9, r.d], [5, 9, r.h], [6, 9, r.l], [7, 9, r.d], [4, 10, r.d], [5, 10, r.l], [6, 10, r.s], [7, 10, r.d], [5, 11, r.d], [6, 11, r.d]].forEach(([x, y, col]) => put(g, x, y, col));
    for (let y = 7; y <= 14; y++) put(g, 9 + (Math.abs(y - 10.5) > 2.5 ? 1 : 0), y, ln); // 아가미
    put(g, 3, 12, ln); put(g, 4, 12, ln);                                      // 입
    for (let y = 8; y <= 14; y += 3) for (let x = 12; x <= 20; x += 3) { if (!bodyM(x + 2, y + 1)) continue; put(g, x, y, r.s); put(g, x + 1, y + 1, r.s); put(g, x + 2, y, r.s); } // 비늘
    [[25, 9], [27, 8], [25, 13], [27, 14], [29, 7], [29, 15]].forEach(([x, y]) => put(g, x, y, ln)); // 꼬리 결
    return c;
  }

  // 붕어 아이콘·UI 아이콘용 작은 도트 (16칸)
  function icon(name) {
    const P = { o: O };
    if (name === 'coin') { // 금화: 같은 칠하기 규칙 + 안쪽 테두리(진그늘 선)
      const [c, g] = layer(16, 16), gold = ramp('#f2b83a'), m = ellipse(8, 8, 6.6, 6.6);
      paint(g, 16, 16, m, gold, { spec: [[5, 4], [4, 5], [4, 6]] });
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 8); if (d > 3.7 && d < 4.7) put(g, x, y, x + y < 15 ? gold.s : gold.l); }
      rect(g, 7, 6, 2, 4, gold.s); rect(g, 7, 6, 1, 4, gold.d);
      return c;
    }    if (name === 'heart') return fromRows([
      '................',
      '..oooo....oooo..',
      '.ohhllo..obbbbo.',
      'ohlbbbboobbbbbso',
      'ohlbbbbbbbbbbbso',
      'ohbbbbbbbbbbbbso',
      'obbbbbbbbbbbbsso',
      '.obbbbbbbbbbsso.',
      '..obbbbbbbbsso..',
      '...obbbbbbsso...',
      '....obbbbsso....',
      '.....obbsso.....',
      '......osso......',
      '.......oo.......',
      '................',
      '................'
    ], Object.assign(P, ramp('#e2486a')));
    return null;
  }

  // 대표 팔레트 (노을·보랏빛 밤 감성 유지)
  const PALETTE = [
    ['노을 주황', '#f08a4b'], ['붕어빵 황금', '#e09a44'], ['크림 종이', '#f6ecd6'], ['나무', '#b47a46'],
    ['팥', '#7a2e24'], ['보랏빛 밤', '#5a4a8a'], ['밤하늘 남색', '#2f2a5a'], ['노을 분홍', '#e8789a'],
    ['하늘 파랑', '#5a86c8'], ['잎 초록', '#6aa84f'], ['간판 빨강', '#e2483a'], ['피부', '#f3c9a0']
  ];

  return { O, SHADOW, ramp, mix, layer, put, rect, blit, groundShadow, ellipse, roundBox, union, minus, paint, fromRows, overlayRows, character, mixingBowl, pipingBag, whisk, flourSack, waterJug, bottle, carton, iceCube, fishBread, icon, PALETTE };
})();
