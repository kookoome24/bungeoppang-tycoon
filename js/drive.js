/* =========================================================
   [6~7단계 검수 완료본] js/drive.js
   1. 중앙 GPS 네비게이션 모니터 바로 아래쪽 좌·우 2분할 정보창 배치 유지
   2. 상권 설명의 구버전 '슬러시' 문구를 신규 사계절 메뉴(피자·타코야끼·소프트콘·빙수)로 최신화
   3. 10개 명당(S:2, A:2, B:3, C:2, D:1 랜덤) 및 경쟁 트럭 5초 선점 유지
   ========================================================= */
const DriveScene = {
  subPhase: 'cockpit', // 'cockpit' | 'street'
  selectedCityKey: 'rural',
  animId: null,

  worldWidth: 3800,
  truckX: 160,
  truckDir: 1,
  moveLeft: false,
  moveRight: false,
  keys: {},
  nearbySpot: null,
  activeSpots: [],
  rivalTrucks: [],

  GRADE_SPECS: {
    // spawnInterval: 60fps 기준 프레임 (S 2.8초 / A 3.7초 / B 4.8초 / C 6.3초 / D 8.3초마다 행인)
    S: { grade: 'S', crowd: 10, spawnInterval: 170,  buyProb: 0.88, color: '#ffbe0b', desc: '초대박 명당 (손님 폭주!)' },
    A: { grade: 'A', crowd: 8,  spawnInterval: 220,  buyProb: 0.80, color: '#80ed99', desc: '우수 상권 (손님 많음)' },
    B: { grade: 'B', crowd: 6,  spawnInterval: 290,  buyProb: 0.72, color: '#72efdd', desc: '보통 상권 (무난한 유입)' },
    C: { grade: 'C', crowd: 4,  spawnInterval: 380,  buyProb: 0.62, color: '#b8add1', desc: '한산한 골목 (손님 적음)' },
    D: { grade: 'D', crowd: 3,  spawnInterval: 500,  buyProb: 0.52, color: '#adb5bd', desc: '외진 자리 (S급의 1/3 수준)' }
  },

  CITIES: {
    rural: {
      key: 'rural',
      name: '정겨운 농촌 마을',
      icon: '🌾',
      mapX: 225,
      mapY: 203,
      prefViscosity: [60, 78],
      prefLabel: '폭신·되직한 반죽 (60~78%)',
      desc: '어르신들이 많아 통팥·어묵·호떡 선호도가 높고, 매월 5일·10일 장날엔 인파가 폭발합니다!',
      baseToll: 900,
      baseFuel: 1100,
      spotNames: [
        { name: '마을회관 느티나무 앞', color: '#6c584c' },
        { name: '시골 농협 하나로마트', color: '#386641' },
        { name: '전통 5일장 큰장터 입구', color: '#bc4749' },
        { name: '읍내 시외버스 정류장', color: '#457b9d' },
        { name: '청솔 다방 & 이발소 앞', color: '#8d5b4c' },
        { name: '농기계 수리센터 광장', color: '#495057' },
        { name: '읍사무소 민원실 입구', color: '#3d5a80' },
        { name: '시골 보건소 약국 앞',   color: '#2a9d8f' },
        { name: '정미소 & 방앗간 삼거리', color: '#7f4f24' },
        { name: '마을 어귀 논두렁 공터', color: '#588157' }
      ]
    },
    school: {
      key: 'school',
      name: '열정 학군지 대학가',
      icon: '🏫',
      mapX: 315,
      mapY: 123,
      prefViscosity: [25, 45],
      prefLabel: '바삭·얇은 반죽 (25~45%)',
      desc: '평일(월~금) 등하교 시간 학생 손님이 몰리며, 슈크림·피자·타코야끼·소프트콘 인기가 최고입니다!',
      baseToll: 1100,
      baseFuel: 1300,
      spotNames: [
        { name: '고등학교 정문 문구점', color: '#457b9d' },
        { name: '대학교 중앙도서관 광장', color: '#1d3557' },
        { name: '입시학원가 사거리 앞', color: '#e07a5f' },
        { name: '대학로 분식골목 입구', color: '#d95d39' },
        { name: '기숙사 오르막길 매점', color: '#2a9d8f' },
        { name: '스터디카페 타운 정문', color: '#5a4e73' },
        { name: '여자중학교 후문 떡볶이길', color: '#b56576' },
        { name: '대학병원 실습동 사거리', color: '#3d5a80' },
        { name: '만화방 & PC방 아케이드', color: '#7209b7' },
        { name: '운동장 뒤편 체육관 골목', color: '#495057' }
      ]
    },
    downtown: {
      key: 'downtown',
      name: '번화가 오피스 도심',
      icon: '🏢',
      mapX: 345,
      mapY: 208,
      prefViscosity: [45, 60],
      prefLabel: '황금 찰기 반죽 (45~60%)',
      desc: '직장인과 유동인구가 가장 많은 핵심 상권! 품질이 높으면 팁을 후하게 줍니다.',
      baseToll: 1700,
      baseFuel: 1600,
      spotNames: [
        { name: '오피스 빌딩 후문 광장', color: '#495057' },
        { name: '중앙 지하철역 3번 출구', color: '#2b2d42' },
        { name: '메가 백화점 시계탑 앞', color: '#7209b7' },
        { name: '금융가 은행 사거리',   color: '#1d3557' },
        { name: '시청 광장 횡단보도 앞', color: '#3d5a80' },
        { name: '복합 영화관 매표소 앞', color: '#9b2226' },
        { name: 'IT 벤처타워 커피거리', color: '#2a9d8f' },
        { name: '대형 서점 & 문구센터', color: '#457b9d' },
        { name: '시내버스 환승센터 앞', color: '#6c584c' },
        { name: '지하상가 북측 공영주차장', color: '#343a40' }
      ]
    },
    beach: {
      key: 'beach',
      name: '노을 해변 & 야시장',
      icon: '🏖️',
      mapX: 435,
      mapY: 158,
      prefViscosity: [30, 58],
      prefLabel: '바삭~황금 반죽 (30~58%)',
      desc: '주말(토·일)과 저녁 시간대 관광객이 대거 몰리며, 타코야끼·과일빙수·호떡 대량 구매 확률이 높습니다!',
      baseToll: 2100,
      baseFuel: 1900,
      spotNames: [
        { name: '해변 산책로 전망대 앞', color: '#0077b6' },
        { name: '노을빛 전통 야시장 중앙', color: '#d95d39' },
        { name: '여객선 터미널 대합실', color: '#2a9d8f' },
        { name: '등대 방파제 회센터 앞', color: '#457b9d' },
        { name: '해수욕장 야영장 입구', color: '#386641' },
        { name: '바닷가 관람차 매표소', color: '#8338ec' },
        { name: '서핑보드 렌탈샵 거리', color: '#0096c7' },
        { name: '수산시장 경매장 입구', color: '#1d3557' },
        { name: '오션뷰 카페거리 광장', color: '#e07a5f' },
        { name: '방파제 끝 낚시터 공터', color: '#495057' }
      ]
    }
  },

  // ★ 도시별 기본 유동인구·판매가 배율 (허가증의 투자 가치)
  CITY_ECON: {
    rural:    { demand: 1.0, price: 1.0 },
    school:   { demand: 1.1, price: 1.05 },
    downtown: { demand: 1.4, price: 1.25 },
    beach:    { demand: 1.3, price: 1.35 }
  },

  // 오늘 이 도시의 손님 유입 배율 (기본 × 장날/평일/주말 특수)
  getCityDemandMult(cityKey) {
    const econ = this.CITY_ECON[cityKey] || this.CITY_ECON.rural;
    let mult = econ.demand;
    if (cityKey === 'rural' && CalendarManager.isMarketDay()) mult *= 1.6;
    else if (cityKey === 'school' && !CalendarManager.isWeekend()) mult *= 1.35;
    else if (cityKey === 'beach' && CalendarManager.isWeekend()) mult *= 1.5;
    return mult;
  },

  getCityPriceMult(cityKey) {
    return (this.CITY_ECON[cityKey] || this.CITY_ECON.rural).price;
  },

  getCurrentCityKey() {
    let key = 'rural';
    if (GameState.currentCityKey && this.CITIES[GameState.currentCityKey]) {
      key = GameState.currentCityKey;
    } else {
      const found = Object.values(this.CITIES).find((c) => c.name === GameState.currentCity);
      if (found) key = found.key;
    }
    // 예전 세이브에서 허가증 없는 도시에 있었다면 농촌 마을로 복귀
    if (!GameState.isCityUnlocked(key)) {
      key = 'rural';
      GameState.currentCityKey = 'rural';
      GameState.currentCity = this.CITIES.rural.name;
    }
    return key;
  },

  // 잠긴 도시의 허가 조건 안내 문구
  getCityLockText(cityKey) {
    const spec = (typeof NightScene !== 'undefined')
      ? NightScene.CITY_PERMIT_SPECS.find((s) => s.key === cityKey)
      : null;
    if (!spec) return '🔒 영업 허가증 필요';
    return `🔒 허가증 필요: 입소문 ${spec.reqRep}pt${spec.reqTier > 1 ? ` · 트럭 Lv.${spec.reqTier}` : ''} · ${spec.cost.toLocaleString()}원 (심야 차고)`;
  },

  render(stage) {
    TimeManager.stopClock();
    this.subPhase = 'cockpit';
    this.selectedCityKey = this.getCurrentCityKey();
    this.renderCockpit(stage);
  },

  renderCockpit(stage) {
    UIHeader.show('🚘 6단계: 운전석 네비게이션');
    const phaseBadge = document.getElementById('topPhaseText');
    if (phaseBadge) phaseBadge.style.display = 'none';

    const curCityKey = this.getCurrentCityKey();
    const curCityObj = this.CITIES[curCityKey];
    const targetCity = this.CITIES[this.selectedCityKey];
    const isSameCity = (curCityKey === targetCity.key);

    const p = GameState.prepared;
    const parts = GameState.truck.parts;

    const isViscMatch = (
      p.batterAmount > 0 &&
      p.batterViscosity >= targetCity.prefViscosity[0] &&
      p.batterViscosity <= targetCity.prefViscosity[1]
    );

    const engineBonusMins = (parts.engine - 1) * 6;
    const tireDiscount = 1 - (parts.tires - 1) * 0.12;

    const localMins = Math.max(5, 10 - Math.floor(engineBonusMins / 3));
    const hwMins = Math.max(15, 35 - engineBonusMins);
    const nrMins = Math.max(30, 65 - engineBonusMins);
    const hwCost = Math.round(((targetCity.baseToll + targetCity.baseFuel) * tireDiscount) / 100) * 100;
    const nrCost = Math.round((targetCity.baseFuel * 0.65 * tireDiscount) / 100) * 100;

    let specialBuff = '평소와 같은 유동인구';
    if (targetCity.key === 'rural' && CalendarManager.isMarketDay()) {
      specialBuff = '🎪 오늘 시골 5일장 대목! (유동인구 +60% 폭증!)';
    } else if (targetCity.key === 'school' && !CalendarManager.isWeekend()) {
      specialBuff = '🎒 평일 학군지 등하교 특수! (학생 손님 +35%)';
    } else if (targetCity.key === 'beach' && CalendarManager.isWeekend()) {
      specialBuff = '🏖️ 주말 관광지·야시장 대폭발! (관광객 +50%)';
    } else if (targetCity.key === 'downtown') {
      specialBuff = '💼 도심 역세권 고정 유동인구 보장!';
    }

    const cityButtonsHTML = Object.values(this.CITIES).map((c) => {
      const active = c.key === this.selectedCityKey ? 'active' : '';
      const isHere = c.key === curCityKey;
      const isLocked = !GameState.isCityUnlocked(c.key);
      const estCost = isHere ? 0 : Math.round((c.baseFuel * 0.65 * tireDiscount) / 100) * 100;
      return `
        <button class="city-select-btn ${active}" style="${isLocked ? 'opacity:0.6;' : ''}" onclick="DriveScene.selectCity('${c.key}')">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:max(calc(12px * var(--fs, 1)), var(--tmin, 0px)); font-weight:bold;">${isLocked ? '🔒' : c.icon} ${c.name}</span>
            ${isHere
              ? '<span class="here-pin-badge">📍현재위치(무료)</span>'
              : (isLocked
                  ? '<span style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-bad);">허가증 필요</span>'
                  : `<span style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-gold);">⛽${estCost.toLocaleString()}원~</span>`)}
          </div>
          <div style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-cool); margin-top:2px;">선호: ${c.prefLabel}</div>
        </button>
      `;
    }).join('');

    stage.innerHTML = `
      <div class="drive-2-1-layout">
        <section class="cockpit-left-2-3">
          <canvas id="cockpitCanvas" width="640" height="380"></canvas>
          <div class="cockpit-bottom-status">
            <span>📍 현재 내 트럭 위치: <strong style="color:var(--tx-good);">${curCityObj.icon} ${curCityObj.name}</strong></span>
            <span>🫖 내 반죽 농도: <strong style="color:var(--tx-gold);">${p.batterAmount > 0 ? p.batterViscosity + '%' : '반죽 없음'}</strong>
              ${p.batterAmount > 0 ? (isViscMatch ? '<strong style="color:var(--tx-good);">(✨취향 일치!)</strong>' : '<span style="color:var(--tx-warn);">(취향 차이)</span>') : ''}
            </span>
          </div>
        </section>

        <aside class="cockpit-right-1-3">
          <div class="shelf-title" style="color:var(--tx-gold);">📡 GPS 목적지 도시 선택 (맵당 10개 자리)</div>
          <div class="city-btn-list">${cityButtonsHTML}</div>

          <div class="city-detail-box">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <strong style="font-size:max(calc(13px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-gold);">${targetCity.icon} ${targetCity.name}</strong>
              <span style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); color:${isSameCity ? 'var(--tx-good)' : 'var(--tx-warn)'};">
                ${isSameCity ? '🏠 현재 동네 (이동비 0원!)' : '🚚 타지 원정 이동'}
              </span>
            </div>
            <div style="font-size:max(calc(11px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-good); margin:3px 0;">${specialBuff}</div>
            <div style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-gold); margin-bottom:2px;">
              👥 오늘 손님 유입 ×${this.getCityDemandMult(targetCity.key).toFixed(2)} · 💰 판매가 ×${this.getCityPriceMult(targetCity.key).toFixed(2)}
            </div>
            <div style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-cool); margin-bottom:2px;">선호 식감: ${targetCity.prefLabel}</div>
            <p style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-sub); line-height:1.35;">${targetCity.desc}</p>
          </div>

          <div class="route-btn-stack" style="display:flex; flex-direction:column; gap:5px;">
            ${!GameState.isCityUnlocked(targetCity.key) ? `
              <div class="ui-warn">
                ${this.getCityLockText(targetCity.key)}
              </div>
            ` : isSameCity ? `
              <button class="pixel-btn green" style="width:100%; padding:10px; font-size:max(calc(13px * var(--fs, 1)), var(--tmin, 0px));"
                onclick="DriveScene.departToStreet('local', ${localMins}, 0)">
                🏘️ 현재 지역 안에서 무료로 출발하기 (⏰+${localMins}분 / 🪙0원) ▶
              </button>
            ` : `
              <button class="pixel-btn primary" style="width:100%; padding:8px; font-size:max(calc(12px * var(--fs, 1)), var(--tmin, 0px));"
                onclick="DriveScene.departToStreet('highway', ${hwMins}, ${hwCost})">
                🛣️ 고속도로 출발 (⏰+${hwMins}분 / 🪙${hwCost.toLocaleString()}원) ▶
              </button>
              <button class="pixel-btn green" style="width:100%; padding:8px; font-size:max(calc(12px * var(--fs, 1)), var(--tmin, 0px));"
                onclick="DriveScene.departToStreet('national', ${nrMins}, ${nrCost})">
                🛤️ 국도 출발(통행료 없음) (⏰+${nrMins}분 / 🪙${nrCost.toLocaleString()}원) ▶
              </button>
            `}

            <button class="pixel-btn" style="width:100%; padding:7px; font-size:max(calc(11px * var(--fs, 1)), var(--tmin, 0px));"
              onclick="DriveScene.goBackToPrep()">
              ◀ 이전 화면(재료 손질 / 마트)으로 돌아가기
            </button>
          </div>
        </aside>
      </div>
    `;

    this.bindCockpitCanvasClick();
    this.startCockpitAnimation();
  },

  goBackToPrep() {
    if (this.animId) cancelAnimationFrame(this.animId);
    SoundManager.playSFX('click');
    SceneManager.changeScene('prep');
  },

  selectCity(cityKey) {
    SoundManager.playSFX('click');
    this.selectedCityKey = cityKey;
    this.renderCockpit(document.getElementById('stageContainer'));
  },

  // (운전석 그림 · GPS 클릭 · 거리 그림은 js/drive_art.js 로 옮겼습니다)

  departToStreet(routeType, mins, cost) {
    if (!GameState.isCityUnlocked(this.selectedCityKey)) {
      SoundManager.playSFX('error');
      ModalManager.alert(this.getCityLockText(this.selectedCityKey));
      return;
    }
    if (GameState.money < cost) {
      SoundManager.playSFX('error');
      ModalManager.alert(
        '타 지역 이동 비용(주유비/통행료)이 부족합니다!\n현재 위치한 지역(0원)에서 장사하거나, [◀ 이전 화면]으로 돌아가 재료를 되팔아보세요.'
      );
      return;
    }

    SoundManager.playSFX('click');
    if (this.animId) cancelAnimationFrame(this.animId);

    const city = this.CITIES[this.selectedCityKey];
    GameState.currentCity = city.name;
    GameState.currentCityKey = city.key;

    let finalMins = mins;
    const wId = GameState.weather.id;
    if (routeType === 'national' && (wId === 'rain' || wId === 'snow' || wId === 'shower') && GameState.truck.parts.tires < 2) {
      finalMins += 25;
      ModalManager.alert(
        `🌧️ 악천후 국도 미끄러짐 발생!\n안전 서행으로 인해 이동 시간이 +25분 더 소요되었습니다.\n(타이어 Lv.2 튜닝 시 악천후 서행을 무시합니다)`
      );
    }

    GameState.money -= cost;
    GameState.dailyExpenses.travelCost += cost;
    TimeManager.addMinutes(finalMins);
    UIHeader.update();

    this.subPhase = 'street';
    this.renderStreetParking(document.getElementById('stageContainer'));
  },

  initDailySpotsAndRivals() {
    const city = this.CITIES[this.selectedCityKey];
    const gradeLetters = ['S', 'S', 'A', 'A', 'B', 'B', 'B', 'C', 'C', 'D'];

    for (let i = gradeLetters.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [gradeLetters[i], gradeLetters[j]] = [gradeLetters[j], gradeLetters[i]];
    }

    this.activeSpots = city.spotNames.slice(0, 10).map((b, idx) => {
      const gKey = gradeLetters[idx];
      const spec = this.GRADE_SPECS[gKey];
      return {
        id: idx,
        x: 180 + idx * 350,
        w: 215,
        name: b.name,
        color: b.color,
        grade: spec.grade,
        crowd: spec.crowd,
        spawnInterval: spec.spawnInterval,
        buyProb: spec.buyProb,
        gradeColor: spec.color,
        gradeDesc: spec.desc,
        occupiedBy: null
      };
    });

    const rivalConfigs = [
      { name: '원조 빨강붕어호', color: '#e63946', startX: 680,  spd: 1.15 },
      { name: '황금 잉어빵트럭', color: '#457b9d', startX: 1550, spd: 1.10 },
      { name: '소문난 팥붕마차', color: '#2a9d8f', startX: 2450, spd: 1.20 },
      { name: '바삭 슈크림카',   color: '#9b5de5', startX: 3250, spd: 1.12 }
    ];

    this.rivalTrucks = rivalConfigs.map((rc, idx) => ({
      id: idx,
      name: rc.name,
      color: rc.color,
      x: rc.startX,
      vx: rc.spd,
      dir: 1,
      targetSpotId: null,
      waitDelay: 90 + idx * 20,
      claimProgress: 0,
      isParked: false
    }));

    this.assignRivalTargets();
  },

  assignRivalTargets() {
    const claimedTargets = new Set();
    this.rivalTrucks.forEach((rv) => {
      if (rv.isParked) return;

      const candidates = this.activeSpots
        .filter((sp) => !sp.occupiedBy && !claimedTargets.has(sp.id) && sp.grade !== 'D')
        .sort((a, b) => b.crowd - a.crowd);

      if (candidates.length > 0) {
        const pick = candidates[Math.floor(Math.random() * Math.min(3, candidates.length))];
        rv.targetSpotId = pick.id;
        claimedTargets.add(pick.id);
      }
    });
  },

  renderStreetParking(stage) {
    UIHeader.show(`🚚 7단계: [${GameState.currentCity}] 10대 명당 선점`);
    const phaseBadge = document.getElementById('topPhaseText');
    if (phaseBadge) phaseBadge.style.display = 'none';
    TimeManager.startClock();

    this.initDailySpotsAndRivals();
    this.truckX = 140;
    this.truckDir = 1;
    this.moveLeft = false;
    this.moveRight = false;
    this.keys = {}; // 전날 눌려 있던 방향키 상태 초기화

    stage.innerHTML = `
      <div class="street-fullscreen-wrap">
        <canvas id="streetDriveCanvas" width="960" height="540"></canvas>

        <div class="street-touch-left"
          onpointerdown="DriveScene.setMove(-1, true)"
          onpointerup="DriveScene.setMove(-1, false)"
          onpointerleave="DriveScene.setMove(-1, false)"
          onpointercancel="DriveScene.setMove(-1, false)"></div>

        <div class="street-touch-right"
          onpointerdown="DriveScene.setMove(1, true)"
          onpointerup="DriveScene.setMove(1, false)"
          onpointerleave="DriveScene.setMove(1, false)"
          onpointercancel="DriveScene.setMove(1, false)"></div>

        <div class="street-side-guide left">◀ 화면 좌측 터치<br/><small>(왼쪽 주행)</small></div>
        <div class="street-side-guide right">화면 우측 터치 ▶<br/><small>(오른쪽 주행)</small></div>

        <div class="street-hud-top-center" id="spotStatusBanner">
          🚚 화면 왼쪽/오른쪽을 눌러 10곳의 명당(S~D급) 중 좋은 자리를 선점하세요!
        </div>

        <div class="street-hud-bottom-center">
          <button class="pixel-btn green" id="btnParkHere" style="font-size:calc(16px * var(--fs, 1)); padding:12px 28px;"
            onclick="DriveScene.parkAndOpenShop()">
            🅿️ 여기에 주차하고 장사 개시! ▶
          </button>
        </div>
      </div>
    `;

    window.onkeydown = (e) => {
      this.keys[e.key] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        this.parkAndOpenShop();
      }
    };
    window.onkeyup = (e) => {
      this.keys[e.key] = false;
    };

    this.startStreetLoop();
  },

  setMove(dir, flag) {
    if (dir === -1) this.moveLeft = flag;
    if (dir === 1) this.moveRight = flag;
  },

  startStreetLoop() {
    const cvs = document.getElementById('streetDriveCanvas');
    if (!cvs) return;
    const ctx = cvs.getContext('2d');

    const truckSpeed = 5.0 + (GameState.truck.parts.engine - 1) * 1.1;
    let lastTs = performance.now();

    const loop = () => {
      if (SceneManager.currentScene !== 'drive' || this.subPhase !== 'street') return;
      // 프레임 속도 독립 (60fps 기준 1.0)
      const nowTs = performance.now();
      const dt = Math.min(3, Math.max(0, (nowTs - lastTs) / (1000 / 60)));
      lastTs = nowTs;

      let vx = 0;
      if (this.moveLeft || this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A']) vx = -1;
      if (this.moveRight || this.keys['ArrowRight'] || this.keys['d'] || this.keys['D']) vx = 1;

      if (vx !== 0) {
        this.truckDir = vx;
        this.truckX = Math.max(80, Math.min(this.worldWidth - 80, this.truckX + vx * truckSpeed * dt));
      }

      this.rivalTrucks.forEach((rv) => {
        if (rv.isParked) return;
        if (rv.waitDelay > 0) {
          rv.waitDelay -= dt;
          return;
        }

        const targetSpot = this.activeSpots.find((s) => s.id === rv.targetSpotId);
        if (!targetSpot || targetSpot.occupiedBy) {
          this.assignRivalTargets();
          return;
        }

        const targetCenter = targetSpot.x + targetSpot.w / 2;
        const dist = targetCenter - rv.x;

        if (Math.abs(dist) > 8) {
          rv.dir = dist > 0 ? 1 : -1;
          rv.x += rv.dir * rv.vx * dt;
          rv.claimProgress = 0;
        } else {
          const playerDist = Math.abs(this.truckX - targetCenter);
          if (playerDist > 60) {
            rv.claimProgress += 0.333 * dt;
            if (rv.claimProgress >= 100) {
              rv.claimProgress = 100;
              rv.isParked = true;
              targetSpot.occupiedBy = rv.name;
              SoundManager.playSFX('error');
            }
          } else {
            rv.claimProgress = Math.max(0, rv.claimProgress - 0.5 * dt);
          }
        }
      });

      let foundSpot = null;
      for (const sp of this.activeSpots) {
        const center = sp.x + sp.w / 2;
        if (Math.abs(this.truckX - center) < sp.w / 2 + 15) {
          foundSpot = sp;
          break;
        }
      }
      this.nearbySpot = foundSpot;

      const banner = document.getElementById('spotStatusBanner');
      const parkBtn = document.getElementById('btnParkHere');

      if (banner && parkBtn) {
        if (foundSpot) {
          if (foundSpot.occupiedBy) {
            banner.innerHTML = `❌ <strong style="color:var(--tx-bad);">[${foundSpot.grade}급] ${foundSpot.name}</strong> (#${foundSpot.id + 1}/10) - <strong>[${foundSpot.occupiedBy}]</strong> 선점 완료!`;
            parkBtn.className = 'pixel-btn';
            parkBtn.textContent = '🚫 이미 선점된 자리입니다 (다른 빈 자리로 이동하세요)';
          } else {
            banner.innerHTML = `📍 자리 #${foundSpot.id + 1}/10: <strong style="color:${foundSpot.gradeColor};">[${foundSpot.grade}급] ${foundSpot.name}</strong> - ${foundSpot.gradeDesc}`;
            parkBtn.className = 'pixel-btn green';
            parkBtn.textContent = `🅿️ [${foundSpot.grade}급 명당] 여기에 주차하고 장사 개시! ▶`;
          }
        } else {
          banner.innerHTML = `🚚 도로 주행 중 (총 10곳의 건물 앞 🅿️ 구역 중 빈 자리에 멈추세요!)`;
          parkBtn.className = 'pixel-btn primary';
          parkBtn.textContent = `🅿️ 외진 길가에 주차하고 장사 개시 (D급 취급) ▶`;
        }
      }

      this.drawStreetWorld(ctx, cvs);
      this.animId = requestAnimationFrame(loop);
    };
    loop();
  },

  parkAndOpenShop() {
    if (this.nearbySpot && this.nearbySpot.occupiedBy) {
      SoundManager.playSFX('error');
      ModalManager.alert(
        `이미 [${this.nearbySpot.occupiedBy}] 트럭이 선점한 자리입니다!\n화면 좌·우를 터치해 아직 비어있는 다른 명당(🅿️)으로 이동해 주세요.`
      );
      return;
    }

    SoundManager.playSFX('fanfare');
    if (this.animId) cancelAnimationFrame(this.animId);
    window.onkeydown = null;
    window.onkeyup = null;
    this.keys = {};
    this.moveLeft = false;
    this.moveRight = false;

    if (this.nearbySpot) {
      GameState.selectedSpot = {
        buildingName: this.nearbySpot.name,
        grade: this.nearbySpot.grade,
        crowd: this.nearbySpot.crowd,
        spawnInterval: this.nearbySpot.spawnInterval,
        buyProb: this.nearbySpot.buyProb,
        truckX: this.truckX
      };
    } else {
      const dSpec = this.GRADE_SPECS.D;
      GameState.selectedSpot = {
        buildingName: '외진 길가 보도블럭',
        grade: 'D',
        crowd: dSpec.crowd,
        spawnInterval: dSpec.spawnInterval,
        buyProb: dSpec.buyProb,
        truckX: this.truckX
      };
    }

    SaveManager.saveGame();
    SceneManager.changeScene('shop');
  }
};
