/* =========================================================
   js/sprites.js — 손으로 찍은 16×16 도트 아이콘 세트
   - 참고 스타일: 진한 갈색 외곽선 · 둥근 실루엣 · 2~3단 부드러운 명암 · 따뜻한 색
   - 문자 1개 = 픽셀 1칸, '.' = 투명. 색은 팔레트 글자로 지정
   - Sprites.draw(ctx, 이름, x, y, 배율, 팔레트덮어쓰기) / Sprites.url(...) → <img>용 주소
   ========================================================= */
const Sprites = (() => {
  const O = '#3b2416';           // 공통 외곽선 (진한 갈색)
  const mixC = (a, b, t) => Art.mix(a, b, t);
  // 한 가지 색으로 밝은면(h)·기본(f)·그늘(s) 3단 만들기
  const tone = (base) => ({ f: base, h: mixC(base, '#ffffff', 0.45), s: mixC(base, '#2a1408', 0.28) });

  const DEFS = {
    // 밀가루 포대 (끈으로 묶은 입구 · 밀 이삭 그림 · 파란 띠)
    flour: {
      pal: { o: O, d: '#c9a46a', w: '#f4ecd8', h: '#ffffff', s: '#d8c8a4', y: '#e8b43a', g: '#6a9a3a', b: '#5a86c8' },
      rows: [
        '................',
        '.....oooooo.....',
        '....oddddddo....',
        '.....oddddo.....',
        '....owwwwwwo....',
        '...owwwwwwwwo...',
        '..owhwwwwwwwso..',
        '..owhwwyywwwso..',
        '..owhwyyyywwso..',
        '..owhwwyywwwso..',
        '..owhwwwgwwwso..',
        '..owbbbbbbbbso..',
        '..owwwwwwwwwso..',
        '..owwwwwwwwsso..',
        '...osssssssso...',
        '....oooooooo....'
      ]
    },
    // 물병 (유리 + 파란 물 + 손잡이)
    jug: {
      pal: { o: O, h: '#ffffff', w: '#e8f6ff', b: '#7cc8f0', c: '#c8ecff', s: '#4a98c8' },
      rows: [
        '................',
        '..ooooooooooo...',
        '..ohhhhhhhhho...',
        '..ohwwwwwwwwoooo',
        '..ohbbbbbbbbo..o',
        '..ohbcbbbbbbo..o',
        '..ohbbbbbcbbo..o',
        '..ohbbbbbbbbo..o',
        '..ohbbbcbbbbo..o',
        '..ohbbbbbbbbo.o.',
        '..ohbbbbbbbbooo.',
        '..ohbbbbbbbbo...',
        '..ohsbbbbbbso...',
        '..ossssssssso...',
        '...ooooooooo....',
        '................'
      ]
    },
    // 거품기 (철사 고리 + 빨간 손잡이)
    whisk: {
      pal: { o: O, g: '#dfe3ee', r: '#e2483a', q: '#ff8a7a' },
      rows: [
        '.....oooooo.....',
        '....oggggggo....',
        '...ogoggggogo...',
        '...ogo.oo.ogo...',
        '...ogo.oo.ogo...',
        '...ogo.oo.ogo...',
        '...ogo.oo.ogo...',
        '....ogoooogo....',
        '.....oggggo.....',
        '......oggo......',
        '......oqro......',
        '......oqro......',
        '......oqro......',
        '......oqro......',
        '......oqro......',
        '......oooo......'
      ]
    },
    // 잼병 (체크 뚜껑 · 라벨) — 팥·슈크림·피자앙금에 색만 바꿔 사용
    jar: {
      pal: Object.assign({ o: O, L: '#d8483a', l: '#f4e8d8', k: '#f6ead0' }, tone('#7a2e24')),
      rows: [
        '................',
        '....oooooooo....',
        '...oLlLlLlLlo...',
        '...oLLLLLLLLo...',
        '....oooooooo....',
        '...ohffffffso...',
        '..ohffffffffso..',
        '..ohfkkkkkkfso..',
        '..ohfkkkkkkfso..',
        '..ohfkkkkkkfso..',
        '..ohffffffffso..',
        '..ohffffffffso..',
        '..offffffffsso..',
        '...osssssssso...',
        '....oooooooo....',
        '................'
      ]
    },
    // 손질 문어·새우 팩 (스티로폼 접시 + 랩)
    pack: {
      pal: Object.assign({ o: O, w: '#f4f4f8', W: '#ffffff', S: '#c8c8d8' }, { f: '#a85ad8', F: '#d8a8f0' }),
      rows: [
        '................',
        '................',
        '................',
        '................',
        '.oooooooooooooo.',
        '.oWWWWWWWWWWWWo.',
        '.oWwwffffffwwSo.',
        '.owffFFFFffwwSo.',
        '.owffffffffwwSo.',
        '.oWwwffffwwwwSo.',
        '.oSSSSSSSSSSSSo.',
        '.oooooooooooooo.',
        '................',
        '................',
        '................',
        '................'
      ]
    },
    // 봉지 (어묵 봉지 · 호떡 꿀설탕 봉지) — 창으로 내용물이 보임
    bag: {
      pal: { o: O, B: '#3a6ab0', b: '#e8d4a8', h: '#fff4dc', s: '#c8ac78', i: '#e8a050', I: '#ffd090' },
      rows: [
        '................',
        '...oooooooooo...',
        '...oBBBBBBBBo...',
        '...oooooooooo...',
        '..ohbbbbbbbbso..',
        '..ohboooooobso..',
        '..ohboiiiiobso..',
        '..ohboiIIiobso..',
        '..ohboiiiiobso..',
        '..ohboooooobso..',
        '..ohbbbbbbbbso..',
        '..ohbbbbbbbbso..',
        '..obbbbbbbbsso..',
        '...osssssssso...',
        '....oooooooo....',
        '................'
      ]
    },
    // 시럽병 (뚜껑 · 라벨) — 메론·딸기·초코 색만 바꿔 사용
    syrup: {
      pal: Object.assign({ o: O, C: '#e2483a', g: '#e8f0f8', k: '#fff6e0' }, tone('#6ad08a')),
      rows: [
        '......oooo......',
        '......oCCo......',
        '.....oooooo.....',
        '......ohgo......',
        '......ohgo......',
        '.....ohffso.....',
        '....ohffffso....',
        '...ohffffffso...',
        '...ohfkkkkfso...',
        '...ohfkkkkfso...',
        '...ohfkkkkfso...',
        '...ohffffffso...',
        '...ohffffffso...',
        '...offffffsso...',
        '....oooooooo....',
        '................'
      ]
    },
    // 우유팩
    milk: {
      pal: { o: O, B: '#5aa0e8', b: '#8ac0f0', w: '#fbfbff', h: '#ffffff', s: '#d8dcea' },
      rows: [
        '................',
        '......oooo......',
        '.....oBbbBo.....',
        '....oBbbbbBo....',
        '...oooooooooo...',
        '...ohwwwwwwso...',
        '...ohwwwwwwso...',
        '...ohBBBBBBso...',
        '...ohwbwwbwso...',
        '...ohwwbbwwso...',
        '...ohwwwwwwso...',
        '...ohwwwwwwso...',
        '...ohwwwwwwso...',
        '...owwwwwwsso...',
        '....oooooooo....',
        '................'
      ]
    }
  };

  // 팔레트 프리셋 (재료별 색)
  const PRESETS = {
    flour: ['flour', {}],
    jug: ['jug', {}],
    whisk: ['whisk', {}],
    redbean: ['jar', Object.assign({ L: '#8a4a2a' }, tone('#7a2e24'))],
    cream: ['jar', Object.assign({ L: '#e8a83a', k: '#fff8e8' }, tone('#f2c860'))],
    pizza: ['jar', Object.assign({ L: '#3a8a4a' }, tone('#d8402a'))],
    octopus: ['pack', { f: '#a85ad8', F: '#d8a8f0' }],
    shrimp: ['pack', { f: '#ff8a4a', F: '#ffc8a0' }],
    odengPack: ['bag', {}],
    hotteokSugar: ['bag', { B: '#e2483a', b: '#c8925a', h: '#e8b880', s: '#9a6a3a', i: '#8b4513', I: '#ffd27a' }],
    melonSyrup: ['syrup', Object.assign({ C: '#3a8a4a' }, tone('#6ad08a'))],
    strawSyrup: ['syrup', Object.assign({ C: '#e2483a' }, tone('#ff5a6a'))],
    chocoSyrup: ['syrup', Object.assign({ C: '#5a3a2a' }, tone('#7a4a3a'))],
    milkMix: ['milk', {}]
  };

  function draw(ctx, name, x, y, scale = 3, palOver = null) {
    const preset = PRESETS[name] || [name, {}];
    const d = DEFS[preset[0]]; if (!d) return;
    const pal = Object.assign({}, d.pal, preset[1], palOver || {});
    d.rows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        const col = pal[row[rx]]; if (!col) continue;
        ctx.fillStyle = col; ctx.fillRect(Math.round(x + rx * scale), Math.round(y + ry * scale), scale, scale);
      }
    });
  }

  const urlCache = {};
  function url(name, scale = 3, palOver = null) {
    const key = name + '|' + scale + '|' + JSON.stringify(palOver || {});
    if (urlCache[key]) return urlCache[key];
    const c = document.createElement('canvas'); c.width = 16 * scale; c.height = 16 * scale;
    draw(c.getContext('2d'), name, 0, 0, scale, palOver);
    return (urlCache[key] = c.toDataURL());
  }

  // 둥근 모서리 + 갈색 외곽선 + 밝은면/그늘 박스 (쟁반·기계·카드 등)
  function box(g, x, y, w, h, fill, opt = {}) {
    const o = opt.o || O, hi = opt.hi || mixC(fill, '#ffffff', 0.4), sh = opt.sh || mixC(fill, '#2a1408', 0.25);
    g.fillStyle = o; g.fillRect(x + 1, y, w - 2, h); g.fillRect(x, y + 1, w, h - 2);
    g.fillStyle = fill; g.fillRect(x + 2, y + 1, w - 4, h - 2); g.fillRect(x + 1, y + 2, w - 2, h - 4);
    g.fillStyle = hi; g.fillRect(x + 2, y + 1, w - 4, 2); g.fillRect(x + 1, y + 2, 2, h - 5);
    g.fillStyle = sh; g.fillRect(x + 2, y + h - 3, w - 4, 2); g.fillRect(x + w - 3, y + 3, 2, h - 5);
  }

  // 외곽선 있는 원 (앙금 한 덩이 · 동글동글한 재료)
  function blob(g, cx, cy, r, fill) {
    const hi = mixC(fill, '#ffffff', 0.45), sh = mixC(fill, '#2a1408', 0.3);
    Art.circle(g, cx, cy, r + 1, O); Art.circle(g, cx, cy, r, fill);
    Art.circle(g, cx + 1, cy + 1, Math.max(1, r - 2), fill);
    for (let a = 0.3; a < 1.6; a += 0.12) { g.fillStyle = sh; g.fillRect(Math.round(cx + Math.cos(a) * (r - 1)), Math.round(cy + Math.sin(a) * (r - 1)), 1, 1); }
    g.fillStyle = hi; g.fillRect(cx - Math.ceil(r / 2), cy - Math.ceil(r / 2), Math.max(1, (r / 2) | 0), Math.max(1, (r / 3) | 0) || 1);
  }

  return { O, tone, draw, url, box, blob, PRESETS };
})();
