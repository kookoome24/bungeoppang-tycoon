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

  cart: [],
  nearbyShelf: null,
  atCheckout: false,

  autoScan: {
    isRunning: false,
    progress: 0,
    beepTriggered: false
  },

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
        offSeasonText: item.seasonLock === 'cold' ? '가을부터' : '봄부터'
      };
    });

    const npcQuotes = [
      isWarm ? '더울 땐 빙수지~' : '추울 땐 어묵이지~',
      '오늘 특가 있나?',
      '도시에선 상급이 잘 팔린대',
      '붕어빵 먹고 싶다…'
    ];

    this.shoppers = [
      { id: 0, name: '단골 아주머니', x: 114, y: 28,  vx: 0.25, vy: 0,     spd: 0.25, timer: 90,  hair: '#3d2b1f', coat: '#e07a5f', basket: '#ffbe0b', msg: npcQuotes[0], msgTimer: 60 },
      { id: 1, name: '제과제빵 학생', x: 242, y: 115, vx: 0,    vy: 0.24,  spd: 0.24, timer: 110, hair: '#1d3557', coat: '#457b9d', basket: '#80ed99', msg: npcQuotes[1], msgTimer: 1050 },
      { id: 2, name: '동네 할아버지', x: 364, y: 85,  vx: 0,    vy: -0.22, spd: 0.22, timer: 80,  hair: '#adb5bd', coat: '#6c584c', basket: '#ff9f1c', msg: npcQuotes[2], msgTimer: 700 },
      { id: 3, name: '이웃집 사장님', x: 242, y: 186, vx: -0.25,vy: 0,     spd: 0.25, timer: 100, hair: '#5c3a21', coat: '#2a9d8f', basket: '#ff4d6d', msg: npcQuotes[3], msgTimer: 350 }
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
    this.autoScan = { isRunning: false, progress: 0, beepTriggered: false };

    const firstDay = GameState.date.dayCount <= 1;
    stage.innerHTML = `
      <div class="mk-layout" id="martLayout">
        <!-- 그림은 480×270칸, 글자가 또렷하도록 4배로 그림 -->
        <canvas id="martCanvas" width="1920" height="1080"></canvas>

        <!-- 왼손: 이동 조이스틱 -->
        <div class="joystick-zone" id="joystickZone">
          <div class="joystick-base" id="joystickBase">
            <div class="joystick-knob" id="joystickKnob"></div>
          </div>
          ${firstDay ? '<div class="joystick-label">끌어서 걷기</div>' : ''}
        </div>

        <!-- 오른손: 장바구니 · 메뉴판 · 나가기 / 앞에 있는 물건 / 담기 -->
        <div class="mk-side">
          <button class="mk-btn mk-cart" id="btnCart" onclick="MartScene.openBag('cart')">🛒 <span id="cartCount"></span><small id="cartTotal"></small><i class="mk-new">NEW</i></button>
          <button class="mk-btn" onclick="InfoBoard.open('menu')">📖 메뉴판</button>
          <button class="mk-btn good" onclick="MartScene.leaveMart()">🚪 다 샀어요</button>
          <div class="mk-pick" id="martPick"></div>
          <button class="mk-act" id="btnQuickGrab" onclick="MartScene.handleActionKey()">담기</button>
        </div>
        <div class="mart-toast" id="martToast"></div>
      </div>
    `;
    this.bindControls();
    this.refreshBag();
    this.updateQuickGrabButton();
    this.startMartLoop();
  },

  won(n) { return `${n.toLocaleString()}원`; },
  // 이름 + 등급 (등급 없는 재료는 이름만)
  itemName(it) {
    const g = Pantry.packGrade(it.key, it.grade);
    return Pantry.ITEMS[it.key].name + (Pantry.GRADE_NAME[g] ? ` ${Pantry.GRADE_NAME[g]}` : '');
  },
  unitText(it) { return `${it.unitAmt}${Pantry.ITEMS[it.key].unit}`; },
  cartSum() { return this.cart.reduce((sum, it) => sum + it.price, 0); },
  getCartTotalWeightG() {
    return this.cart.reduce((sum, it) => sum + (it.weightG || 0), 0);
  },

  showMartToast(text, kind = '') {
    const t = document.getElementById('martToast');
    if (!t) return;
    t.textContent = text;
    t.classList.toggle('warn', kind === 'warn');
    t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  },
  warn(text) { SoundManager.playSFX('error'); this.showMartToast(text, 'warn'); },

  // ===== 장바구니 · 되팔기 창 (조리실 메뉴판과 같은 모양, 스크롤 없음) =====
  bagTab: 'cart',
  cartNew: false,
  sellPick: null,

  openBag(tab, silent) {
    this.bagTab = tab;
    if (tab === 'cart') this.cartNew = false;   // 장바구니를 열어 보면 NEW 표시를 뗌
    if (!silent) SoundManager.playSFX('click');
    document.getElementById('martToast').classList.remove('show');
    if (!document.getElementById('martBag')) {
      const el = document.createElement('div');
      el.id = 'martBag';
      el.onclick = (e) => { if (e.target === el) this.closeBag(); };
      document.getElementById('martLayout').appendChild(el);
    }
    this.refreshBag();
  },
  closeBag() {
    const el = document.getElementById('martBag');
    if (!el || this.autoScan.isRunning) return;
    SoundManager.playSFX('click');
    el.remove();
  },

  // 장바구니 버튼 숫자 + 열려 있으면 창 내용
  refreshBag() {
    const cnt = document.getElementById('cartCount'), tot = document.getElementById('cartTotal');
    if (cnt) cnt.textContent = `${this.cart.length}/${GameState.getMaxCapacity('cart')}`;
    if (tot) tot.textContent = this.won(this.cartSum());
    const btn = document.getElementById('btnCart');
    if (!this.cart.length) this.cartNew = false;
    if (btn) { btn.classList.toggle('has', this.cart.length > 0); btn.classList.toggle('new', this.cartNew); }
    const el = document.getElementById('martBag');
    if (!el) return;
    const scanning = this.autoScan.isRunning && this.cart.length > 0;
    const tab = (id, text) => `<button class="ib-tab ${this.bagTab === id ? 'on' : ''}" onclick="MartScene.openBag('${id}')">${text}</button>`;
    el.innerHTML = `
      <div class="ib-book mk-book">
        <div class="ib-tabs">${scanning ? '<button class="ib-tab on">계산 중</button>'
          : tab('cart', `장바구니 ${this.cart.length}/${GameState.getMaxCapacity('cart')}`) + tab('sell', '되팔기')}</div>
        ${scanning ? '' : '<button class="ib-close" onclick="MartScene.closeBag()">닫기</button>'}
        ${scanning ? this.scanHTML() : this.bagTab === 'cart' ? this.cartHTML() : this.sellHTML()}
      </div>`;
  },

  // 같은 물건은 한 칸에 모아서 ×개수로
  cartHTML() {
    const groups = [];
    this.cart.forEach((it) => {
      const g = groups.find((v) => v.it.id === it.id);
      if (g) g.n++; else groups.push({ it, n: 1 });
    });
    const curW = GameState.getCurrentFridgeWeight(), cartW = this.getCartTotalWeightG(), maxW = GameState.getMaxFridgeCapacity();
    const cells = groups.map(({ it, n }) => `
      <button class="mk-cell mk-${Pantry.packGrade(it.key, it.grade)}" onclick="MartScene.removeFromCart(${it.id})">
        <img src="${Pantry.packURL(it.key, Pantry.packGrade(it.key, it.grade))}" alt="" draggable="false"/>
        <span>${this.itemName(it)}<b>×${n}</b><small>${this.won(it.price * n)}</small></span>
      </button>`).join('');
    return `
      ${groups.length ? `<div class="mk-cells">${cells}</div>` : '<div class="mk-empty">장바구니가 비었어요</div>'}
      <div class="mk-strip">
        <div class="mk-fridge">냉장고 ${curW}${cartW ? `<b>+${cartW}</b>` : ''} / ${maxW}g
          <i class="mk-gauge"><i style="width:${Math.min(100, (curW / maxW) * 100)}%"></i><i class="add" style="width:${Math.min(100 - Math.min(100, (curW / maxW) * 100), (cartW / maxW) * 100)}%"></i></i></div>
        <div class="mk-hint">${groups.length && !this.atCheckout ? "물건을 누르면 하나씩 빼요" : ""}</div>
        <div class="mk-sum">모두 ${this.won(this.cartSum())}</div>
        ${this.atCheckout && groups.length ? '<button class="mk-do" onclick="MartScene.startAutoBarcodeCheckout()">계산하기</button>' : ''}
      </div>`;
  },

  scanHTML() {
    const it = this.cart[0];
    return `
      <div class="mk-belt" id="scannerBeltTrack">
        <div class="mk-laser" id="scannerLaserBeam"></div>
        <div class="mk-item" id="autoBarcodeCard">
          <img src="${Pantry.packURL(it.key, Pantry.packGrade(it.key, it.grade))}" alt="" draggable="false"/>
          <span>${this.itemName(it)}<b>${this.won(it.price)}</b></span>
        </div>
      </div>
      <div class="mk-strip"><div>남은 물건 ${this.cart.length}개</div><div class="mk-sum">${this.won(this.cartSum())}</div></div>`;
  },

  startAutoBarcodeCheckout() {
    if (this.autoScan.isRunning || this.cart.length === 0) return;
    if (!this.atCheckout) { this.warn('계산대 앞으로 가 주세요'); return; }
    if (GameState.money < this.cart[0].price) { this.warn('돈이 모자라요. 물건을 빼거나 되팔아 보세요'); return; }

    SoundManager.playSFX('click');
    this.autoScan.isRunning = true;
    this.autoScan.progress = 4;
    this.autoScan.beepTriggered = false;
    this.openBag('cart', true);
    this.updateQuickGrabButton();
  },

  // 계산이 끝나거나 멈췄을 때
  endScan(message, kind) {
    this.autoScan.isRunning = false;
    const el = document.getElementById('martBag');
    if (el) el.remove();
    this.refreshBag();
    this.updateQuickGrabButton();
    this.showMartToast(message, kind);
  },

  updateAutoBarcodeAnimation(dt = 1) {
    if (!this.autoScan.isRunning) return;
    const track = document.getElementById('scannerBeltTrack');
    const card = document.getElementById('autoBarcodeCard');
    const laser = document.getElementById('scannerLaserBeam');
    if (this.cart.length === 0 || !track || !card) { this.endScan('계산이 멈췄어요', 'warn'); return; }

    this.autoScan.progress += 3.4 * dt;
    const maxLeft = Math.max(60, track.clientWidth - card.offsetWidth - 8);
    card.style.left = `${Math.min(maxLeft, (this.autoScan.progress / 100) * maxLeft)}px`;

    if (this.autoScan.progress >= 48 && !this.autoScan.beepTriggered) {
      this.autoScan.beepTriggered = true;
      const item = this.cart[0];
      if (GameState.money < item.price) {
        SoundManager.playSFX('error');
        this.endScan('돈이 모자라서 계산을 멈췄어요', 'warn');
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
      if (this.cart.length > 0) {
        this.autoScan.progress = 0;
        this.autoScan.beepTriggered = false;
        this.refreshBag();
      } else {
        SoundManager.playSFX('coin');
        this.endScan('계산 끝! 아래 출구로 나가요');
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
    const zone = document.getElementById('joystickZone');   // 동그라미 둘레까지 넉넉하게 눌림
    if (!base || !knob) return;
    let finger = null;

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

    const resetStick = (e) => {
      if (e && e.pointerId !== finger) return;
      finger = null;
      this.joyVec.active = false;
      this.joyVec.dx = 0;
      this.joyVec.dy = 0;
      knob.style.transform = `translate(0px, 0px)`;
    };

    zone.onpointerdown = (e) => {
      e.preventDefault();
      if (finger !== null) return;
      finger = e.pointerId;
      try { zone.setPointerCapture(e.pointerId); } catch (_) {}
      this.joyVec.active = true;
      updateStick(e.clientX, e.clientY);
    };

    zone.onpointermove = (e) => {
      if (!this.joyVec.active || e.pointerId !== finger) return;
      updateStick(e.clientX, e.clientY);
    };

    zone.onpointerup = resetStick;
    zone.onpointercancel = resetStick;
    zone.onlostpointercapture = resetStick;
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

      this.updateAutoBarcodeAnimation(dt);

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
        npc.msgTimer = (npc.msgTimer + 1) % 1400;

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
        this.refreshBag();
      }

      this.drawMartCanvas(ctx, cvs);
      this.animId = requestAnimationFrame(loop);
    };
    loop();
  },

  // 지금 살 수 없는 까닭 (살 수 있으면 '')
  shelfBlock(sh) {
    if (!GameState.isRecipeUnlocked(sh.key)) return '🔒 차고';
    return sh.isOffSeason ? sh.offSeasonText : '';
  },

  // 담기 버튼 + 앞에 있는 물건 카드
  updateQuickGrabButton() {
    const btn = document.getElementById('btnQuickGrab'), pick = document.getElementById('martPick');
    if (!btn || !pick) return;
    const sh = this.nearbyShelf, why = sh ? this.shelfBlock(sh) : '';
    const set = (text, kind, on) => { btn.textContent = text; btn.className = `mk-act ${kind}`; btn.disabled = !on; };

    if (this.atCheckout && this.cart.length > 0) set(this.autoScan.isRunning ? '계산 중' : '계산하기', 'pay', !this.autoScan.isRunning);
    else if (sh && why) set(why, '', false);
    else if (sh && sh.stock <= 0) set('품절', '', false);
    else set('담기', sh ? 'on' : '', !!sh);

    pick.classList.toggle('hide', !sh);
    if (!sh) return;
    const g = Pantry.packGrade(sh.key, sh.grade), have = Pantry.amount(sh.key, sh.grade), unit = Pantry.ITEMS[sh.key].unit;
    pick.className = `mk-pick mk-${g} ${why ? 'no' : ''}`;
    pick.innerHTML = `
      <img src="${Pantry.packURL(sh.key, g)}" alt="" draggable="false"/>
      <div>${this.itemName(sh)}</div>
      ${why ? '' : `<b class="${sh.isSale ? 'sale' : ''}">${sh.isSale ? '특가 ' : ''}${this.won(sh.price)}</b>
      <small>${this.unitText(sh)} · 보유 ${have}${unit}</small>`}`;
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
    A.R(g, 238, 254, 4, 16, '#2a2450'); A.R(g, 196, 257, 2, 10, '#ffffff'); A.R(g, 284, 257, 2, 10, '#ffffff');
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
    by = Math.max(17, by); // 맨 윗줄에서도 잘리지 않게
    g.font = '12px DungGeunMo';
    const w = Math.ceil(g.measureText(text).width) + 10, x = Math.round(Math.max(2, Math.min(478 - w, cx - w / 2)));
    Art.R(g, x - 1, by - 15, w + 2, 16, this.INK); Art.R(g, x, by - 14, w, 14, '#fff8e8');
    Art.R(g, Math.round(cx) - 1, by + 1, 3, 1, this.INK); Art.P(g, Math.round(cx), by + 2, this.INK);
    g.fillStyle = '#3a2a50'; PXI.fillText(g, text, x + 5, by - 3);
  },

  drawMartCanvas(ctx, cvs) {
    const A = Art, O = this.INK, t = (this._tick = (this._tick || 0) + 1);
    if (!this._floorC) this._floorC = this.buildMartFloor();
    ctx.setTransform(cvs.width / 480, 0, 0, cvs.height / 270, 0, 0); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this._floorC, 0, 0);

    // 코너 표지판 (천장에 매달린 보드)
    const signs = [
      { x: 18,  text: '밀가루·팥',   col: '#ffd27a' },
      { x: 134, text: '슈크림·타코', col: '#ff9ab0' },
      { x: 266, text: '가을·겨울',   col: '#9fe8ff' },
      { x: 382, text: '봄·여름',     col: '#80ed99' }
    ];
    ctx.font = '12px DungGeunMo';
    signs.forEach((sg) => {
      A.R(ctx, sg.x + 14, 14, 1, 5, '#5a4a86'); A.R(ctx, sg.x + 65, 14, 1, 5, '#5a4a86');
      A.R(ctx, sg.x + 3, 17, 74, 15, O); A.R(ctx, sg.x + 4, 18, 72, 13, '#2a1f45'); A.R(ctx, sg.x + 4, 18, 72, 1, sg.col);
      ctx.fillStyle = sg.col; ctx.fillText(sg.text, sg.x + 40 - ctx.measureText(sg.text).width / 2, 29);
    });

    // 진열대: 등급별 그릇 + 값 + 남은 개수(초록 칸)
    const SHELF = { low: '#ecd9b8', mid: '#cfe4f4', high: '#ffe08a', only: '#fff3d8', single: '#fff3d8' };
    this.shelves.forEach((sh) => {
      const isNear = this.nearbyShelf && this.nearbyShelf.id === sh.id;
      const why = this.shelfBlock(sh), g = Pantry.packGrade(sh.key, sh.grade), { x, y, w, h } = sh;
      const dim = why || sh.stock <= 0;
      A.alpha(ctx, 0.25, () => A.R(ctx, x + 2, y + h, w, 3, O));
      A.R(ctx, x - 1, y - 1, w + 2, h + 2, isNear ? (Math.floor(t / 14) % 2 ? '#ffb43c' : '#e8782e') : O);
      if (isNear) { A.R(ctx, x - 2, y - 2, w + 4, 1, '#e8782e'); A.R(ctx, x - 2, y + h + 1, w + 4, 1, '#e8782e'); A.R(ctx, x - 2, y - 2, 1, h + 4, '#e8782e'); A.R(ctx, x + w + 1, y - 2, 1, h + 4, '#e8782e'); }
      A.R(ctx, x, y, w, h, why ? '#4a4466' : SHELF[g]); A.R(ctx, x, y + h - 3, w, 3, why ? '#36304e' : '#a8784a');
      A.alpha(ctx, dim ? 0.4 : 1, () => ctx.drawImage(Pantry.pack(sh.key, g), x + 1, y - 3));
      ctx.font = '12px DungGeunMo';
      if (why) { ctx.fillStyle = '#d8d0ee'; PXI.fillText(ctx, why, x + 28, y + 14); return; }
      if (sh.stock <= 0) { ctx.fillStyle = '#a04030'; ctx.fillText('품절', x + 28, y + 13); return; }
      ctx.fillStyle = sh.isSale ? '#c8302a' : '#3b2416'; ctx.fillText(this.won(sh.price), x + 28, y + 12);
      for (let i = 0; i < sh.stock; i++) A.R(ctx, x + 28 + i * 7, y + 15, 5, 2, '#3f9a56');
      if (sh.isSale) { // 특가 스티커 (반짝)
        A.R(ctx, x + w - 25, y - 11, 28, 13, O); A.R(ctx, x + w - 24, y - 10, 26, 11, Math.floor(t / 20) % 2 ? '#ff4a5a' : '#e0304a');
        ctx.fillStyle = '#ffffff'; ctx.fillText('특가', x + w - 23, y - 1);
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
    ctx.font = '12px DungGeunMo';
    ctx.fillStyle = '#fff3cf'; ctx.fillText('계산대', pb.x + 70, pb.y + 31);
    if (this.atCheckout) this.drawBubble(ctx, pb.x + 20, pb.y - 22, this.cart.length ? '계산해 드릴게요!' : '어서 오세요~');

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

    // 출구 안내
    this.drawExitSign(ctx, t);
  },

  // 출구 글씨: 문 위로 올려서 크게 + 진한 테두리 + 그림자, 양옆 화살표는 아래로 까딱까딱
  drawExitSign(ctx, t) {
    const A = Art, bob = Math.floor(t / 24) % 2, y = 259;
    [206, 263].forEach((x) => {
      const tri = (dx, dy, grow, col) => { for (let i = 0; i < 6 + grow; i++) A.R(ctx, x + dx + i - grow, y - 9 + bob + dy + i - grow, 12 - i * 2 + grow * 2, 1, col); };
      tri(1, 2, 1, 'rgba(20,10,36,.45)'); tri(0, 0, 1, this.INK); tri(0, 0, 0, '#ffd35a');
    });
    ctx.save();
    ctx.font = '16px DungGeunMo'; ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(20,10,36,.45)'; ctx.fillText('출구', 226, y + 3);
    ctx.lineWidth = 4; ctx.strokeStyle = this.INK; ctx.strokeText('출구', 224, y);
    ctx.fillStyle = '#ffffff'; ctx.fillText('출구', 224, y);
    ctx.restore();
  },

  putNearbyIntoCart() {
    if (this.autoScan.isRunning || !this.nearbyShelf) return;
    const s = this.nearbyShelf;

    const why = this.shelfBlock(s);
    if (why) { this.warn(s.isOffSeason ? `${why} 팔아요` : '심야 차고에서 먼저 열어야 해요'); return; }
    if (s.stock <= 0) { this.warn('다 팔렸어요'); return; }
    if (this.cart.length >= GameState.getMaxCapacity('cart')) { this.warn('장바구니가 가득 찼어요. 계산하러 가요'); return; }

    const nextWeight = GameState.getCurrentFridgeWeight() + this.getCartTotalWeightG() + (s.weightG || 0);
    const maxFridge = GameState.getMaxFridgeCapacity();
    if (s.weightG > 0 && nextWeight > maxFridge) {
      this.warn('냉장고에 자리가 없어요');
      return;
    }

    // ★ 예산 확인: 카트 합계가 가진 돈을 넘으면 담지 않고 알려줌
    const cartTotal = this.cartSum();
    if (cartTotal + s.price > GameState.money) {
      this.warn('돈이 모자라요');
      return;
    }

    SoundManager.playSFX('click');
    s.stock--;
    this.cart.push({ ...s });
    this.cartNew = true;
    const btn = document.getElementById('btnCart');
    if (btn) { btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump'); }   // 담을 때마다 통통 튀기
    this.showMartToast(`${this.itemName(s)} 담았어요 · 남은 돈 ${this.won(GameState.money - cartTotal - s.price)}`);
    this.updateQuickGrabButton();
    this.refreshBag();
  },

  removeFromCart(id) {
    if (this.autoScan.isRunning) return;
    const idx = this.cart.findIndex((it) => it.id === id);
    if (idx < 0) return;
    SoundManager.playSFX('click');
    this.cart.splice(idx, 1);
    const sh = this.shelves.find((s) => s.id === id);
    if (sh) sh.stock++;
    this.updateQuickGrabButton();
    this.refreshBag();
  },

  resellMaterial(key, grade, sellUnitAmt, refundPrice) {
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
    this.updateQuickGrabButton();
    this.refreshBag();
  },

  // 되팔기: 산 값의 약 1/4 (단위: 50g · 1봉 · 1개)
  SELL_BASE: {
    flour: { low: 2100, mid: 3400, high: 5100 }, redbean: { low: 2400, high: 4700 }, cream: { low: 2600, high: 5000 },
    pizza: { mid: 3800 }, octopus: { mid: 3800 }, shrimp: { mid: 4000 },
    odengPack: { low: 1900, high: 4200 }, hotteokSugar: { low: 2500, high: 4500 },
    melonSyrup: { mid: 2400 }, strawSyrup: { mid: 2600 }, chocoSyrup: { mid: 2800 }, milkMix: { mid: 2400 },
    firewood: { single: 1000 }, ice: { single: 1400 }
  },
  sellList() {
    const list = [];
    Object.keys(this.SELL_BASE).forEach((key) => Object.keys(this.SELL_BASE[key]).forEach((grade) => {
      const have = Pantry.amount(key, grade);
      if (have <= 0) return;
      const unit = Pantry.ITEMS[key].unit === 'g' ? 50 : 1;
      const pay = Math.max(100, Math.round((this.SELL_BASE[key][grade] * (GameState.marketMultiplier[key] || 1) * 0.25) / 50) * 50);
      list.push({ key, grade, have, unit, pay, id: `${key}|${grade}`, u: Pantry.ITEMS[key].unit });
    }));
    return list;
  },
  pickSell(id) { SoundManager.playSFX('click'); this.sellPick = id; this.refreshBag(); },

  sellHTML() {
    const list = this.sellList();
    if (!list.length) return '<div class="mk-empty">되팔 재료가 없어요</div>';
    const cur = list.find((v) => v.id === this.sellPick) || list[0], ok = cur.have >= cur.unit;
    const cells = list.map((v) => `
      <button class="mk-cell mk-${Pantry.packGrade(v.key, v.grade)} ${v === cur ? 'sel' : ''}" onclick="MartScene.pickSell('${v.id}')">
        <img src="${Pantry.packURL(v.key, Pantry.packGrade(v.key, v.grade))}" alt="" draggable="false"/>
        <span>${this.itemName(v)}<b>${v.have}${v.u}</b></span>
      </button>`).join('');
    return `
      <div class="mk-cells ${list.length > 15 ? 'many' : ''}">${cells}</div>
      <div class="mk-strip">
        <div>${this.itemName(cur)} ${cur.have}${cur.u}</div>
        <div class="mk-hint">${ok ? '산 값의 4분의 1쯤 돌려받아요' : `${cur.unit}${cur.u}부터 팔 수 있어요`}</div>
        <button class="mk-do" ${ok ? '' : 'disabled'} onclick="MartScene.resellMaterial('${cur.key}', '${cur.grade}', ${cur.unit}, ${cur.pay})">${cur.unit}${cur.u} 팔기 +${this.won(cur.pay)}</button>
      </div>`;
  },

  leaveMart() {
    if (this.isExitingPromptOpen) return;

    if (this.autoScan.isRunning) {
      this.player.y = 238;
      this.showMartToast('계산이 끝나면 나갈 수 있어요', 'warn');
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
        '아직 계산하지 않은 물건이 있어요.\n두고 나갈까요?',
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