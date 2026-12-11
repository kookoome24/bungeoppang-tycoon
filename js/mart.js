/* =========================================================
   [7시간 밸런스 & 해금 시스템 통합판 - 2/7] js/mart.js
   - 전체 선택(Ctrl+A) 후 그대로 덮어쓰기(Ctrl+V) 하시면 됩니다.
   - 차고 미해금 레시피 재료 [🔒차고 해금필요] 및 계절 외 재료 [❄️겨울/☀️여름 준비중] 잠금 지원
   - 등급별 원가 및 되팔기 밸런스 최적화
   ========================================================= */
const MartScene = {
  player: { x: 118, y: 212, r: 5, speed: 1.1 },
  joyVec: { dx: 0, dy: 0, active: false },
  keys: {},
  animId: null,
  isExitingPromptOpen: false,
  exitCooldown: 30,

  lowerTab: 'cart',
  cart: [],
  nearbyShelf: null,
  atCheckout: false,

  autoScan: {
    isRunning: false,
    progress: 0,
    beepTriggered: false
  },

  cashierMsg: '어서 오세요! 해금된 레시피와 계절 특선 재료를 확인해 보세요~',
  posBox: { x: 168, y: 196, w: 144, h: 38 },

  shelves: [],
  shoppers: [],
  initializedDay: null,
  initializedSeason: null,

  initMartWorld() {
    GameState.ensureNewMenuSchema();
    const mkt = GameState.marketMultiplier;
    const saleChance = 0.16 + (GameState.weather.martSaleBoost || 0);
    const isWarm = GameState.isWarmSeason(); // 봄·여름이면 true, 가을·겨울이면 false

    const rawLayout = [
      // 1열 (사계절 상시 - 밀가루 & 통팥앙금: 기본 해금)
      // ★ 7시간 밸런스: 재료 원가를 판매가의 약 35~45%로 조정 (붕어빵 1개 원가 ≈ 밀가루 210 + 앙금 240원)
      { key: 'flour',   name: '밀가루(100g)',   shortName: '밀가루', icon: '🌾', grade: 'low',  gLabel: '하급',  base: 4200,  unitAmt: 100, weightG: 100, rackColor: '#8d5b4c', seasonLock: 'all' },
      { key: 'flour',   name: '밀가루(100g)',   shortName: '밀가루', icon: '🌾', grade: 'mid',  gLabel: '중급',  base: 6800,  unitAmt: 100, weightG: 100, rackColor: '#8d5b4c', seasonLock: 'all' },
      { key: 'flour',   name: '밀가루(100g)',   shortName: '밀가루', icon: '🌾', grade: 'high', gLabel: '★상급', base: 10200, unitAmt: 100, weightG: 100, rackColor: '#8d5b4c', seasonLock: 'all' },
      { key: 'redbean', name: '통팥앙금(100g)', shortName: '통팥',   icon: '🫘', grade: 'low',  gLabel: '하급',  base: 4800,  unitAmt: 100, weightG: 100, rackColor: '#6d4c41', seasonLock: 'all' },
      { key: 'redbean', name: '통팥앙금(100g)', shortName: '통팥',   icon: '🫘', grade: 'high', gLabel: '★상급', base: 9400,  unitAmt: 100, weightG: 100, rackColor: '#6d4c41', seasonLock: 'all' },

      // 2열 (사계절 상시 - 슈크림 기본 해금 / 피자·문어·새우는 차고 해금 필요)
      { key: 'cream',   name: '슈크림(100g)',   shortName: '슈크림', icon: '🍮', grade: 'low',  gLabel: '하급',  base: 5200,  unitAmt: 100, weightG: 100, rackColor: '#6d4c41', seasonLock: 'all' },
      { key: 'cream',   name: '슈크림(100g)',   shortName: '슈크림', icon: '🍮', grade: 'high', gLabel: '★상급', base: 10000, unitAmt: 100, weightG: 100, rackColor: '#6d4c41', seasonLock: 'all' },
      { key: 'pizza',   name: '피자앙금(100g)', shortName: '피자소', icon: '🍕', grade: 'mid',  gLabel: '특선',  base: 7600,  unitAmt: 100, weightG: 100, rackColor: '#9b2226', seasonLock: 'all' },
      { key: 'octopus', name: '손질문어(100g)', shortName: '문어',   icon: '🐙', grade: 'mid',  gLabel: '타코용', base: 7600,  unitAmt: 100, weightG: 100, rackColor: '#7209b7', seasonLock: 'all' },
      { key: 'shrimp',  name: '손질새우(100g)', shortName: '새우',   icon: '🦐', grade: 'mid',  gLabel: '타코용', base: 8000,  unitAmt: 100, weightG: 100, rackColor: '#7209b7', seasonLock: 'all' },

      // 3열 (가을·겨울 전용 코너 - 어묵·장작 기본 해금 / 호떡꿀설탕은 차고 해금 필요)
      { key: 'odengPack',    name: '어묵(12개입)',     shortName: '어묵',   icon: '🍢', grade: 'low',    gLabel: '하급',  base: 1900, unitAmt: 1,   weightG: 50,  rackColor: '#3d5a80', seasonLock: 'cold' },
      { key: 'odengPack',    name: '어묵(12개입)',     shortName: '어묵',   icon: '🍢', grade: 'high',   gLabel: '★상급', base: 4200, unitAmt: 1,   weightG: 50,  rackColor: '#3d5a80', seasonLock: 'cold' },
      { key: 'hotteokSugar', name: '호떡꿀설탕(100g)', shortName: '호떡소', icon: '🥞', grade: 'low',    gLabel: '하급',  base: 5000, unitAmt: 100, weightG: 100, rackColor: '#b56576', seasonLock: 'cold' },
      { key: 'hotteokSugar', name: '호떡꿀설탕(100g)', shortName: '호떡소', icon: '🥞', grade: 'high',   gLabel: '★상급', base: 9000, unitAmt: 100, weightG: 100, rackColor: '#b56576', seasonLock: 'cold' },
      { key: 'firewood',     name: '참나무장작(2개)',  shortName: '장작',   icon: '🪵', grade: 'single', gLabel: '난로용', base: 2000, unitAmt: 2,   weightG: 0,   rackColor: '#4a6b5d', seasonLock: 'cold' },

      // 4열 (봄·여름 전용 코너 - 메론청·각얼음 기본 해금 / 딸기·초코청·우유원액은 차고 해금 필요)
      { key: 'melonSyrup', name: '메론시럽(100g)', shortName: '메론청', icon: '🍈', grade: 'mid',    gLabel: '빙수용', base: 4800, unitAmt: 100, weightG: 100, rackColor: '#2a9d8f', seasonLock: 'warm' },
      { key: 'strawSyrup', name: '딸기시럽(100g)', shortName: '딸기청', icon: '🍓', grade: 'mid',    gLabel: '빙수용', base: 5200, unitAmt: 100, weightG: 100, rackColor: '#e63946', seasonLock: 'warm' },
      { key: 'chocoSyrup', name: '초코시럽(100g)', shortName: '초코청', icon: '🍫', grade: 'mid',    gLabel: '빙수용', base: 5600, unitAmt: 100, weightG: 100, rackColor: '#6c584c', seasonLock: 'warm' },
      { key: 'milkMix',    name: '우유원액(100g)', shortName: '우유액', icon: '🍦', grade: 'mid',    gLabel: '소프트', base: 4800, unitAmt: 100, weightG: 100, rackColor: '#0077b6', seasonLock: 'warm' },
      { key: 'ice',        name: '대형각얼음(2개)', shortName: '각얼음', icon: '🧊', grade: 'single', gLabel: '빙수용', base: 2800, unitAmt: 2,   weightG: 100, rackColor: '#0096c7', seasonLock: 'warm' }
    ];

    const colX = [18, 134, 266, 382];
    const rowY = [38, 68, 98, 128, 158];

    this.shelves = rawLayout.map((item, idx) => {
      const col = Math.floor(idx / 5);
      const row = idx % 5;
      const mult = mkt[item.key] || 1.0;
      const isSale = Math.random() < saleChance;
      const rawPrice = Math.round((item.base * mult) / 100) * 100;
      const finalPrice = isSale ? Math.round((rawPrice * 0.65) / 100) * 100 : rawPrice;

      const isOffSeason =
        (item.seasonLock === 'cold' && isWarm) ||
        (item.seasonLock === 'warm' && !isWarm);

      return {
        id: idx,
        ...item,
        x: colX[col],
        y: rowY[row],
        w: 80,
        h: 22,
        price: finalPrice,
        isSale: isOffSeason ? false : isSale,
        stock: isOffSeason ? 0 : 4,
        isOffSeason: isOffSeason,
        offSeasonText: item.seasonLock === 'cold' ? '❄️겨울 준비중' : '☀️여름 준비중'
      };
    });

    const npcQuotes = [
      isWarm ? '여름엔 시원한 빙수랑 소프트콘이지!' : '추울 땐 호떡이랑 어묵이 최고야~',
      '차고에서 새 철판과 레시피를 해금해보세요!',
      '도심 손님들은 상급 유기농 재료를 좋아한대요!',
      '장 다 봤으면 맨 아래 출구로!'
    ];

    this.shoppers = [
      { id: 0, name: '단골 아주머니', x: 114, y: 28,  vx: 0.25, vy: 0,     spd: 0.25, timer: 90,  hair: '#3d2b1f', coat: '#e07a5f', basket: '#ffbe0b', msg: npcQuotes[0], msgTimer: 60 },
      { id: 1, name: '제과제빵 학생', x: 242, y: 115, vx: 0,    vy: 0.24,  spd: 0.24, timer: 110, hair: '#1d3557', coat: '#457b9d', basket: '#80ed99', msg: npcQuotes[1], msgTimer: 150 },
      { id: 2, name: '동네 할아버지', x: 364, y: 85,  vx: 0,    vy: -0.22, spd: 0.22, timer: 80,  hair: '#adb5bd', coat: '#6c584c', basket: '#ff9f1c', msg: npcQuotes[2], msgTimer: 20 },
      { id: 3, name: '이웃집 사장님', x: 242, y: 186, vx: -0.25,vy: 0,     spd: 0.25, timer: 100, hair: '#5c3a21', coat: '#2a9d8f', basket: '#ff4d6d', msg: npcQuotes[3], msgTimer: 210 }
    ];
  },

  pickRandomNpcDirection(npc) {
    const s = npc.spd;
    const dirs = [{ vx: s, vy: 0 }, { vx: -s, vy: 0 }, { vx: 0, vy: s }, { vx: 0, vy: -s }, { vx: 0, vy: 0 }];
    const pick = dirs[Math.floor(Math.random() * dirs.length)];
    npc.vx = pick.vx;
    npc.vy = pick.vy;
    npc.timer = 75 + Math.floor(Math.random() * 90);
  },

  render(stage) {
    if (this.animId) cancelAnimationFrame(this.animId);
    TimeManager.startClock();

    if (
      this.initializedDay !== GameState.date.dayCount ||
      this.initializedSeason !== GameState.date.seasonIndex ||
      this.shelves.length === 0
    ) {
      this.initMartWorld();
      this.initializedDay = GameState.date.dayCount;
      this.initializedSeason = GameState.date.seasonIndex;
    }

    this.cart = [];
    this.player = { x: 118, y: 212, r: 5, speed: 1.1 };
    this.joyVec = { dx: 0, dy: 0, active: false };
    this.keys = {};
    this.isExitingPromptOpen = false;
    this.exitCooldown = 30;
    this.nearbyShelf = null;
    this.atCheckout = false;
    this.lowerTab = 'cart';
    this.autoScan = { isRunning: false, progress: 0, beepTriggered: false };

    stage.innerHTML = `
      <div class="mart-main-layout m2" id="martLayout">
        <section class="mart-floor-section">
          <canvas id="martCanvas" width="480" height="270"></canvas>

          <!-- 왼손: 이동 조이스틱 -->
          <div class="joystick-zone" id="joystickZone">
            <div class="joystick-base" id="joystickBase">
              <div class="joystick-knob" id="joystickKnob"></div>
            </div>
            <div class="joystick-label">드래그해서 이동</div>
          </div>

          <!-- 오른쪽 위: 장바구니 열기 · 나가기 -->
          <div class="mart-top-right">
            <button class="mart-cart-toggle" id="btnCartToggle" onclick="MartScene.toggleDrawer()">
              🛒 <span id="cartCountBadge">0</span>/${GameState.getMaxCapacity('cart')}
              <small id="cartTotalMini">0원</small>
            </button>
            <button class="mart-exit-mini" onclick="MartScene.leaveMart()">🚪 다 샀어요</button>
          </div>

          <!-- 오른손: 큰 담기/계산 버튼 -->
          <button class="mart-quick-grab-btn" id="btnQuickGrab" onclick="MartScene.handleActionKey()">
            🛒 카트에 담기
          </button>
          <div class="mart-toast" id="martToast"></div>
        </section>

        <aside class="mart-right-panel" id="martDrawer">
          <button class="mart-drawer-close" onclick="MartScene.toggleDrawer(false)">✕ 닫기</button>
          <div class="top-barcode-station" id="topBarcodeStation"></div>

          <div class="mart-side-tabs">
            <button class="m-tab-btn active" id="mTab_cart" onclick="MartScene.switchLowerTab('cart')">
              🛒 담긴 물건
            </button>
            <button class="m-tab-btn" id="mTab_resell" onclick="MartScene.switchLowerTab('resell')">
              ♻️ 되팔기
            </button>
          </div>

          <div class="mart-side-body" id="martSideBody"></div>
          <div class="mart-side-footer" id="martFridgeFooter"></div>
        </aside>
      </div>
    `;
    this.bindControls();
    this.renderTopBarcodeScanner();
    this.renderLowerPanel();
    this.renderFridgeFooter();
    this.updateQuickGrabButton();
    this.startMartLoop();
  },

  toggleDrawer(open) {
    const lay = document.getElementById('martLayout');
    if (!lay) return;
    const want = open === undefined ? !lay.classList.contains('drawer-open') : !!open;
    lay.classList.toggle('drawer-open', want);
    SoundManager.playSFX('click');
  },

  showMartToast(text, kind = '') {
    const t = document.getElementById('martToast');
    if (!t) return;
    t.textContent = text;
    t.classList.toggle('warn', kind === 'warn');
    t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  },

  switchLowerTab(tab) {
    SoundManager.playSFX('click');
    this.lowerTab = tab;
    document.getElementById('mTab_cart').classList.toggle('active', tab === 'cart');
    document.getElementById('mTab_resell').classList.toggle('active', tab === 'resell');
    this.renderLowerPanel();
  },

  getCartTotalWeightG() {
    return this.cart.reduce((sum, it) => sum + (it.weightG || 0), 0);
  },

  renderFridgeFooter() {
    const foot = document.getElementById('martFridgeFooter');
    if (!foot) return;
    const curW = GameState.getCurrentFridgeWeight();
    const cartW = this.getCartTotalWeightG();
    const maxW = GameState.getMaxFridgeCapacity();
    const totalW = curW + cartW;
    const pct = Math.min(100, Math.round((totalW / maxW) * 100));
    const mini = document.getElementById('cartTotalMini');
    if (mini) mini.textContent = `${this.cart.reduce((a, it) => a + it.price, 0).toLocaleString()}원`;

    const rm = GameState.rawMaterials;
    const sumG = (obj) => (obj ? (obj.low || 0) + (obj.mid || 0) + (obj.high || 0) : 0);

    foot.innerHTML = `
      <div class="ui-card" style="padding:5px 7px; margin-bottom:6px; text-align:left;">
        <div style="font-size:calc(10px * var(--fs, 1)); color:var(--tx-gold); margin-bottom:3px; display:flex; justify-content:space-between;">
          <span>📦 내 냉장고 보유 재료 요약</span>
          <span style="color:var(--tx-cool);">(${GameState.isWarmSeason() ? '☀️하절기' : '❄️동절기'})</span>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:2px 8px; font-size:calc(10px * var(--fs, 1)); color:var(--tx-sub);">
          <div style="display:flex; justify-content:space-between;"><span>🌾밀가루</span><strong>${sumG(rm.flour)}g</strong></div>
          <div style="display:flex; justify-content:space-between;"><span>🫘팥/🍮슈/🍕피자</span><strong>${sumG(rm.redbean)}/${sumG(rm.cream)}/${sumG(rm.pizza)}g</strong></div>
          <div style="display:flex; justify-content:space-between;"><span>🐙문어/🦐새우</span><strong>${sumG(rm.octopus)}/${sumG(rm.shrimp)}g</strong></div>
          <div style="display:flex; justify-content:space-between;"><span>🍢어묵/🥞꿀설탕</span><strong>${sumG(rm.odengPack)}봉/${sumG(rm.hotteokSugar)}g</strong></div>
          <div style="display:flex; justify-content:space-between;"><span>🍧시럽(메·딸·초)</span><strong>${sumG(rm.melonSyrup)}/${sumG(rm.strawSyrup)}/${sumG(rm.chocoSyrup)}g</strong></div>
          <div style="display:flex; justify-content:space-between;"><span>🍦우유/🪵장작/🧊얼음</span><strong>${sumG(rm.milkMix)}g/${rm.firewood}개/${rm.ice}개</strong></div>
        </div>
      </div>

      <div style="display:flex; justify-content:space-between; font-size:calc(11px * var(--fs, 1)); margin-bottom:2px;">
        <span style="color:var(--tx-cool);">❄️ 트럭 냉장고 용량 (Lv.${GameState.truck.tier})</span>
        <strong style="color:${totalW > maxW ? 'var(--tx-bad)' : 'var(--tx-good)'};">
          ${curW}g ${cartW > 0 ? `(+카트 ${cartW}g)` : ''} / ${maxW}g
        </strong>
      </div>
      <div class="fridge-gauge-bar">
        <div class="fridge-gauge-fill" style="width:${pct}%; background:${pct >= 95 ? 'var(--tx-bad)' : '#00b4d8'};"></div>
      </div>
      <button class="pixel-btn green" style="width:100%; padding:7px; font-size:calc(12px * var(--fs, 1)); margin-top:2px;"
        onclick="MartScene.leaveMart()">
        🚪 장보기 완료! 조리실(5단계)로 이동 ▶
      </button>
    `;
  },

  renderTopBarcodeScanner() {
    const box = document.getElementById('topBarcodeStation');
    if (!box) return;

    const total = this.cart.reduce((acc, it) => acc + it.price, 0);
    const currentItem = this.cart[0];

    if (!currentItem) {
      box.innerHTML = `
        <div class="scanner-header-row">
          <span>🚨 POS 자동 바코드 스캐너</span>
          <span style="color:var(--tx-sub);">대기 중 (0개)</span>
        </div>
        <div class="scanner-empty-track">
          물건을 담고 하단 <strong style="color:var(--tx-good);">계산대(캐셔 앞)</strong>로 걸어가서<br/>
          <strong style="color:var(--tx-gold);">[💳 계산하기]</strong>를 누르면 바코드가 자동 스캔됩니다!
        </div>
      `;
      return;
    }

    const statusMsg = this.autoScan.isRunning
      ? '⚡ 컨베이어 벨트 바코드 자동 스캔 진행 중...'
      : (this.atCheckout
          ? '✅ 계산대 도착! 우측 하단 [💳 계산하기] 버튼을 누르세요!'
          : '🚶 계산하려면 하단 중앙 계산대(캐셔 앞)로 이동하세요!');

    box.innerHTML = `
      <div class="scanner-header-row">
        <span>🚨 바코드 스캐너 (대기: <strong style="color:var(--tx-gold);">${this.cart.length}개</strong>)</span>
        <span style="color:var(--tx-good);">합계: ${total.toLocaleString()}원</span>
      </div>

      <div class="scanner-belt-track" id="scannerBeltTrack">
        <div class="scanner-guide-text">
          ${this.autoScan.isRunning ? '⚡ 바코드 스캔 중...' : '계산대에서 계산하기를 누르면 작동합니다 ▶'}
        </div>

        <div class="scanner-laser-beam" id="scannerLaserBeam">
          <span class="laser-label">SCAN</span>
        </div>

        <div class="draggable-barcode-card" id="autoBarcodeCard" style="left: 6px; cursor: default;">
          <div class="bc-item-title">${currentItem.icon} ${currentItem.name}</div>
          <div class="bc-bars">║▌║█║▌│║▌█║</div>
          <div class="bc-item-price">${currentItem.price.toLocaleString()}원</div>
        </div>
      </div>

      <div style="margin-top:5px; font-size:calc(11px * var(--fs, 1)); color:${this.atCheckout ? 'var(--tx-good)' : 'var(--tx-gold)'}; text-align:center;">
        ${statusMsg}
      </div>
    `;
  },

  startAutoBarcodeCheckout() {
    if (!this.atCheckout) {
      SoundManager.playSFX('error');
      ModalManager.alert('계산하려면 먼저 하단 중앙 계산대(캐셔 미소씨 앞)로 걸어가야 합니다!');
      return;
    }
    if (this.autoScan.isRunning || this.cart.length === 0) return;

    if (GameState.money < this.cart[0].price) {
      SoundManager.playSFX('error');
      ModalManager.alert('보유 자금이 부족합니다!\n카트에서 일부 물건을 빼거나 재료를 되팔아보세요.');
      return;
    }

    SoundManager.playSFX('click');
    this.toggleDrawer(true);
    this.autoScan.isRunning = true;
    this.autoScan.progress = 4;
    this.autoScan.beepTriggered = false;
    this.renderTopBarcodeScanner();
    this.updateQuickGrabButton();
  },

  updateAutoBarcodeAnimation() {
    if (!this.autoScan.isRunning) return;
    if (this.cart.length === 0) {
      this.autoScan.isRunning = false;
      SoundManager.playSFX('coin');
      this.renderTopBarcodeScanner();
      this.renderFridgeFooter();
      this.updateQuickGrabButton();
      return;
    }

    const track = document.getElementById('scannerBeltTrack');
    const card = document.getElementById('autoBarcodeCard');
    const laser = document.getElementById('scannerLaserBeam');
    if (!track || !card) return;

    this.autoScan.progress += 3.4;

    const maxLeft = Math.max(60, track.clientWidth - card.offsetWidth - 8);
    const curLeft = Math.min(maxLeft, (this.autoScan.progress / 100) * maxLeft);
    card.style.left = `${curLeft}px`;

    if (this.autoScan.progress >= 48 && !this.autoScan.beepTriggered) {
      this.autoScan.beepTriggered = true;
      const item = this.cart[0];

      if (GameState.money < item.price) {
        SoundManager.playSFX('error');
        this.autoScan.isRunning = false;
        ModalManager.alert('결제 도중 보유 자금이 부족하여 스캔이 멈췄습니다!');
        this.renderTopBarcodeScanner();
        this.updateQuickGrabButton();
        return;
      }

      SoundManager.playSFX('beep');
      if (laser) laser.classList.add('scanned');
      card.classList.add('scanned');

      GameState.money -= item.price;
      GameState.dailyExpenses.martCost += item.price;

      if (item.grade === 'single') {
        GameState.rawMaterials[item.key] = (GameState.rawMaterials[item.key] || 0) + item.unitAmt;
      } else {
        GameState.rawMaterials[item.key][item.grade] += item.unitAmt;
      }
      UIHeader.update();
    }

    if (this.autoScan.progress >= 100) {
      this.cart.shift();
      const badge = document.getElementById('cartCountBadge');
      if (badge) badge.textContent = this.cart.length;

      if (this.cart.length > 0) {
        this.autoScan.progress = 0;
        this.autoScan.beepTriggered = false;
        this.renderTopBarcodeScanner();
        if (this.lowerTab === 'cart') this.renderLowerPanel();
        this.renderFridgeFooter();
      } else {
        this.autoScan.isRunning = false;
        SoundManager.playSFX('coin');
        this.renderTopBarcodeScanner();
        if (this.lowerTab === 'cart') this.renderLowerPanel();
        this.renderFridgeFooter();
        this.updateQuickGrabButton();
      }
    }
  },

  handleActionKey() {
    if (this.atCheckout && this.cart.length > 0) {
      this.startAutoBarcodeCheckout();
    } else if (this.nearbyShelf) {
      this.putNearbyIntoCart();
    }
  },

  bindControls() {
    window.onkeydown = (e) => {
      this.keys[e.key] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        this.handleActionKey();
      }
    };
    window.onkeyup = (e) => {
      this.keys[e.key] = false;
    };

    const base = document.getElementById('joystickBase');
    const knob = document.getElementById('joystickKnob');
    if (!base || !knob) return;

    const maxRadius = 44;

    const updateStick = (clientX, clientY) => {
      const rect = base.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const scale = GameState.viewportScale || 1;

      let dx = (clientX - centerX) / scale;
      let dy = (clientY - centerY) / scale;

      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }

      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.joyVec.dx = dx / maxRadius;
      this.joyVec.dy = dy / maxRadius;
    };

    const resetStick = () => {
      this.joyVec.active = false;
      this.joyVec.dx = 0;
      this.joyVec.dy = 0;
      knob.style.transform = `translate(0px, 0px)`;
    };

    base.onpointerdown = (e) => {
      e.preventDefault();
      base.setPointerCapture(e.pointerId);
      this.joyVec.active = true;
      updateStick(e.clientX, e.clientY);
    };

    base.onpointermove = (e) => {
      if (!this.joyVec.active) return;
      updateStick(e.clientX, e.clientY);
    };

    base.onpointerup = resetStick;
    base.onpointercancel = resetStick;
  },

  isCollidingWithObstacles(nx, ny, radius = 5, ignoreNpcId = null) {
    const maxY = ignoreNpcId !== null ? 240 : 268;
    if (nx < 10 || nx > 470 || ny < 20 || ny > maxY) return true;

    for (const sh of this.shelves) {
      if (
        nx + radius > sh.x + 1 &&
        nx - radius < sh.x + sh.w - 1 &&
        ny + radius > sh.y + 2 &&
        ny - radius < sh.y + sh.h - 1
      ) {
        return true;
      }
    }

    const pb = this.posBox;
    if (
      nx + radius > pb.x &&
      nx - radius < pb.x + pb.w &&
      ny + radius > pb.y + 2 &&
      ny - radius < pb.y + pb.h
    ) {
      return true;
    }

    for (const npc of this.shoppers) {
      if (ignoreNpcId !== null && npc.id === ignoreNpcId) continue;
      const dist = Math.hypot(nx - npc.x, ny - npc.y);
      if (dist < radius + 5) return true;
    }
    return false;
  },

  startMartLoop() {
    const cvs = document.getElementById('martCanvas');
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    let lastTs = performance.now();

    const loop = () => {
      if (SceneManager.currentScene !== 'mart') return;
      // 프레임 속도 독립 (60fps 기준 1.0)
      const nowTs = performance.now();
      const dt = Math.min(3, Math.max(0, (nowTs - lastTs) / (1000 / 60)));
      lastTs = nowTs;

      this.updateAutoBarcodeAnimation();

      if (!this.autoScan.isRunning && !this.isExitingPromptOpen) {
        const weightPenalty = Math.max(0.65, 1 - (this.cart.length * (0.025 / GameState.containerLevels.cartLv)));
        const spd = this.player.speed * weightPenalty * dt;

        let vx = this.joyVec.dx;
        let vy = this.joyVec.dy;

        if (this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A']) vx = -1;
        if (this.keys['ArrowRight'] || this.keys['d'] || this.keys['D']) vx = 1;
        if (this.keys['ArrowUp'] || this.keys['w'] || this.keys['W']) vy = -1;
        if (this.keys['ArrowDown'] || this.keys['s'] || this.keys['S']) vy = 1;

        if (vx !== 0 && vy !== 0 && !this.joyVec.active) {
          vx *= 0.7071;
          vy *= 0.7071;
        }

        const nextX = this.player.x + vx * spd;
        if (!this.isCollidingWithObstacles(nextX, this.player.y, this.player.r, null)) {
          this.player.x = nextX;
        }

        const nextY = this.player.y + vy * spd;
        if (!this.isCollidingWithObstacles(this.player.x, nextY, this.player.r, null)) {
          this.player.y = nextY;
        }

        if (this.exitCooldown > 0) {
          this.exitCooldown--;
        } else if (this.player.y >= 254) {
          this.leaveMart();
          // 실제로 조리실로 넘어갔을 때만 루프 종료 (확인창에서 '아니오'를 누르면 마트가 계속 움직여야 함)
          if (SceneManager.currentScene !== 'mart') return;
        }
      }

      this.shoppers.forEach((npc) => {
        npc.timer--;
        npc.msgTimer = (npc.msgTimer + 1) % 380;

        if (npc.timer <= 0) this.pickRandomNpcDirection(npc);

        const nx = npc.x + npc.vx;
        const ny = npc.y + npc.vy;
        const distToPlayer = Math.hypot(nx - this.player.x, ny - this.player.y);
        const hitObstacle = this.isCollidingWithObstacles(nx, ny, 5, npc.id);

        if (!hitObstacle && distToPlayer >= 11) {
          npc.x = nx;
          npc.y = ny;
        } else {
          this.pickRandomNpcDirection(npc);
        }
      });

      let foundShelf = null;
      let minDist = 26;
      for (const sh of this.shelves) {
        const closestX = Math.max(sh.x, Math.min(this.player.x, sh.x + sh.w));
        const closestY = Math.max(sh.y, Math.min(this.player.y, sh.y + sh.h));
        const d = Math.hypot(this.player.x - closestX, this.player.y - closestY);
        if (d < minDist) {
          minDist = d;
          foundShelf = sh;
        }
      }

      const pb = this.posBox;
      const isAtPos = (
        this.player.x >= pb.x - 16 &&
        this.player.x <= pb.x + pb.w + 16 &&
        this.player.y >= pb.y - 18 &&
        this.player.y <= pb.y + pb.h + 12
      );

      if (foundShelf !== this.nearbyShelf || isAtPos !== this.atCheckout) {
        this.nearbyShelf = foundShelf;
        this.atCheckout = isAtPos;
        this.updateQuickGrabButton();
        this.renderTopBarcodeScanner();
      }

      this.drawMartCanvas(ctx, cvs);
      this.animId = requestAnimationFrame(loop);
    };
    loop();
  },

  updateQuickGrabButton() {
    const btn = document.getElementById('btnQuickGrab');
    if (!btn) return;

    if (this.atCheckout && this.cart.length > 0) {
      btn.className = 'mart-quick-grab-btn checkout';
      btn.textContent = this.autoScan.isRunning ? '⏳ 스캔 중...' : '💳 계산하기';
      btn.disabled = false;
      btn.onclick = () => this.startAutoBarcodeCheckout();
    } else if (this.nearbyShelf) {
      const isRecipeLocked = !GameState.isRecipeUnlocked(this.nearbyShelf.key);
      if (this.nearbyShelf.isOffSeason) {
        btn.className = 'mart-quick-grab-btn';
        btn.textContent = `🔒 ${this.nearbyShelf.offSeasonText}`;
        btn.disabled = true;
        btn.onclick = null;
      } else if (isRecipeLocked) {
        btn.className = 'mart-quick-grab-btn';
        btn.textContent = '🔒 차고에서 해금';
        btn.disabled = true;
        btn.onclick = null;
      } else {
        btn.className = 'mart-quick-grab-btn active';
        btn.textContent = '🛒 카트에 담기';
        btn.disabled = false;
        btn.onclick = () => this.putNearbyIntoCart();
      }
    } else {
      btn.className = 'mart-quick-grab-btn';
      btn.textContent = '🛒 카트에 담기';
      btn.disabled = true;
      btn.onclick = null;
    }
  },

  /* =========================================================
     ★ 로파이 도트 마트 (아트 키트 색감) — 좌표·충돌은 그대로, 그림만 교체
     ========================================================= */
  INK: '#2a1f3d',

  // 바닥·벽·출구 같은 움직이지 않는 부분은 한 번만 그려 둠
  buildMartFloor() {
    const A = Art, c = A.layer(480, 270), g = c.getContext('2d');
    // 체크 타일 바닥 (따뜻한 크림색 + 줄눈)
    for (let y = 18; y < 254; y += 12) for (let x = 0; x < 480; x += 12) {
      const even = ((x / 12) + (y / 12 | 0)) % 2 === 0;
      A.R(g, x, y, 12, 12, even ? '#eadfca' : '#e0d2b8');
      A.R(g, x, y, 12, 1, '#d6c6a8'); A.R(g, x, y, 1, 12, '#d6c6a8');
    }
    // 천장 형광등이 바닥에 비친 빛
    [[60, 90], [196, 90], [330, 90], [60, 190], [330, 190]].forEach(([x, y]) => A.alpha(g, 0.16, () => { A.R(g, x - 30, y - 6, 60, 12, '#ffffff'); A.R(g, x - 18, y - 10, 36, 20, '#ffffff'); }));
    // 뒷벽 + 창문(새벽 하늘) + 포스터
    A.R(g, 0, 0, 480, 18, '#3e2f63'); A.R(g, 0, 16, 480, 2, '#2a1f45'); A.R(g, 0, 0, 480, 1, '#5a4a86');
    [[96, '#f6c4b8'], [222, '#f9c9a6'], [352, '#f2b5aa']].forEach(([x, col]) => {
      A.R(g, x - 1, 2, 30, 12, '#2a1f45'); A.R(g, x, 3, 28, 10, '#8a76b0');
      A.R(g, x, 8, 28, 5, col); A.R(g, x + 13, 3, 1, 10, '#2a1f45'); A.P(g, x + 3, 5, '#fff0e0');
    });
    [[8, '#ec7176'], [462, '#5ab06a']].forEach(([x, col]) => { A.R(g, x, 3, 10, 11, '#fff3cf'); A.R(g, x + 1, 4, 8, 5, col); A.R(g, x + 2, 10, 6, 1, '#8a76b0'); A.R(g, x + 2, 12, 4, 1, '#8a76b0'); });
    // 출구: 발판 + 유리 자동문 + 바깥 빛
    A.R(g, 0, 254, 480, 16, '#3a3060'); A.R(g, 0, 253, 480, 1, '#72efdd');
    for (let x = 4; x < 480; x += 8) A.R(g, x, 256, 4, 1, '#4a4078');
    A.R(g, 188, 254, 104, 16, '#2a2450');
    A.alpha(g, 0.55, () => { A.R(g, 192, 255, 46, 15, '#bfe0ff'); A.R(g, 242, 255, 46, 15, '#bfe0ff'); });
    A.R(g, 238, 254, 4, 16, '#2a2450'); A.R(g, 196, 257, 2, 10, '#ffffff'); A.R(g, 246, 257, 2, 10, '#ffffff');
    A.alpha(g, 0.18, () => A.R(g, 180, 240, 120, 14, '#fff0d0'));
    return c;
  },

  // 상품 도트 아이콘 (7×9 내외, 진열대 앞에 재고만큼 놓임)
  drawProduct(g, key, x, y) {
    const A = Art, O = this.INK;
    const box = (w, h, col) => A.outlined(g, [[x, y + (9 - h), w, h, col]], O);
    switch (key) {
      case 'flour': box(6, 8, '#f4efe4'); A.R(g, x, y + 4, 6, 2, '#4a7ac8'); A.R(g, x + 1, y + 1, 4, 1, '#c9b89a'); break;
      case 'redbean': box(6, 7, '#6b2d26'); A.R(g, x, y + 2, 6, 2, '#c94a3a'); A.R(g, x + 1, y + 5, 4, 2, '#f3e1c0'); break;
      case 'cream': box(6, 6, '#ffe08a'); A.R(g, x, y + 3, 6, 1, '#fff6d6'); A.P(g, x + 2, y + 6, '#e8a33c'); break;
      case 'pizza': box(7, 5, '#e84a3a'); A.R(g, x, y + 4, 7, 1, '#ffd27a'); A.P(g, x + 3, y + 6, '#ffd27a'); break;
      case 'octopus': box(7, 4, '#e8e8f0'); A.R(g, x + 1, y + 6, 5, 2, '#a85ad8'); break;
      case 'shrimp': box(7, 4, '#e8e8f0'); A.R(g, x + 1, y + 6, 5, 2, '#ff8a4a'); A.P(g, x + 5, y + 6, '#ffd0b0'); break;
      case 'odengPack': box(7, 6, '#e8c890'); A.R(g, x + 1, y + 4, 1, 5, '#a8703a'); A.R(g, x + 3, y + 4, 1, 5, '#a8703a'); A.R(g, x + 5, y + 4, 1, 5, '#a8703a'); break;
      case 'hotteokSugar': box(6, 7, '#a8703a'); A.R(g, x + 1, y + 4, 4, 2, '#ffd27a'); break;
      case 'firewood': A.outlined(g, [[x, y + 5, 7, 2, '#8a5a3a'], [x + 1, y + 2, 7, 2, '#8a5a3a']], O); A.P(g, x, y + 5, '#c99a6a'); A.P(g, x + 1, y + 2, '#c99a6a'); break;
      case 'melonSyrup': case 'strawSyrup': case 'chocoSyrup': {
        const col = { melonSyrup: '#6ad08a', strawSyrup: '#ff5a6a', chocoSyrup: '#7a4a3a' }[key];
        A.outlined(g, [[x + 2, y, 2, 2, '#e8e8f0'], [x + 1, y + 2, 4, 7, col]], O); A.P(g, x + 1, y + 4, '#ffffff'); break;
      }
      case 'milkMix': A.outlined(g, [[x + 1, y, 4, 2, '#5aa0e8'], [x, y + 2, 6, 7, '#ffffff']], O); A.R(g, x + 1, y + 5, 4, 1, '#5aa0e8'); break;
      case 'ice': A.outlined(g, [[x, y + 5, 3, 3, '#bfe8ff'], [x + 4, y + 5, 3, 3, '#bfe8ff'], [x + 2, y + 2, 3, 3, '#bfe8ff']], O); A.P(g, x, y + 5, '#ffffff'); A.P(g, x + 2, y + 2, '#ffffff'); break;
      default: box(6, 7, '#c8c8d8');
    }
  },

  // 작은 도트 사람 — 게임 전체 공통 캐릭터 틀 사용 (x = 가운데, y = 발 위치)
  // o.seller = true 이면 사장님(나) 모습
  drawChibi(g, x, y, o, walkFrame = 0) {
    const A = Art;
    const look = o.seller ? Object.assign({}, A.SELLER_LOOK, { flip: !!o.flip }) : A.pxLook(Object.assign({ phase: (o.hair || '').length * 0.37 + (o.top || '').charCodeAt(2) * 0.01 }, o));
    if (walkFrame) look.walk = walkFrame % 2;
    const img = PX.character(look);
    A.alpha(g, 0.3, () => A.R(g, x - 5, y - 1, 10, 2, '#2a1f3d'));
    PX.blit(g, img, x - 6, y - img.height);
  },

  // 말풍선 (크림색 바탕 + 외곽선)
  drawBubble(g, cx, by, text) {
    g.font = '8px DungGeunMo';
    const w = Math.ceil(g.measureText(text).width) + 8, x = Math.round(Math.max(2, Math.min(478 - w, cx - w / 2)));
    Art.R(g, x - 1, by - 11, w + 2, 12, this.INK); Art.R(g, x, by - 10, w, 10, '#fff8e8');
    Art.R(g, Math.round(cx) - 1, by + 1, 3, 1, this.INK); Art.P(g, Math.round(cx), by + 2, this.INK);
    g.fillStyle = '#3a2a50'; PXI.fillText(g, text, x + 4, by - 2);
  },

  drawMartCanvas(ctx, cvs) {
    const A = Art, O = this.INK, t = (this._tick = (this._tick || 0) + 1);
    if (!this._floorC) this._floorC = this.buildMartFloor();
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    ctx.drawImage(this._floorC, 0, 0);

    // 코너 표지판 (천장에 매달린 보드)
    const signs = [
      { x: 18,  text: '밀가루·통팥', col: '#ffd27a' },
      { x: 134, text: '피자·타코',   col: '#ff9ab0' },
      { x: 266, text: '겨울 코너',   col: '#9fe8ff' },
      { x: 382, text: '여름 코너',   col: '#80ed99' }
    ];
    ctx.font = '8px DungGeunMo';
    signs.forEach((sg) => {
      A.R(ctx, sg.x + 14, 18, 1, 6, '#5a4a86'); A.R(ctx, sg.x + 65, 18, 1, 6, '#5a4a86');
      A.R(ctx, sg.x + 6, 22, 68, 11, O); A.R(ctx, sg.x + 7, 23, 66, 9, '#2a1f45'); A.R(ctx, sg.x + 7, 23, 66, 1, sg.col);
      ctx.fillStyle = sg.col; PXI.fillText(ctx, sg.text, sg.x + 40 - ctx.measureText(sg.text).width / 2, 31);
    });

    // 진열대
    this.shelves.forEach((sh) => {
      const isNear = this.nearbyShelf && this.nearbyShelf.id === sh.id;
      const locked = !GameState.isRecipeUnlocked(sh.key);
      const blocked = sh.isOffSeason || locked;
      const { x, y, w, h } = sh;
      // 그림자 · 선반 몸체(윗판 나무 + 뒤판 색 + 아래 받침)
      A.alpha(ctx, 0.25, () => A.R(ctx, x + 2, y + h, w, 3, O));
      A.R(ctx, x - 1, y - 1, w + 2, h + 2, O);
      const back = blocked ? '#4a4466' : A.mix(sh.rackColor, '#2a1f3d', 0.25);
      A.R(ctx, x, y, w, h, back);
      A.R(ctx, x, y, w, 2, blocked ? '#6a6488' : '#e8c89a'); A.R(ctx, x, y + 2, w, 1, blocked ? '#3a3458' : '#a8784a');  // 윗판
      A.R(ctx, x, y + 12, w, 2, blocked ? '#6a6488' : '#e8c89a');                                                       // 중간 선반
      // 가격표 줄
      A.R(ctx, x + 1, y + 14, w - 2, 8, '#1e1832');
      // 등급 칩 (하/중/★ 등)
      const gCol = sh.grade === 'high' ? '#ffbe0b' : (sh.grade === 'mid' ? '#4aa8d8' : (sh.grade === 'single' ? '#c97b3e' : '#adb5bd'));
      A.R(ctx, x + w - 12, y + 4, 10, 8, blocked ? '#6a6488' : gCol); A.R(ctx, x + w - 12, y + 4, 10, 1, '#ffffff');
      ctx.font = '8px DungGeunMo'; ctx.fillStyle = O; ctx.fillText(sh.gLabel.replace('★', '').slice(0, 1) || '상', x + w - 11, y + 11);

      if (blocked) {
        // 덮개 천 + 안내
        A.alpha(ctx, 0.85, () => A.R(ctx, x + 2, y + 3, w - 16, 9, '#3a3458'));
        for (let k = x + 3; k < x + w - 16; k += 4) A.P(ctx, k, y + 7, '#5a5478');
        ctx.fillStyle = locked && !sh.isOffSeason ? '#ffb85c' : '#c8c0e0';
        PXI.fillText(ctx, locked && !sh.isOffSeason ? '🔒 차고 해금' : sh.offSeasonText, x + 4, y + 21);
      } else if (sh.stock <= 0) {
        ctx.fillStyle = '#ff6a7a'; ctx.fillText('품절', x + 4, y + 21);
      } else {
        // 재고만큼 상품이 진열됨
        for (let i = 0; i < Math.min(4, sh.stock); i++) this.drawProduct(ctx, sh.key, x + 4 + i * 10, y + 3);
        ctx.fillStyle = sh.isSale ? '#ff9ab0' : '#ffd27a';
        ctx.fillText(`${sh.price.toLocaleString()}원`, x + 4, y + 21);
        ctx.fillStyle = '#a89cc8'; ctx.fillText(`×${sh.stock}`, x + w - 18, y + 21);
        if (sh.isSale) { // 특가 스티커 (반짝)
          const on = Math.floor(t / 20) % 2 === 0;
          A.R(ctx, x + w - 26, y - 4, 16, 9, O); A.R(ctx, x + w - 25, y - 3, 14, 7, on ? '#ff4a5a' : '#e0304a');
          ctx.fillStyle = '#ffffff'; ctx.fillText('특가', x + w - 25, y + 3);
        }
      }
      if (isNear) {
        const pulse = Math.floor(t / 12) % 2 === 0 ? '#ffd27a' : '#fff3cf';
        A.R(ctx, x - 2, y - 2, w + 4, 1, blocked ? '#8a86a6' : pulse); A.R(ctx, x - 2, y + h + 1, w + 4, 1, blocked ? '#8a86a6' : pulse);
        A.R(ctx, x - 2, y - 2, 1, h + 4, blocked ? '#8a86a6' : pulse); A.R(ctx, x + w + 1, y - 2, 1, h + 4, blocked ? '#8a86a6' : pulse);
      }
    });

    // 계산대: 나무 카운터 + 컨베이어 벨트 + 금전등록기 + 캐셔 미소씨
    const pb = this.posBox;
    A.alpha(ctx, 0.28, () => A.R(ctx, pb.x + 3, pb.y + pb.h, pb.w, 4, O));
    A.R(ctx, pb.x - 1, pb.y - 1, pb.w + 2, pb.h + 2, O);
    A.R(ctx, pb.x, pb.y, pb.w, pb.h, '#a8703a'); A.R(ctx, pb.x, pb.y, pb.w, 3, '#d8a46a'); A.R(ctx, pb.x, pb.y + pb.h - 4, pb.w, 4, '#7a4a2a');
    for (let k = pb.x + 4; k < pb.x + pb.w - 4; k += 10) A.R(ctx, k, pb.y + 20, 1, 13, '#8a5a32');
    // 벨트 (계산 중이면 움직임)
    A.R(ctx, pb.x + 40, pb.y + 4, 96, 13, '#2a2436');
    const shift = this.autoScan.isRunning ? (t % 8) : 0;
    for (let k = 0; k < 96; k += 8) A.R(ctx, pb.x + 40 + ((k + shift) % 96), pb.y + 5, 1, 11, '#4a4458');
    A.R(ctx, pb.x + 88, pb.y + 3, 3, 15, this.autoScan.isRunning ? '#80ed99' : '#ff3a6a');                 // 스캐너 빛
    A.alpha(ctx, 0.25, () => A.R(ctx, pb.x + 85, pb.y + 1, 9, 19, this.autoScan.isRunning ? '#80ed99' : '#ff3a6a'));
    if (this.cart.length) for (let i = 0; i < Math.min(5, this.cart.length); i++) this.drawProduct(ctx, this.cart[i].key, pb.x + 46 + i * 9, pb.y + 5);
    A.outlined(ctx, [[pb.x + 112, pb.y - 6, 20, 9, '#4a4a6a'], [pb.x + 114, pb.y - 9, 10, 3, '#6a6a8a']], O);       // 금전등록기
    A.R(ctx, pb.x + 114, pb.y - 4, 8, 3, '#80ed99');
    this.drawChibi(ctx, pb.x + 20, pb.y + 4, { hair: '#2b1d2e', top: '#52b788', hat: '#2b9348', apron: '#fff6ea' });
    ctx.font = '8px DungGeunMo';
    ctx.fillStyle = '#fff3cf'; ctx.fillText('계산대 · 미소씨', pb.x + 40, pb.y + 28);
    if (this.atCheckout) this.drawBubble(ctx, pb.x + 20, pb.y - 22, this.cart.length ? '어서 오세요~ 계산해 드릴게요!' : '장바구니가 비었어요~');

    // 장 보는 손님들
    // 말풍선은 한 번에 한 명만 (내 캐릭터 근처 손님은 숨겨서 상품 이름과 겹치지 않게)
    const talker = this.shoppers.find((n) => n.msgTimer < 120 && Math.hypot(n.x - this.player.x, n.y - this.player.y) > 60);
    this.shoppers.forEach((npc) => {
      const nx = Math.round(npc.x), ny = Math.round(npc.y) + 5;
      const moving = npc.vx !== 0 || npc.vy !== 0;
      this.drawChibi(ctx, nx, ny, { hair: npc.hair, top: npc.coat }, moving ? (Math.floor(t / 10) % 2) + 1 : 0);
      A.outlined(ctx, [[nx + 5, ny - 9, 5, 4, npc.basket]], O); A.R(ctx, nx + 5, ny - 10, 5, 1, O);           // 장바구니
      if (npc === talker) this.drawBubble(ctx, nx, ny - 24, npc.msg);
    });

    // 나 (모자 + 파란 앞치마) + 쇼핑카트
    const px = Math.round(this.player.x), py = Math.round(this.player.y) + 5;
    const moved = this._lastPx !== undefined && (Math.abs(this.player.x - this._lastPx) + Math.abs(this.player.y - this._lastPy)) > 0.05;
    this._lastPx = this.player.x; this._lastPy = this.player.y;
    // 카트 (담은 물건이 쌓여 보임)
    A.outlined(ctx, [[px + 7, py - 12, 14, 9, '#c8d0e0']], O);
    for (let k = px + 9; k < px + 20; k += 3) A.R(ctx, k, py - 11, 1, 7, '#8a92a8');
    A.R(ctx, px + 6, py - 13, 1, 4, O); A.R(ctx, px + 4, py - 13, 3, 1, O);
    A.R(ctx, px + 9, py - 2, 2, 2, O); A.R(ctx, px + 18, py - 2, 2, 2, O);
    for (let i = 0; i < Math.min(6, this.cart.length); i++) A.R(ctx, px + 9 + (i % 3) * 4, py - 11 - (i < 3 ? 0 : 3) + 4, 3, 3, ['#ffd27a', '#ff8a6b', '#9fe8ff', '#80ed99', '#ff9ab0', '#f4efe4'][i]);
    this.drawChibi(ctx, px, py, { seller: true }, moved ? (Math.floor(t / 8) % 2) + 1 : 0);

    // 가까운 진열대 상품 이름 안내 (머리 위 말풍선)
    if (this.nearbyShelf && !this.atCheckout) {
      const s = this.nearbyShelf, locked = !GameState.isRecipeUnlocked(s.key);
      const label = s.isOffSeason ? `${s.shortName} · ${s.offSeasonText}` : (locked ? `${s.shortName} · 🔒차고에서 해금` : `${s.name} [${s.gLabel}]`);
      this.drawBubble(ctx, px, py - 26, label);
    }

    // 출구 안내
    ctx.font = '8px DungGeunMo'; ctx.fillStyle = '#fff3cf';
    ctx.fillText('▼ 출구 (아래로 걸어 나가면 조리실로 이동) ▼', 172, 266);
  },

  putNearbyIntoCart() {
    if (this.autoScan.isRunning || !this.nearbyShelf) return;
    const s = this.nearbyShelf;

    if (s.isOffSeason) {
      SoundManager.playSFX('error');
      ModalManager.alert(`[${s.name}] 상품은 현재 계절에 판매하지 않습니다!\n(${s.offSeasonText} 코너입니다)`);
      return;
    }

    if (!GameState.isRecipeUnlocked(s.key)) {
      SoundManager.playSFX('error');
      ModalManager.alert(`🔒 [${s.name}] 재료는 아직 조리 설비·레시피가 해금되지 않았습니다!\n심야 차고의 [📦 2. 설비 해금 · 보관통 확장] 탭에서 먼저 해금해 주세요.`);
      return;
    }

    if (s.stock <= 0) {
      SoundManager.playSFX('error');
      ModalManager.alert('해당 진열대 상품은 품절되었습니다!');
      return;
    }

    const maxCart = GameState.getMaxCapacity('cart');
    if (this.cart.length >= maxCart) {
      SoundManager.playSFX('error');
      ModalManager.alert(`쇼핑카트가 가득 찼습니다! (최대 ${maxCart}칸)\n계산대 앞으로 가서 먼저 결제해 주세요.`);
      return;
    }

    const nextWeight = GameState.getCurrentFridgeWeight() + this.getCartTotalWeightG() + (s.weightG || 0);
    const maxFridge = GameState.getMaxFridgeCapacity();
    if (s.weightG > 0 && nextWeight > maxFridge) {
      SoundManager.playSFX('error');
      ModalManager.alert(`❄️ 트럭 냉장고 용량(${maxFridge}g)이 가득 차서 더 담을 수 없습니다!`);
      return;
    }

    // ★ 예산 확인: 카트 합계가 가진 돈을 넘으면 담지 않고 알려줌
    const cartTotal = this.cart.reduce((a, it) => a + it.price, 0);
    if (cartTotal + s.price > GameState.money) {
      SoundManager.playSFX('error');
      this.showMartToast(`💸 돈이 모자라요! (남은 돈 ${Math.max(0, GameState.money - cartTotal).toLocaleString()}원)`, 'warn');
      return;
    }

    SoundManager.playSFX('click');
    s.stock--;
    this.cart.push({ ...s });
    this.showMartToast(`+1 ${s.name} · 남은 돈 ${(GameState.money - cartTotal - s.price).toLocaleString()}원`);

    const badge = document.getElementById('cartCountBadge');
    if (badge) badge.textContent = this.cart.length;

    this.updateQuickGrabButton();
    this.renderTopBarcodeScanner();
    if (this.lowerTab === 'cart') this.renderLowerPanel();
    this.renderFridgeFooter();
  },

  removeFromCart(idx) {
    if (this.autoScan.isRunning) return;
    SoundManager.playSFX('click');
    const removed = this.cart.splice(idx, 1)[0];
    if (removed) {
      const sh = this.shelves.find((s) => s.id === removed.id);
      if (sh) sh.stock++;
    }
    const badge = document.getElementById('cartCountBadge');
    if (badge) badge.textContent = this.cart.length;

    this.updateQuickGrabButton();
    this.renderTopBarcodeScanner();
    this.renderLowerPanel();
    this.renderFridgeFooter();
  },

  resellMaterial(key, grade, sellUnitAmt, refundPrice, label) {
    if (grade === 'single') {
      if ((GameState.rawMaterials[key] || 0) < sellUnitAmt) return;
      GameState.rawMaterials[key] -= sellUnitAmt;
    } else {
      if ((GameState.rawMaterials[key][grade] || 0) < sellUnitAmt) return;
      GameState.rawMaterials[key][grade] -= sellUnitAmt;
    }

    SoundManager.playSFX('coin');
    GameState.money += refundPrice;
    GameState.dailyExpenses.resellIncome = (GameState.dailyExpenses.resellIncome || 0) + refundPrice;
    UIHeader.update();
    this.renderTopBarcodeScanner();
    this.renderLowerPanel();
    this.renderFridgeFooter();
  },

  renderLowerPanel() {
    const body = document.getElementById('martSideBody');
    if (!body) return;

    const prevScrollEl = body.querySelector('.resell-list-scroll');
    const savedScrollTop = prevScrollEl ? prevScrollEl.scrollTop : 0;

    if (this.lowerTab === 'cart') {
      const listHTML = this.cart.length === 0
        ? `<div style="color:var(--tx-sub); font-size:calc(12px * var(--fs, 1)); text-align:center; padding:20px 6px; line-height:1.6;">
             쇼핑카트가 비어 있습니다.<br/>
             진열대에서 물건을 담고 <strong style="color:var(--tx-good);">계산대 앞</strong>에서 결제한 뒤,<br/>
             <strong style="color:var(--tx-cool);">매장 맨 아래쪽 출구</strong>로 걸어 내려가면 나갑니다!
           </div>`
        : this.cart.map((it, idx) => `
            <div class="mart-cart-row ${idx === 0 ? 'next-scan' : ''}">
              <span>
                ${idx === 0 ? '<strong style="color:var(--tx-good);">[1순위]</strong> ' : ''}
                ${it.icon} ${it.name} <small style="color:var(--tx-cool);">[${it.gLabel}]</small>
              </span>
              <div>
                <strong style="color:var(--tx-gold); margin-right:6px;">${it.price.toLocaleString()}원</strong>
                <button class="cart-del-btn" onclick="MartScene.removeFromCart(${idx})">✕</button>
              </div>
            </div>
          `).join('');

      body.innerHTML = `<div class="mart-cart-list">${listHTML}</div>`;
    } else {
      const rm = GameState.rawMaterials;
      const mkt = GameState.marketMultiplier;

      const items = [
        { key: 'flour',        name: '🌾 밀가루(하급)',       grade: 'low',    unit: 50, unitStr: '50g',   base: 2100 },
        { key: 'flour',        name: '🌾 밀가루(중급)',       grade: 'mid',    unit: 50, unitStr: '50g',   base: 3400 },
        { key: 'flour',        name: '🌾 밀가루(★상급)',      grade: 'high',   unit: 50, unitStr: '50g',   base: 5100 },
        { key: 'redbean',      name: '🫘 통팥(하급)',         grade: 'low',    unit: 50, unitStr: '50g',   base: 2400 },
        { key: 'redbean',      name: '🫘 통팥(★상급)',        grade: 'high',   unit: 50, unitStr: '50g',   base: 4700 },
        { key: 'cream',        name: '🍮 슈크림(하급)',       grade: 'low',    unit: 50, unitStr: '50g',   base: 2600 },
        { key: 'cream',        name: '🍮 슈크림(★상급)',      grade: 'high',   unit: 50, unitStr: '50g',   base: 5000 },
        { key: 'pizza',        name: '🍕 피자앙금(특선)',     grade: 'mid',    unit: 50, unitStr: '50g',   base: 3800 },
        { key: 'octopus',      name: '🐙 손질문어(타코용)',   grade: 'mid',    unit: 50, unitStr: '50g',   base: 3800 },
        { key: 'shrimp',       name: '🦐 손질새우(타코용)',   grade: 'mid',    unit: 50, unitStr: '50g',   base: 4000 },
        { key: 'odengPack',    name: '🍢 어묵(하급)',         grade: 'low',    unit: 1,  unitStr: '1봉지', base: 1900 },
        { key: 'odengPack',    name: '🍢 어묵(★상급)',        grade: 'high',   unit: 1,  unitStr: '1봉지', base: 4200 },
        { key: 'hotteokSugar', name: '🥞 호떡꿀설탕(하급)',   grade: 'low',    unit: 50, unitStr: '50g',   base: 2500 },
        { key: 'hotteokSugar', name: '🥞 호떡꿀설탕(★상급)',  grade: 'high',   unit: 50, unitStr: '50g',   base: 4500 },
        { key: 'melonSyrup',   name: '🍈 메론시럽(빙수용)',   grade: 'mid',    unit: 50, unitStr: '50g',   base: 2400 },
        { key: 'strawSyrup',   name: '🍓 딸기시럽(빙수용)',   grade: 'mid',    unit: 50, unitStr: '50g',   base: 2600 },
        { key: 'chocoSyrup',   name: '🍫 초코시럽(빙수용)',   grade: 'mid',    unit: 50, unitStr: '50g',   base: 2800 },
        { key: 'milkMix',      name: '🍦 우유원액(소프트)',   grade: 'mid',    unit: 50, unitStr: '50g',   base: 2400 },
        { key: 'firewood',     name: '🪵 참나무 장작',        grade: 'single', unit: 1,  unitStr: '1개',   base: 1000 },
        { key: 'ice',          name: '🧊 대형 각얼음',        grade: 'single', unit: 1,  unitStr: '1개',   base: 1400 }
      ];

      const rowsHTML = items.map((it) => {
        const curAmt = it.grade === 'single' ? (rm[it.key] || 0) : ((rm[it.key] && rm[it.key][it.grade]) || 0);
        const canSell = curAmt >= it.unit;
        const mult = mkt[it.key] || 1.0;
        const refund = Math.max(100, Math.round((it.base * mult * 0.25) / 50) * 50);
        const unitSuffix = it.unitStr.includes('g') ? 'g' : (it.unitStr.includes('봉지') ? '봉지' : '개');

        return `
          <div class="resell-item-row ${canSell ? '' : 'empty'}">
            <div>
              <div style="font-size:calc(12px * var(--fs, 1)); color:var(--tx-main);">${it.name}</div>
              <div style="font-size:calc(10px * var(--fs, 1)); color:var(--tx-good);">냉장고 보유: ${curAmt}${unitSuffix}</div>
            </div>
            <button class="pixel-btn ${canSell ? 'primary' : ''}"
              style="font-size:calc(11px * var(--fs, 1)); padding:5px 8px;"
              ${canSell ? '' : 'disabled'}
              onclick="MartScene.resellMaterial('${it.key}','${it.grade}',${it.unit},${refund},'${it.name} ${it.unitStr}')">
              ${it.unitStr} 팔기 (+${refund}원)
            </button>
          </div>
        `;
      }).join('');

      body.innerHTML = `
        <div style="font-size:calc(11px * var(--fs, 1)); color:var(--tx-gold); margin-bottom:4px;">
          ♻️ 계절이 지난 재료도 언제든 당일 시세 <strong>25% 가격</strong>으로 되팔 수 있습니다.
        </div>
        <div class="resell-list-scroll">${rowsHTML}</div>
      `;

      const newScrollEl = body.querySelector('.resell-list-scroll');
      if (newScrollEl) newScrollEl.scrollTop = savedScrollTop;
    }
  },

  leaveMart() {
    if (this.isExitingPromptOpen) return;

    if (this.autoScan.isRunning) {
      this.player.y = 238;
      ModalManager.alert('현재 바코드 자동 결제가 진행 중입니다! 잠시만 기다려 주세요.');
      return;
    }

    const doExit = () => {
      this.isExitingPromptOpen = false;
      this.keys = {};
      this.joyVec = { dx: 0, dy: 0, active: false };
      if (this.animId) cancelAnimationFrame(this.animId);
      window.onkeydown = null;
      window.onkeyup = null;
      SoundManager.playSFX('click');
      SaveManager.saveGame();
      SceneManager.changeScene('prep');
    };

    if (this.cart.length > 0) {
      this.isExitingPromptOpen = true;
      this.joyVec = { dx: 0, dy: 0, active: false };
      this.keys = {};
      const knob = document.getElementById('joystickKnob');
      if (knob) knob.style.transform = 'translate(0px, 0px)';

      ModalManager.confirm(
        '아직 계산대에서 결제하지 않은 물건이 카트에 남아있습니다!\n카트 물건을 내려놓고 마트를 나가시겠습니까?',
        () => {
          this.cart = [];
          doExit();
        },
        () => {
          this.player.y = 236;
          this.isExitingPromptOpen = false;
        }
      );
    } else {
      doExit();
    }
  }
};