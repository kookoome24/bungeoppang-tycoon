/* =========================================================
   [2단계 검수 완료본] js/intro.js
   - 새 장사 시작(startNewGame) 시 GameState.resetForNewGame() 호출로 신메뉴 재료 누락 완벽 해결
   - 아침 달력 브리핑(renderDayCard) 시세표에 사계절 메뉴 및 현재 계절 특선 재료 표시
   ========================================================= */
const IntroScene = {
  animId: null,
  street: null,     // 아트 키트 거리 장면 (타이틀·메뉴·아침 브리핑이 함께 사용)
  tick: 0,
  weatherFx: null,  // 비·눈 입자 (아침 브리핑)

  TITLE_CUSTOMERS: [
    { x: 214, legs: '#2b2f5a', top: '#2f4c8a', skin: '#f3c9a0', hair: '#1e1626', bag: '#d24a4a', phase: 0 },
    { x: 228, legs: '#3a2a3a', top: '#d9b48a', skin: '#f6d2b0', hair: '#6a3a2a', longHair: true, holding: true, phase: 1 },
    { x: 180, legs: '#3a3a6a', top: '#ff9a4d', skin: '#f3c9a0', hair: '#2b1d2e', hat: '#ffd23a', kid: true, phase: 0.5 }
  ],

  // 계절마다 가로수 잎 색 (가을 단풍 · 겨울 눈꽃 · 봄 벚꽃 · 여름 초록)
  seasonalPalette(base) {
    const key = CalendarManager.getCurrentSeason().key;
    const leaves = {
      autumn: ['#e8823a', '#ffb35a'], winter: ['#eef2fa', '#ffffff'],
      spring: ['#f29ab0', '#ffc6c6'], summer: ['#5ab06a', '#9ad88a']
    }[key] || [base.treeHi, base.treeHi2];
    return Object.assign({}, base, { treeHi: leaves[0], treeHi2: leaves[1] });
  },

  // 거리 장면 준비
  // mode 'title': 노을 + 손님 + (세이브가 있으면) 저장된 트럭 / 'morning': 새벽 + 계절 가로수 + 날씨 + 현재 트럭
  prepareStreet(mode = 'title') {
    if (!this.street) this.street = Art.createStreet({ seed: 20261201, truck: { x: 196 }, customers: [] });
    const t = this.street.truck;
    if (mode === 'title') {
      const saved = SaveManager.getSaveSummary();
      const truck = (saved && saved.truck) || GameState.truck;
      t.body = truck.bodyColor || '#f4ebd0';
      t.stripe = truck.stripeColor || '#0B4094';
      t.tier = truck.tier || 1;
      t.sign = SignboardManager.offCanvas;
      if (saved && saved.signW && Array.isArray(saved.signPixels) && saved.signPixels.length === saved.signW * saved.signH) {
        const c = document.createElement('canvas'); c.width = saved.signW; c.height = saved.signH;
        const g = c.getContext('2d');
        saved.signPixels.forEach((col, i) => { g.fillStyle = col || '#181424'; g.fillRect(i % saved.signW, Math.floor(i / saved.signW), 1, 1); });
        t.sign = c;
      }
      this.street.customers = this.TITLE_CUSTOMERS;
      this.weatherFx = null;
      this.street.setPalette(Art.PALETTES.dusk);
    } else {
      t.body = GameState.truck.bodyColor || '#f4ebd0';
      t.stripe = GameState.truck.stripeColor || '#0B4094';
      t.tier = GameState.truck.tier || 1;
      t.sign = SignboardManager.offCanvas;
      this.street.customers = [];       // 이른 아침 / 장사 마친 밤이라 손님 없음
      this.weatherFx = this.makeWeatherFx(GameState.weather && GameState.weather.id);
      this.street.setPalette(this.seasonalPalette(mode === 'night' ? Art.PALETTES.night : Art.PALETTES.dawn));
    }
  },

  // 날씨 입자: 비(가을비·소나기) / 눈(함박눈)
  makeWeatherFx(id) {
    const kind = (id === 'rain' || id === 'shower') ? 'rain' : (id === 'snow' ? 'snow' : null);
    if (!kind) return null;
    const n = kind === 'rain' ? 140 : 90, parts = [];
    for (let i = 0; i < n; i++) parts.push({ x: Math.random() * Art.W, y: Math.random() * Art.H, v: kind === 'rain' ? 4 + Math.random() * 2 : 0.3 + Math.random() * 0.4, s: Math.random() < 0.25 ? 2 : 1, p: Math.random() * 6.28 });
    return { kind, parts };
  },

  drawWeatherFx(ctx) {
    const fx = this.weatherFx; if (!fx) return;
    fx.parts.forEach((d) => {
      if (fx.kind === 'rain') {
        d.y += d.v; d.x -= d.v * 0.25; if (d.y > Art.H) { d.y = -6; d.x = Math.random() * (Art.W + 40); }
        ctx.globalAlpha = 0.55; ctx.fillStyle = '#c8d0f0'; ctx.fillRect(Math.round(d.x), Math.round(d.y), 1, 4); ctx.globalAlpha = 1;
      } else {
        d.y += d.v; d.p += 0.03; if (d.y > Art.H) { d.y = -3; d.x = Math.random() * Art.W; }
        ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(d.x + Math.sin(d.p) * 2), Math.round(d.y), d.s, d.s);
      }
    });
  },

  // stage 안의 캔버스에 거리 장면을 계속 그림 (캔버스가 화면에서 사라지면 자동으로 멈춤)
  mountStreet(stage) {
    const cvs = stage.querySelector('canvas.scene-canvas');
    if (!cvs) return;
    cvs.width = Art.W; cvs.height = Art.H;
    Art.fitCanvas(cvs, stage);
    if (!this._resizeBound) { this._resizeBound = true; window.addEventListener('resize', () => { const c = document.querySelector('#stageContainer canvas.scene-canvas'); if (c) Art.fitCanvas(c, document.getElementById('stageContainer')); }); }
    const ctx = cvs.getContext('2d');
    if (this.animId) cancelAnimationFrame(this.animId);
    const loop = () => {
      if (!cvs.isConnected) { this.animId = null; return; }
      this.tick++;
      this.street.draw(ctx, this.tick);
      this.drawWeatherFx(ctx);
      this.animId = requestAnimationFrame(loop);
    };
    loop();
  },

  // 잠들기 연출 중 밝아오는 새벽 거리 (브리핑 카드 없이 배경만)
  renderMorningBackdrop(stage) {
    this.prepareStreet('morning');
    stage.innerHTML = `<div class="title-screen" style="cursor:default;"><canvas class="scene-canvas"></canvas></div>`;
    this.mountStreet(stage);
  },

  render(stage) {
    this.prepareStreet();
    stage.innerHTML = `
      <div class="title-screen" onclick="IntroScene.goToMenu()">
        <canvas class="scene-canvas"></canvas>
        <div class="title-logo">
          <div class="sub">🍂 사계절 푸드트럭 경영 시뮬레이션 ❄️</div>
          <h1>노을빛 붕어빵 타이쿤</h1>
        </div>
        <div class="title-press">▼ 화면을 터치해서 시작 ▼</div>
      </div>
    `;
    this.mountStreet(stage);
  },

  goToMenu() {
    SoundManager.init();
    SoundManager.playSFX('coin');
    SceneManager.changeScene('menu');
  },

  goBackToMainMenu() {
    ModalManager.confirm(
      '현재 진행 상황을 자동 저장하고\n메인 타이틀 메뉴로 돌아가시겠습니까?',
      () => {
        SaveManager.saveGame();
        SceneManager.changeScene('menu');
      },
      null,
      '🏠 메인 메뉴로 이동'
    );
  },

  renderMenu(stage) {
    this.prepareStreet();
    const saved = SaveManager.getSaveSummary();
    let saveDesc = '저장된 장사 기록이 없어요';
    if (saved && saved.date) {
      const sName = CalendarManager.SEASONS[(saved.date.seasonIndex || 0) % 4].name;
      saveDesc = `${saved.date.year || 1}년차 ${sName} ${saved.date.day}일 · 🪙 ${saved.money.toLocaleString()}원`;
    }

    const menuButtonsHTML = saved
      ? `
        <button class="px-btn primary" onclick="IntroScene.continueGame()">
          📂 이어서 장사하기
          <small>${saveDesc}</small>
        </button>
        <div class="px-btn-row">
          <button class="px-btn small" onclick="IntroScene.requestNewGameWithConfirm()">✨ 새로 시작</button>
          <button class="px-btn small danger" onclick="IntroScene.confirmResetSave()">🔄 기록 초기화</button>
        </div>
      `
      : `
        <button class="px-btn primary" onclick="IntroScene.startNewGame()">
          ✨ 새로운 장사 시작하기
          <small>1년차 가을 1일부터</small>
        </button>
        <button class="px-btn" disabled>
          📂 이어서 장사하기
          <small>${saveDesc}</small>
        </button>
      `;

    stage.innerHTML = `
      <div class="title-screen" style="cursor:default;">
        <canvas class="scene-canvas"></canvas>
        <div class="title-logo">
          <div class="sub">🍂 사계절 푸드트럭 경영 시뮬레이션 ❄️</div>
          <h1>노을빛 붕어빵 타이쿤</h1>
        </div>
        <div class="title-menu px-window">
          <div class="px-window-title">🚚 오늘도 장사를 시작해 볼까요?</div>
          <div class="menu-stack">${menuButtonsHTML}</div>
          <div class="menu-hint">사계절(한 달 = 10일) 동안 장사하며<br/>나만의 드림카를 완성하세요!</div>
        </div>
        <div class="title-version">v0.3 · 로파이 도트 리뉴얼</div>
      </div>
    `;
    this.mountStreet(stage);
  },

  requestNewGameWithConfirm() {
    ModalManager.confirm(
      '⚠️ 주의: 이미 진행 중인 세이브 데이터가 있습니다!\n기존 데이터를 지우고 정말 1일차부터 새로 시작하시겠습니까?',
      () => this.startNewGame(),
      null,
      '✨ 새로운 장사 시작 확인'
    );
  },

  confirmResetSave() {
    ModalManager.confirm(
      '저장된 모든 데이터를 지우고\n초기 상태로 완전히 리셋할까요?',
      () => SaveManager.resetSave(),
      null,
      '🔄 데이터 초기화 확인'
    );
  },

  startNewGame() {
    SoundManager.playSFX('click');
    GameState.resetForNewGame();
    SignboardManager.initSignboard();
    CalendarManager.rollDailyEnvironment();
    if (typeof MartScene !== 'undefined') MartScene.initializedDay = null;
    SaveManager.saveGame();
    SceneManager.changeScene('dayCard');
  },

  continueGame() {
    SoundManager.playSFX('click');
    if (SaveManager.loadGame()) {
      SignboardManager.ensureTierSize(); // 간판 크기를 트럭 등급에 맞춤
      // 예전 세이브(날씨·시세 미저장)만 새로 뽑고, 그 외엔 저장된 그날 환경을 그대로 사용
      if (!SaveManager.hasSavedEnvironment) CalendarManager.rollDailyEnvironment();
      if (typeof MartScene !== 'undefined') MartScene.initializedDay = null;
      // 영업을 마감한 뒤 종료했다면 같은 날 아침이 아니라 정산 화면부터 이어서 진행
      SceneManager.changeScene(GameState.resumeScene === 'night' ? 'night' : 'dayCard');
    }
  },

  renderDayCard(stage) {
    GameState.ensureNewMenuSchema();
    const d = GameState.date;
    const season = CalendarManager.getCurrentSeason();
    const dow = CalendarManager.getDayOfWeek();
    const w = GameState.weather;
    const tmw = GameState.tomorrowWeather;
    const mkt = GameState.marketMultiplier;
    const isWarm = GameState.isWarmSeason();

    // 10일 달력 (오늘 · 장날 표시)
    let calendarCellsHTML = '';
    for (let dayNum = 1; dayNum <= 10; dayNum++) {
      const isToday = dayNum === d.day, isMktDay = dayNum === 5 || dayNum === 10, isPast = dayNum < d.day;
      calendarCellsHTML += `
        <div class="bf-cal-cell ${isToday ? 'today' : ''} ${isMktDay ? 'mkt' : ''} ${isPast ? 'past' : ''}">
          <b>${dayNum}</b><span>${isToday ? '오늘' : (isMktDay ? '장날' : '')}</span>
        </div>`;
    }

    // 시세: 할인(초록 ▼) · 보통 · 급등(빨강 ▲)
    const mkItem = (icon, name, val) => {
      const v = val || 1.0, pct = Math.round(v * 100);
      const cls = v <= 0.88 ? 'down' : (v >= 1.15 ? 'up' : 'flat');
      const tag = v <= 0.88 ? `▼${pct}%` : (v >= 1.15 ? `▲${pct}%` : `${pct}%`);
      return `<div class="bf-mk-item"><span>${icon} ${name}</span><b class="${cls}">${tag}</b></div>`;
    };
    const seasonalItems = isWarm
      ? mkItem('🍈', '빙수시럽', mkt.melonSyrup) + mkItem('🍦', '우유원액', mkt.milkMix) + mkItem('🧊', '각얼음', mkt.ice)
      : mkItem('🍢', '어묵', mkt.odengPack) + mkItem('🥞', '꿀설탕', mkt.hotteokSugar) + mkItem('🪵', '장작', mkt.firewood);

    const fridgeNow = GameState.getCurrentFridgeWeight(), fridgeMax = GameState.getMaxFridgeCapacity();
    const fridgePct = Math.min(100, Math.round((fridgeNow / fridgeMax) * 100));

    // 배경: 새벽 거리 (계절 가로수 + 날씨)
    this.prepareStreet('morning');
    stage.innerHTML = `
      <div class="title-screen briefing-screen" style="cursor:default;">
        <canvas class="scene-canvas"></canvas>

        <div class="briefing-panel px-window">
          <div class="bf-head">
            <div>
              <div class="bf-season" style="color:${season.color};">${season.icon} ${d.year}년차 ${season.name} · 통산 ${d.dayCount}일차</div>
              <h2>${season.name} ${d.day}일 (${dow}요일) 아침이 밝았어요!</h2>
            </div>
            <div class="bf-money"><span>보유 자금</span><strong>🪙 ${GameState.money.toLocaleString()}원</strong></div>
          </div>

          <div class="bf-cal">${calendarCellsHTML}</div>

          <div class="bf-grid">
            <div class="bf-box">
              <h3>🌤️ 오늘의 날씨</h3>
              <div class="bf-weather">
                <span class="icon">${w.icon}</span>
                <div><div class="name">${w.name}</div><div class="bonus">✨ ${w.bonusText}</div></div>
              </div>
              ${tmw ? `<div class="bf-tomorrow">🔭 내일: ${tmw.icon} ${tmw.name}</div>` : ''}
            </div>
            <div class="bf-box">
              <h3>📈 오늘 마트 시세 ${CalendarManager.isMarketDay() ? '<em>🎪 장날 특가!</em>' : ''}</h3>
              <div class="bf-mk-grid">
                ${mkItem('🌾', '밀가루', mkt.flour)}${mkItem('🫘', '통팥', mkt.redbean)}${mkItem('🍮', '슈크림', mkt.cream)}
                ${mkItem('🍕', '피자소', mkt.pizza)}${mkItem('🐙', '문어', mkt.octopus)}${mkItem('🦐', '새우', mkt.shrimp)}
                ${seasonalItems}
              </div>
              <div class="bf-fridge">
                <span>❄️ 트럭 냉장고</span>
                <div class="bar"><i style="width:${fridgePct}%;"></i></div>
                <span>${fridgeNow}/${fridgeMax}g</span>
              </div>
            </div>
          </div>

          <div class="bf-actions">
            <button class="px-btn small" onclick="IntroScene.goBackToMainMenu()">🏠 메인으로</button>
            <button class="px-btn primary" onclick="SoundManager.playSFX('click'); SceneManager.changeScene('mart')">🛒 동네 마트로 장보러 출발 ▶</button>
          </div>
        </div>
      </div>
    `;
    this.mountStreet(stage.querySelector('.briefing-screen').parentElement);
  }
};