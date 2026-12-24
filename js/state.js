/* =========================================================
   [7시간 밸런스 & 해금 시스템 통합판 - 1/7] js/state.js
   - 전체 선택(Ctrl+A) 후 그대로 덮어쓰기(Ctrl+V) 하시면 됩니다.
   - 설비·레시피 5종 해금(unlocks), 4대 도시 허가증(unlockedCities),
     차량 유지비, 명인 엔딩 인증서 팝업 및 세이브 완벽 호환
   ========================================================= */

const GameState = {
  viewportWidth: 960,
  viewportHeight: 608,
  viewportScale: 1,

  date: {
    year: 1,
    seasonIndex: 0, // 0:가을, 1:겨울 (동절기) / 2:봄, 3:여름 (하절기)
    day: 1,
    dayCount: 1
  },

  timeMinutes: 360, // 06:00
  money: 10000,     // 1일차 창업 초기 자금
  reputation: 10,

  totalServed: 0,
  totalEarned: 0,
  masterEndingSeen: false,
  resumeScene: 'morning', // 'morning'(아침 브리핑부터) | 'night'(영업 마감 후 정산·차고)

  currentCity: '정겨운 농촌 마을',
  currentCityKey: 'rural',

  // ★ 조리 설비 & 레시피 해금 상태 (1일차엔 기본 붕어빵 팥·슈크림, 어묵, 기본 메론빙수만 오픈)
  unlocks: {
    pizza: false,       // 🍕 특선 피자붕어빵 레시피 (36,000원)
    hotteok: false,     // 🥞 겨울 호떡 철판 & 누르개 세트 (60,000원)
    bingsuPlus: false,  // 🍓 프리미엄 딸기·초코빙수 레시피 (72,000원)
    takoyaki: false,    // 🐙 타코야끼 8구 주물판 & 문어·새우 (108,000원)
    icecream: false     // 🍦 여름 소프트콘 급속냉각기 (132,000원)
  },

  // ★ 4대 도시 상권 영업 허가증 해금 상태
  unlockedCities: {
    rural: true,        // 🌾 정겨운 농촌 마을 (기본 오픈)
    school: false,      // 🏫 열정 학군지 대학가 (입소문 35pt + 48,000원)
    downtown: false,    // 🏢 번화가 오피스 도심 (입소문 90pt + Lv.2 트럭 + 132,000원)
    beach: false        // 🏖️ 노을 해변 & 야시장 (입소문 180pt + Lv.3 트럭 + 270,000원)
  },

  weather: {
    id: 'sunny',
    name: '높고 푸른 가을날',
    icon: '☀️',
    bonusText: '나들이객 증가 (슈크림·피자 주문 +25%)',
    martSaleBoost: 0,
    patienceDrainMult: 1.0,
    demandMult: {
      redbean: 1.0, cream: 1.25, pizza: 1.25,
      octopus: 1.1, shrimp: 1.1,
      odeng: 1.0, hotteok: 1.1,
      melon: 1.0, straw: 1.0, choco: 1.0, icecream: 1.1
    }
  },
  tomorrowWeather: null,

  marketMultiplier: {
    flour: 1.0, redbean: 1.0, cream: 1.0, pizza: 1.0,
    octopus: 1.0, shrimp: 1.0,
    odengPack: 1.0, hotteokSugar: 1.0, firewood: 1.0,
    melonSyrup: 1.0, strawSyrup: 1.0, chocoSyrup: 1.0, milkMix: 1.0, ice: 1.0
  },

  rawMaterials: {
    flour:        { low: 150, mid: 0, high: 0 },
    redbean:      { low: 100, mid: 0, high: 0 },
    cream:        { low: 50,  mid: 0, high: 0 },
    pizza:        { low: 0,   mid: 0, high: 0 },
    octopus:      { low: 0,   mid: 0, high: 0 },
    shrimp:       { low: 0,   mid: 0, high: 0 },
    odengPack:    { low: 1,   mid: 0, high: 0 },
    hotteokSugar: { low: 0,   mid: 0, high: 0 },
    melonSyrup:   { low: 0,   mid: 0, high: 0 },
    strawSyrup:   { low: 0,   mid: 0, high: 0 },
    chocoSyrup:   { low: 0,   mid: 0, high: 0 },
    milkMix:      { low: 0,   mid: 0, high: 0 },
    firewood:     1,
    ice:          0
  },

  prepared: {
    mainPanType: 'bungeo', // 'bungeo'(붕어빵 틀) | 'takoyaki'(타코야끼 판)
    batterAmount: 0,
    batterViscosity: 53,
    batterQuality: 0,

    // 붕어빵 속재료 3종
    redbeanTub: 0, redbeanQuality: 0,
    creamTub:   0, creamQuality:   0,
    pizzaTub:   0, pizzaQuality:   0,

    // 타코야끼 속재료 2종
    octopusTub: 0, octopusQuality: 0,
    shrimpTub:  0, shrimpQuality:  0,

    // 가을·겨울 서브 메뉴 (어묵 & 호떡)
    odengSkewers:    0, odengQuality:   0,
    hotteokSugarTub: 0, hotteokQuality: 0,

    // 봄·여름 서브 메뉴 (과일빙수 3맛 & 소프트 아이스크림)
    shavedIceBowls:  0,
    melonTub:        0, melonQuality:    0,
    strawTub:        0, strawQuality:    0,
    chocoTub:        0, chocoQuality:    0,
    icecreamMixCups: 0, icecreamQuality: 0
  },

  containerLevels: {
    kettleLv: 1,
    tubLv: 1,
    odengPotLv: 1,
    trayLv: 1,
    cartLv: 1
  },

  truck: {
    tier: 1,
    parts: { engine: 1, tires: 1, burner: 1, paint: 1, fan: 1, insulation: 1 },
    bodyColor: '#f4ebd0',
    stripeColor: '#0B4094'
  },

  selectedSpot: {
    buildingName: '시골 농협 하나로마트',
    grade: 'A',
    crowd: 8,
    spawnInterval: 48,
    buyProb: 0.72,
    truckX: 380
  },

  dailyExpenses: {
    martCost: 0,
    resellIncome: 0,
    travelCost: 0,
    salesRevenue: 0,
    servedCount: 0,
    wasteCost: 0,
    failCount: 0,
    unsoldTrayCount: 0
  },

  signW: 48,
  signH: 24,
  signPixels: [],

  isWarmSeason() {
    return (this.date.seasonIndex % 4) >= 2;
  },

  // 특정 원재료 또는 메뉴가 현재 해금되었는지 확인
  isRecipeUnlocked(key) {
    this.ensureNewMenuSchema();
    const u = this.unlocks;
    if (key === 'pizza') return Boolean(u.pizza);
    if (key === 'hotteokSugar' || key === 'hotteok') return Boolean(u.hotteok);
    if (key === 'octopus' || key === 'shrimp' || key === 'takoyaki') return Boolean(u.takoyaki);
    if (key === 'strawSyrup' || key === 'chocoSyrup' || key === 'straw' || key === 'choco') return Boolean(u.bingsuPlus);
    if (key === 'milkMix' || key === 'icecream') return Boolean(u.icecream);
    return true; // 밀가루, 통팥, 슈크림, 어묵, 장작, 메론시럽, 각얼음은 기본 해금
  },

  isCityUnlocked(cityKey) {
    this.ensureNewMenuSchema();
    if (cityKey === 'rural') return true;
    return Boolean(this.unlockedCities && this.unlockedCities[cityKey]);
  },

  // 차량 등급별 일일 고정 유지비 (가스·차량 관리비)
  getDailyMaintenanceCost() {
    return [0, 0, 1600, 4000, 8000][this.truck.tier] || 0;
  },

  // 최종 명인 엔딩 조건 달성 여부 확인
  isMasterGoalAchieved() {
    this.ensureNewMenuSchema();
    const u = this.unlocks;
    const c = this.unlockedCities;
    const allEquip = u.pizza && u.hotteok && u.bingsuPlus && u.takoyaki && u.icecream;
    const allCities = c.rural && c.school && c.downtown && c.beach;
    return this.truck.tier >= 4 && allEquip && allCities && this.reputation >= 300;
  },

  // 새 게임 시작 시 초기화
  resetForNewGame() {
    this.playerName = '';
    this.date = { year: 1, seasonIndex: 0, day: 1, dayCount: 1 };
    this.timeMinutes = 360;
    this.money = 10000;
    this.reputation = 10;
    this.totalServed = 0;
    this.totalEarned = 0;
    this.masterEndingSeen = false;
    this.resumeScene = 'morning';
    this.story = null;
    this.tomorrowWeather = null;
    this.currentCity = '정겨운 농촌 마을';
    this.currentCityKey = 'rural';

    this.unlocks = {
      pizza: false,
      hotteok: false,
      bingsuPlus: false,
      takoyaki: false,
      icecream: false
    };

    this.unlockedCities = {
      rural: true,
      school: false,
      downtown: false,
      beach: false
    };

    this.rawMaterials = {
      flour:        { low: 150, mid: 0, high: 0 },
      redbean:      { low: 100, mid: 0, high: 0 },
      cream:        { low: 50,  mid: 0, high: 0 },
      pizza:        { low: 0,   mid: 0, high: 0 },
      octopus:      { low: 0,   mid: 0, high: 0 },
      shrimp:       { low: 0,   mid: 0, high: 0 },
      odengPack:    { low: 1,   mid: 0, high: 0 },
      hotteokSugar: { low: 0,   mid: 0, high: 0 },
      melonSyrup:   { low: 0,   mid: 0, high: 0 },
      strawSyrup:   { low: 0,   mid: 0, high: 0 },
      chocoSyrup:   { low: 0,   mid: 0, high: 0 },
      milkMix:      { low: 0,   mid: 0, high: 0 },
      firewood:     1,
      ice:          0
    };

    this.prepared = {
      mainPanType: 'bungeo',
      batterAmount: 0, batterViscosity: 53, batterQuality: 0,
      redbeanTub: 0, redbeanQuality: 0,
      creamTub: 0, creamQuality: 0,
      pizzaTub: 0, pizzaQuality: 0,
      octopusTub: 0, octopusQuality: 0,
      shrimpTub: 0, shrimpQuality: 0,
      odengSkewers: 0, odengQuality: 0,
      hotteokSugarTub: 0, hotteokQuality: 0,
      shavedIceBowls: 0,
      melonTub: 0, melonQuality: 1,
      strawTub: 0, strawQuality: 1,
      chocoTub: 0, chocoQuality: 1,
      icecreamMixCups: 0, icecreamQuality: 1
    };

    this.containerLevels = { kettleLv: 1, tubLv: 1, odengPotLv: 1, trayLv: 1, cartLv: 1 };
    this.truck = {
      tier: 1,
      parts: { engine: 1, tires: 1, burner: 1, paint: 1, fan: 1, insulation: 1 },
      bodyColor: '#f4ebd0',
      stripeColor: '#0B4094'
    };
    this.dailyExpenses = {
      martCost: 0, resellIncome: 0, travelCost: 0, salesRevenue: 0,
      servedCount: 0, wasteCost: 0, failCount: 0, unsoldTrayCount: 0
    };
  },

  ensureNewMenuSchema() {
    const defaultUnlocks = {
      pizza: false, hotteok: false, bingsuPlus: false, takoyaki: false, icecream: false
    };
    if (!this.unlocks) this.unlocks = {};
    Object.keys(defaultUnlocks).forEach((k) => {
      if (typeof this.unlocks[k] !== 'boolean') this.unlocks[k] = defaultUnlocks[k];
    });

    const defaultCities = {
      rural: true, school: false, downtown: false, beach: false
    };
    if (!this.unlockedCities) this.unlockedCities = {};
    Object.keys(defaultCities).forEach((k) => {
      if (typeof this.unlockedCities[k] !== 'boolean') this.unlockedCities[k] = defaultCities[k];
    });
    this.unlockedCities.rural = true;

    if (typeof this.totalServed !== 'number') this.totalServed = 0;
    if (typeof this.totalEarned !== 'number') this.totalEarned = 0;
    if (typeof this.masterEndingSeen !== 'boolean') this.masterEndingSeen = false;

    const defaultRaw = {
      flour:        { low: 100, mid: 0, high: 0 },
      redbean:      { low: 100, mid: 0, high: 0 },
      cream:        { low: 50,  mid: 0, high: 0 },
      pizza:        { low: 0,   mid: 0, high: 0 },
      octopus:      { low: 0,   mid: 0, high: 0 },
      shrimp:       { low: 0,   mid: 0, high: 0 },
      odengPack:    { low: 1,   mid: 0, high: 0 },
      hotteokSugar: { low: 0,   mid: 0, high: 0 },
      melonSyrup:   { low: 0,   mid: 0, high: 0 },
      strawSyrup:   { low: 0,   mid: 0, high: 0 },
      chocoSyrup:   { low: 0,   mid: 0, high: 0 },
      milkMix:      { low: 0,   mid: 0, high: 0 },
      firewood: 1,
      ice: 0
    };
    if (!this.rawMaterials) this.rawMaterials = {};
    Object.keys(defaultRaw).forEach((k) => {
      if (this.rawMaterials[k] === undefined) {
        this.rawMaterials[k] = JSON.parse(JSON.stringify(defaultRaw[k]));
      } else if (typeof defaultRaw[k] === 'object') {
        ['low', 'mid', 'high'].forEach((g) => {
          if (typeof this.rawMaterials[k][g] !== 'number') this.rawMaterials[k][g] = 0;
        });
      }
    });

    const defaultPrep = {
      mainPanType: 'bungeo',
      batterAmount: 0, batterViscosity: 53, batterQuality: 0,
      redbeanTub: 0, redbeanQuality: 0,
      creamTub: 0, creamQuality: 0,
      pizzaTub: 0, pizzaQuality: 0,
      octopusTub: 0, octopusQuality: 0,
      shrimpTub: 0, shrimpQuality: 0,
      odengSkewers: 0, odengQuality: 0,
      hotteokSugarTub: 0, hotteokQuality: 0,
      shavedIceBowls: 0,
      melonTub: 0, melonQuality: 1,
      strawTub: 0, strawQuality: 1,
      chocoTub: 0, chocoQuality: 1,
      icecreamMixCups: 0, icecreamQuality: 1
    };
    if (!this.prepared) this.prepared = {};
    Object.keys(defaultPrep).forEach((k) => {
      if (this.prepared[k] === undefined) this.prepared[k] = defaultPrep[k];
    });

    // 타코야끼 판 미해금 시 안전하게 붕어빵 틀로 복귀
    if (!this.unlocks.takoyaki && this.prepared.mainPanType === 'takoyaki') {
      this.prepared.mainPanType = 'bungeo';
    }
  },

  getMaxFridgeCapacity() {
    const baseByTier = [0, 700, 1200, 1900, 3000][this.truck.tier] || 700;
    const insBonus = ((this.truck.parts.insulation || 1) - 1) * 150;
    return baseByTier + insBonus;
  },

  getCurrentFridgeWeight() {
    this.ensureNewMenuSchema();
    const rm = this.rawMaterials;
    const sumGrade = (obj) => (obj ? (obj.low || 0) + (obj.mid || 0) + (obj.high || 0) : 0);

    const gramItems =
      sumGrade(rm.flour) +
      sumGrade(rm.redbean) +
      sumGrade(rm.cream) +
      sumGrade(rm.pizza) +
      sumGrade(rm.octopus) +
      sumGrade(rm.shrimp) +
      sumGrade(rm.hotteokSugar) +
      sumGrade(rm.melonSyrup) +
      sumGrade(rm.strawSyrup) +
      sumGrade(rm.chocoSyrup) +
      sumGrade(rm.milkMix);

    const odengWeight = sumGrade(rm.odengPack) * 50;
    const iceWeight = (rm.ice || 0) * 50;
    return gramItems + odengWeight + iceWeight;
  },

  getMaxCapacity(type) {
    const lv = this.containerLevels;
    if (type === 'kettle') return [0, 40, 60, 100, 150][lv.kettleLv] || 40;
    if (type === 'tub')    return [0, 40, 60, 100, 150][lv.tubLv] || 40;
    if (type === 'odeng')  return [0, 24, 36, 48, 60][lv.odengPotLv] || 24;
    if (type === 'tray')   return [0, 20, 30, 45, 70][lv.trayLv] || 20;
    if (type === 'cart')   return [0, 10, 15, 20, 30][lv.cartLv] || 10;
    return 15;
  },

  getGradePoint(grade) {
    if (grade === 'high') return 2;
    if (grade === 'mid') return 1;
    return 0;
  },

  getQualityBadge(qScore) {
    if (qScore >= 1.5) return { text: '★고급(+350원)', color: '#ffd166', priceBonus: 350 };
    if (qScore >= 0.7) return { text: '표준(+150원)', color: '#72efdd', priceBonus: 150 };
    return { text: '가성비(+0원)', color: '#adb5bd', priceBonus: 0 };
  }
};

