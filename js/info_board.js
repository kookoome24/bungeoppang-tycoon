/* =========================================================
   js/info_board.js — 재료 정보 한곳에 모으기
   1) Pantry    : 재료 이름 · 등급 · 쓰임새 · 등급별 그릇 그림 (조리실 · 메뉴판이 함께 씀)
   2) InfoBoard : "재료 · 메뉴판" 창 (메뉴판 탭 + 냉장고 탭)
   - 등급은 그릇으로 구분: 하급 = 갈색 종이봉투 / 중급 = 파란 통 / 상급 = 금뚜껑 유리병
   ========================================================= */
const Pantry = {
  GRADE_NAME: { low: '하급', mid: '중급', high: '상급' },

  // grades: 마트에서 실제로 파는 등급 ('only' = 등급이 없는 재료, 저장은 mid 칸에)
  ITEMS: {
    flour:        { name: '밀가루', icon: '🌾', col: '#f4ead2', unit: 'g',  grades: ['low', 'mid', 'high'], per: '2g으로 반죽 1개' },
    redbean:      { name: '팥',     icon: '🫘', col: '#8a2f2a', unit: 'g',  grades: ['low', 'high'], per: '2g으로 붕어빵 1개' },
    cream:        { name: '슈크림', icon: '🍮', col: '#f4cc52', unit: 'g',  grades: ['low', 'high'], per: '2g으로 붕어빵 1개' },
    pizza:        { name: '피자소', icon: '🍕', col: '#d8402a', unit: 'g',  grades: ['only'], per: '2g으로 붕어빵 1개' },
    octopus:      { name: '문어',   icon: '🐙', col: '#a85ad8', unit: 'g',  grades: ['only'], per: '2g으로 타코야끼 1개' },
    shrimp:       { name: '새우',   icon: '🦐', col: '#ff8a4a', unit: 'g',  grades: ['only'], per: '2g으로 타코야끼 1개' },
    odengPack:    { name: '어묵',   icon: '🍢', col: '#d8a05a', unit: '봉', grades: ['low', 'high'], per: '1봉으로 12꼬치' },
    hotteokSugar: { name: '꿀설탕', icon: '🍯', col: '#b86a2a', unit: 'g',  grades: ['low', 'high'], per: '2g으로 호떡 1개' },
    melonSyrup:   { name: '메론',   icon: '🍈', col: '#6ad08a', unit: 'g',  grades: ['only'], per: '2g으로 빙수 1그릇' },
    strawSyrup:   { name: '딸기',   icon: '🍓', col: '#ff5a6a', unit: 'g',  grades: ['only'], per: '2g으로 빙수 1그릇' },
    chocoSyrup:   { name: '초코',   icon: '🍫', col: '#7a4a3a', unit: 'g',  grades: ['only'], per: '2g으로 빙수 1그릇' },
    milkMix:      { name: '우유',   icon: '🥛', col: '#fbf8f0', unit: 'g',  grades: ['only'], per: '4g으로 소프트콘 1개' },
    firewood:     { name: '장작',   icon: '🪵', col: '#a8703a', unit: '개', grades: ['single'], per: '추운 날 화로에 불을 피워요' },
    ice:          { name: '얼음',   icon: '🧊', col: '#c8ecff', unit: '개', grades: ['single'], per: '1개로 빙수 12그릇' }
  },

  // season: 'cold' = 가을·겨울 / 'warm' = 봄·여름 / 없음 = 언제나
  MENUS: [
    { key: 'redbean',  name: '팥 붕어빵',     icon: '🐟', ing: ['flour', 'redbean'] },
    { key: 'cream',    name: '슈크림 붕어빵', icon: '🐟', ing: ['flour', 'cream'] },
    { key: 'pizza',    name: '피자 붕어빵',   icon: '🐟', ing: ['flour', 'pizza'] },
    { key: 'octopus',  name: '문어 타코야끼', icon: '🐙', ing: ['flour', 'octopus'] },
    { key: 'shrimp',   name: '새우 타코야끼', icon: '🦐', ing: ['flour', 'shrimp'] },
    { key: 'odeng',    name: '어묵',          icon: '🍢', ing: ['odengPack'], season: 'cold' },
    { key: 'hotteok',  name: '꿀 호떡',       icon: '🥞', ing: ['flour', 'hotteokSugar'], season: 'cold' },
    { key: 'melon',    name: '메론 빙수',     icon: '🍧', ing: ['ice', 'melonSyrup'], season: 'warm' },
    { key: 'straw',    name: '딸기 빙수',     icon: '🍧', ing: ['ice', 'strawSyrup'], season: 'warm' },
    { key: 'choco',    name: '초코 빙수',     icon: '🍧', ing: ['ice', 'chocoSyrup'], season: 'warm' },
    { key: 'icecream', name: '소프트콘',      icon: '🍦', ing: ['milkMix'], season: 'warm' }
  ],

  slot(grade) { return grade === 'only' ? 'mid' : grade; },
  // 저장 칸(low·mid·high·single) → 그릇 그림 이름
  packGrade(key, slot) { const g = this.ITEMS[key].grades[0]; return g === 'only' || g === 'single' ? g : slot; },
  amount(key, grade) {
    const v = GameState.rawMaterials[key];
    if (typeof v === 'number') return v;
    return (v && v[this.slot(grade)]) || 0;
  },
  // 파는 등급 + (예전 저장에 남아 있는) 다른 등급
  gradesOf(key) {
    const own = this.ITEMS[key].grades;
    if (own[0] === 'only' || own[0] === 'single') return own;
    return ['low', 'mid', 'high'].filter((g) => own.includes(g) || this.amount(key, g) > 0);
  },
  total(key) { return this.gradesOf(key).reduce((s, g) => s + this.amount(key, g), 0); },
  // 이름 뒤 '이/가'
  iGa(word) { const c = word.charCodeAt(word.length - 1) - 0xac00; return word + (c >= 0 && c % 28 ? '이' : '가'); },

  // ===== 등급별 그릇 그림 (24×24칸) =====
  _pack: {},
  pack(key, grade) {
    const id = key + '|' + grade;
    if (this._pack[id]) return this._pack[id];
    const it = this.ITEMS[key], W = 24, H = 24, [c, g] = PX.layer(W, H);
    const P = (m, r) => PX.paint(g, W, H, m, PX.ramp(r)), R = (x, y, w, h, k) => PX.rect(g, x, y, w, h, k);
    const dots = (k, list) => list.forEach(([x, y]) => PX.put(g, x, y, k));
    const center = (img) => g.drawImage(img, Math.floor((W - img.width) / 2), H - img.height);
    let ey = 11;
    if (grade === 'low') {                                                       // 갈색 종이봉투
      P(PX.roundBox(4, 5, 16, 18, 1), '#c4935e'); R(5, 8, 14, 1, '#9a6c40');
      P(PX.roundBox(3, 2, 18, 6, 1), '#d8ab74'); R(6, 4, 12, 1, '#b07e4c');
      [6, 10, 14].forEach((x) => R(x, 6, 2, 1, '#b07e4c'));
    } else if (grade === 'mid') {                                                // 파란 통
      P(PX.roundBox(3, 3, 18, 20, 2.5), '#4a90cc');
      R(4, 8, 16, 12, '#fff6e0'); R(4, 8, 16, 1, '#d8c8a4'); R(4, 19, 16, 1, '#d8c8a4');
      P(PX.roundBox(3, 1, 18, 5, 1.5), '#c8d0dc'); ey = 9;
    } else if (grade === 'high') {                                               // 금뚜껑 유리병 + 반짝임
      P(PX.roundBox(2, 6, 20, 17, 4), it.col); R(4, 9, 1, 9, '#ffffff'); R(5, 8, 1, 2, '#ffffff');
      P(PX.roundBox(5, 1, 14, 6, 1.5), '#f2b830'); R(7, 3, 7, 1, '#fff0a8');
      R(6, 10, 12, 12, '#f2b830'); R(7, 11, 10, 10, '#fff6e0');
      dots('#fff6b0', [[21, 1], [21, 3], [20, 2], [22, 2], [21, 2], [1, 4], [0, 5], [2, 5], [1, 6], [1, 5]]);
    } else if (/Syrup$/.test(key)) { center(PX.bottle(it.col)); ey = -1;
    } else if (key === 'milkMix') { center(PX.carton()); ey = -1;
    } else if (key === 'ice') { const q = PX.iceCube(10); g.drawImage(q, 0, 11); g.drawImage(q, 11, 11); g.drawImage(q, 6, 1); ey = -1;
    } else if (key === 'firewood') { const e = PXI.canvas(it.icon, 2); if (e) g.drawImage(e, 2, 2); ey = -1;
    } else {                                                                     // 등급 없는 재료: 하얀 반찬통
      P(PX.roundBox(2, 7, 20, 16, 3), '#f0e8dc'); P(PX.roundBox(1, 4, 22, 5, 1.5), '#5ab0a0'); R(4, 6, 12, 1, '#a8e0d0');
    }
    if (ey >= 0) { const e = PXI.canvas(it.icon, 1); if (e) g.drawImage(e, 7, ey); }
    return (this._pack[id] = c);
  },
  _url: {},
  packURL(key, grade) { const id = key + '|' + grade; return this._url[id] || (this._url[id] = this.pack(key, grade).toDataURL()); }
};

