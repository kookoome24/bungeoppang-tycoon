/* =========================================================
   [5단계 재료 손질 - 3대 버그 완벽 수정판] js/prep.js
   - 전체 선택(Ctrl+A) 후 덮어쓰기(Ctrl+V) 하시면 됩니다.
   1. 반죽 완성(90% 이상) 시 스텐볼을 누르면 거품기 대신 즉시 주전자에 담김
   2. 중급 선택 시 하급이 대신 나오는 버그 제거 (선택한 등급만 정확히 차감)
   3. 재료 잔량이 0g일 때 재료가 쏟아지는 모션이 나오지 않도록 원천 차단
   ========================================================= */

(function setupCleanScrollbars() {
  if (!document.getElementById('mobileHideScrollbarStyle')) {
    const st = document.createElement('style');
    st.id = 'mobileHideScrollbarStyle';
    st.textContent = `
      *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
      * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
    `;
    document.head.appendChild(st);
  }
})();

const PrepScene = {
  currentTab: 'batter',       // 'batter' | 'filling' | 'sub1' | 'sub2'
  selectedGrade: 'low',       // 'low' | 'mid' | 'high'
  selectedTool: 'flour',      // 현재 선택된 도구
  fillingType: 'redbean',     // 붕어빵: 'redbean'|'cream'|'pizza' / 타코야끼: 'octopus'|'shrimp'
  bingsuFlavor: 'melonSyrup', // 'melonSyrup' | 'strawSyrup' | 'chocoSyrup'
  animId: null,

  activeTool: null,           // 현재 마우스를 누른 채 작동 중인 도구
  pointerX: 270,
  pointerY: 160,

  bowl: {
    flourG: 0, waterMl: 0, maxVolume: 180,
    qualityWeightedSum: 0, mixProgress: 0,
    isFailed: false, failReason: '', lastWhiskX: null
  },

  piping: { squeezeAccum: 0 },

  odengWork: {
    packLoaded: false, loadedGrade: 'low', progress: 0,
    handleX: 270, handleY: 58,
    guideMsg: '어묵을 골라 도마에 올려요'
  },

  // ★ 현재 선택된 도구와 등급의 재료가 남아있는지 확인하는 함수 (없으면 모션 차단!)
  canUseToolNow(toolName) {
    const rm = GameState.rawMaterials;
    const p = GameState.prepared;
    const g = this.selectedGrade;

    if (toolName === 'flour') {
      return !this.bowl.isFailed && ((rm.flour && rm.flour[g]) || 0) > 0;
    }
    if (toolName === 'water') {
      return !this.bowl.isFailed;
    }
    if (toolName === 'whisk') {
      return !this.bowl.isFailed && (this.bowl.flourG > 0 || this.bowl.waterMl > 0);
    }
    if (toolName === 'piping') {
      const fKey = this.fillingType;
      const maxTub = GameState.getMaxCapacity('tub');
      const tubMap = {
        redbean: 'redbeanTub', cream: 'creamTub', pizza: 'pizzaTub',
        octopus: 'octopusTub', shrimp: 'shrimpTub'
      };
      const curTub = p[tubMap[fKey]] || 0;
      const availG = (rm[fKey] && rm[fKey][g]) || 0;
      return curTub < maxTub && availG > 0;
    }
    if (toolName === 'bingsuIce') {
      const maxCap = GameState.getMaxCapacity('tub');
      return p.shavedIceBowls < maxCap && (rm.ice || 0) > 0;
    }
    if (toolName === 'bingsuSyrup') {
      const maxCap = GameState.getMaxCapacity('tub');
      const sKey = this.bingsuFlavor;
      const mapT = { melonSyrup: 'melonTub', strawSyrup: 'strawTub', chocoSyrup: 'chocoTub' };
      const curTub = p[mapT[sKey]] || 0;
      const availG = (rm[sKey] && rm[sKey].mid) || 0;
      return curTub < maxCap && availG >= 5;
    }
    if (toolName === 'hotteokSugar') {
      const maxCap = GameState.getMaxCapacity('tub');
      const availG = (rm.hotteokSugar && rm.hotteokSugar[g]) || 0;
      return p.hotteokSugarTub < maxCap && availG >= 5;
    }
    if (toolName === 'milkMix') {
      const maxIceCap = GameState.getMaxCapacity('odeng');
      const availG = (rm.milkMix && rm.milkMix.mid) || 0;
      return p.icecreamMixCups < maxIceCap && availG >= 10;
    }
    return true;
  },

  render(stage) {
    GameState.ensureNewMenuSchema();
    TimeManager.stopClock();
    this.currentTab = 'batter';
    this.selectedTool = 'flour';
    this.activeTool = null;
    this.resetBowlState();
    this.odengWork.packLoaded = false;
    this.odengWork.progress = 0;
    this.odengWork.guideMsg = '어묵을 골라 도마에 올려요';

    if (GameState.prepared.mainPanType === 'takoyaki') {
      this.fillingType = 'octopus';
      this.selectedGrade = 'mid';
    } else {
      this.fillingType = 'redbean';
      this.selectedGrade = 'low';
    }

    const lead = GameState.isWarmSeason()
      ? { sub1: ['🍧', '빙수'], sub2: ['🍦', '소프트콘'] }
      : { sub1: ['🍢', '어묵'], sub2: ['🥞', '호떡'] };
    const step = (tab, icon, name) => `
      <button class="pk-step" id="pTab_${tab}" onclick="PrepScene.switchTab('${tab}')">
        <span class="pk-ic" id="pStepIcon_${tab}">${icon}</span>
        <span class="pk-tx">${name}<small id="pStepNum_${tab}"></small><i class="pk-bar"><i id="pStepBar_${tab}"></i></i></span>
      </button>`;

    // 왼쪽: 네 단계와 채운 양 / 가운데: 작업대 / 오른쪽: 지금 단계의 재료 (스크롤 없음)
    stage.innerHTML = `
      <div class="pk-layout">
        <aside class="pk-side pk-left">
          ${step('batter', '🥣', '반죽')}
          ${step('filling', '🫘', '속재료')}
          ${step('sub1', ...lead.sub1)}
          ${step('sub2', ...lead.sub2)}
        </aside>

        <section class="pk-center">
          <canvas id="prepCanvas" width="540" height="360"></canvas>
          <div class="pk-pans">
            <button class="pk-pan" id="panBtn_bungeo" aria-label="붕어빵 틀" onclick="PrepScene.selectMainPan('bungeo')">🐟</button>
            <button class="pk-pan" id="panBtn_takoyaki" aria-label="타코야끼 판" onclick="PrepScene.selectMainPan('takoyaki')">${GameState.isRecipeUnlocked('takoyaki') ? '🐙' : '🔒'}</button>
          </div>
        </section>

        <aside class="pk-side pk-right">
          <div class="pk-shelf" id="prepShelf"></div>
          <div class="pk-links">
            <button class="pk-link" onclick="InfoBoard.open('menu')">📖 메뉴판</button>
            <button class="pk-link" onclick="PrepScene.goBackToMart()">🛒 마트</button>
          </div>
          <button class="pk-go" onclick="PrepScene.finishPrepAndDrive()">🚚 출발 ▶</button>
        </aside>
      </div>
    `;

    this.pickStockedGrade();
    this.renderShelf();
    this.renderSteps();
    this.bindInteractionEvents();
    this.startPrepLoop();
  },

  // 잠긴 설비/레시피를 눌렀을 때 공통 안내
  alertLocked(label) {
    SoundManager.playSFX('error');
    ModalManager.alert(`🔒 [${label}]은(는) 아직 해금되지 않았습니다!\n심야 차고의 [📦 2. 설비 해금 · 보관통 확장] 탭에서 해금해 주세요.`);
  },

  selectMainPan(panType) {
    if (panType === 'takoyaki' && !GameState.isRecipeUnlocked('takoyaki')) {
      this.alertLocked('🐙 타코야끼 판');
      return;
    }
    SoundManager.playSFX('click');
    GameState.prepared.mainPanType = panType;
    this.activeTool = null;
    this.piping.squeezeAccum = 0;

    if (panType === 'takoyaki') {
      this.fillingType = 'octopus';
      this.selectedGrade = 'mid';
    } else {
      this.fillingType = 'redbean';
      this.selectedGrade = 'low';
    }

    this.pickStockedGrade();
    this.renderShelf();
    this.renderSteps();
  },

  resetBowlState() {
    this.bowl = {
      flourG: 0, waterMl: 0, maxVolume: 180,
      qualityWeightedSum: 0, mixProgress: 0,
      isFailed: false, failReason: '', lastWhiskX: null
    };
  },

  switchTab(tab) {
    SoundManager.playSFX('click');
    this.currentTab = tab;
    this.activeTool = null;
    this.piping.squeezeAccum = 0;

    if (tab === 'batter') {
      this.selectedTool = 'flour';
    } else if (tab === 'filling') {
      this.selectedTool = 'piping';
      if (GameState.prepared.mainPanType === 'takoyaki') {
        if (this.fillingType !== 'octopus' && this.fillingType !== 'shrimp') this.fillingType = 'octopus';
        this.selectedGrade = 'mid';
      } else {
        if (this.fillingType === 'octopus' || this.fillingType === 'shrimp') this.fillingType = 'redbean';
        if (this.fillingType === 'pizza') this.selectedGrade = 'mid';
      }
    } else if (tab === 'sub1') {
      this.selectedTool = GameState.isWarmSeason() ? 'bingsuSyrup' : 'odeng';
    } else if (tab === 'sub2') {
      this.selectedTool = GameState.isWarmSeason() ? 'milkMix' : 'hotteokSugar';
      if (GameState.isWarmSeason()) this.selectedGrade = 'mid';
      else if (this.selectedGrade === 'mid') this.selectedGrade = 'low';
    }

    this.pickStockedGrade();
    this.renderShelf();
    this.renderSteps();
  },

  selectGrade(grade) {
    SoundManager.playSFX('click');
    this.selectedGrade = grade;
    this.piping.squeezeAccum = 0;
    this.renderShelf();
  },

  selectFillingType(type) {
    if (type === 'pizza' && !GameState.isRecipeUnlocked('pizza')) {
      this.alertLocked('🍕 피자붕어빵 레시피');
      return;
    }
    SoundManager.playSFX('click');
    this.fillingType = type;
    this.selectedTool = 'piping';
    this.activeTool = null;
    this.piping.squeezeAccum = 0;

    if (type === 'pizza' || type === 'octopus' || type === 'shrimp') {
      this.selectedGrade = 'mid';
    } else if (this.selectedGrade === 'mid') {
      this.selectedGrade = 'low';
    }
    this.pickStockedGrade();
    this.renderShelf();
  },

  selectBingsuFlavor(flavorKey) {
    if (!GameState.isRecipeUnlocked(flavorKey)) {
      this.alertLocked('🍓 프리미엄 딸기·초코빙수 레시피');
      return;
    }
    SoundManager.playSFX('click');
    this.bingsuFlavor = flavorKey;
    this.selectedTool = 'bingsuSyrup';
    this.activeTool = null;
    this.selectedGrade = 'mid';
    this.renderShelf();
  },

  startShelfDrag(e, toolName, grade) {
    e.preventDefault();
    if (grade) {
      if (this.selectedGrade !== grade) this.piping.squeezeAccum = 0;
      this.selectedGrade = grade;
    }
    this.selectedTool = toolName;
    this.bowl.lastWhiskX = null;

    // ★ 재료가 남아있을 때만 드래그 모션(activeTool)을 활성화!
    if (this.canUseToolNow(toolName)) {
      SoundManager.playSFX('click');
      this.activeTool = toolName;
    } else {
      SoundManager.playSFX('error');
      this.activeTool = null;
    }

    const cvs = document.getElementById('prepCanvas');
    if (cvs && e.clientX !== undefined) {
      const pos = this.toWorkCoords(e);
      this.pointerX = pos.x;
      this.pointerY = pos.y;
    }
    this.renderShelf();
  },

  // 지금 단계에서 쓰는 재료 (얼음 · 물 · 거품기 제외)
  shelfItemKey() {
    const warm = GameState.isWarmSeason();
    if (this.currentTab === 'batter') return 'flour';
    if (this.currentTab === 'filling') return this.fillingType;
    if (this.currentTab === 'sub1') return warm ? this.bingsuFlavor : 'odengPack';
    return warm ? 'milkMix' : 'hotteokSugar';
  },

  // 고른 등급을 팔지 않거나 다 떨어졌으면, 남아 있는 등급으로 바꿔 둠
  pickStockedGrade() {
    const key = this.shelfItemKey(), gs = Pantry.gradesOf(key);
    if (gs.some((g) => Pantry.slot(g) === this.selectedGrade && Pantry.amount(key, g) > 0)) return;
    this.selectedGrade = Pantry.slot(gs.find((g) => Pantry.amount(key, g) > 0) || gs[0]);
  },

  // 오른쪽 재료 칸: 구조가 바뀔 때만 새로 그리고, 붓는 동안에는 숫자만 바꿈
  renderShelf() {
    const box = document.getElementById('prepShelf');
    if (!box) return;
    const warm = GameState.isWarmSeason(), tab = this.currentTab, b = this.bowl;
    const lockedSub2 = tab === 'sub2' && !GameState.isRecipeUnlocked(warm ? 'icecream' : 'hotteok');
    const key = this.shelfItemKey();
    const tool = { batter: 'flour', filling: 'piping', sub1: 'bingsuSyrup', sub2: warm ? 'milkMix' : 'hotteokSugar' }[tab];
    const isOdeng = tab === 'sub1' && !warm;

    const card = (k, g, down, name) => `
      <button class="pk-card pk-${g}" data-k="${k}" data-g="${g}" ${down}>
        <img src="${Pantry.packURL(k, g)}" alt="" draggable="false"/><span>${name}<b></b></span>
      </button>`;
    const kinds = (list, cur, fn) => `<div class="pk-kinds">${list.map((k) => `
      <button class="pk-kind ${k === cur ? 'on' : ''}" onclick="PrepScene.${fn}('${k}')">
        <span class="pk-ic">${GameState.isRecipeUnlocked(k) ? Pantry.ITEMS[k].icon : '🔒'}</span>${Pantry.ITEMS[k].name}</button>`).join('')}</div>`;
    const cards = () => Pantry.gradesOf(key).map((g) => card(key, g,
      isOdeng ? `onclick="PrepScene.selectGrade('${g}')"` : `onpointerdown="PrepScene.startShelfDrag(event, '${tool}', '${Pantry.slot(g)}')"`,
      Pantry.GRADE_NAME[g] || Pantry.ITEMS[key].name)).join('');

    const sig = [tab, warm, lockedSub2, key, Pantry.gradesOf(key).join(), GameState.prepared.mainPanType].join('|');
    if (box.dataset.sig !== sig || !box.firstElementChild) {
      box.dataset.sig = sig;
      let html = '';
      if (lockedSub2) {
        html = `<div class="pk-locked"><span class="pk-ic">🔒</span>심야 차고에서<br/>열 수 있어요</div>`;
      } else if (tab === 'batter') {
        html = `${cards()}
          <div class="pk-tools">
            <button class="pk-tool" data-tool="water" onpointerdown="PrepScene.startShelfDrag(event, 'water', null)"><span class="pk-ic">💧</span>물</button>
            <button class="pk-tool" data-tool="whisk" onpointerdown="PrepScene.startShelfDrag(event, 'whisk', null)"><span class="pk-ic">🥄</span>젓기</button>
            <button class="pk-do good" data-do="pour" onclick="PrepScene.pourBowlIntoKettle()">🥣 반죽 담기</button>
            <button class="pk-do bad" data-do="discard" onclick="PrepScene.discardFailedBowl()">🗑️ 버리기</button>
          </div>`;
      } else if (tab === 'filling') {
        html = kinds(this.fillingKinds(), this.fillingType, 'selectFillingType') + cards();
      } else if (isOdeng) {
        html = `${cards()}<div class="pk-tools"><button class="pk-do good" data-do="odeng" onclick="PrepScene.openOdengPack()">도마에 올리기</button></div>`;
      } else if (tab === 'sub1') {
        html = card('ice', 'single', `onpointerdown="PrepScene.startShelfDrag(event, 'bingsuIce', null)"`, '얼음')
          + kinds(['melonSyrup', 'strawSyrup', 'chocoSyrup'], this.bingsuFlavor, 'selectBingsuFlavor') + cards();
      } else {
        html = cards();
      }
      box.innerHTML = html;
    }

    // 숫자 · 고른 칸 표시
    box.querySelectorAll('.pk-card').forEach((el) => {
      const k = el.dataset.k, g = el.dataset.g, n = Pantry.amount(k, g), num = el.querySelector('b');
      const text = `${n}${Pantry.ITEMS[k].unit}`;
      if (num.textContent !== text) num.textContent = text;
      el.classList.toggle('no', n <= 0);
      const on = k === 'ice' ? this.selectedTool === 'bingsuIce'
        : (tab === 'batter' ? this.selectedTool === 'flour' : this.selectedTool !== 'bingsuIce') && this.selectedGrade === Pantry.slot(g);
      el.classList.toggle('sel', on);
    });
    if (tab === 'batter') {
      const ready = b.mixProgress >= 90 && !b.isFailed, next = this.nextBatterTool();
      box.querySelectorAll('.pk-tool').forEach((el) => {
        el.classList.toggle('hide', ready || b.isFailed);
        el.classList.toggle('sel', this.selectedTool === el.dataset.tool);
        el.classList.toggle('next', next === el.dataset.tool && this.selectedTool !== el.dataset.tool);
      });
      box.querySelector('[data-do="pour"]').classList.toggle('hide', !ready);
      box.querySelector('[data-do="discard"]').classList.toggle('hide', !b.isFailed);
    }
    if (isOdeng) box.querySelector('[data-do="odeng"]').disabled = this.odengWork.packLoaded;
  },

  fillingKinds() {
    return GameState.prepared.mainPanType === 'takoyaki' ? ['octopus', 'shrimp'] : ['redbean', 'cream', 'pizza'];
  },

  // 다음에 쓸 도구 (살짝 깜빡여서 알려 줌)
  nextBatterTool() {
    const b = this.bowl;
    if (b.isFailed || b.flourG < 10) return null;
    const visc = this.getBowlViscosity();
    if (b.waterMl <= 0 || visc > 78) return 'water';
    return visc >= 22 ? 'whisk' : null;
  },

  getBowlViscosity() {
    const b = this.bowl;
    if (b.flourG === 0 && b.waterMl === 0) return 0;
    if (b.waterMl === 0) return 100;
    return Math.round((b.flourG / (b.flourG + b.waterMl)) * 100);
  },

  // 잠깐 보여주는 안내 (볼이 가득 찼을 때 등)
  showBowlHint(text) {
    this.bowlHint = { text, until: performance.now() + 2200 };
    SoundManager.playSFX('error');
  },

  // 오늘 장사할 동네 손님이 좋아하는 농도 [아래, 위]
  cityViscosity() {
    const city = (typeof DriveScene !== 'undefined' && DriveScene.CITIES[GameState.currentCityKey || 'rural']) || null;
    return (city && city.prefViscosity) || null;
  },

  // 아래 안내 한 줄: 지금 할 일 하나만
  getMixingStatusMessage() {
    const b = this.bowl, visc = this.getBowlViscosity(), pref = this.cityViscosity();
    if (b.isFailed) return `💥 ${b.failReason} 버리고 다시 해요`;
    if (this.bowlHint && performance.now() < this.bowlHint.until) return this.bowlHint.text;
    if (b.mixProgress > 122) return '⚠️ 그만 저어요! 볼을 눌러 담으세요';
    if (b.mixProgress >= 90) return '🌟 완성! 볼을 누르면 담겨요';
    if (b.flourG === 0 && b.waterMl === 0) {
      if (GameState.prepared.batterAmount >= GameState.getMaxCapacity('kettle')) return '✨ 반죽이 가득 찼어요';
      return Pantry.total('flour') > 0 ? '밀가루를 볼 위로 끌어서 꾹!' : '밀가루가 없어요. 마트에서 사 오세요';
    }
    if (b.flourG < 10) return '밀가루를 조금 더 넣어요';
    if (b.waterMl === 0) return '이제 물을 볼 위로 끌어서 꾹!';
    if (visc < 22) return '너무 묽어요. 밀가루를 더 넣어요';
    if (visc > 78) return '너무 되직해요. 물을 더 넣어요';
    if (b.mixProgress > 0) return '좋아요, 좌우로 계속 저어요';
    if (pref && (visc < pref[0] || visc > pref[1])) return '초록 칸에 맞추면 손님이 더 좋아해요';
    return '딱 좋아요! 거품기로 좌우로 저어요';
  },

  triggerBowlFailure(reason) {
    const b = this.bowl;
    if (b.isFailed) return;
    SoundManager.playSFX('error');
    b.isFailed = true;
    this.activeTool = null;
    b.failReason = reason;
    this.renderShelf();
  },

  discardFailedBowl() {
    SoundManager.playSFX('click');
    const lostCost = Math.round(this.bowl.flourG * 15);
    GameState.dailyExpenses.wasteCost = (GameState.dailyExpenses.wasteCost || 0) + lostCost;
    this.resetBowlState();
    this.selectedTool = 'flour';
    this.renderShelf();
    this.renderSteps();
  },

  pourBowlIntoKettle() {
    const b = this.bowl;
    if (b.isFailed) return;
    if (b.flourG < 10) {
      SoundManager.playSFX('error');
      ModalManager.alert('밀가루가 너무 적어요. 10g 넘게 넣어 주세요.');
      return;
    }
    if (b.mixProgress < 90) {
      SoundManager.playSFX('error');
      ModalManager.alert('아직 반죽이 완성되지 않았습니다!');
      return;
    }

    const visc = this.getBowlViscosity();
    if (visc < 22 || visc > 78) {
      this.triggerBowlFailure(visc < 22 ? '물이 너무 많았어요.' : '물이 모자랐어요.');
      return;
    }

    const maxKettle = GameState.getMaxCapacity('kettle');
    const curKettle = GameState.prepared.batterAmount;
    if (curKettle >= maxKettle) {
      SoundManager.playSFX('error');
      ModalManager.alert(`반죽 주전자가 가득 찼습니다! (최대 ${maxKettle}회분)`);
      return;
    }

    const madeServings = Math.max(1, Math.floor(b.flourG / 2));
    const actualAdd = Math.min(madeServings, maxKettle - curKettle);
    const bowlAvgQ = b.flourG > 0 ? (b.qualityWeightedSum / b.flourG) : 1.0;

    const totalServings = curKettle + actualAdd;
    GameState.prepared.batterViscosity = Math.round(
      (GameState.prepared.batterViscosity * curKettle + visc * actualAdd) / totalServings
    );
    GameState.prepared.batterQuality = Number(
      ((GameState.prepared.batterQuality * curKettle + bowlAvgQ * actualAdd) / totalServings).toFixed(2)
    );
    GameState.prepared.batterAmount = totalServings;

    SoundManager.playSFX('fanfare');
    this.activeTool = null;
    this.selectedTool = 'flour';
    this.resetBowlState();
    this.renderShelf();
    this.renderSteps();
  },

  openOdengPack() {
    const rm = GameState.rawMaterials;
    const maxOdeng = GameState.getMaxCapacity('odeng');
    if (GameState.prepared.odengSkewers + 12 > maxOdeng) {
      SoundManager.playSFX('error');
      ModalManager.alert(`어묵통 최대 용량(${maxOdeng}꼬치)을 초과합니다!`);
      return;
    }
    if ((rm.odengPack[this.selectedGrade] || 0) <= 0) {
      SoundManager.playSFX('error');
      ModalManager.alert('선택한 등급의 어묵 봉지가 냉장고에 없습니다!');
      return;
    }

    SoundManager.playSFX('click');
    rm.odengPack[this.selectedGrade] -= 1;
    this.odengWork.packLoaded = true;
    this.odengWork.loadedGrade = this.selectedGrade;
    this.odengWork.progress = 0;
    this.odengWork.handleX = 270;
    this.odengWork.handleY = 58;
    this.odengWork.guideMsg = '손잡이를 잡고 아래로 쭉 내려요';
    this.renderShelf();
    this.renderSteps();
  },

  bindInteractionEvents() {
    const cvs = document.getElementById('prepCanvas');
    if (!cvs) return;

    // 캔버스가 화면 비율에 맞춰 늘어나도 작업대(540×360) 기준 좌표로 변환
    const toCanvasCoords = (e) => this.toWorkCoords(e);

    cvs.onpointerdown = (e) => {
      e.preventDefault();
      const pos = toCanvasCoords(e);
      this.pointerX = pos.x;
      this.pointerY = pos.y;

      // ★ 수정 1: 반죽이 90% 이상 완성되었을 때 스텐볼을 누르면 거품기 상관없이 즉시 주전자에 담기!
      if (this.currentTab === 'batter' && !this.bowl.isFailed && this.bowl.mixProgress >= 90) {
        if (pos.x >= 125 && pos.x <= 415 && pos.y >= 115 && pos.y <= 285) {
          this.activeTool = null;
          this.pourBowlIntoKettle();
          return;
        }
      }

      // ★ 수정 3: 캔버스를 직접 누를 때도 재료 잔량이 있을 때만(canUseToolNow) 모션이 켜지도록 제한!
      let candidateTool = null;
      if (this.currentTab === 'batter') {
        candidateTool = this.selectedTool || 'flour';
        this.bowl.lastWhiskX = pos.x;
      } else if (this.currentTab === 'filling') {
        candidateTool = 'piping';
      } else if (this.currentTab === 'sub1') {
        if (!GameState.isWarmSeason() && this.odengWork.packLoaded) {
          this.activeTool = 'odeng';
          SoundManager.playSFX('click');
          return;
        } else if (GameState.isWarmSeason()) {
          candidateTool = this.selectedTool || 'bingsuSyrup';
        }
      } else if (this.currentTab === 'sub2') {
        candidateTool = GameState.isWarmSeason() ? 'milkMix' : 'hotteokSugar';
      }

      if (candidateTool && this.canUseToolNow(candidateTool)) {
        this.activeTool = candidateTool;
      } else {
        this.activeTool = null;
      }
    };

    window.onpointermove = (e) => {
      if (SceneManager.currentScene !== 'prep') return;
      const pos = toCanvasCoords(e);
      this.pointerX = pos.x;
      this.pointerY = pos.y;

      if (!this.activeTool) return;

      if (this.currentTab === 'batter' && this.activeTool === 'whisk' && !this.bowl.isFailed) {
        const b = this.bowl;
        if (pos.x >= 110 && pos.x <= 430 && pos.y >= 95 && pos.y <= 290) {
          if (b.flourG <= 0) return;
          if (b.waterMl <= 0) {
            this.triggerBowlFailure('물 없이 저었어요.');
            return;
          }
          const dx = Math.abs(pos.x - (b.lastWhiskX ?? pos.x));
          b.lastWhiskX = pos.x;

          if (dx > 1.5) {
            const wasReady = b.mixProgress >= 90;
            b.mixProgress += Math.min(2.2, dx * 0.08);
            if (Math.random() < 0.12) SoundManager.playSFX('whisk');

            const visc = this.getBowlViscosity();
            if (b.mixProgress >= 55 && (visc < 22 || visc > 78)) {
              this.triggerBowlFailure(visc < 22 ? '물이 너무 많았어요.' : '물이 모자랐어요.');
              return;
            }
            if (b.mixProgress >= 135) {
              this.triggerBowlFailure('너무 오래 저었어요.');
              return;
            }
            if (!wasReady && b.mixProgress >= 90) {
              SoundManager.playSFX('ready');
              this.renderShelf();
            }
          }
        }
      }

      if (this.currentTab === 'sub1' && !GameState.isWarmSeason() && this.activeTool === 'odeng' && this.odengWork.packLoaded) {
        const ow = this.odengWork;
        const targetY = Math.max(58, Math.min(278, pos.y));
        const dy = targetY - ow.handleY;

        if (dy > 0) {
          ow.guideMsg = '좋아요, 끝까지 내려요!';
          ow.handleY += Math.min(dy, 2.6);
          ow.progress = Math.min(100, Math.round(((ow.handleY - 58) / 216) * 100));
          ow.handleX = 270 + Math.sin((ow.progress / 100) * Math.PI * 5) * 42;
          if (ow.progress >= 100) this.completeOdengPack();
        }
      }
    };

    window.onpointerup = () => {
      this.activeTool = null;
      this.renderShelf();
    };
  },

  completeOdengPack() {
    const ow = this.odengWork;
    if (!ow.packLoaded) return;
    ow.packLoaded = false;
    this.activeTool = null;
    ow.progress = 100;
    ow.guideMsg = '✨ 어묵 12꼬치 완성!';

    const gScore = GameState.getGradePoint(ow.loadedGrade);
    const cur = GameState.prepared.odengSkewers;
    GameState.prepared.odengQuality = Number(
      ((GameState.prepared.odengQuality * cur + gScore * 12) / (cur + 12)).toFixed(2)
    );
    GameState.prepared.odengSkewers += 12;

    SoundManager.playSFX('fanfare');
    this.renderShelf();
    this.renderSteps();
  },

  startPrepLoop() {
    const cvs = document.getElementById('prepCanvas');
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    let tick = 0;
    let lastTs = performance.now(), acc = 0;

    const loop = () => {
      if (SceneManager.currentScene !== 'prep') return;
      // ★ 프레임 속도 독립: 화면이 60Hz든 120Hz든 1초에 60번만 재료가 부어짐
      const nowTs = performance.now();
      acc += Math.min(100, nowTs - lastTs) / (1000 / 60);
      lastTs = nowTs;
      let steps = 0;
      while (acc >= 1 && steps < 6) { acc -= 1; steps++; tick++; this.prepLogicStep(tick); }
      if (acc > 6) acc = 0;
      this.drawPrepCanvas(ctx, cvs, tick);
      this.animId = requestAnimationFrame(loop);
    };
    loop();
  },

  // 1/60초마다 한 번씩 실행되는 재료 붓기·짜기 규칙
  prepLogicStep(tick) {
    {

      // ★ 작동 중이던 재료가 바닥나면 즉시 모션(activeTool) 자동 중지!
      if (this.activeTool && this.activeTool !== 'odeng' && !this.canUseToolNow(this.activeTool)) {
        this.activeTool = null;
      }

      const rm = GameState.rawMaterials;
      const p = GameState.prepared;
      const isOverCenter = (this.pointerX >= 100 && this.pointerX <= 440 && this.pointerY >= 20 && this.pointerY <= 300);

      // [탭 1] 반죽 (선택한 등급의 밀가루만 정확히 차감)
      if (this.currentTab === 'batter' && !this.bowl.isFailed && isOverCenter) {
        const b = this.bowl;
        // ★ 볼이 넘치기 전에 자동으로 멈춤 (밀가루는 물 넣을 자리를 남기고 최대 140g)
        const flourCap = Math.min(Math.round(b.maxVolume * 0.78), b.maxVolume - b.waterMl);
        if (this.activeTool === 'flour' && tick % 3 === 0) {
          if (b.flourG >= flourCap) {
            this.activeTool = null;
            this.showBowlHint('밀가루는 여기까지! 이제 물을 부어요');
            this.renderShelf(); this.renderSteps();
          } else if ((rm.flour[this.selectedGrade] || 0) > 0) {
            rm.flour[this.selectedGrade] -= 1;
            b.flourG += 1;
            if (tick % 12 === 0) SoundManager.playSFX('flour');
            b.qualityWeightedSum += GameState.getGradePoint(this.selectedGrade);
            if (b.mixProgress > 0) b.mixProgress = Math.max(0, b.mixProgress - 1.0);
            if ((rm.flour[this.selectedGrade] || 0) <= 0) this.activeTool = null;
            if (tick % 6 === 0 || !this.activeTool) { this.renderShelf(); this.renderSteps(); }
          } else {
            this.activeTool = null;
          }
        } else if (this.activeTool === 'water' && tick % 3 === 0) {
          if (b.flourG + b.waterMl >= b.maxVolume) {
            this.activeTool = null;
            this.showBowlHint('볼이 꽉 찼어요! 이제 저어 주세요');
          } else {
            b.waterMl += 1;
            if (tick % 9 === 0) SoundManager.playSFX('water');
            if (b.mixProgress > 0) b.mixProgress = Math.max(0, b.mixProgress - 1.0);
          }
        }
      }

      // ★ [탭 2] 붕어빵 속재료(팥·슈·피자) & 타코야끼 속재료(문어·새우)
      // (수정 2: 다른 등급을 끌어다 쓰는 코드를 제거하고 오직 선택한 등급 this.selectedGrade만 차감!)
      if (this.currentTab === 'filling' && this.activeTool === 'piping' && isOverCenter && tick % 3 === 0) {
        const fKey = this.fillingType;
        const maxTub = GameState.getMaxCapacity('tub');
        const tubMap = {
          redbean: 'redbeanTub', cream: 'creamTub', pizza: 'pizzaTub',
          octopus: 'octopusTub', shrimp: 'shrimpTub'
        };
        const qualMap = {
          redbean: 'redbeanQuality', cream: 'creamQuality', pizza: 'pizzaQuality',
          octopus: 'octopusQuality', shrimp: 'shrimpQuality'
        };
        const tField = tubMap[fKey];
        const qField = qualMap[fKey];
        const curTub = p[tField] || 0;
        const useGrade = this.selectedGrade;

        if (curTub < maxTub && (rm[fKey][useGrade] || 0) >= 1) {
          rm[fKey][useGrade] -= 1;
          this.piping.squeezeAccum += 50;
          if (this.piping.squeezeAccum >= 100) {
            this.piping.squeezeAccum = 0;
            const gPt = GameState.getGradePoint(useGrade);
            p[qField] = Number((((p[qField] || 0) * curTub + gPt) / (curTub + 1)).toFixed(2));
            p[tField] = curTub + 1;
            SoundManager.playSFX('drop');
          }
          if ((rm[fKey][useGrade] || 0) <= 0 || p[tField] >= maxTub) {
            this.activeTool = null;
          }
          this.renderShelf();
          this.renderSteps();
        } else {
          this.activeTool = null;
        }
      }

      // [탭 3 - 여름] 과일빙수 얼음 갈기 & 3맛 시럽 채우기
      if (this.currentTab === 'sub1' && GameState.isWarmSeason() && isOverCenter) {
        const maxCap = GameState.getMaxCapacity('tub');
        if (this.activeTool === 'bingsuIce') {
          if (p.shavedIceBowls < maxCap && (rm.ice || 0) > 0) {
            rm.ice -= 1;
            p.shavedIceBowls = Math.min(maxCap, p.shavedIceBowls + 12);
            this.activeTool = null;
            SoundManager.playSFX('fanfare');
            this.renderShelf();
            this.renderSteps();
          } else {
            this.activeTool = null;
          }
        } else if (this.activeTool === 'bingsuSyrup' && tick % 4 === 0) {
          const sKey = this.bingsuFlavor;
          const mapT = { melonSyrup: 'melonTub', strawSyrup: 'strawTub', chocoSyrup: 'chocoTub' };
          const tField = mapT[sKey];
          if ((p[tField] || 0) < maxCap && (rm[sKey].mid || 0) >= 2) {
            rm[sKey].mid -= 2;
            p[tField] = (p[tField] || 0) + 1;
            SoundManager.playSFX('drop');
            if ((rm[sKey].mid || 0) < 2 || p[tField] >= maxCap) this.activeTool = null;
            this.renderShelf();
            this.renderSteps();
          } else {
            this.activeTool = null;
          }
        }
      }

      // [탭 4 - 겨울 호떡꿀설탕(선택한 등급만 정확히 차감) / 여름 소프트원액]
      if (this.currentTab === 'sub2' && isOverCenter && tick % 4 === 0) {
        const maxCap = GameState.getMaxCapacity('tub');
        if (!GameState.isWarmSeason() && this.activeTool === 'hotteokSugar') {
          const g = this.selectedGrade;
          if (p.hotteokSugarTub < maxCap && (rm.hotteokSugar[g] || 0) >= 2) {
            rm.hotteokSugar[g] -= 2;
            const gPt = GameState.getGradePoint(g);
            const curH = p.hotteokSugarTub;
            p.hotteokQuality = Number((((p.hotteokQuality || 0) * curH + gPt) / (curH + 1)).toFixed(2));
            p.hotteokSugarTub += 1;
            SoundManager.playSFX('drop');
            if ((rm.hotteokSugar[g] || 0) < 2 || p.hotteokSugarTub >= maxCap) this.activeTool = null;
            this.renderShelf();
            this.renderSteps();
          } else {
            this.activeTool = null;
          }
        } else if (GameState.isWarmSeason() && this.activeTool === 'milkMix') {
          const maxIceCap = GameState.getMaxCapacity('odeng');
          if (p.icecreamMixCups < maxIceCap && (rm.milkMix.mid || 0) >= 4) {
            rm.milkMix.mid -= 4;
            p.icecreamMixCups += 1;
            SoundManager.playSFX('drop');
            if ((rm.milkMix.mid || 0) < 4 || p.icecreamMixCups >= maxIceCap) this.activeTool = null;
            this.renderShelf();
            this.renderSteps();
          } else {
            this.activeTool = null;
          }
        }
      }

    }
  },

  // (그림 그리기 함수들은 js/prep_art.js 로 옮겼습니다)

  // 왼쪽 네 단계: 채운 양 · 막대 · 지금 단계 표시
  renderSteps() {
    if (!document.getElementById('pTab_batter')) return;
    const p = GameState.prepared, warm = GameState.isWarmSeason(), isTako = p.mainPanType === 'takoyaki';
    const maxKettle = GameState.getMaxCapacity('kettle'), maxTub = GameState.getMaxCapacity('tub'), maxOdeng = GameState.getMaxCapacity('odeng');
    const fill = isTako ? p.octopusTub + p.shrimpTub : p.redbeanTub + p.creamTub + p.pizzaTub;
    const sub2Open = GameState.isRecipeUnlocked(warm ? 'icecream' : 'hotteok');
    const rows = {
      batter: [p.batterAmount, maxKettle],
      filling: [fill, maxTub, `${fill}개`],
      sub1: warm ? [p.shavedIceBowls, maxTub] : [p.odengSkewers, maxOdeng],
      sub2: warm ? [p.icecreamMixCups, maxOdeng, sub2Open ? null : '🔒'] : [p.hotteokSugarTub, maxTub, sub2Open ? null : '🔒']
    };
    Object.keys(rows).forEach((t) => {
      const [v, max, text] = rows[t], num = document.getElementById(`pStepNum_${t}`), label = text || `${v}/${max}`;
      if (num.dataset.t !== label) { num.dataset.t = label; num.textContent = label; }
      document.getElementById(`pStepBar_${t}`).style.width = `${Math.min(100, Math.round((v / max) * 100))}%`;
      document.getElementById(`pTab_${t}`).classList.toggle('on', t === this.currentTab);
    });
    const ic = document.getElementById('pStepIcon_filling'), want = isTako ? '🐙' : '🫘';
    if (ic.dataset.t !== want) { ic.dataset.t = want; ic.textContent = want; }
    ['bungeo', 'takoyaki'].forEach((k) => document.getElementById(`panBtn_${k}`).classList.toggle('on', p.mainPanType === k));
  },

  goBackToMart() {
    if (this.animId) cancelAnimationFrame(this.animId);
    window.onpointermove = null;
    window.onpointerup = null;
    SoundManager.playSFX('click');
    SaveManager.saveGame();
    SceneManager.changeScene('mart');
  },

  finishPrepAndDrive() {
    const p = GameState.prepared;
    const goDrive = () => {
      if (this.animId) cancelAnimationFrame(this.animId);
      window.onpointermove = null;
      window.onpointerup = null;
      SoundManager.playSFX('click');
      SaveManager.saveGame();
      SceneManager.changeScene('drive');
    };

    const hasAnyMenu =
      p.batterAmount > 0 || p.odengSkewers > 0 || p.shavedIceBowls > 0 || p.icecreamMixCups > 0;

    if (!hasAnyMenu) {
      ModalManager.confirm(
        '아직 준비한 메뉴가 없어요.\n그래도 출발할까요?',
        goDrive
      );
    } else {
      goDrive();
    }
  }
};