const CalendarManager = {
  SEASONS: [
    {
      key: 'autumn', name: '가을', icon: '🍂', color: '#f4a261',
      weathers: [
        { id: 'sunny', name: '높고 푸른 가을날', icon: '☀️', bonusText: '나들이객 증가 (슈크림·피자 +25%)', martSaleBoost: 0, patienceDrainMult: 0.95, demandMult: { redbean: 1.1, cream: 1.25, pizza: 1.25, octopus: 1.15, shrimp: 1.15, odeng: 1.0, hotteok: 1.1 } },
        { id: 'windy', name: '쌀쌀한 가을바람', icon: '🌬️', bonusText: '따뜻한 어묵·호떡·팥붕 주문 +35%', martSaleBoost: 0.05, patienceDrainMult: 1.15, demandMult: { redbean: 1.35, cream: 1.0, pizza: 1.1, octopus: 1.2, shrimp: 1.2, odeng: 1.35, hotteok: 1.35 } },
        { id: 'rain',  name: '가을비 추적추적', icon: '🌧️', bonusText: '마트 특가 · 타코야끼·호떡 인기', martSaleBoost: 0.25, patienceDrainMult: 1.25, demandMult: { redbean: 1.15, cream: 1.0, pizza: 1.2, octopus: 1.3, shrimp: 1.3, odeng: 1.3, hotteok: 1.3 } }
      ]
    },
    {
      key: 'winter', name: '겨울', icon: '❄️', color: '#72efdd',
      weathers: [
        { id: 'cold',  name: '매서운 겨울 한파', icon: '🥶', bonusText: '붕어빵·어묵·호떡 인기 (+45%)', martSaleBoost: 0, patienceDrainMult: 1.3, demandMult: { redbean: 1.45, cream: 1.3, pizza: 1.35, octopus: 1.3, shrimp: 1.3, odeng: 1.5, hotteok: 1.5 } },
        { id: 'snow',  name: '펑펑 함박눈',      icon: '🌨️', bonusText: '팁 증가 · 길 미끄러움', martSaleBoost: 0.15, patienceDrainMult: 1.2, demandMult: { redbean: 1.4, cream: 1.4, pizza: 1.4, octopus: 1.35, shrimp: 1.35, odeng: 1.4, hotteok: 1.45 } },
        { id: 'clear', name: '맑은 겨울 햇살',   icon: '🌤️', bonusText: '모든 메뉴 인기 (+20%)', martSaleBoost: 0, patienceDrainMult: 1.0, demandMult: { redbean: 1.2, cream: 1.2, pizza: 1.2, octopus: 1.2, shrimp: 1.2, odeng: 1.2, hotteok: 1.2 } }
      ]
    },
    {
      key: 'spring', name: '봄', icon: '🌸', color: '#ffb3c6',
      weathers: [
        { id: 'blossom', name: '벚꽃 흩날리는 봄날', icon: '🌸', bonusText: '빙수·콘·타코야끼 인기 (+35%)', martSaleBoost: 0, patienceDrainMult: 0.85, demandMult: { redbean: 1.0, cream: 1.3, pizza: 1.25, octopus: 1.35, shrimp: 1.35, melon: 1.35, straw: 1.35, choco: 1.35, icecream: 1.35 } },
        { id: 'warm',    name: '포근한 봄바람',      icon: '🦋', bonusText: '손님이 느긋해요', martSaleBoost: 0.05, patienceDrainMult: 0.8, demandMult: { redbean: 1.0, cream: 1.2, pizza: 1.2, octopus: 1.2, shrimp: 1.2, melon: 1.25, straw: 1.25, choco: 1.25, icecream: 1.3 } }
      ]
    },
    {
      key: 'summer', name: '여름', icon: '🏖️', color: '#80ed99',
      weathers: [
        { id: 'heatwave', name: '폭염 주의보 발령!', icon: '🔥', bonusText: '빙수·콘 주문 폭주 (+60%)', martSaleBoost: 0.1, patienceDrainMult: 1.35, demandMult: { redbean: 0.8, cream: 1.0, pizza: 1.1, octopus: 1.2, shrimp: 1.2, melon: 1.65, straw: 1.65, choco: 1.65, icecream: 1.65 } },
        { id: 'tropical', name: '무더운 여름 햇살',  icon: '🌴', bonusText: '빙수·콘·타코야끼 인기', martSaleBoost: 0, patienceDrainMult: 1.15, demandMult: { redbean: 0.9, cream: 1.1, pizza: 1.15, octopus: 1.35, shrimp: 1.35, melon: 1.45, straw: 1.45, choco: 1.45, icecream: 1.45 } },
        { id: 'shower',   name: '시원한 여름 소나기', icon: '⛈️', bonusText: '마트 특가 · 타코야끼 인기', martSaleBoost: 0.3, patienceDrainMult: 1.2, demandMult: { redbean: 1.1, cream: 1.15, pizza: 1.25, octopus: 1.4, shrimp: 1.4, melon: 1.2, straw: 1.2, choco: 1.2, icecream: 1.2 } }
      ]
    }
  ],

  DAYS_OF_WEEK: ['월', '화', '수', '목', '금', '토', '일'],

  getCurrentSeason() {
    return this.SEASONS[GameState.date.seasonIndex % 4];
  },

  getDayOfWeek() {
    return this.DAYS_OF_WEEK[(GameState.date.dayCount - 1) % 7];
  },

  isWeekend() {
    const dow = this.getDayOfWeek();
    return dow === '토' || dow === '일';
  },

  isMarketDay() {
    return GameState.date.day === 5 || GameState.date.day === 10;
  },

  rollDailyEnvironment() {
    GameState.ensureNewMenuSchema();
    const season = this.getCurrentSeason();
    if (GameState.tomorrowWeather) {
      GameState.weather = GameState.tomorrowWeather;
    } else {
      GameState.weather = season.weathers[Math.floor(Math.random() * season.weathers.length)];
    }

    const nextSeasonIdx = GameState.date.day >= 10
      ? (GameState.date.seasonIndex + 1) % 4
      : GameState.date.seasonIndex;
    const nextSeasonObj = this.SEASONS[nextSeasonIdx];
    GameState.tomorrowWeather = nextSeasonObj.weathers[Math.floor(Math.random() * nextSeasonObj.weathers.length)];

    const randMult = () => Number((0.78 + Math.random() * 0.48).toFixed(2));
    const keys = [
      'flour', 'redbean', 'cream', 'pizza', 'octopus', 'shrimp',
      'odengPack', 'hotteokSugar', 'firewood',
      'melonSyrup', 'strawSyrup', 'chocoSyrup', 'milkMix', 'ice'
    ];
    keys.forEach((k) => {
      GameState.marketMultiplier[k] = randMult();
    });

    if (this.isMarketDay()) {
      GameState.marketMultiplier.flour = 0.75;
      GameState.marketMultiplier.redbean = 0.75;
    }
  }
};