const InfoBoard = {
  tab: 'menu',
  pick: 'flour',

  open(tab) {
    if (tab) this.tab = tab;
    SoundManager.playSFX('click');
    let el = document.getElementById('infoBoard');
    if (!el) {
      el = document.createElement('div');
      el.id = 'infoBoard';
      el.onclick = (e) => { if (e.target === el) this.close(); };
      document.getElementById('gameViewport').appendChild(el);
    }
    this.draw();
  },
  close() {
    const el = document.getElementById('infoBoard');
    if (!el) return;
    SoundManager.playSFX('click');
    el.remove();
  },
  setTab(t) { SoundManager.playSFX('click'); this.tab = t; this.draw(); },
  setPick(k) { SoundManager.playSFX('click'); this.pick = k; this.draw(); },

  // 지금 팔 수 없는 까닭 (팔 수 있으면 '')
  whyNot(m) {
    if (!GameState.isRecipeUnlocked(m.key)) return '🔒 차고';
    const warm = GameState.isWarmSeason();
    if (m.season === 'cold' && warm) return '가을부터';
    if (m.season === 'warm' && !warm) return '봄부터';
    return '';
  },

  draw() {
    const el = document.getElementById('infoBoard');
    if (!el) return;
    const w = GameState.getCurrentFridgeWeight(), max = GameState.getMaxFridgeCapacity();
    el.innerHTML = `
      <div class="ib-book ${this.tab === 'menu' ? 'ib-menu' : 'ib-fridge'}">
        <div class="ib-tabs">
          <button class="ib-tab ${this.tab === 'menu' ? 'on' : ''}" onclick="InfoBoard.setTab('menu')">메뉴판</button>
          <button class="ib-tab ${this.tab === 'fridge' ? 'on' : ''}" onclick="InfoBoard.setTab('fridge')">냉장고 ${w}/${max}g</button>
        </div>
        <button class="ib-close" onclick="InfoBoard.close()">닫기</button>
        ${this.tab === 'menu' ? this.menuHTML() : this.fridgeHTML()}
      </div>`;
  },

  menuHTML() {
    return `<div class="ib-menu-grid">${Pantry.MENUS.map((m) => {
      const why = this.whyNot(m);
      return `<div class="ib-row ${why ? 'off' : ''}">
        <span class="ib-ic">${m.icon}</span><span>${m.name}</span>
        <span class="ib-ing">${m.ing.map((k) => Pantry.ITEMS[k].icon).join('')}</span>
        <b>${why || `${ShopScene.MENU_PRICES[m.key]}원`}</b></div>`;
    }).join('')}</div>`;
  },

  fridgeHTML() {
    const it = Pantry.ITEMS[this.pick];
    const uses = Pantry.MENUS.filter((m) => m.ing.includes(this.pick)).map((m) => m.name);
    const useText = uses.length > 3 ? '붕어빵 · 타코야끼 · 호떡' : uses.join(' · ');
    return `
      <div class="ib-cells">${Object.keys(Pantry.ITEMS).map((k) => {
        const v = Pantry.ITEMS[k], n = Pantry.total(k);
        return `<button class="ib-cell ${k === this.pick ? 'on' : ''} ${n ? '' : 'no'}" onclick="InfoBoard.setPick('${k}')">
          <span class="ib-ic">${v.icon}</span><span>${v.name}</span><b>${n}${v.unit}</b></button>`;
      }).join('')}</div>
      <div class="ib-detail">
        <div class="ib-packs">${Pantry.gradesOf(this.pick).map((g) => {
          const n = Pantry.amount(this.pick, g);
          return `<div class="ib-pack ${n ? '' : 'no'}"><img src="${Pantry.packURL(this.pick, g)}" alt="" draggable="false"/>
            <span>${Pantry.GRADE_NAME[g] || it.name}<b>${n}${it.unit}</b></span></div>`;
        }).join('')}</div>
        <div class="ib-use"><div>${it.per}</div>${useText ? `<small>${useText}</small>` : ''}</div>
      </div>`;
  }
};
