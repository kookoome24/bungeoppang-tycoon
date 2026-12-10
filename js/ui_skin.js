/* =========================================================
   js/ui_skin.js — 창 · 버튼 · 탭 · 카드 도트 테두리 (스타일 견본 01 기준)
   ---------------------------------------------------------
   게임이 켜질 때 도트 테두리 그림을 한 번 만들어서
   CSS 변수(--skin-…)에 넣어 둡니다. css/style.css 의 [UI 통일 v2] 구역이
   이 그림을 border-image 로 씁니다.
   - 도트 1칸 = 화면 2px
   - 외곽선은 짙은 갈색 하나, 모서리는 도트로 한 칸 깎음
   - 버튼: 위는 밝은 줄, 아래는 두께(그늘 2줄) → 누르면 두께가 1줄로 줄어듦
   ========================================================= */
const UISkin = (() => {
  const S = 2;                // 도트 1칸 = 2px
  const INK = '#3b2416';      // 공통 외곽선

  // 색 묶음: b 기본 · h 밝은 줄 · d 아래 두께(그늘)
  const C = {
    cream:  { b: '#fbf3e2', h: '#fffbf0', d: '#e2c89a' },
    orange: { b: '#e8823a', h: '#ffb070', d: '#a8501e' },
    green:  { b: '#4f9a4a', h: '#86c870', d: '#2e6a32' },
    red:    { b: '#c8483a', h: '#f08070', d: '#8a2a22' },
    off:    { b: '#d8ccb8', h: '#e8dece', d: '#b0a28c' },
    tan:    { b: '#d4ad7c', h: '#e6c898', d: '#a8804e' },
    good:   { b: '#e6f4dc', h: '#f4fbee', d: '#b0d8a0' },
    hot:    { b: '#ffe2b8', h: '#fff2dc', d: '#f0b070' }
  };

  function toURL(rows, pal) {
    const h = rows.length, w = rows[0].length;
    const c = document.createElement('canvas'); c.width = w * S; c.height = h * S;
    const g = c.getContext('2d');
    rows.forEach((r, y) => { for (let x = 0; x < w; x++) { const col = pal[r[x]]; if (col) { g.fillStyle = col; g.fillRect(x * S, y * S, S, S); } } });
    return `url(${c.toDataURL('image/png')})`;
  }

  // 버튼 · 카드 · 탭 (10×10칸). face = 아래 두께 줄 수, down = 눌린 모양
  function button(col, opt = {}) {
    const face = opt.face === undefined ? 2 : opt.face, down = !!opt.down, top = opt.top || 'h';
    const rows = [];
    const line = (a, b) => a + b.repeat(8) + a;
    if (down) rows.push('..........');
    rows.push('.' + 'o'.repeat(8) + '.');                 // 위 외곽선 (모서리 깎음)
    rows.push(line('o', top));                            // 밝은 줄
    if (opt.top2) rows.push(line('o', top));              // (선택 탭: 주황 줄 2칸)
    const f = down ? Math.max(0, face - 1) : face;
    while (rows.length < 10 - 1 - f) rows.push(line('o', 'b'));
    for (let i = 0; i < f; i++) rows.push(line('o', 'd'));
    rows.push('.' + 'o'.repeat(8) + '.');                 // 아래 외곽선
    const pal = { o: INK, b: col.b, h: col.h, d: col.d };
    // 잘라 쓰는 칸 수: 위(외곽선+밝은 줄) · 아래(두께+외곽선). 눌린 모양은 위가 1칸 내려가고 두께가 1줄 줄어듦
    const topS = (down ? 1 : 0) + 2 + (opt.top2 ? 1 : 0), botS = 1 + f;
    return { url: toURL(rows, pal), top: topS, bottom: botS };
  }
  // border-image 값 만들기 (테두리 두께 = 잘라 쓰는 칸 수 × 2px)
  function bi(sk, side = 2) {
    const t = sk.top * S, b = sk.bottom * S, s = side * S;
    return `${sk.url} ${t} ${s} ${b} ${s} fill / ${t}px ${s}px ${b}px ${s}px / ${S}px stretch`; // 외곽선 1칸은 바깥으로 (자리 차지 안 함)
  }

  // 창: 바깥 외곽선 · 나무 테두리(밝은 위/왼쪽, 어두운 아래/오른쪽) · 안쪽 외곽선 · 종이
  function windowSkin(paper, wood) {
    const W = 16, H = 16, rows = [];
    for (let y = 0; y < H; y++) {
      let r = '';
      for (let x = 0; x < W; x++) {
        const cx = Math.min(x, W - 1 - x), cy = Math.min(y, H - 1 - y), e = Math.min(cx, cy);
        if (cx + cy < 2) { r += '.'; continue; }                   // 바깥 모서리 깎기
        if (e === 0 || (cx === 1 && cy === 1)) { r += 'o'; continue; }
        if (e <= 3) {
          // 어느 변의 나무인지: 위·왼쪽은 빛을 받아 밝게, 아래·오른쪽은 그늘
          const side = e === cy ? (y < H / 2 ? 'T' : 'B') : (x < W / 2 ? 'L' : 'R');
          if (side === 'T' || side === 'L') r += e === 1 ? 'H' : 'w';
          else r += e === 1 ? 'D' : (e === 2 ? 'd' : 'w');
          continue;
        }
        if (e === 4) { r += 'o'; continue; }
        r += 'p';                                                  // 종이
      }
      rows.push(r);
    }
    const url = toURL(rows, { o: INK, w: wood.b, H: wood.h, D: wood.dk, d: wood.d, p: paper.b });
    return `${url} 10 fill / 10px / ${S}px stretch`;
  }

  function install() {
    if (!document.documentElement) return;
    const st = document.documentElement.style;
    const set = (k, v) => st.setProperty(k, v);
    // 버튼
    ['cream', 'orange', 'green', 'red', 'off'].forEach((k) => {
      set(`--skin-btn-${k}`, bi(button(C[k])));
      set(`--skin-btn-${k}-down`, bi(button(C[k], { down: true })));
    });
    // 카드 · 배지 (두께 1줄)
    ['cream', 'good', 'hot', 'off'].forEach((k) => set(`--skin-card-${k}`, bi(button(C[k], { face: 1 }))));
    // 탭: 꺼짐(갈색 종이) / 켜짐(크림 + 위쪽 주황 줄)
    set('--skin-tab', bi(button(C.tan, { face: 2 })));
    set('--skin-tab-on', bi(button({ b: C.cream.b, h: '#e8823a', d: C.cream.d }, { face: 1, top2: true })));
    // 창 (나무 테두리 + 종이)
    set('--skin-window', windowSkin({ b: '#f3e6cc', d: '#e6d2ac' }, { b: '#9a6a40', h: '#c08a56', d: '#6e4626', dk: '#5a3a20' }));
    document.documentElement.classList.add('ui-skin-ready');
  }

  install();
  return { install, button, windowSkin, COLORS: C };
})();