const SignboardManager = {
  offCanvas: null,

  // ★ 간판 크기 = 트럭 등급으로 결정 (트럭 지붕에 도트 1:1로 그대로 올라감)
  //   꼬마 밴 40×18 → 1톤 52×22 → 2.5톤 64×26 → 대형 80×30
  TIER_SIZES: {
    1: { w: 40, h: 18 },
    2: { w: 52, h: 22 },
    3: { w: 64, h: 26 },
    4: { w: 80, h: 30 }
  },

  sizeForTier(tier) {
    return this.TIER_SIZES[tier] || this.TIER_SIZES[1];
  },

  // 지금 트럭 등급과 간판 크기가 다르면 그림은 가운데 보존한 채 크기만 맞춤
  ensureTierSize() {
    const sz = this.sizeForTier(GameState.truck.tier);
    const valid = Array.isArray(GameState.signPixels) && GameState.signPixels.length === GameState.signW * GameState.signH;
    if (!valid) {
      this.createDefaultArt(sz.w, sz.h);
    } else if (GameState.signW !== sz.w || GameState.signH !== sz.h) {
      this.resizeKeepCenter(sz.w, sz.h);
      return;
    }
    this.rebuildStamp();
  },

  initSignboard() {
    this.ensureTierSize();
  },

  createDefaultArt(w, h) {
    GameState.signW = w;
    GameState.signH = h;
    GameState.signPixels = new Array(w * h).fill('#181424');

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (y === 0 || y === h - 1 || x === 0 || x === w - 1) {
          GameState.signPixels[y * w + x] = (x + y) % 2 === 0 ? '#ffbe0b' : '#fb5607';
        }
      }
    }

    const cx = Math.floor(w / 2);
    const cy = Math.floor(h / 2);
    const fishH = Math.max(3, Math.min(5, Math.floor(h / 2) - 3));
    for (let dy = -fishH; dy <= fishH; dy++) {
      for (let dx = -9; dx <= 9; dx++) {
        const py = cy + dy;
        const px = cx + dx;
        if (px <= 1 || px >= w - 2 || py <= 1 || py >= h - 2) continue;

        if (dx >= -8 && dx <= 4 && (dx * dx) / 36 + (dy * dy) / 16 <= 1) {
          GameState.signPixels[py * w + px] = '#ffbe0b';
          if (dy === -4 || dy === 4 || dx === -8) {
            GameState.signPixels[py * w + px] = '#fb5607';
          }
        }
        if (dx > 4 && dx <= 9 && Math.abs(dy) <= dx - 3) {
          GameState.signPixels[py * w + px] = '#fb5607';
        }
      }
    }
    GameState.signPixels[(cy - 1) * w + (cx - 5)] = '#181424';
  },

  resizeKeepCenter(newW, newH) {
    const oldW = GameState.signW;
    const oldH = GameState.signH;
    const oldPixels = GameState.signPixels.slice();

    const nextPixels = new Array(newW * newH).fill('#181424');
    const offsetX = Math.floor((newW - oldW) / 2);
    const offsetY = Math.floor((newH - oldH) / 2);

    for (let y = 0; y < oldH; y++) {
      for (let x = 0; x < oldW; x++) {
        // 예전 간판의 바깥 테두리는 옮기지 않음 (새 크기 바깥에 테두리를 다시 그림 → 테두리가 겹겹이 쌓이지 않게)
        if (y === 0 || y === oldH - 1 || x === 0 || x === oldW - 1) continue;
        const nx = x + offsetX;
        const ny = y + offsetY;
        if (nx >= 0 && nx < newW && ny >= 0 && ny < newH) {
          nextPixels[ny * newW + nx] = oldPixels[y * oldW + x];
        }
      }
    }

    for (let y = 0; y < newH; y++) {
      for (let x = 0; x < newW; x++) {
        if (y === 0 || y === newH - 1 || x === 0 || x === newW - 1) {
          nextPixels[y * newW + x] = (x + y) % 2 === 0 ? '#ffbe0b' : '#fb5607';
        }
      }
    }

    GameState.signW = newW;
    GameState.signH = newH;
    GameState.signPixels = nextPixels;
    this.rebuildStamp();
  },

  rebuildStamp() {
    const w = GameState.signW;
    const h = GameState.signH;
    if (!this.offCanvas) {
      this.offCanvas = document.createElement('canvas');
    }
    this.offCanvas.width = w;
    this.offCanvas.height = h;
    const ctx = this.offCanvas.getContext('2d');
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        ctx.fillStyle = GameState.signPixels[y * w + x] || '#181424';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  },

  drawOnTruck(ctx, x, y, drawW, drawH) {
    if (!this.offCanvas) this.rebuildStamp();
    ctx.fillStyle = '#495057';
    ctx.fillRect(x + 8, y + drawH, 4, 6);
    ctx.fillRect(x + drawW - 12, y + drawH, 4, 6);

    ctx.fillStyle = '#0d0b14';
    ctx.fillRect(x - 2, y - 2, drawW + 4, drawH + 4);

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.offCanvas, x, y, drawW, drawH);
  }
};

