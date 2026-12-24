/* =========================================================
   [8단계 본 영업 - 호떡 전용 도구바(반죽·꿀설탕·🔘호떡누르개) 완벽 적용판] js/shop.js
   - 전체 선택(Ctrl+A) 후 덮어쓰기(Ctrl+V) 하시면 됩니다.
   - 탭 1 (메인 철판): [🐟붕어빵(팥·슈·피자 + 🥢꼬챙이)] 또는 [🐙타코야끼(문어·새우 + 🥢꼬챙이)]
   - 탭 2 (계절 서브 1): 동절기 [🍢어묵] / 하절기 [🍧과일빙수(메론·딸기·초코)]
   - 탭 3 (계절 서브 2): 동절기 [🥞호떡(🫖반죽 · 🥞꿀설탕 · 🔘호떡누르개)] / 하절기 [🍦소프트콘]
   ========================================================= */

(function injectBungeoVisualStyles() {
  if (document.getElementById('bungeoVisualCookStyle')) return;
  const st = document.createElement('style');
  st.id = 'bungeoVisualCookStyle';
  st.textContent = `
    @keyframes bungeoFlip3D {
      0%   { transform: perspective(220px) rotateX(0deg) scale(1); }
      50%  { transform: perspective(220px) rotateX(90deg) scale(1.18); }
      100% { transform: perspective(220px) rotateX(0deg) scale(1); }
    }
    @keyframes hotteokPressSquash {
      0%   { transform: scale(0.75, 1.15); }
      45%  { transform: scale(1.22, 0.72); }
      100% { transform: scale(1, 1); }
    }
    .bungeo-flip-anim { animation: bungeoFlip3D 0.36s ease-in-out; }
    .hotteok-press-anim { animation: hotteokPressSquash 0.32s ease-out; }
    .bungeo-mold-cavity {
      width: 96px; height: 36px; border-radius: 20px 26px 26px 20px;
      background: #181420; border: 2px inset #4a3e66; position: relative;
      display: flex; justify-content: center; align-items: center;
      box-shadow: inset 0 3px 6px rgba(0,0,0,0.85);
    }
    .tako-mold-cavity {
      width: 44px; height: 40px; border-radius: 50%;
      background: #181420; border: 2px inset #4a3e66; position: relative;
      display: flex; justify-content: center; align-items: center;
      box-shadow: inset 0 3px 6px rgba(0,0,0,0.85);
    }
    .hotteok-pan-cavity {
      width: 86px; height: 36px; border-radius: 50%;
      background: #181420; border: 2px inset #4a3e66; position: relative;
      display: flex; justify-content: center; align-items: center;
      box-shadow: inset 0 3px 6px rgba(0,0,0,0.85);
    }
    .bungeo-batter-body {
      width: 82px; height: 28px; border-radius: 16px 22px 22px 16px;
      position: relative; display: flex; justify-content: center; align-items: center;
    }
    .tako-batter-ball {
      width: 36px; height: 34px; border-radius: 50%;
      position: relative; display: flex; justify-content: center; align-items: center;
    }
    .bungeo-batter-tail {
      position: absolute; right: -8px; width: 12px; height: 20px;
      clip-path: polygon(0 20%, 100% 0, 100% 100%, 0 80%);
    }
    .bungeo-filling-dollop {
      width: 22px; height: 14px; border-radius: 50%;
      box-shadow: 0 2px 3px rgba(0,0,0,0.6), inset 0 2px 2px rgba(255,255,255,0.35);
      z-index: 2;
    }
    .bungeo-back-scales {
      font-size: max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); font-weight: bold; color: rgba(60, 25, 5, 0.75);
      user-select: none; pointer-events: none;
    }
  `;
  document.head.appendChild(st);
})();