const ModalManager = {
  NIGHT_QUOTES: [
    { icon: '🌙', text: '오늘 하루도 정말 고생 많으셨습니다!<br/>당신이 구워낸 따뜻한 간식 하나가 누군가에겐 하루를 버티게 해준 행복이었습니다.' },
    { icon: '✨', text: '노을빛 트럭의 불이 꺼지고 밤하늘에 별이 뜹니다.<br/>실수하고 태워버린 순간들도 모두 대박 맛집을 만드는 소중한 레시피가 될 거예요.' },
    { icon: '🍵', text: '따뜻한 차 한 잔 마시며 다리를 쭉 뻗어보세요.<br/>조금 느려도 괜찮습니다. 성실하게 문을 여는 당신의 트럭은 이미 동네의 명물입니다!' },
    { icon: '🌟', text: '꿈꾸던 드림카가 한 걸음 더 가까워졌어요.<br/>차곡차곡 쌓인 동전 소리와 손님들의 웃음소리를 자장가 삼아 푹 쉬세요!' },
    { icon: '🏮', text: '거리의 가로등 불빛 아래 오늘 장사도 무사히 끝났습니다.<br/>내일은 더 반가운 단골손님들이 당신의 트럭을 찾아올 거예요.' },
    { icon: '🧤', text: '불판 앞에서 바쁘게 움직인 당신의 두 손이 참 아름답습니다.<br/>오늘 밤만큼은 아무 걱정 말고 포근한 꿈을 꾸세요.' },
    { icon: '🎶', text: '보글보글 어묵 국물 소리와 고소한 반죽 냄새가 골목에 남았습니다.<br/>내일 아침도 상쾌한 바람과 함께 힘차게 출발해 봐요!' },
    { icon: '🍀', text: '작은 트럭에서 시작된 당신의 정성이 온 동네를 따뜻하게 물들이고 있습니다.<br/>내일은 오늘보다 더 기분 좋은 행운이 기다리고 있을 거예요!' },
    { icon: '🏡', text: '차고의 셔터를 내리고 편안한 휴식을 맞이할 시간입니다.<br/>오늘 흘린 땀방울만큼 내일의 보람도 두 배로 찾아올 거예요.' },
    { icon: '🌅', text: '가장 어두운 밤이 지나면 언제나 따뜻한 아침 해가 떠오릅니다.<br/>오늘 하루도 최선을 다한 당신에게 박수를 보냅니다!' }
  ],

  ensureModalDOM() {
    let overlay = document.getElementById('customGameModal');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'customGameModal';
      overlay.className = 'pixel-modal-overlay hidden';
      document.getElementById('gameViewport').appendChild(overlay);
    }
    return overlay;
  },

  alert(message, onOk = null, title = '📢 알림') {
    const overlay = this.ensureModalDOM();
    overlay.className = 'pixel-modal-overlay';
    overlay.innerHTML = `
      <div class="pixel-modal-card">
        <div class="pixel-modal-header">${title}</div>
        <div class="pixel-modal-body">${message.replace(/\n/g, '<br/>')}</div>
        <div class="pixel-modal-footer">
          <button class="pixel-btn primary" id="modalBtnOk" style="min-width:120px; padding:10px 18px;">
            확인
          </button>
        </div>
      </div>
    `;
    document.getElementById('modalBtnOk').onclick = () => {
      SoundManager.playSFX('click');
      overlay.classList.add('hidden');
      if (onOk) onOk();
    };
  },

  confirm(message, onYes = null, onNo = null, title = '❓ 확인') {
    const overlay = this.ensureModalDOM();
    overlay.className = 'pixel-modal-overlay';
    overlay.innerHTML = `
      <div class="pixel-modal-card">
        <div class="pixel-modal-header">${title}</div>
        <div class="pixel-modal-body">${message.replace(/\n/g, '<br/>')}</div>
        <div class="pixel-modal-footer">
          <button class="pixel-btn green" id="modalBtnYes" style="min-width:110px; padding:10px 16px;">
            네
          </button>
          <button class="pixel-btn" id="modalBtnNo" style="min-width:110px; padding:10px 16px;">
            아니요
          </button>
        </div>
      </div>
    `;
    document.getElementById('modalBtnYes').onclick = () => {
      SoundManager.playSFX('click');
      overlay.classList.add('hidden');
      if (onYes) onYes();
    };
    document.getElementById('modalBtnNo').onclick = () => {
      SoundManager.playSFX('click');
      overlay.classList.add('hidden');
      if (onNo) onNo();
    };
  },

  showUpgradeCelebration(title, truckTier, benefitLines, onOk = null) {
    SoundManager.playSFX('fanfare');
    const overlay = this.ensureModalDOM();
    overlay.className = 'pixel-modal-overlay';

    const listHTML = benefitLines.map((line) => `<div class="upg-benefit-item">✨ ${line}</div>`).join('');

    overlay.innerHTML = `
      <div class="pixel-modal-card upg-celebration-card">
        <div class="pixel-modal-header" style="font-size:28px; color:var(--tx-good); margin-top:4px;">${title}</div>
        <canvas id="upgPopupTruckCanvas" width="260" height="125"></canvas>
        <div class="upg-benefit-box">${listHTML}</div>
        <div class="pixel-modal-footer" style="margin-top:12px;">
          <button class="pixel-btn green" id="modalBtnCelebOk" style="width:100%; padding:12px; font-size:26px;">
            👍 좋아요
          </button>
        </div>
      </div>
    `;

    const cvs = document.getElementById('upgPopupTruckCanvas');
    if (cvs) {
      const ctx = cvs.getContext('2d');
      ctx.fillStyle = '#14101d';
      ctx.fillRect(0, 0, cvs.width, cvs.height);
      ctx.fillStyle = '#2d2342';
      ctx.fillRect(0, 95, cvs.width, 30);

      const tx = 70, ty = 46;
      const dispW = Math.min(120, Math.round(GameState.signW * 1.25));
      const dispH = Math.min(44, Math.round(GameState.signH * 1.25));
      SignboardManager.drawOnTruck(ctx, tx + 45 - Math.floor(dispW / 2), ty - dispH - 3, dispW, dispH);

      const bodyW = 90 + (truckTier - 1) * 10;
      ctx.fillStyle = GameState.truck.bodyColor || '#f4ebd0';
      ctx.fillRect(tx, ty, bodyW, 48);
      ctx.fillStyle = GameState.truck.stripeColor || '#0B4094';
      ctx.fillRect(tx, ty + 32, bodyW, 16);
      ctx.fillStyle = '#e5dac0';
      ctx.fillRect(tx + bodyW, ty + 14, 24, 34);
      ctx.fillStyle = GameState.truck.stripeColor || '#0B4094';
      ctx.fillRect(tx + bodyW, ty + 32, 24, 16);
      ctx.fillStyle = '#ff9f1c';
      ctx.fillRect(tx + 10, ty + 8, bodyW - 20, 18);
      ctx.fillStyle = '#111';
      ctx.fillRect(tx + 12, ty + 42, 18, 10);
      ctx.fillRect(tx + bodyW - 10, ty + 42, 18, 10);
    }

    document.getElementById('modalBtnCelebOk').onclick = () => {
      SoundManager.playSFX('click');
      overlay.classList.add('hidden');
      if (onOk) onOk();
    };
  },

  // 🏆 최종 목표 달성: 대한민국 전설의 푸드트럭 명인 인증서 팝업
  showMasterEndingModal(onOk = null) {
    SoundManager.playSFX('fanfare');
    GameState.masterEndingSeen = true;
    SaveManager.saveGame();

    const d = GameState.date;
    this.showUpgradeCelebration(
      '🏆 푸드트럭 명인이 됐어요!',
      4,
      [
        `${d.dayCount}일 만에 모두 이뤘어요`,
        `👑 드림카와 모든 메뉴`,
        `🗺️ 네 도시 모두, 입소문 ${GameState.reputation}`,
        `💖 장사는 계속할 수 있어요`
      ],
      onOk
    );
  },

  runSleepTransition(nextDayTitle, nextDayBody, onComplete) {
    let sleepRoot = document.getElementById('sleepCinematicRoot');
    if (!sleepRoot) {
      sleepRoot = document.createElement('div');
      sleepRoot.id = 'sleepCinematicRoot';
      sleepRoot.className = 'sleep-cinematic-root hidden';
      document.getElementById('gameViewport').appendChild(sleepRoot);
    }

    const q = this.NIGHT_QUOTES[Math.floor(Math.random() * this.NIGHT_QUOTES.length)];
    sleepRoot.classList.remove('hidden');

    sleepRoot.innerHTML = `
      <div class="sleep-black-curtain" id="sleepBlackCurtain"></div>

      <div class="sleep-quote-box" id="sleepQuoteBox">
        <div class="sleep-quote-icon">${q.icon}</div>
        <div class="sleep-quote-text">${q.text}</div>
      </div>

      <div class="morning-wakeup-popup hidden" id="morningWakeupPopup"
        style="position:absolute; left:50%; top:50%; transform:translate(-50%, -50%); margin:0;">
        <div style="font-size:34px; margin-bottom:6px;">🌅</div>
        <h3 style="font-size:21px; color:var(--tx-gold); margin-bottom:8px;">${nextDayTitle}</h3>
        <p style="font-size:max(calc(13px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-sub); line-height:1.6; margin-bottom:16px;">
          ${nextDayBody.replace(/\n/g, '<br/>')}
        </p>
        <button class="pixel-btn primary" id="btnWakeUpConfirm" style="width:100%; font-size:calc(16px * var(--fs, 1)); padding:13px;">
          ☀️ 상쾌하게 아침 일과 시작하기 ▶
        </button>
      </div>
    `;

    const curtain = document.getElementById('sleepBlackCurtain');
    const quoteBox = document.getElementById('sleepQuoteBox');
    const wakeupPopup = document.getElementById('morningWakeupPopup');

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (curtain) curtain.classList.add('darken');
      });
    });

    setTimeout(() => {
      if (quoteBox) quoteBox.classList.add('show');
    }, 2500);

    setTimeout(() => {
      if (quoteBox) {
        quoteBox.classList.remove('show');
        quoteBox.classList.add('hide');
      }
    }, 4700);

    setTimeout(() => {
      if (quoteBox) quoteBox.classList.add('hidden');
      UIHeader.show('🌅 아침 브리핑');
      const stage = document.getElementById('stageContainer');
      if (stage) IntroScene.renderMorningBackdrop(stage);

      if (curtain) {
        curtain.classList.remove('darken');
        curtain.classList.add('brighten');
      }
    }, 5300);

    setTimeout(() => {
      if (wakeupPopup) {
        wakeupPopup.classList.remove('hidden');
        SoundManager.playSFX('coin');
        const btn = document.getElementById('btnWakeUpConfirm');
        if (btn) {
          btn.onclick = () => {
            SoundManager.playSFX('click');
            sleepRoot.classList.add('hidden');
            if (onComplete) onComplete();
          };
        }
      }
    }, 7500);
  }
};

const SaveManager = {
  SAVE_KEY: 'SUNSET_BUNGEO_TYCOON_V4_SAVE',

  saveGame() {
    try {
      GameState.ensureNewMenuSchema();
      const payload = {
        date: GameState.date,
        money: GameState.money,
        reputation: GameState.reputation,
        totalServed: GameState.totalServed,
        totalEarned: GameState.totalEarned,
        masterEndingSeen: GameState.masterEndingSeen,
        playerName: GameState.playerName || '',
        currentCity: GameState.currentCity,
        currentCityKey: GameState.currentCityKey,
        unlocks: GameState.unlocks,
        unlockedCities: GameState.unlockedCities,
        rawMaterials: GameState.rawMaterials,
        prepared: GameState.prepared,
        containerLevels: GameState.containerLevels,
        truck: GameState.truck,
        signW: GameState.signW,
        signH: GameState.signH,
        signPixels: GameState.signPixels,
        resumeScene: GameState.resumeScene,
        dailyExpenses: GameState.dailyExpenses,
        selectedSpot: GameState.selectedSpot,
        weather: GameState.weather,
        tomorrowWeather: GameState.tomorrowWeather,
        marketMultiplier: GameState.marketMultiplier,
        story: GameState.story || null
      };
      localStorage.setItem(this.SAVE_KEY, JSON.stringify(payload));
    } catch (e) {
      console.warn('Save failed:', e);
    }
  },

  loadGame() {
    try {
      const raw = localStorage.getItem(this.SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (data.date) GameState.date = data.date;
      if (typeof data.money === 'number') GameState.money = data.money;
      if (typeof data.reputation === 'number') GameState.reputation = data.reputation;
      if (typeof data.totalServed === 'number') GameState.totalServed = data.totalServed;
      if (typeof data.totalEarned === 'number') GameState.totalEarned = data.totalEarned;
      if (typeof data.masterEndingSeen === 'boolean') GameState.masterEndingSeen = data.masterEndingSeen;
      GameState.playerName = typeof data.playerName === 'string' ? data.playerName : '';
      if (data.currentCity) GameState.currentCity = data.currentCity;
      if (data.currentCityKey) GameState.currentCityKey = data.currentCityKey;
      if (data.unlocks) GameState.unlocks = data.unlocks;
      if (data.unlockedCities) GameState.unlockedCities = data.unlockedCities;
      if (data.rawMaterials) GameState.rawMaterials = data.rawMaterials;
      if (data.prepared) GameState.prepared = data.prepared;
      if (data.containerLevels) GameState.containerLevels = data.containerLevels;
      if (data.truck) GameState.truck = data.truck;
      if (data.signW && data.signH && Array.isArray(data.signPixels)) {
        GameState.signW = data.signW;
        GameState.signH = data.signH;
        GameState.signPixels = data.signPixels;
      }
      GameState.resumeScene = data.resumeScene === 'night' ? 'night' : 'morning';
      if (data.dailyExpenses) GameState.dailyExpenses = data.dailyExpenses;
      if (data.selectedSpot) GameState.selectedSpot = data.selectedSpot;
      // 날씨·시세는 저장된 값을 그대로 복원 (이어하기로 시세 다시 뽑기 방지)
      this.hasSavedEnvironment = Boolean(data.weather && data.marketMultiplier);
      if (data.weather) GameState.weather = data.weather;
      if (data.tomorrowWeather) GameState.tomorrowWeather = data.tomorrowWeather;
      if (data.marketMultiplier) GameState.marketMultiplier = data.marketMultiplier;
      GameState.story = data.story && typeof data.story === 'object' ? data.story : null;
      GameState.ensureNewMenuSchema();
      SignboardManager.rebuildStamp();
      return true;
    } catch (e) {
      return false;
    }
  },

  getSaveSummary() {
    try {
      const raw = localStorage.getItem(this.SAVE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  },

  resetSave() {
    localStorage.removeItem(this.SAVE_KEY);
    location.reload();
  }
};

// SoundManager(효과음·배경음악)는 js/sound.js 에 있습니다

const TimeManager = {
  timerId: null,
  isPaused: true,

  startClock() {
    this.isPaused = false;
    UIHeader.update();
    if (this.timerId) return;
    this.timerId = setInterval(() => {
      if (this.isPaused) return;
      GameState.timeMinutes += 2;
      UIHeader.update();
    }, 1000);
  },

  stopClock() {
    this.isPaused = true;
    UIHeader.update();
  },

  // 장사는 오후 1시에 문을 엶 (노을을 보면서 장사하도록).
  // timeMinutes(실제 흐른 시간)는 그대로 두고 '보이는 시각'만 바꿔서, 장사하는 길이와 손님 수는 변하지 않음
  OPEN_AT: 780,    // 보이는 여는 시각 13:00
  CLOSE_AT: 1380,  // 닫는 시각 23:00
  opened: null,

  openShop() {
    this.opened = { day: GameState.date.dayCount, at: GameState.timeMinutes };
    UIHeader.update();
  },

  // 화면에 보이는 시각 (시계 · 하늘색)
  now() {
    const t = GameState.timeMinutes, o = this.opened;
    if (!o || o.day !== GameState.date.dayCount || t < o.at || o.at >= this.OPEN_AT) return t;
    return Math.floor(this.OPEN_AT + (t - o.at) * (this.CLOSE_AT - this.OPEN_AT) / (this.CLOSE_AT - o.at));
  },

  addMinutes(mins) {
    GameState.timeMinutes += mins;
    UIHeader.update();
  },

  formatTime(totalMins) {
    const h = Math.floor(totalMins / 60) % 24;
    const m = totalMins % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
};

const UIHeader = {
  show(phaseTitle) {
    const bar = document.getElementById('globalTopBar');
    if (bar) bar.classList.remove('hidden');
    const phaseEl = document.getElementById('topPhaseText');
    if (phaseEl) {
      if (phaseTitle) phaseEl.textContent = phaseTitle;
      phaseEl.style.display = 'none';
    }
    this.update();
  },

  hide() {
    const bar = document.getElementById('globalTopBar');
    if (bar) bar.classList.add('hidden');
  },

  update() {
    const season = CalendarManager.getCurrentSeason();
    const dow = CalendarManager.getDayOfWeek();
    const d = GameState.date;
    const w = GameState.weather;

    const sEl = document.getElementById('topDateText');
    if (sEl) sEl.textContent = `${season.icon} ${d.year}년차 ${season.name} ${d.day}일(${dow})`;

    const cEl = document.getElementById('topClockText');
    if (cEl) {
      cEl.textContent = `${TimeManager.isPaused ? '⏸️' : '⏰'} ${TimeManager.formatTime(TimeManager.now())}`;
    }

    const wEl = document.getElementById('topWeatherText');
    if (wEl) wEl.innerHTML = `${w.icon} ${w.name}<small>${w.bonusText}</small>`;

    const mEl = document.getElementById('topMoneyText');
    if (mEl) mEl.textContent = GameState.money.toLocaleString();
  }
};

const SceneManager = {
  currentScene: 'intro',

  changeScene(sceneName) {
    this.currentScene = sceneName;
    const stage = document.getElementById('stageContainer');
    if (!stage) return;

    GameState.ensureNewMenuSchema();

    if (sceneName === 'intro') {
      UIHeader.hide();
      IntroScene.render(stage);
    } else if (sceneName === 'menu') {
      UIHeader.hide();
      IntroScene.renderMenu(stage);
    } else if (sceneName === 'dayCard') {
      UIHeader.show('🌅 아침 브리핑');
      IntroScene.renderDayCard(stage);
    } else if (sceneName === 'mart') {
      UIHeader.show('🛒 동네 마트');
      MartScene.render(stage);
    } else if (sceneName === 'prep') {
      UIHeader.show('🥣 재료 손질');
      PrepScene.render(stage);
    } else if (sceneName === 'drive') {
      DriveScene.render(stage);
    } else if (sceneName === 'shop') {
      ShopScene.render(stage);
    } else if (sceneName === 'night') {
      NightScene.render(stage);
    }
  }
};

SignboardManager.initSignboard();
CalendarManager.rollDailyEnvironment();