const ShopScene = {
  animId: null,
  workTab: 'main',           // 'main' | 'sub1' | 'sub2'
  activeTool: 'kettle',      // 메인 철판 도구
  hotteokTool: 'kettle',     // ★ 호떡 전용 도구: 'kettle'(반죽) | 'sugar'(꿀설탕) | 'presser'(🔘누르개)
  bingsuSyrupTool: 'melon',  // 'melon' | 'straw' | 'choco'
  isPointerDownOnMolds: false,
  isPointerDownOnSub2: false,

  worldWidth: 1600,
  myTruckX: 780,
  camX: 430,
  camTargetX: 430,
  isDraggingStreet: false,
  dragStartX: 0,
  camStartX: 0,

  molds: [],
  sub1Slots: [], // 동절기: 어묵 8칸 / 하절기: 과일빙수 8칸
  sub2Slots: [], // 동절기: 호떡 8구 / 하절기: 소프트아이스크림 8칸

  tray: {
    redbean: 0, cream: 0, pizza: 0,
    octopus: 0, shrimp: 0,
    odeng: 0, hotteok: 0,
    melon: 0, straw: 0, choco: 0,
    icecream: 0
  },

  climateFuel: 0,
  pedestrians: [],
  customers: [],
  MAX_CUSTOMERS: 6,  // 한 번에 줄 설 수 있는 손님 수
  // n번째 손님이 서는 거리 위 x 위치 (트럭 앞에 촘촘히, 난로와 겹치지 않게)
  queueX(n) { return this.myTruckX - 122 + n * 56; },
  rivalTrucks: [],
  floatingReactions: [],
  pedSpawnTimer: 20,
  soldOutModalShown: false,

  MENU_PRICES: {
    redbean:  300,
    cream:    350,
    pizza:    450,
    octopus:  400,
    shrimp:   450,
    odeng:    300,
    hotteok:  400,
    melon:    500,
    straw:    500,
    choco:    550,
    icecream: 450
  },

  MENU_META: {
    redbean:  { label: '팥붕',     icon: '🫘', color: '#e07a5f' },
    cream:    { label: '슈붕',     icon: '🍮', color: '#ffd166' },
    pizza:    { label: '피자붕',   icon: '🍕', color: '#ff4d6d' },
    octopus:  { label: '문어타코', icon: '🐙', color: '#9b5de5' },
    shrimp:   { label: '새우타코', icon: '🦐', color: '#ff9f1c' },
    odeng:    { label: '어묵',     icon: '🍢', color: '#f4a261' },
    hotteok:  { label: '호떡',     icon: '🥞', color: '#ffbe0b' },
    melon:    { label: '메론빙수', icon: '🍈', color: '#80ed99' },
    straw:    { label: '딸기빙수', icon: '🍓', color: '#ff8fa3' },
    choco:    { label: '초코빙수', icon: '🍫', color: '#b8add1' },
    icecream: { label: '소프트콘', icon: '🍦', color: '#72efdd' }
  },

  // ★ 7시간 밸런스: 손님 수가 공급량보다 적어지도록 행인 간격 확대 (60fps 기준 프레임 = 실제 시간)
  //   → 명당 등급·도시·장날/주말이 매출을 좌우하고, 영업이 저녁까지 이어집니다.
  GRADE_SPAWN_TABLE: {
    S: { interval: 170, buyProb: 0.88, maxPeds: 18 },
    A: { interval: 220, buyProb: 0.80, maxPeds: 16 },
    B: { interval: 290, buyProb: 0.72, maxPeds: 14 },
    C: { interval: 380, buyProb: 0.62, maxPeds: 12 },
    D: { interval: 500, buyProb: 0.52, maxPeds: 10 }
  },

  // 다음 행인이 나타날 때까지의 프레임 수 (등급 × 도시 유입 배율 × 입소문)
  getNextSpawnInterval() {
    const g = (GameState.selectedSpot && GameState.selectedSpot.grade) || 'B';
    const spec = this.GRADE_SPAWN_TABLE[g] || this.GRADE_SPAWN_TABLE.B;
    const cityKey = GameState.currentCityKey || 'rural';
    const demand = DriveScene.getCityDemandMult(cityKey);
    const repSpeedMult = Math.max(0.75, 1 - (GameState.reputation || 0) * 0.0025);
    // 매번 똑같은 간격이 되지 않도록 ±35% 흔들기
    const jitter = 0.65 + Math.random() * 0.7;
    return Math.round((spec.interval / demand) * repSpeedMult * jitter);
  },

  getTrayMax() {
    const lv = (GameState.containerLevels && GameState.containerLevels.trayLv) || 1;
    return [0, 20, 30, 45, 70][lv] || 20;
  },

  getTodayTrayMenuKeys() {
    const isTako = GameState.prepared.mainPanType === 'takoyaki';
    const isWarm = GameState.isWarmSeason();
    const mainKeys = isTako ? ['octopus', 'shrimp'] : ['redbean', 'cream', 'pizza'];
    const subKeys = isWarm ? ['melon', 'straw', 'choco', 'icecream'] : ['odeng', 'hotteok'];
    return [...mainKeys, ...subKeys];
  },

  initShopState() {
    GameState.ensureNewMenuSchema();
    this.workTab = 'main';
    this.activeTool = 'kettle';
    this.hotteokTool = 'kettle';
    this.myTruckX = 780;
    this.camX = 430;
    this.camTargetX = 430;

    this.rivalTrucks = [
      { x: 260,  name: '원조 빨강붕어호', color: '#e63946', guestCount: 2, bubble: '원조 간식 세일!' },
      { x: 1300, name: '황금 타코트럭',   color: '#457b9d', guestCount: 1, bubble: '토핑 듬뿍 넣어요~' }
    ];

    this.molds = Array.from({ length: 8 }, (_, idx) => ({
      id: idx, state: 'empty', filling: null, progress: 0,
      goldenA: false, justFlipped: false, failText: ''
    }));

    this.sub1Slots = Array.from({ length: 8 }, (_, idx) => ({
      id: idx, state: 'empty', flavor: null, progress: 0
    }));

    this.sub2Slots = Array.from({ length: 8 }, (_, idx) => ({
      id: idx, state: 'empty', hasSugar: false, progress: 0,
      goldenA: false, justPressed: false, failText: ''
    }));

    this.tray = {
      redbean: 0, cream: 0, pizza: 0,
      octopus: 0, shrimp: 0,
      odeng: 0, hotteok: 0,
      melon: 0, straw: 0, choco: 0,
      icecream: 0
    };
    this.climateFuel = 0;
    this.pedestrians = [];
    this.customers = [];
    this.floatingReactions = [];
    this.pedSpawnTimer = 20;
    this.soldOutModalShown = false;
  },

  render(stage) {
    this.initShopState();
    UIHeader.show(`🔥 8단계: 본 영업 중`);
    const phaseBadge = document.getElementById('topPhaseText');
    if (phaseBadge) phaseBadge.style.display = 'none';
    TimeManager.startClock();

    const isWarm = GameState.isWarmSeason();
    const isTako = GameState.prepared.mainPanType === 'takoyaki';
    const fuelBtnText = isWarm ? '🧊 얼음넣기' : '🪵 장작넣기';

    const tab1Label = isTako ? '🐙 타코야끼' : '🐟 붕어빵';
    const tab2Label = isWarm ? '🍧 과일빙수' : '🍢 어묵';
    const tab3Unlocked = GameState.isRecipeUnlocked(isWarm ? 'icecream' : 'hotteok');
    const tab3Label = (isWarm ? '🍦 소프트콘' : '🥞 호떡') + (tab3Unlocked ? '' : ' 🔒');

    stage.innerHTML = `
      <div class="shop-2-1-layout">
        <section class="shop-left-2-3">
          <div class="street-view-wrap" style="position:relative;">
            <canvas id="shopStreetCanvas" width="700" height="390"></canvas>

            <!-- 우측 상단 플로팅 버튼: [장작/얼음] & [마감] -->
            <div style="position:absolute; top:10px; right:12px; z-index:20; display:flex; gap:6px;">
              <button class="cam-pan-btn" id="btnQuickFuel"
                style="padding:3px 10px; font-size:max(calc(12px * var(--fs, 1)), var(--tmin, 0px));"
                onclick="ShopScene.addClimateFuel()">
                ${fuelBtnText}
              </button>
              <button class="cam-pan-btn danger"
                style="padding:3px 10px; font-size:max(calc(12px * var(--fs, 1)), var(--tmin, 0px));"
                onclick="ShopScene.confirmEarlyClose()">
                🌙 마감
              </button>
            </div>

            <!-- 중앙 상단 플로팅 버튼: [왼쪽 라인 / 내 푸드트럭 중앙 / 오른쪽 라인] -->
            <div class="cam-pan-bar ui-card" style="position:absolute; top:6px; left:50%; transform:translateX(-50%); z-index:20; display:flex; gap:5px; padding:3px 6px; white-space:nowrap;">
              <button class="cam-pan-btn" id="camBtnLeft" onclick="ShopScene.panCameraTo(40, 'left')">◀</button>
              <button class="cam-pan-btn active" id="camBtnCenter" onclick="ShopScene.panCameraTo(430, 'center')">📍 내 트럭</button>
              <button class="cam-pan-btn" id="camBtnRight" onclick="ShopScene.panCameraTo(860, 'right')">▶</button>
            </div>
          </div>

          <div class="bottom-1x4-orders-bar">
            <div class="orders-1x4-grid" id="customerOrdersBox"></div>
          </div>
        </section>

        <aside class="shop-right-1-3">
          <div class="cook-station-tabs">
            <button class="c-tab-btn active" id="cTab_main" onclick="ShopScene.switchWorkTab('main')">
              ${tab1Label} <span id="mainTabAlert"></span>
            </button>
            <button class="c-tab-btn" id="cTab_sub1" onclick="ShopScene.switchWorkTab('sub1')">
              ${tab2Label} <span id="sub1TabAlert"></span>
            </button>
            <button class="c-tab-btn" id="cTab_sub2" onclick="ShopScene.switchWorkTab('sub2')">
              ${tab3Label} <span id="sub2TabAlert"></span>
            </button>
          </div>

          <div class="cook-station-body" id="cookStationBody"></div>
          <div class="visual-tray-container" id="visualTrayContainer"></div>
        </aside>

        <div id="shopModalOverlay" class="shop-modal-overlay hidden"></div>
      </div>
    `;

    // 매일 영업할 때마다 리스너가 쌓이지 않도록 한 번만 등록
    if (!this.pointerUpBound) {
      this.pointerUpBound = true;
      window.addEventListener('pointerup', () => {
        this.isPointerDownOnMolds = false;
        this.isPointerDownOnSub2 = false;
        this.isDraggingStreet = false;
      });
    }

    this.renderCookStationBody();
    this.renderVisualTray();
    this.renderCustomerOrders();
    this.updateFuelButtonText();
    this.bindStreetCanvasEvents();
    this.startShopLoop();
  },

  confirmEarlyClose() {
    SoundManager.playSFX('click');
    ModalManager.confirm(
      '오늘 영업을 지금 마감하고\n일일 정산 영수증 화면으로 이동하시겠습니까?',
      () => this.closeShopAndGoNight(false),
      null,
      '🌙 영업 조기 마감'
    );
  },

  panCameraTo(targetX, btnKey) {
    SoundManager.playSFX('click');
    this.camTargetX = Math.max(0, Math.min(this.worldWidth - 700, targetX));
    const mapIds = { left: 'camBtnLeft', center: 'camBtnCenter', right: 'camBtnRight' };
    Object.keys(mapIds).forEach((k) => {
      const el = document.getElementById(mapIds[k]);
      if (el) el.classList.toggle('active', k === btnKey);
    });
  },

  switchWorkTab(tab) {
    SoundManager.playSFX('click');
    this.workTab = tab;
    ['main', 'sub1', 'sub2'].forEach((t) => {
      const btn = document.getElementById(`cTab_${t}`);
      if (btn) btn.classList.toggle('active', t === tab);
    });
    this.renderCookStationBody();
  },

  getMaxSupplyInfo() {
    const p = GameState.prepared;
    const t = this.tray;
    const isTako = p.mainPanType === 'takoyaki';
    const isWarm = GameState.isWarmSeason();

    const countMold = (fillKey) =>
      this.molds.filter((m) => (m.state === 'sideA' || m.state === 'sideB') && m.filling === fillKey && m.progress < 86).length;
    const unfilledMainA = this.molds.filter((m) => m.state === 'sideA' && m.filling === null && m.progress < 86).length;

    const sub1Cooking = this.sub1Slots.filter((s) => s.state !== 'empty').length;

    // 동절기 호떡(sub2): 꿀설탕까지 들어간 조리중 호떡 vs 반죽만 올라간 호떡 구분
    const hotteokCookingWithSugar = isWarm
      ? 0
      : this.sub2Slots.filter((s) => ((s.state === 'sideA' && s.hasSugar) || s.state === 'sideB') && s.progress < 86).length;
    const unfilledHotteokA = isWarm
      ? 0
      : this.sub2Slots.filter((s) => s.state === 'sideA' && !s.hasSugar && s.progress < 86).length;

    const icecreamCooking = isWarm
      ? this.sub2Slots.filter((s) => s.state !== 'empty').length
      : 0;

    const totalMainBatter = p.batterAmount + unfilledMainA;
    const totalHotteokBatter = p.batterAmount + unfilledHotteokA;
    const totalSharedBatter = p.batterAmount + unfilledMainA + unfilledHotteokA;
    const totalIceBowls = p.shavedIceBowls + sub1Cooking;

    return {
      redbean:  isTako ? 0 : t.redbean + countMold('redbean') + Math.min(totalMainBatter, p.redbeanTub),
      cream:    isTako ? 0 : t.cream   + countMold('cream')   + Math.min(totalMainBatter, p.creamTub),
      pizza:    isTako ? 0 : t.pizza   + countMold('pizza')   + Math.min(totalMainBatter, p.pizzaTub),
      octopus:  isTako ? t.octopus + countMold('octopus') + Math.min(totalMainBatter, p.octopusTub) : 0,
      shrimp:   isTako ? t.shrimp  + countMold('shrimp')  + Math.min(totalMainBatter, p.shrimpTub)  : 0,
      odeng:    isWarm ? 0 : t.odeng   + sub1Cooking + p.odengSkewers,
      hotteok:  isWarm ? 0 : t.hotteok + hotteokCookingWithSugar + Math.min(totalHotteokBatter, p.hotteokSugarTub),
      melon:    isWarm ? t.melon + Math.min(totalIceBowls, p.melonTub) : 0,
      straw:    isWarm ? t.straw + Math.min(totalIceBowls, p.strawTub) : 0,
      choco:    isWarm ? t.choco + Math.min(totalIceBowls, p.chocoTub) : 0,
      icecream: isWarm ? t.icecream + icecreamCooking + p.icecreamMixCups : 0,

      readyBatterFoods: {
        redbean: t.redbean + countMold('redbean'),
        cream:   t.cream   + countMold('cream'),
        pizza:   t.pizza   + countMold('pizza'),
        octopus: t.octopus + countMold('octopus'),
        shrimp:  t.shrimp  + countMold('shrimp'),
        hotteok: t.hotteok + hotteokCookingWithSugar
      },
      totalBatterAvail: totalSharedBatter,
      totalIceBowlsAvail: totalIceBowls
    };
  },

  isOrderPossible(order) {
    const sup = this.getMaxSupplyInfo();
    for (const k of Object.keys(order)) {
      if ((order[k] || 0) > (sup[k] || 0)) return false;
    }

    let extraBatterNeeded = 0;
    ['redbean', 'cream', 'pizza', 'octopus', 'shrimp', 'hotteok'].forEach((k) => {
      const need = (order[k] || 0) - (sup.readyBatterFoods[k] || 0);
      if (need > 0) extraBatterNeeded += need;
    });
    if (extraBatterNeeded > sup.totalBatterAvail) return false;

    let extraIceNeeded = 0;
    ['melon', 'straw', 'choco'].forEach((k) => {
      const need = (order[k] || 0) - (this.tray[k] || 0);
      if (need > 0) extraIceNeeded += need;
    });
    if (extraIceNeeded > sup.totalIceBowlsAvail) return false;

    return true;
  },

  checkImpossibleCustomerOrders() {
    let changed = false;
    this.customers.forEach((c) => {
      if (!c.isGivingUp && !this.isOrderPossible(c.order)) {
        c.isGivingUp = true;
        c.giveUpTimer = 55;
        c.talkBubble = '😢재료부족 포기!';
        changed = true;
      }
    });
    if (changed) this.renderCustomerOrders();
  },

  getAvailableMenus() {
    const sup = this.getMaxSupplyInfo();
    const todayKeys = this.getTodayTrayMenuKeys();
    return todayKeys.filter((k) => (sup[k] || 0) > 0);
  },

  checkSoldOutEarlyFinish() {
    if (this.soldOutModalShown) return;
    const avail = this.getAvailableMenus();
    const anyMoldActive = this.molds.some((m) => (m.state === 'sideA' || m.state === 'sideB') && m.progress < 86);
    const anySub1Active = this.sub1Slots.some((s) => s.state !== 'empty');
    const anySub2Active = this.sub2Slots.some((s) => s.state !== 'empty' && s.state !== 'failed' && s.state !== 'burnt');

    if (avail.length === 0 && !anyMoldActive && !anySub1Active && !anySub2Active && this.customers.length === 0) {
      this.soldOutModalShown = true;
      TimeManager.stopClock();
      SoundManager.playSFX('fanfare');

      const modal = document.getElementById('shopModalOverlay');
      if (modal) {
        modal.classList.remove('hidden');
        modal.innerHTML = `
          <div class="soldout-card">
            <h2 style="font-size:24px; color:var(--tx-gold); margin-bottom:8px;">🎉 오늘 판매 가능한 재료 모두 소진 (영업 완료)!</h2>
            <p style="font-size:max(calc(13px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-sub); line-height:1.6; margin-bottom:14px;">
              오늘 준비한 재료가 남김없이 소진되어 폐기 손실 없이 깔끔하게 마감합니다!<br/>
              완판 보너스로 동네 입소문 점수가 <strong style="color:var(--tx-good);">+3pt</strong> 추가 상승합니다!
            </p>
            <button class="pixel-btn green" style="width:100%; font-size:calc(16px * var(--fs, 1)); padding:13px;"
              onclick="ShopScene.closeShopAndGoNight(true)">
              🧾 기분 좋게 장사 마감하고 일일 정산 영수증 보기 ▶
            </button>
          </div>
        `;
      }
    }
  },

  selectTool(tool) {
    SoundManager.playSFX('click');
    this.activeTool = tool;
    if (this.workTab === 'main') this.renderCookStationBody();
  },

  // ★ 호떡 전용 도구 선택 (반죽 / 꿀설탕 / 🔘누르개)
  selectHotteokTool(tool) {
    SoundManager.playSFX('click');
    this.hotteokTool = tool;
    if (this.workTab === 'sub2') this.renderCookStationBody();
  },

  selectBingsuSyrupTool(flav) {
    SoundManager.playSFX('click');
    this.bingsuSyrupTool = flav;
    if (this.workTab === 'sub1') this.renderCookStationBody();
  },

  renderCookStationBody() {
    const body = document.getElementById('cookStationBody');
    if (!body) return;
    const p = GameState.prepared;
    const isTako = p.mainPanType === 'takoyaki';
    const isWarm = GameState.isWarmSeason();

    if (this.workTab === 'main') {
      const moldsHTML = this.molds.map((m, i) => `
        <div class="mold-slot" id="moldSlot_${i}"
          onpointerdown="ShopScene.onMoldPointerDown(${i})"
          onpointerenter="ShopScene.onMoldPointerEnter(${i})">
          <div class="mold-top-row">
            <span class="mold-num">#${i + 1}</span>
            <span class="mold-alert-tag" id="moldAlert_${i}"></span>
          </div>
          <div class="mold-visual-center" id="moldVis_${i}"></div>
          <div class="mold-gauge-track" style="height:5px;">
            <div class="mold-gauge-fill" id="moldBar_${i}" style="width:0%;"></div>
          </div>
        </div>
      `).join('');

      const toolsBarHTML = isTako
        ? `
          <div class="bungeo-tool-bar-2x2">
            <button class="shop-tool-btn ${this.activeTool === 'kettle' ? 'active' : ''}" onclick="ShopScene.selectTool('kettle')">
              <span>🫖 반죽</span><strong style="color:var(--tx-good);">${p.batterAmount}회</strong>
            </button>
            <button class="shop-tool-btn ${this.activeTool === 'octopus' ? 'active' : ''}" onclick="ShopScene.selectTool('octopus')">
              <span>🐙 문어</span><strong style="color:var(--tx-gold);">${p.octopusTub}개</strong>
            </button>
            <button class="shop-tool-btn ${this.activeTool === 'shrimp' ? 'active' : ''}" onclick="ShopScene.selectTool('shrimp')">
              <span>🦐 새우</span><strong style="color:var(--tx-gold);">${p.shrimpTub}개</strong>
            </button>
            <button class="shop-tool-btn ${this.activeTool === 'pick' ? 'active' : ''}" onclick="ShopScene.selectTool('pick')">
              <span>🥢 꼬챙이</span><small style="color:var(--tx-cool);">굴리기/꺼내기</small>
            </button>
          </div>
        `
        : `
          <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:3px; margin-bottom:3px;">
            <button class="shop-tool-btn ${this.activeTool === 'kettle' ? 'active' : ''}" style="padding:4px 5px;" onclick="ShopScene.selectTool('kettle')">
              <span>🫖반죽</span><strong style="color:var(--tx-good);">${p.batterAmount}</strong>
            </button>
            <button class="shop-tool-btn ${this.activeTool === 'redbean' ? 'active' : ''}" style="padding:4px 5px;" onclick="ShopScene.selectTool('redbean')">
              <span>🫘팥</span><strong style="color:var(--tx-gold);">${p.redbeanTub}</strong>
            </button>
            <button class="shop-tool-btn ${this.activeTool === 'cream' ? 'active' : ''}" style="padding:4px 5px;" onclick="ShopScene.selectTool('cream')">
              <span>🍮슈</span><strong style="color:var(--tx-gold);">${p.creamTub}</strong>
            </button>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:3px; margin-bottom:2px;">
            <button class="shop-tool-btn ${this.activeTool === 'pizza' ? 'active' : ''}" style="padding:4px 6px;" onclick="ShopScene.selectTool('pizza')">
              <span>🍕 피자앙금</span><strong style="color:var(--tx-bad);">${p.pizzaTub}개</strong>
            </button>
            <button class="shop-tool-btn ${this.activeTool === 'pick' ? 'active' : ''}" style="padding:4px 6px;" onclick="ShopScene.selectTool('pick')">
              <span>🥢 꼬챙이</span><small style="color:var(--tx-cool);">뒤집기/꺼내기</small>
            </button>
          </div>
        `;

      body.innerHTML = `
        ${toolsBarHTML}
        <div style="display:flex; justify-content:space-between; font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-sub); margin: 1px 0;">
          <span>💡 앞·뒤 <strong>모두 황금빛(초록)</strong> 성공 시 <strong>✨2개!</strong></span>
          <span id="burnWarningBanner" style="color:var(--tx-bad); font-weight:bold;"></span>
        </div>
        <div class="grid-2x4" id="bungeo8Grid">${moldsHTML}</div>
      `;
      this.updateMoldsVisualOnly();
    } else if (this.workTab === 'sub1') {
      const slotsHTML = this.sub1Slots.map((s, i) => `
        <div class="odeng-pot-slot ${s.state}" id="sub1Slot_${i}" onpointerdown="ShopScene.clickSub1Slot(${i})">
          <div class="mold-top-row"><span>#${i + 1}</span><span id="sub1SlotTag_${i}"></span></div>
          <div class="mold-visual-center" id="sub1SlotVis_${i}"></div>
          <div class="mold-gauge-track"><div class="mold-gauge-fill" id="sub1SlotBar_${i}" style="width:0%;"></div></div>
        </div>
      `).join('');

      if (!isWarm) {
        body.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:3px;">
            <span style="font-size:max(calc(11px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-gold);">🍢 남은 어묵: <strong style="color:var(--tx-good);" id="sub1RemainCount">${p.odengSkewers}꼬치</strong></span>
            <div style="display:flex; gap:4px;">
              <button class="pixel-btn primary" style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); padding:3px 7px;" onclick="ShopScene.fillAllSub1Slots()">+ 모두 담그기</button>
              <button class="pixel-btn green" style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); padding:3px 7px;" onclick="ShopScene.takeOutAllReadySub1()">♨️ 모두 건지기</button>
            </div>
          </div>
          <div class="grid-2x4">${slotsHTML}</div>
        `;
      } else {
        body.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); margin-bottom:3px;">
            <span style="color:var(--tx-cool);">🍧빙수얼음: <strong style="color:#fff;">${p.shavedIceBowls}그릇</strong></span>
            <button class="pixel-btn primary" style="font-size:max(calc(9px * var(--fs, 1)), var(--tmin, 0px)); padding:2px 6px;" onclick="ShopScene.fillAllSub1Slots()">+ 모두 얼음갈기</button>
          </div>
          <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:3px; margin-bottom:3px;">
            <button class="pixel-btn ${this.bingsuSyrupTool === 'melon' ? 'green' : ''}" style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); padding:3px 2px;"
              onclick="ShopScene.selectBingsuSyrupTool('melon')">🍈메론(${p.melonTub})</button>
            <button class="pixel-btn ${this.bingsuSyrupTool === 'straw' ? 'primary' : ''}" style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); padding:3px 2px;"
              onclick="ShopScene.selectBingsuSyrupTool('straw')">🍓딸기(${p.strawTub})</button>
            <button class="pixel-btn ${this.bingsuSyrupTool === 'choco' ? 'primary' : ''}" style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); padding:3px 2px;"
              onclick="ShopScene.selectBingsuSyrupTool('choco')">🍫초코(${p.chocoTub})</button>
          </div>
          <div class="grid-2x4">${slotsHTML}</div>
        `;
      }
      this.updateSub1SlotsVisualOnly();
    } else if (this.workTab === 'sub2') {
      if (!isWarm) {
        // ★ 동절기 호떡(8구): 붕어빵과 동일한 스타일의 [🫖반죽 / 🥞꿀설탕 / 🔘호떡 누르개] 도구 바!
        const slotsHTML = this.sub2Slots.map((s, i) => `
          <div class="mold-slot" id="sub2Slot_${i}"
            onpointerdown="ShopScene.onSub2PointerDown(${i})"
            onpointerenter="ShopScene.onSub2PointerEnter(${i})">
            <div class="mold-top-row">
              <span class="mold-num">#${i + 1}</span>
              <span class="mold-alert-tag" id="sub2SlotTag_${i}"></span>
            </div>
            <div class="mold-visual-center" id="sub2SlotVis_${i}"></div>
            <div class="mold-gauge-track" style="height:5px;">
              <div class="mold-gauge-fill" id="sub2SlotBar_${i}" style="width:0%;"></div>
            </div>
          </div>
        `).join('');

        body.innerHTML = `
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:3px; margin-bottom:3px;">
            <button class="shop-tool-btn ${this.hotteokTool === 'kettle' ? 'active' : ''}" style="padding:4px 6px;"
              onclick="ShopScene.selectHotteokTool('kettle')">
              <span>🫖 반죽</span><strong style="color:var(--tx-good);">${p.batterAmount}회</strong>
            </button>
            <button class="shop-tool-btn ${this.hotteokTool === 'sugar' ? 'active' : ''}" style="padding:4px 6px;"
              onclick="ShopScene.selectHotteokTool('sugar')">
              <span>🥞 꿀설탕</span><strong style="color:var(--tx-gold);">${p.hotteokSugarTub}개</strong>
            </button>
          </div>
          <div style="margin-bottom:2px;">
            <button class="shop-tool-btn ${this.hotteokTool === 'presser' ? 'active' : ''}" style="width:100%; padding:4px 8px;"
              onclick="ShopScene.selectHotteokTool('presser')">
              <span>🔘 호떡 누르개</span>
              <small style="color:var(--tx-cool);">꾹 눌러 뒤집기 / 완성 꺼내기</small>
            </button>
          </div>
          <div style="display:flex; justify-content:space-between; font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-sub); margin: 1px 0;">
            <span>💡 앞·뒤 <strong>모두 황금빛(초록)</strong> 성공 시 <strong>✨2개!</strong></span>
            <span id="hotteokBurnWarning" style="color:var(--tx-bad); font-weight:bold;"></span>
          </div>
          <div class="grid-2x4">${slotsHTML}</div>
        `;
      } else {
        // 하절기 소프트 아이스크림(8칸)
        const slotsHTML = this.sub2Slots.map((s, i) => `
          <div class="slush-cup-slot ${s.state}" id="sub2Slot_${i}" onpointerdown="ShopScene.clickSub2Slot(${i})">
            <div class="mold-top-row"><span>#${i + 1}</span><span id="sub2SlotTag_${i}"></span></div>
            <div class="mold-visual-center" id="sub2SlotVis_${i}"></div>
            <div class="mold-gauge-track"><div class="mold-gauge-fill" id="sub2SlotBar_${i}" style="width:0%;"></div></div>
          </div>
        `).join('');

        body.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:3px;">
            <span style="font-size:max(calc(11px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-cool);">🍦 남은 소프트원액: <strong style="color:var(--tx-good);" id="sub2RemainCount">${p.icecreamMixCups}콘</strong></span>
            <div style="display:flex; gap:4px;">
              <button class="pixel-btn primary" style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); padding:3px 7px;" onclick="ShopScene.fillAllSub2Slots()">+ 모두 채우기</button>
              <button class="pixel-btn green" style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); padding:3px 7px;" onclick="ShopScene.takeOutAllReadySub2()">🍦 모두 꺼내기</button>
            </div>
          </div>
          <div class="grid-2x4">${slotsHTML}</div>
        `;
      }
      this.updateSub2SlotsVisualOnly();
    }
  },

  clickSub1Slot(idx) {
    const slot = this.sub1Slots[idx];
    const p = GameState.prepared;
    const isWarm = GameState.isWarmSeason();
    if (!slot) return;

    if (!isWarm) {
      if (slot.state === 'empty') {
        if (p.odengSkewers <= 0) { SoundManager.playSFX('error'); return; }
        SoundManager.playSFX('plop');
        p.odengSkewers -= 1;
        slot.state = 'boiling';
        slot.progress = 0;
        this.renderCookStationBody();
        return;
      }
      if (slot.state === 'ready') {
        const maxTray = this.getTrayMax();
        if (this.tray.odeng >= maxTray) { SoundManager.playSFX('error'); return; }
        SoundManager.playSFX('pop');
        slot.state = 'empty';
        slot.progress = 0;
        this.tray.odeng += 1;
        this.updateSub1SlotsVisualOnly();
        this.renderVisualTray();
        this.updateOrderButtonsStateOnly();
      }
    } else {
      if (slot.state === 'empty') {
        if (p.shavedIceBowls <= 0) { SoundManager.playSFX('error'); return; }
        SoundManager.playSFX('ice');
        p.shavedIceBowls -= 1;
        slot.state = 'boiling';
        slot.flavor = null;
        slot.progress = 0;
        this.renderCookStationBody();
        return;
      }
      if (slot.state === 'ready') {
        const flav = this.bingsuSyrupTool;
        const tubField = `${flav}Tub`;
        if ((p[tubField] || 0) <= 0) {
          SoundManager.playSFX('error');
          ModalManager.alert(`선택한 [${this.MENU_META[flav].label}] 시럽이 부족합니다!\n상단에서 다른 맛 시럽을 선택하세요.`);
          return;
        }
        const maxTray = this.getTrayMax();
        if (this.tray[flav] >= maxTray) { SoundManager.playSFX('error'); return; }

        p[tubField] -= 1;
        slot.state = 'empty';
        slot.progress = 0;
        this.tray[flav] += 1;
        SoundManager.playSFX('pop');
        this.renderCookStationBody();
        this.renderVisualTray();
        this.updateOrderButtonsStateOnly();
        this.checkImpossibleCustomerOrders();
      }
    }
  },

  fillAllSub1Slots() {
    const isWarm = GameState.isWarmSeason();
    const p = GameState.prepared;
    let added = 0;
    for (const slot of this.sub1Slots) {
      if (slot.state === 'empty') {
        if (!isWarm && p.odengSkewers > 0) {
          p.odengSkewers -= 1;
          slot.state = 'boiling';
          slot.progress = 0;
          added++;
        } else if (isWarm && p.shavedIceBowls > 0) {
          p.shavedIceBowls -= 1;
          slot.state = 'boiling';
          slot.progress = 0;
          added++;
        }
      }
    }
    if (added > 0) { SoundManager.playSFX('plop'); this.renderCookStationBody(); }
  },

  takeOutAllReadySub1() {
    if (GameState.isWarmSeason()) return;
    const maxTray = this.getTrayMax();
    let taken = 0;
    for (const slot of this.sub1Slots) {
      if (slot.state === 'ready' && this.tray.odeng < maxTray) {
        slot.state = 'empty';
        slot.progress = 0;
        this.tray.odeng += 1;
        taken++;
      }
    }
    if (taken > 0) {
      SoundManager.playSFX('pop');
      this.updateSub1SlotsVisualOnly();
      this.renderVisualTray();
      this.updateOrderButtonsStateOnly();
    }
  },

  updateSub1SlotsVisualOnly() {
    const isWarm = GameState.isWarmSeason();
    let readyCount = 0;
    this.sub1Slots.forEach((s) => { if (s.state === 'ready') readyCount++; });
    const tabAlert = document.getElementById('sub1TabAlert');
    if (tabAlert) {
      tabAlert.innerHTML = readyCount > 0 ? `<span style="background:#2b9348; color:#fff; padding:1px 4px; font-size:max(calc(9px * var(--fs, 1)), var(--tmin, 0px));">${readyCount}</span>` : '';
    }
    if (this.workTab !== 'sub1') return;

    this.sub1Slots.forEach((s, i) => {
      const slotEl = document.getElementById(`sub1Slot_${i}`);
      const visEl = document.getElementById(`sub1SlotVis_${i}`);
      const barEl = document.getElementById(`sub1SlotBar_${i}`);
      const tagEl = document.getElementById(`sub1SlotTag_${i}`);
      if (!slotEl || !visEl || !barEl || !tagEl) return;

      if (!isWarm) {
        if (s.state === 'empty') {
          slotEl.className = 'odeng-pot-slot empty';
          tagEl.innerHTML = `<span style="color:var(--tx-cool);">👆담그기</span>`;
          visEl.innerHTML = `<span style="color:var(--tx-off); font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px));">♨️ 빈 육수칸</span>`;
          barEl.style.width = '0%';
        } else if (s.state === 'boiling') {
          const pct = Math.min(100, Math.round(s.progress));
          slotEl.className = 'odeng-pot-slot boiling';
          tagEl.innerHTML = `<span style="color:var(--tx-gold);">${pct}%</span>`;
          visEl.innerHTML = `<div style="display:flex; align-items:center; gap:4px;"><span style="font-size:calc(16px * var(--fs, 1));">🍢</span><span style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-gold);">보글보글</span></div>`;
          barEl.style.width = `${pct}%`;
          barEl.style.background = '#3a86ff';
        } else if (s.state === 'ready') {
          slotEl.className = 'odeng-pot-slot ready';
          tagEl.innerHTML = `<span style="color:var(--tx-good); font-weight:bold;">✨완성!</span>`;
          visEl.innerHTML = `<div style="display:flex; align-items:center; gap:4px;"><span style="font-size:calc(16px * var(--fs, 1));">🍢</span><span style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-good);">👆건지기</span></div>`;
          barEl.style.width = '100%';
          barEl.style.background = '#80ed99';
        }
      } else {
        const flavIcon = { melon: '🍈메론', straw: '🍓딸기', choco: '🍫초코' }[this.bingsuSyrupTool];
        if (s.state === 'empty') {
          slotEl.className = 'odeng-pot-slot empty';
          tagEl.innerHTML = `<span style="color:var(--tx-cool);">👆얼음갈기</span>`;
          visEl.innerHTML = `<span style="color:var(--tx-off); font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px));">🍧 빈 빙수기</span>`;
          barEl.style.width = '0%';
        } else if (s.state === 'boiling') {
          const pct = Math.min(100, Math.round(s.progress));
          slotEl.className = 'odeng-pot-slot boiling';
          tagEl.innerHTML = `<span style="color:var(--tx-cool);">🧊${pct}%</span>`;
          visEl.innerHTML = `<span style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-cool);">❄️눈꽃얼음 가는중</span>`;
          barEl.style.width = `${pct}%`;
          barEl.style.background = '#00b4d8';
        } else if (s.state === 'ready') {
          slotEl.className = 'odeng-pot-slot ready';
          tagEl.innerHTML = `<span style="color:var(--tx-good); font-weight:bold;">👆${flavIcon}뿌리기!</span>`;
          visEl.innerHTML = `<div style="display:flex; align-items:center; gap:4px;"><span style="font-size:calc(16px * var(--fs, 1));">🍧</span><span style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-good);">눈꽃얼음 준비됨</span></div>`;
          barEl.style.width = '100%';
          barEl.style.background = '#80ed99';
        }
      }
    });
  },

  /* =========================================================
     ★ 탭 3: 동절기 호떡 (🫖반죽 ➔ 🥞꿀설탕 ➔ 🔘호떡 누르개!) / 하절기 소프트콘
     ========================================================= */
  onSub2PointerDown(idx) {
    this.isPointerDownOnSub2 = true;
    this.interactWithHotteokSlot(idx);
  },

  onSub2PointerEnter(idx) {
    if (!this.isPointerDownOnSub2) return;
    if (this.hotteokTool !== 'presser') {
      this.interactWithHotteokSlot(idx);
    }
  },

  interactWithHotteokSlot(idx) {
    const slot = this.sub2Slots[idx];
    const p = GameState.prepared;
    if (!slot) return;

    // 1) [🫖 반죽] 도구: 빈 호떡판에 반죽 올리기
    if (this.hotteokTool === 'kettle') {
      if (slot.state !== 'empty') return;
      if (p.batterAmount <= 0) { SoundManager.playSFX('error'); return; }
      p.batterAmount -= 1;
      slot.state = 'sideA';
      slot.hasSugar = false;
      slot.progress = 0;
      slot.goldenA = false;
      slot.justPressed = false;
      slot.failText = '';
      SoundManager.playSFX('pour');
      this.renderCookStationBody();
      this.checkImpossibleCustomerOrders();
      return;
    }

    // 2) [🥞 꿀설탕] 도구: 반죽 위에 꿀설탕 소 넣기
    if (this.hotteokTool === 'sugar') {
      if (slot.state !== 'sideA' || slot.hasSugar) return;
      if (p.hotteokSugarTub <= 0) { SoundManager.playSFX('error'); return; }
      p.hotteokSugarTub -= 1;
      slot.hasSugar = true;
      SoundManager.playSFX('drop');
      this.renderCookStationBody();
      this.checkImpossibleCustomerOrders();
      return;
    }

    // 3) [🔘 호떡 누르개] 도구: 청소 / 꾹 눌러 뒤집기 / 완성된 호떡 꺼내기
    if (this.hotteokTool === 'presser') {
      if (slot.state === 'failed' || slot.state === 'burnt') {
        SoundManager.playSFX('click');
        slot.state = 'empty';
        slot.hasSugar = false;
        slot.progress = 0;
        slot.goldenA = false;
        slot.justPressed = false;
        slot.failText = '';
        this.updateSub2SlotsVisualOnly();
        this.checkImpossibleCustomerOrders();
        this.checkSoldOutEarlyFinish();
        return;
      }

      if (slot.state === 'sideA') {
        if (!slot.hasSugar) { this.failHotteokSlot(slot, '꿀설탕 미투입!'); return; }
        if (slot.progress < 45) { this.failHotteokSlot(slot, '덜익음 실패!'); return; }
        if (slot.progress >= 86) { this.failHotteokSlot(slot, '앞면 과열 실패!'); return; }

        slot.goldenA = (slot.progress >= 66 && slot.progress < 86);
        slot.state = 'sideB';
        slot.progress = 0;
        slot.justPressed = true;
        SoundManager.playSFX('flip');
        this.updateSub2SlotsVisualOnly();
        return;
      }

      if (slot.state === 'sideB') {
        if (slot.progress < 45) { this.failHotteokSlot(slot, '뒷면 덜익음 실패!'); return; }
        if (slot.progress >= 86) { this.failHotteokSlot(slot, '뒷면 과열 실패!'); return; }

        const maxTray = this.getTrayMax();
        if (this.tray.hotteok >= maxTray) {
          SoundManager.playSFX('error');
          ModalManager.alert(`보온 트레이(🥞호떡)가 가득 찼습니다! (최대 ${maxTray}개)`);
          return;
        }

        const isGreenB = (slot.progress >= 66 && slot.progress < 86);
        const isPerfectTwin = (slot.goldenA === true && isGreenB === true);
        const gain = isPerfectTwin ? 2 : 1;

        this.tray.hotteok = Math.min(maxTray, this.tray.hotteok + gain);

        if (isPerfectTwin) {
          SoundManager.playSFX('perfect');
        } else {
          SoundManager.playSFX('pop');
        }

        slot.state = 'empty';
        slot.hasSugar = false;
        slot.progress = 0;
        slot.goldenA = false;
        slot.justPressed = false;
        slot.failText = '';

        this.updateSub2SlotsVisualOnly();
        this.renderVisualTray();
        this.updateOrderButtonsStateOnly();
      }
    }
  },

  failHotteokSlot(slot, reasonText) {
    SoundManager.playSFX('fail');
    slot.state = 'failed';
    slot.failText = reasonText;
    GameState.dailyExpenses.wasteCost = (GameState.dailyExpenses.wasteCost || 0) + 40;
    GameState.dailyExpenses.failCount = (GameState.dailyExpenses.failCount || 0) + 1;
    this.updateSub2SlotsVisualOnly();
    this.checkImpossibleCustomerOrders();
  },

  // 하절기 소프트 아이스크림 슬롯 클릭
  clickSub2Slot(idx) {
    if (!GameState.isWarmSeason()) {
      this.interactWithHotteokSlot(idx);
      return;
    }
    const slot = this.sub2Slots[idx];
    const p = GameState.prepared;
    if (!slot) return;

    if (slot.state === 'empty') {
      if (p.icecreamMixCups <= 0) { SoundManager.playSFX('error'); return; }
      SoundManager.playSFX('drop');
      p.icecreamMixCups -= 1;
      slot.state = 'freezing';
      slot.progress = 0;
      this.renderCookStationBody();
      return;
    }
    if (slot.state === 'ready') {
      const maxTray = this.getTrayMax();
      if (this.tray.icecream >= maxTray) { SoundManager.playSFX('error'); return; }
      SoundManager.playSFX('pop');
      slot.state = 'empty';
      slot.progress = 0;
      this.tray.icecream += 1;
      this.updateSub2SlotsVisualOnly();
      this.renderVisualTray();
      this.updateOrderButtonsStateOnly();
    }
  },

  fillAllSub2Slots() {
    if (!GameState.isWarmSeason()) return;
    let added = 0;
    for (const slot of this.sub2Slots) {
      if (slot.state === 'empty' && GameState.prepared.icecreamMixCups > 0) {
        GameState.prepared.icecreamMixCups -= 1;
        slot.state = 'freezing';
        slot.progress = 0;
        added++;
      }
    }
    if (added > 0) { SoundManager.playSFX('drop'); this.renderCookStationBody(); }
  },

  takeOutAllReadySub2() {
    if (!GameState.isWarmSeason()) return;
    const maxTray = this.getTrayMax();
    let taken = 0;
    for (const slot of this.sub2Slots) {
      if (slot.state === 'ready' && this.tray.icecream < maxTray) {
        slot.state = 'empty';
        slot.progress = 0;
        this.tray.icecream += 1;
        taken++;
      }
    }
    if (taken > 0) {
      SoundManager.playSFX('pop');
      this.updateSub2SlotsVisualOnly();
      this.renderVisualTray();
      this.updateOrderButtonsStateOnly();
    }
  },

  updateSub2SlotsVisualOnly() {
    const isWarm = GameState.isWarmSeason();
    let alertCount = 0;
    let burningHotteokNumbers = [];

    this.sub2Slots.forEach((s, i) => {
      if (isWarm && s.state === 'ready') alertCount++;
      if (!isWarm && (s.state === 'sideA' || s.state === 'sideB')) {
        if (s.progress >= 66) alertCount++;
        if (s.progress >= 78) burningHotteokNumbers.push(`#${i + 1}`);
      }
    });

    const tabAlert = document.getElementById('sub2TabAlert');
    if (tabAlert) {
      if (!isWarm && burningHotteokNumbers.length > 0) {
        tabAlert.innerHTML = `<span style="background:#e63946; color:#fff; padding:1px 4px; font-size:max(calc(9px * var(--fs, 1)), var(--tmin, 0px));">🚨</span>`;
      } else {
        tabAlert.innerHTML = alertCount > 0 ? `<span style="background:#0077b6; color:#fff; padding:1px 4px; font-size:max(calc(9px * var(--fs, 1)), var(--tmin, 0px));">${alertCount}</span>` : '';
      }
    }
    if (this.workTab !== 'sub2') return;

    this.sub2Slots.forEach((s, i) => {
      const slotEl = document.getElementById(`sub2Slot_${i}`);
      const visEl = document.getElementById(`sub2SlotVis_${i}`);
      const barEl = document.getElementById(`sub2SlotBar_${i}`);
      const tagEl = document.getElementById(`sub2SlotTag_${i}`);
      if (!slotEl || !visEl || !barEl || !tagEl) return;

      if (!isWarm) {
        slotEl.className = 'mold-slot';
        tagEl.textContent = '';

        if (s.state === 'empty') {
          visEl.innerHTML = `<div class="hotteok-pan-cavity" style="opacity:0.45;"><span style="color:var(--tx-off); font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px));">🥞 빈 호떡철판</span></div>`;
          barEl.style.width = '0%';
        } else if (s.state === 'failed') {
          slotEl.classList.add('mold-failed');
          visEl.innerHTML = `<div style="color:var(--tx-bad); font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px));">💥${s.failText || '호떡 실패!'}</div>`;
          tagEl.innerHTML = `<span style="color:var(--tx-bad);">🔘청소</span>`;
          barEl.style.width = '100%';
          barEl.style.background = '#ff0055';
        } else if (s.state === 'burnt') {
          slotEl.classList.add('mold-burnt');
          visEl.innerHTML = `<div style="color:var(--tx-off); font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px));">💨까맣게 탐!</div>`;
          tagEl.innerHTML = `<span style="color:var(--tx-bad);">🗑️폐기</span>`;
          barEl.style.width = '100%';
          barEl.style.background = '#ff0055';
        } else {
          const pct = Math.min(100, Math.round(s.progress));
          const bakeCol = this.getBatterBakeColors(pct);
          const pressAnimClass = s.justPressed ? 'hotteok-press-anim' : '';
          if (s.justPressed) s.justPressed = false;

          if (s.state === 'sideA') {
            const sugarHTML = s.hasSugar
              ? `<div class="bungeo-filling-dollop" style="background:#8b4513; border:1px solid var(--tx-gold);"></div>`
              : `<span style="font-size:max(calc(8px * var(--fs, 1)), var(--tmin, 0px)); color:#5c4d3c;">꿀설탕넣기</span>`;
            visEl.innerHTML = `
              <div class="hotteok-pan-cavity">
                <div style="width:42px; height:28px; border-radius:50%; background:${bakeCol.bg}; border:2px solid ${bakeCol.border}; display:flex; justify-content:center; align-items:center; box-shadow:${bakeCol.glow};">
                  ${sugarHTML}
                </div>
              </div>
            `;
          } else {
            // 누르개로 꾹 눌러 납작하고 넓어진 호떡!
            visEl.innerHTML = `
              <div class="hotteok-pan-cavity ${pressAnimClass}">
                <div style="width:74px; height:28px; border-radius:50%; background:${bakeCol.bg}; border:2px solid ${bakeCol.border}; display:flex; justify-content:center; align-items:center; box-shadow:${bakeCol.glow};">
                  <span class="bungeo-back-scales">◎ 꿀호떡 ◎</span>
                </div>
              </div>
            `;
          }

          barEl.style.width = `${pct}%`;

          if (pct < 45) {
            barEl.style.background = '#e63946';
            tagEl.innerHTML = `<span style="color:var(--tx-bad); font-size:max(calc(9px * var(--fs, 1)), var(--tmin, 0px));">덜익음(실패)</span>`;
          } else if (pct < 66) {
            barEl.style.background = '#3a86ff';
            tagEl.innerHTML = s.state === 'sideA'
              ? `<span style="color:var(--tx-cool); font-size:max(calc(9px * var(--fs, 1)), var(--tmin, 0px));">🔘누르기(1배)</span>`
              : `<span style="color:var(--tx-cool); font-size:max(calc(9px * var(--fs, 1)), var(--tmin, 0px));">🔘꺼내기(1개)</span>`;
          } else if (pct < 86) {
            if (s.state === 'sideA') {
              barEl.style.background = '#80ed99';
              if (pct >= 78) slotEl.classList.add('mold-danger');
              tagEl.innerHTML = `<span style="color:var(--tx-good); font-weight:bold;">★꾹누르기(2배!)</span>`;
            } else {
              if (s.goldenA) {
                barEl.style.background = '#80ed99';
                if (pct >= 78) slotEl.classList.add('mold-danger');
                tagEl.innerHTML = `<span style="color:var(--tx-good); font-weight:bold;">★꺼내기(2개!)</span>`;
              } else {
                barEl.style.background = '#3a86ff';
                tagEl.innerHTML = `<span style="color:var(--tx-cool); font-size:max(calc(9px * var(--fs, 1)), var(--tmin, 0px));">🔘꺼내기(1개·앞면1배)</span>`;
              }
            }
          } else {
            barEl.style.background = '#ff0055';
            slotEl.classList.add('mold-danger');
            tagEl.innerHTML = `<span style="color:var(--tx-bad); font-weight:bold;">💥과열(실패)</span>`;
          }
        }
      } else {
        if (s.state === 'empty') {
          slotEl.className = 'slush-cup-slot empty';
          tagEl.innerHTML = `<span style="color:var(--tx-cool);">👆원액넣기</span>`;
          visEl.innerHTML = `<span style="color:var(--tx-off); font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px));">🍦 빈 냉각기</span>`;
          barEl.style.width = '0%';
        } else if (s.state === 'freezing') {
          const pct = Math.min(100, Math.round(s.progress));
          slotEl.className = 'slush-cup-slot freezing';
          tagEl.innerHTML = `<span style="color:var(--tx-cool);">❄️${pct}%</span>`;
          visEl.innerHTML = `<span style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-main);">🍦우유 급속냉각중</span>`;
          barEl.style.width = `${pct}%`;
          barEl.style.background = '#3a86ff';
        } else if (s.state === 'ready') {
          slotEl.className = 'slush-cup-slot ready';
          tagEl.innerHTML = `<span style="color:var(--tx-good); font-weight:bold;">✨콘짜기!</span>`;
          visEl.innerHTML = `<div style="display:flex; align-items:center; gap:4px;"><span style="font-size:calc(17px * var(--fs, 1));">🍦</span><span style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-good);">👆꺼내기</span></div>`;
          barEl.style.width = '100%';
          barEl.style.background = '#80ed99';
        }
      }
    });

    const warnBanner = document.getElementById('hotteokBurnWarning');
    if (warnBanner) {
      warnBanner.textContent = burningHotteokNumbers.length > 0 ? `🚨과열:${burningHotteokNumbers.join(',')}` : '';
    }
  },

  onMoldPointerDown(idx) {
    this.isPointerDownOnMolds = true;
    this.interactWithMold(idx);
  },

  onMoldPointerEnter(idx) {
    if (!this.isPointerDownOnMolds) return;
    if (this.activeTool !== 'pick') {
      this.interactWithMold(idx);
    }
  },

  interactWithMold(idx) {
    const m = this.molds[idx];
    const p = GameState.prepared;

    if (this.activeTool === 'kettle') {
      if (m.state !== 'empty') return;
      if (p.batterAmount <= 0) { SoundManager.playSFX('error'); return; }
      p.batterAmount -= 1;
      m.state = 'sideA';
      m.filling = null;
      m.progress = 0;
      m.goldenA = false;
      m.justFlipped = false;
      m.failText = '';
      SoundManager.playSFX('pour');
      this.renderCookStationBody();
      return;
    }

    const fillingTools = ['redbean', 'cream', 'pizza', 'octopus', 'shrimp'];
    if (fillingTools.includes(this.activeTool)) {
      if (m.state !== 'sideA' || m.filling !== null) return;
      const tubField = `${this.activeTool}Tub`;
      if ((p[tubField] || 0) <= 0) { SoundManager.playSFX('error'); return; }
      p[tubField] -= 1;
      m.filling = this.activeTool;
      SoundManager.playSFX('drop');
      this.renderCookStationBody();
      this.checkImpossibleCustomerOrders();
      return;
    }

    if (this.activeTool === 'pick') {
      if (m.state === 'burnt' || m.state === 'failed') {
        SoundManager.playSFX('click');
        m.state = 'empty';
        m.filling = null;
        m.progress = 0;
        m.goldenA = false;
        m.justFlipped = false;
        m.failText = '';
        this.updateMoldsVisualOnly();
        this.checkImpossibleCustomerOrders();
        this.checkSoldOutEarlyFinish();
        return;
      }

      if (m.state === 'sideA') {
        if (!m.filling) { this.failMold(m, '속재료 미투입!'); return; }
        if (m.progress < 45) { this.failMold(m, '덜익음 실패!'); return; }
        if (m.progress >= 86) { this.failMold(m, '앞면 과열 실패!'); return; }

        m.goldenA = (m.progress >= 66 && m.progress < 86);
        m.state = 'sideB';
        m.progress = 0;
        m.justFlipped = true;
        SoundManager.playSFX('flip');
        this.updateMoldsVisualOnly();
        return;
      }

      if (m.state === 'sideB') {
        if (m.progress < 45) { this.failMold(m, '뒷면 덜익음 실패!'); return; }
        if (m.progress >= 86) { this.failMold(m, '뒷면 과열 실패!'); return; }

        const maxTray = this.getTrayMax();
        if (this.tray[m.filling] >= maxTray) {
          SoundManager.playSFX('error');
          ModalManager.alert(`보온 트레이(${this.MENU_META[m.filling].label})가 가득 찼습니다! (최대 ${maxTray}개)`);
          return;
        }

        const isGreenB = (m.progress >= 66 && m.progress < 86);
        const isPerfectTwin = (m.goldenA === true && isGreenB === true);
        const gainCount = isPerfectTwin ? 2 : 1;

        this.tray[m.filling] = Math.min(maxTray, this.tray[m.filling] + gainCount);

        if (isPerfectTwin) {
          SoundManager.playSFX('perfect');
        } else {
          SoundManager.playSFX('pop');
        }

        m.state = 'empty';
        m.filling = null;
        m.progress = 0;
        m.goldenA = false;
        m.justFlipped = false;

        this.updateMoldsVisualOnly();
        this.renderVisualTray();
        this.updateOrderButtonsStateOnly();
      }
    }
  },

  failMold(m, reasonText) {
    SoundManager.playSFX('fail');
    m.state = 'failed';
    m.failText = reasonText;
    GameState.dailyExpenses.wasteCost = (GameState.dailyExpenses.wasteCost || 0) + 40;
    GameState.dailyExpenses.failCount = (GameState.dailyExpenses.failCount || 0) + 1;
    this.updateMoldsVisualOnly();
    this.checkImpossibleCustomerOrders();
  },

  getBatterBakeColors(pct) {
    if (pct < 45) return { bg: '#fff8d6', border: '#e9d8a6', glow: 'none' };
    if (pct < 66) return { bg: '#ffd166', border: '#f4a261', glow: 'none' };
    if (pct < 86) return { bg: '#e87a1e', border: '#ffd166', glow: '0 0 8px rgba(255, 209, 102, 0.75)' };
    return { bg: '#4a151b', border: '#ff4d6d', glow: '0 0 6px #ff0055' };
  },

  updateMoldsVisualOnly() {
    const isTako = GameState.prepared.mainPanType === 'takoyaki';
    let burningMoldNumbers = [];
    this.molds.forEach((m, i) => {
      if ((m.state === 'sideA' || m.state === 'sideB') && m.progress >= 78) burningMoldNumbers.push(`#${i + 1}`);
    });

    const bTabAlert = document.getElementById('mainTabAlert');
    if (bTabAlert) {
      bTabAlert.innerHTML = burningMoldNumbers.length > 0 ? `<span style="background:#e63946; color:#fff; padding:1px 4px; font-size:max(calc(9px * var(--fs, 1)), var(--tmin, 0px));">🚨</span>` : '';
    }
    if (this.workTab !== 'main') return;

    const dollopColors = {
      redbean: '#6b2d26', cream: '#fff3b0', pizza: '#e63946',
      octopus: '#9b5de5', shrimp: '#ff9f1c'
    };
    const tagShort = {
      redbean: '팥', cream: '슈', pizza: '피자', octopus: '문어', shrimp: '새우'
    };

    this.molds.forEach((m, i) => {
      const slotEl = document.getElementById(`moldSlot_${i}`);
      const visEl = document.getElementById(`moldVis_${i}`);
      const barEl = document.getElementById(`moldBar_${i}`);
      const alertEl = document.getElementById(`moldAlert_${i}`);
      if (!slotEl || !visEl || !barEl || !alertEl) return;

      slotEl.className = 'mold-slot';
      alertEl.textContent = '';

      if (m.state === 'empty') {
        visEl.innerHTML = isTako
          ? `<div class="tako-mold-cavity" style="opacity:0.45;"><span style="color:var(--tx-off); font-size:max(calc(9px * var(--fs, 1)), var(--tmin, 0px));">🐙빈구</span></div>`
          : `<div class="bungeo-mold-cavity" style="opacity:0.45;"><span style="color:var(--tx-off); font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px));">🐟 빈 주물틀</span></div>`;
        barEl.style.width = '0%';
      } else if (m.state === 'failed') {
        slotEl.classList.add('mold-failed');
        visEl.innerHTML = `<div style="color:var(--tx-bad); font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px));">💥${m.failText}</div>`;
        alertEl.innerHTML = `<span style="color:var(--tx-bad);">🥢청소</span>`;
        barEl.style.width = '100%';
        barEl.style.background = '#ff0055';
      } else if (m.state === 'burnt') {
        slotEl.classList.add('mold-burnt');
        visEl.innerHTML = `<div style="color:var(--tx-off); font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px));">💨까맣게 탐!</div>`;
        alertEl.innerHTML = `<span style="color:var(--tx-bad);">🗑️폐기</span>`;
        barEl.style.width = '100%';
        barEl.style.background = '#ff0055';
      } else {
        const pct = Math.min(100, Math.round(m.progress));
        const bakeCol = this.getBatterBakeColors(pct);
        const flipClass = m.justFlipped ? 'bungeo-flip-anim' : '';
        if (m.justFlipped) m.justFlipped = false;

        if (!isTako) {
          if (m.state === 'sideA') {
            const fHTML = m.filling
              ? `<div class="bungeo-filling-dollop" style="background:${dollopColors[m.filling]};"></div>`
              : `<span style="font-size:max(calc(9px * var(--fs, 1)), var(--tmin, 0px)); color:#5c4d3c;">앙금넣기</span>`;
            visEl.innerHTML = `
              <div class="bungeo-mold-cavity">
                <div class="bungeo-batter-body" style="background:${bakeCol.bg}; border:2px solid ${bakeCol.border}; box-shadow:${bakeCol.glow};">
                  ${fHTML}
                  <div class="bungeo-batter-tail" style="background:${bakeCol.bg};"></div>
                </div>
              </div>
            `;
          } else {
            visEl.innerHTML = `
              <div class="bungeo-mold-cavity ${flipClass}">
                <div class="bungeo-batter-body" style="background:${bakeCol.bg}; border:2px solid ${bakeCol.border}; box-shadow:${bakeCol.glow};">
                  <span class="bungeo-back-scales">(((${tagShort[m.filling]})))</span>
                  <div class="bungeo-batter-tail" style="background:${bakeCol.bg};"></div>
                </div>
              </div>
            `;
          }
        } else {
          if (m.state === 'sideA') {
            const fHTML = m.filling
              ? `<div style="width:14px; height:14px; border-radius:50%; background:${dollopColors[m.filling]};"></div>`
              : `<span style="font-size:max(calc(8px * var(--fs, 1)), var(--tmin, 0px)); color:#5c4d3c;">속넣기</span>`;
            visEl.innerHTML = `
              <div class="tako-mold-cavity">
                <div class="tako-batter-ball" style="background:${bakeCol.bg}; border:2px solid ${bakeCol.border};">
                  ${fHTML}
                </div>
              </div>
            `;
          } else {
            visEl.innerHTML = `
              <div class="tako-mold-cavity ${flipClass}">
                <div class="tako-batter-ball" style="background:${bakeCol.bg}; border:2px solid ${bakeCol.border}; box-shadow:${bakeCol.glow};">
                  <span class="bungeo-back-scales">~${tagShort[m.filling]}~</span>
                </div>
              </div>
            `;
          }
        }

        barEl.style.width = `${pct}%`;

        if (pct < 45) {
          barEl.style.background = '#e63946';
          alertEl.innerHTML = `<span style="color:var(--tx-bad); font-size:max(calc(9px * var(--fs, 1)), var(--tmin, 0px));">덜익음(실패)</span>`;
        } else if (pct < 66) {
          barEl.style.background = '#3a86ff';
          alertEl.innerHTML = m.state === 'sideA'
            ? `<span style="color:var(--tx-cool); font-size:max(calc(9px * var(--fs, 1)), var(--tmin, 0px));">뒤집기(1배)</span>`
            : `<span style="color:var(--tx-cool); font-size:max(calc(9px * var(--fs, 1)), var(--tmin, 0px));">꺼내기(1개)</span>`;
        } else if (pct < 86) {
          if (m.state === 'sideA') {
            barEl.style.background = '#80ed99';
            if (pct >= 78) slotEl.classList.add('mold-danger');
            alertEl.innerHTML = `<span style="color:var(--tx-good); font-weight:bold;">★뒤집기(2배!)</span>`;
          } else {
            if (m.goldenA) {
              barEl.style.background = '#80ed99';
              if (pct >= 78) slotEl.classList.add('mold-danger');
              alertEl.innerHTML = `<span style="color:var(--tx-good); font-weight:bold;">★꺼내기(2개!)</span>`;
            } else {
              barEl.style.background = '#3a86ff';
              alertEl.innerHTML = `<span style="color:var(--tx-cool); font-size:max(calc(9px * var(--fs, 1)), var(--tmin, 0px));">꺼내기(1개·앞면1배)</span>`;
            }
          }
        } else {
          barEl.style.background = '#ff0055';
          slotEl.classList.add('mold-danger');
          alertEl.innerHTML = `<span style="color:var(--tx-bad); font-weight:bold;">💥과열(실패)</span>`;
        }
      }
    });

    const warnBanner = document.getElementById('burnWarningBanner');
    if (warnBanner) {
      warnBanner.textContent = burningMoldNumbers.length > 0 ? `🚨과열:${burningMoldNumbers.join(',')}` : '';
    }
  },

  renderVisualTray() {
    const box = document.getElementById('visualTrayContainer');
    if (!box) return;
    const maxTray = this.getTrayMax();
    const activeKeys = this.getTodayTrayMenuKeys();

    const cellsHTML = activeKeys.map((k) => {
      const meta = this.MENU_META[k];
      const cnt = this.tray[k] || 0;
      const stackVisualCount = Math.min(3, cnt);
      let stackIconsHTML = '';
      for (let s = 0; s < stackVisualCount; s++) {
        stackIconsHTML += `<span class="tray-stacked-icon" style="transform: translateY(${-s * 2}px);">${meta.icon}</span>`;
      }
      if (stackVisualCount === 0) stackIconsHTML = `<span style="font-size:max(calc(9px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-off);">0</span>`;

      return `
        <div class="steel-tray-cell ${cnt > 0 ? 'has-food' : ''}">
          <div class="tray-cell-header" style="font-size:max(calc(9px * var(--fs, 1)), var(--tmin, 0px));">
            <span style="color:${meta.color};">${meta.label}</span>
            <span class="tray-count-badge">${cnt}/${maxTray}</span>
          </div>
          <div class="tray-stack-plate">${stackIconsHTML}</div>
        </div>
      `;
    }).join('');

    box.innerHTML = `<div style="display:grid; grid-template-columns:repeat(${activeKeys.length}, 1fr); gap:3px; height:100%; background:#495057; border:3px solid var(--tx-off); padding:4px;">${cellsHTML}</div>`;
  },

  spawnPedestrian() {
    const g = (GameState.selectedSpot && GameState.selectedSpot.grade) || 'B';
    const spec = this.GRADE_SPAWN_TABLE[g] || this.GRADE_SPAWN_TABLE.B;
    if (this.pedestrians.length >= spec.maxPeds) return;

    const fromLeft = Math.random() < 0.5;
    const fanLv = (GameState.truck && GameState.truck.parts && GameState.truck.parts.fan) || 1;
    const baseSpd = (0.8 + Math.random() * 0.5) * (1 + (fanLv - 1) * 0.15);

    const paintLv = (GameState.truck && GameState.truck.parts && GameState.truck.parts.paint) || 1;
    const repBuyBonus = Math.min(0.25, (GameState.reputation || 0) * 0.002);
    const finalBuyProb = Math.min(0.96, spec.buyProb + (paintLv - 1) * 0.04 + repBuyBonus);

    const colors = ['#e07a5f', '#457b9d', '#2a9d8f', '#9b5de5', '#f15bb5', '#f4a261'];
    this.pedestrians.push({
      x: fromLeft ? 40 : this.worldWidth - 40,
      y: 286 + (Math.random() * 14 - 7),
      vx: fromLeft ? baseSpd : -baseSpd,
      coatColor: colors[Math.floor(Math.random() * colors.length)],
      wantsToBuy: Math.random() < finalBuyProb,
      joined: false
    });
  },

  formatOrderSummary(order) {
    return Object.keys(order)
      .filter((k) => order[k] > 0)
      .map((k) => `${this.MENU_META[k].icon}${this.MENU_META[k].label}${order[k]}`)
      .join(' ');
  },

  convertPedestrianToCustomer(coatColor) {
    if (this.customers.length >= this.MAX_CUSTOMERS) return false;
    const availMenus = this.getAvailableMenus();
    if (availMenus.length === 0) return false;

    const wMult = GameState.weather.demandMult || {};
    const weightedPick = () => {
      const pool = [];
      availMenus.forEach((mKey) => {
        const weight = Math.max(1, Math.round((wMult[mKey] || 1.0) * 10));
        for (let i = 0; i < weight; i++) pool.push(mKey);
      });
      return pool[Math.floor(Math.random() * pool.length)] || availMenus[0];
    };

    const order = {};
    const totalItems = 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < totalItems; i++) {
      const pick = weightedPick();
      order[pick] = (order[pick] || 0) + 1;
    }

    const orderSummary = this.formatOrderSummary(order);
    const possibleNow = this.isOrderPossible(order);

    const entryBubbles = [
      GameState.reputation >= 35 ? '와! 소문난 맛집이다!' : '고소한 냄새에 홀려서~',
      this.climateFuel > 0
        ? (GameState.isWarmSeason() ? '냉풍기 바람 시원해!' : '장작 난로 따뜻하네!')
        : '맛있게 해주세요!',
      '출출했는데 딱이네요~'
    ];

    SoundManager.playSFX('hello');
    this.customers.push({
      id: Date.now() + Math.random(),
      name: ['단골 직장인', '하교중 학생', '동네 주민', '미식가 손님', '관광객'][Math.floor(Math.random() * 5)],
      coatColor: coatColor || '#e07a5f',
      order: order,
      orderText: orderSummary,
      patience: 100,
      isGivingUp: !possibleNow,
      giveUpTimer: possibleNow ? 0 : 55,
      talkBubble: possibleNow
        ? entryBubbles[Math.floor(Math.random() * entryBubbles.length)]
        : '😢재료부족 포기!'
    });

    this.renderCustomerOrders();
    return true;
  },

  canFulfillOrder(order) {
    for (const k of Object.keys(order)) {
      if ((this.tray[k] || 0) < (order[k] || 0)) return false;
    }
    return true;
  },

  serveCustomer(custIdx) {
    const c = this.customers[custIdx];
    if (!c || c.isGivingUp) return;

    if (!this.canFulfillOrder(c.order)) {
      SoundManager.playSFX('error');
      c.talkBubble = '아직 메뉴가 부족해요!';
      return;
    }

    let baseRev = 0;
    Object.keys(c.order).forEach((k) => {
      const cnt = c.order[k] || 0;
      if (cnt > 0) {
        this.tray[k] -= cnt;
        baseRev += cnt * (this.MENU_PRICES[k] || 350);
      }
    });

    const cityKey = GameState.currentCityKey || 'rural';
    const cityObj = DriveScene.CITIES[cityKey] || DriveScene.CITIES.rural;
    // ★ 도시별 판매가 배율 (도심·해변일수록 비싸게 팔림)
    baseRev = Math.round((baseRev * DriveScene.getCityPriceMult(cityKey)) / 10) * 10;

    const visc = GameState.prepared.batterViscosity;
    const isViscMatch = (visc >= cityObj.prefViscosity[0] && visc <= cityObj.prefViscosity[1]);
    // 주문한 메뉴의 속재료 품질 평균 (예전엔 항상 팥 품질만 봤음)
    const qMap = { redbean: 'redbeanQuality', cream: 'creamQuality', pizza: 'pizzaQuality', octopus: 'octopusQuality', shrimp: 'shrimpQuality', odeng: 'odengQuality', hotteok: 'hotteokQuality' };
    const qVals = Object.keys(c.order).filter((k) => qMap[k]).map((k) => GameState.prepared[qMap[k]] || 0);
    const fillQ = qVals.length ? qVals.reduce((a, b) => a + b, 0) / qVals.length : GameState.prepared.batterQuality;
    const avgQ = (GameState.prepared.batterQuality + fillQ) / 2;

    let reactionText = '맛있게 잘 먹겠습니다!';
    let tip = 0;
    // ★ 7시간 밸런스: 입소문은 확률적으로 오름 (취향 농도 + 고급 재료일수록 확률↑)
    let repChance = 0.025;

    if (isViscMatch && avgQ >= 1.5) {
      tip = 80;
      repChance = 0.10;
      reactionText = `😍 "겉바속촉 미쳤다!" (+팁 ${tip}원)`;
    } else if (isViscMatch) {
      tip = 40;
      repChance = 0.06;
      reactionText = `😋 "딱 내 취향 식감이네!" (+팁 ${tip}원)`;
    } else if (c.patience < 30) {
      repChance = 0;
      reactionText = `😤 "오래 기다렸지만 맛있네요"`;
    } else {
      reactionText = `🙂 "정성 가득 맛있네요!"`;
    }
    if (Math.random() < repChance) {
      GameState.reputation += 1;
      reactionText += ' 📣입소문+1';
    }

    const finalEarned = baseRev + tip;
    GameState.money += finalEarned;
    GameState.dailyExpenses.salesRevenue += finalEarned;
    GameState.dailyExpenses.servedCount += 1;
    GameState.totalServed = (GameState.totalServed || 0) + 1;
    GameState.totalEarned = (GameState.totalEarned || 0) + finalEarned;
    if (typeof StoryBook !== 'undefined') StoryBook.note('served');

    SoundManager.playSFX('coin');
    UIHeader.update();

    const qx = this.queueX(custIdx);
    this.floatingReactions.push({
      x: qx, y: 195,
      text: `${reactionText} [+${finalEarned.toLocaleString()}원]`,
      color: '#80ed99', timer: 85
    });

    this.customers.splice(custIdx, 1);
    this.renderVisualTray();
    this.checkImpossibleCustomerOrders();
    this.renderCustomerOrders();
    this.checkSoldOutEarlyFinish();
  },

  renderCustomerOrders() {
    const box = document.getElementById('customerOrdersBox');
    if (!box) return;

    let html = '';
    for (let i = 0; i < 4; i++) {
      const c = this.customers[i];
      if (!c) {
        html += `<div class="order-card-1x4 empty-slot"><span style="color:var(--tx-off); font-size:max(calc(11px * var(--fs, 1)), var(--tmin, 0px));">대기 손님 빈자리 #${i + 1}</span></div>`;
      } else if (c.isGivingUp) {
        html += `
          <div class="order-card-1x4" id="orderCard_${i}" style="border-color:var(--tx-warn); background:#2b2118;">
            <div style="display:flex; justify-content:space-between; font-size:max(calc(11px * var(--fs, 1)), var(--tmin, 0px));">
              <strong style="color:var(--tx-warn);">👋 ${c.name}</strong>
              <span id="orderPatience_${i}" style="color:var(--tx-warn);">주문포기</span>
            </div>
            <div style="font-size:max(calc(11px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-off); text-decoration:line-through; margin:2px 0;">${c.orderText}</div>
            <div class="order-card-action-tag" id="orderActionTag_${i}" style="background:#9b2226; color:#fff;">😢 재료 부족으로 돌아가는 중...</div>
          </div>
        `;
      } else {
        const ready = this.canFulfillOrder(c.order);
        html += `
          <div class="order-card-1x4 ${ready ? 'ready' : ''}" id="orderCard_${i}" onpointerdown="ShopScene.serveCustomer(${i})">
            <div style="display:flex; justify-content:space-between; font-size:max(calc(11px * var(--fs, 1)), var(--tmin, 0px));">
              <strong>👤 ${c.name}</strong>
              <span id="orderPatience_${i}" style="color:var(--tx-good);">${Math.ceil(c.patience)}%</span>
            </div>
            <div style="font-size:max(calc(11px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-gold); font-weight:bold; margin:2px 0;">${c.orderText}</div>
            <div class="order-card-action-tag" id="orderActionTag_${i}">${ready ? '⚡ 여기를 터치해 즉시 서빙!' : '⏳ 조리 대기 중...'}</div>
          </div>
        `;
      }
    }
    box.innerHTML = html;
  },

  updateOrderButtonsStateOnly() {
    this.customers.forEach((c, i) => {
      if (c.isGivingUp) return;
      const cardEl = document.getElementById(`orderCard_${i}`);
      const patEl = document.getElementById(`orderPatience_${i}`);
      const tagEl = document.getElementById(`orderActionTag_${i}`);
      if (!cardEl || !patEl || !tagEl) return;

      const ready = this.canFulfillOrder(c.order);
      cardEl.className = `order-card-1x4 ${ready ? 'ready' : ''}`;
      patEl.textContent = `${Math.ceil(c.patience)}%`;
      patEl.style.color = c.patience > 35 ? '#80ed99' : '#ff4d6d';
      tagEl.textContent = ready ? '⚡ 여기를 터치해 즉시 서빙!' : '⏳ 조리 대기 중...';
    });
  },

  addClimateFuel() {
    const isWarm = GameState.isWarmSeason();
    const rm = GameState.rawMaterials;

    if (isWarm) {
      if ((rm.ice || 0) <= 0) {
        SoundManager.playSFX('error');
        ModalManager.alert('냉장고에 보유한 각얼음(🧊)이 없습니다!\n내일 아침 마트에서 구매하세요.');
        return;
      }
      rm.ice -= 1;
    } else {
      if ((rm.firewood || 0) <= 0) {
        SoundManager.playSFX('error');
        ModalManager.alert('보유한 참나무 장작(🪵)이 없습니다!\n내일 아침 마트에서 구매하세요.');
        return;
      }
      rm.firewood -= 1;
    }

    SoundManager.playSFX('fire');
    this.climateFuel = 100;
    this.updateFuelButtonText();
  },

  updateFuelButtonText() {
    const btn = document.getElementById('btnQuickFuel');
    if (!btn) return;
    const isWarm = GameState.isWarmSeason();
    const rm = GameState.rawMaterials;
    btn.innerHTML = isWarm
      ? `🧊 ${rm.ice || 0}개 · ${this.climateFuel > 0 ? Math.ceil(this.climateFuel) + '%' : '꺼짐'}`
      : `🪵 ${rm.firewood || 0}개 · ${this.climateFuel > 0 ? Math.ceil(this.climateFuel) + '%' : '꺼짐'}`;
  },

  // (거리 클릭 판정 · 거리 그림은 js/shop_art.js 로 옮겼습니다)

  startShopLoop() {
    const cvs = document.getElementById('shopStreetCanvas');
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    let tick = 0;
    let lastTs = performance.now();

    const loop = () => {
      if (SceneManager.currentScene !== 'shop') return;
      tick++;
      // ★ 프레임 속도 독립: 60fps 기준 1프레임 = 1.0 (120Hz 폰에서 2배 빨라지던 문제 해결)
      const nowTs = performance.now();
      const dt = Math.min(3, Math.max(0, (nowTs - lastTs) / (1000 / 60)));
      lastTs = nowTs;

      if (GameState.timeMinutes >= 1380) {
        this.closeShopAndGoNight(false);
        return;
      }

      this.camX += (this.camTargetX - this.camX) * 0.18;

      const burnerLv = GameState.truck.parts.burner || 1;
      const cookRateNormal = 0.085 + (burnerLv - 1) * 0.016;
      const burnRateSlow   = Math.max(0.022, 0.042 - (burnerLv - 1) * 0.008) * (1 + (GameState.truck.soot || 0) * 0.008);  // 철판 그을음이 많을수록 더 빨리 탐

      let moldChanged = false;
      this.molds.forEach((m) => {
        if (m.state === 'sideA' || m.state === 'sideB') {
          const prevProg = m.progress;
          m.progress += (m.progress < 78 ? cookRateNormal : burnRateSlow) * dt;
          if (prevProg < 86 && m.progress >= 86) this.checkImpossibleCustomerOrders();
          if (m.progress >= 100) {
            m.state = 'burnt';
            SoundManager.playSFX('burnt');
            GameState.dailyExpenses.wasteCost = (GameState.dailyExpenses.wasteCost || 0) + 50;
            GameState.dailyExpenses.failCount = (GameState.dailyExpenses.failCount || 0) + 1;
            this.checkImpossibleCustomerOrders();
          }
          moldChanged = true;
        }
      });
      if (moldChanged && tick % 4 === 0) this.updateMoldsVisualOnly();

      let sub1Changed = false;
      this.sub1Slots.forEach((s) => {
        if (s.state === 'boiling') {
          s.progress += 0.45 * dt;
          if (s.progress >= 100) { s.progress = 100; s.state = 'ready'; }
          sub1Changed = true;
        }
      });
      if (sub1Changed && tick % 6 === 0) this.updateSub1SlotsVisualOnly();

      let sub2Changed = false;
      const isWarm = GameState.isWarmSeason();
      this.sub2Slots.forEach((s) => {
        if (!isWarm && (s.state === 'sideA' || s.state === 'sideB')) {
          const prevProg = s.progress;
          s.progress += (s.progress < 78 ? cookRateNormal : burnRateSlow) * dt;
          if (prevProg < 86 && s.progress >= 86) this.checkImpossibleCustomerOrders();
          if (s.progress >= 100) {
            s.state = 'burnt';
            SoundManager.playSFX('burnt');
            GameState.dailyExpenses.wasteCost = (GameState.dailyExpenses.wasteCost || 0) + 50;
            GameState.dailyExpenses.failCount = (GameState.dailyExpenses.failCount || 0) + 1;
            this.checkImpossibleCustomerOrders();
          }
          sub2Changed = true;
        } else if (isWarm && s.state === 'freezing') {
          s.progress += 0.5 * dt;
          if (s.progress >= 100) { s.progress = 100; s.state = 'ready'; }
          sub2Changed = true;
        }
      });
      if (sub2Changed && tick % 4 === 0) this.updateSub2SlotsVisualOnly();

      if (this.climateFuel > 0) {
        const insLv = GameState.truck.parts.insulation || 1;
        const fuelDrain = Math.max(0.012, 0.032 - (insLv - 1) * 0.006);
        this.climateFuel = Math.max(0, this.climateFuel - fuelDrain * dt);
        if (tick % 30 === 0) this.updateFuelButtonText();
      }

      this.pedSpawnTimer -= dt;
      if (this.pedSpawnTimer <= 0) {
        this.spawnPedestrian();
        this.pedSpawnTimer = this.getNextSpawnInterval();
      }

      for (let i = this.pedestrians.length - 1; i >= 0; i--) {
        const ped = this.pedestrians[i];
        ped.x += ped.vx * dt;

        if (ped.wantsToBuy && !ped.joined && Math.abs(ped.x - this.myTruckX) < 55 && this.customers.length < this.MAX_CUSTOMERS) {
          if (this.convertPedestrianToCustomer(ped.coatColor)) {
            this.pedestrians.splice(i, 1);
            continue;
          } else {
            ped.joined = true;
          }
        }
        if (ped.x < 10 || ped.x > this.worldWidth - 10) this.pedestrians.splice(i, 1);
      }

      if (tick % 30 === 0 && this.customers.length > 0) this.checkImpossibleCustomerOrders();

      const wDrain = GameState.weather.patienceDrainMult || 1.0;
      const paintProtect = 1 - (GameState.truck.parts.paint - 1) * 0.1;
      const stoveProtect = this.climateFuel > 0 ? 0.55 : 1.0;

      for (let i = this.customers.length - 1; i >= 0; i--) {
        const c = this.customers[i];

        if (c.isGivingUp) {
          c.giveUpTimer -= dt;
          if (c.giveUpTimer <= 0) {
            this.floatingReactions.push({
              x: this.queueX(i), y: 195,
              text: `👋 "재료가 모자라네, 다음에 올게요~" ([${c.orderText}] 포기)`,
              color: '#ff9f1c', timer: 75
            });
            this.customers.splice(i, 1);
            this.renderCustomerOrders();
            this.checkSoldOutEarlyFinish();
          }
          continue;
        }

        c.patience -= 0.0085 * wDrain * paintProtect * stoveProtect * (typeof MiniGames !== 'undefined' ? MiniGames.catCalm() : 1) * dt;
        if (c.patience < 30 && c.patience > 29.5) c.talkBubble = '배고파요~ 얼른요!';
        if (c.patience <= 0) {
          this.floatingReactions.push({
            x: this.queueX(i), y: 195,
            text: '😡 "너무 기다리게 하네!" (손님 이탈)',
            color: '#ff4d6d', timer: 70
          });
          GameState.reputation = Math.max(0, GameState.reputation - 1);
          this.customers.splice(i, 1);
          this.renderCustomerOrders();
        }
      }

      if (tick % 15 === 0 && this.customers.length > 0) this.updateOrderButtonsStateOnly();

      this.drawShopStreetCanvas(ctx, cvs, tick);
      this.animId = requestAnimationFrame(loop);
    };
    loop();
  },

  closeShopAndGoNight(isSoldOutBonus) {
    if (this.animId) cancelAnimationFrame(this.animId);
    TimeManager.stopClock();

    if (isSoldOutBonus) GameState.reputation += 3;

    const totalTrayLeft = Object.values(this.tray).reduce((a, b) => a + (b || 0), 0);
    const leftInMolds = this.molds.filter((m) => m.state === 'sideA' || m.state === 'sideB').length;
    const leftInSub1 = this.sub1Slots.filter((s) => s.state !== 'empty').length;
    const leftInSub2 = this.sub2Slots.filter((s) => s.state !== 'empty' && s.state !== 'failed' && s.state !== 'burnt').length;

    const totalUnsold = totalTrayLeft + leftInMolds + leftInSub1 + leftInSub2;
    const unsoldTrayPenalty = totalUnsold * 120;

    GameState.dailyExpenses.wasteCost = (GameState.dailyExpenses.wasteCost || 0) + unsoldTrayPenalty;
    GameState.dailyExpenses.unsoldTrayCount = totalUnsold;

    // ★ 폐기·유지비를 여기서 한 번만 정산하고 '밤' 상태로 저장 (이어하기 시 같은 날 반복 방지)
    NightScene.settleDay();
    SaveManager.saveGame();
    SceneManager.changeScene('night');
  }
};
