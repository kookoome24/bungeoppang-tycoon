/* =========================================================
   [9~10단계 최종 완성본] js/night.js
   - 전체 선택(Ctrl+A) 후 그대로 덮어쓰기(Ctrl+V) 하시면 됩니다.
   - 취침 연출: [2.5초 페이드아웃 ➔ 위로 문구 ➔ 2.2초 페이드인 ➔ 정중앙 팝업 단독 등장 ➔ 확인 클릭 시 달력 표시]
   - 보관통 확장 탭 및 영수증의 '슬러시' 잔재 완전 제거
   ========================================================= */

ModalManager.NIGHT_QUOTES = [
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
];

ModalManager.runSleepTransition = function (nextDayTitle, nextDayBody, onComplete) {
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

  // [1단계: 0.0초 ~ 2.5초] 2.5초 동안 서서히 어두워지는 페이드아웃
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (curtain) curtain.classList.add('darken');
    });
  });

  // [2단계: 2.5초 ~ 4.7초] 완전히 어두워진 뒤 정중앙에 위로 문구 등장
  setTimeout(() => {
    if (quoteBox) quoteBox.classList.add('show');
  }, 2500);

  // [2-2단계: 4.7초] 위로 문구 서서히 사라짐
  setTimeout(() => {
    if (quoteBox) {
      quoteBox.classList.remove('show');
      quoteBox.classList.add('hide');
    }
  }, 4700);

  // [3단계: 5.3초 ~ 7.5초] 문구 박스를 완전히 숨기고, 깨끗한 아침 배경으로 2.2초 동안 페이드인!
  setTimeout(() => {
    if (quoteBox) quoteBox.classList.add('hidden');

    UIHeader.show('🌅 아침 브리핑');
    const stage = document.getElementById('stageContainer');
    // 커튼이 걷히면 분홍빛 새벽 거리가 밝아옴 (오늘 계절 가로수·날씨 반영)
    if (stage) IntroScene.renderMorningBackdrop(stage);

    if (curtain) {
      curtain.classList.remove('darken');
      curtain.classList.add('brighten');
    }
  }, 5300);

  // [4단계: 7.5초] 페이드인이 끝나 밝아진 뒤, 화면 정중앙에 아침 팝업 단독 등장!
  setTimeout(() => {
    if (wakeupPopup) {
      wakeupPopup.classList.remove('hidden');
      SoundManager.playSFX('coin');
      const btn = document.getElementById('btnWakeUpConfirm');
      if (btn) {
        btn.onclick = () => {
          SoundManager.playSFX('click');
          sleepRoot.classList.add('hidden');
          // 확인 버튼을 눌렀을 때 달력과 오늘의 브리핑 정보가 나타남!
          if (onComplete) onComplete();
        };
      }
    }
  }, 7500);
};

const NightScene = {
  subPhase: 'receipt',    // 'receipt' | 'garage'
  garageTab: 'tuning',    // 'tuning' | 'container' | 'signboard'
  selectedColor: '#ffbe0b',
  brushSize: 1,
  isDrawingSign: false,
  lastGridX: null,
  lastGridY: null,
  wasteSettledToday: false,

  PALETTE: [
    '#181424', '#ffffff', '#ffbe0b', '#fb5607', '#ff006e',
    '#8338ec', '#3a86ff', '#00b4d8', '#80ed99', '#adb5bd'
  ],

  TRUCK_TIERS: {
    1: { name: 'Lv.1 꼬마 경형 푸드트럭', reqPartLv: 1, cost: 0,     fridge: 700,  desc: '아담하지만 정겨운 첫 시작용 푸드트럭' },
    2: { name: 'Lv.2 1톤 포터 스탠다드',  reqPartLv: 2, cost: 84000, fridge: 1200, desc: '모든 부품 Lv.2 달성 시 출고 가능! 냉장고와 간판이 넓어집니다.' },
    3: { name: 'Lv.3 1.5톤 윙바디 스페셜', reqPartLv: 3, cost: 196000, fridge: 1900, desc: '모든 부품 Lv.3 달성 시 출고 가능! 멀리서도 눈에 띄는 중형 푸드트럭.' },
    4: { name: 'Lv.4 2.5톤 메가 드림카',   reqPartLv: 4, cost: 385000, fridge: 3000, desc: '모든 부품 Lv.4 풀튜닝 마스터 시 해금되는 전설의 붕어빵 드림카!' }
  },

  PART_SPECS: [
    {
      key: 'engine',
      name: '🚀 고출력 터보 엔진',
      desc: '도시 이동 시간 단축 & 7단계 명당 선점 주행 속도 증가',
      baseCost: 8800,
      getBenefit: (oldLv, newLv) => [
        `엔진 등급 상승: Lv.${oldLv} ➔ Lv.${newLv}`,
        `도시 이동 소요 시간: -${(oldLv - 1) * 6}분 ➔ -${(newLv - 1) * 6}분 추가 단축!`,
        `7단계 명당 레이스 주행 최고 속도 +22% 향상!`
      ]
    },
    {
      key: 'tires',
      name: '🛞 사계절 광폭 타이어',
      desc: '주유비/통행료 12%씩 할인 & Lv.2부터 국도 악천후 서행 무시!',
      baseCost: 8000,
      getBenefit: (oldLv, newLv) => [
        `타이어 등급 상승: Lv.${oldLv} ➔ Lv.${newLv}`,
        `타 지역 이동 주유비·통행료 할인율: ${(oldLv - 1) * 12}% ➔ ${(newLv - 1) * 12}%`,
        newLv === 2 ? `☔ 국도 주행 시 눈·비 미끄러짐 지연(+25분) 완전 면역 해금!` : `타이어 접지력 및 내구성 한 단계 강화!`
      ]
    },
    {
      key: 'burner',
      name: '🔥 테프론 코팅 화구',
      desc: '붕어빵·타코야끼·호떡 익는 속도 향상 & 과열 방지',
      baseCost: 10000,
      getBenefit: (oldLv, newLv) => [
        `코팅 화구 등급 상승: Lv.${oldLv} ➔ Lv.${newLv}`,
        `철판 조리 화력 +20% 상승 (더 빠르게 황금 2배 구간 도달!)`,
        `테프론 코팅 강화로 78% 이후 과열되어 타버리는 속도 감소!`
      ]
    },
    {
      key: 'paint',
      name: '✨ 프리미엄 외형 광택',
      desc: '행인 호객 확률 증가 & 대기 손님 인내심 감소율 방어',
      baseCost: 8800,
      getBenefit: (oldLv, newLv) => [
        `외형 광택 등급 상승: Lv.${oldLv} ➔ Lv.${newLv}`,
        `지나가는 행인이 내 트럭 앞에 멈춰 주문할 확률 +${(newLv - 1) * 4}% 증가!`,
        `줄 서 있는 손님의 대기 인내심 감소 속도 ${(newLv - 1) * 10}% 완화!`
      ]
    },
    {
      key: 'fan',
      name: '📢 고성능 환풍기·앰프',
      desc: '고소한 냄새 확산으로 거리 행인 걸음 속도 및 유입 증가',
      baseCost: 7200,
      getBenefit: (oldLv, newLv) => [
        `환풍기·앰프 등급 상승: Lv.${oldLv} ➔ Lv.${newLv}`,
        `고소한 냄새 확산으로 거리 행인 이동 속도 +${(newLv - 1) * 15}% 가속!`,
        `손님 회전율이 빨라져 시간당 주문 건수 상승!`
      ]
    },
    {
      key: 'insulation',
      name: '🧱 고밀도 차체 단열재',
      desc: '트럭 냉장고 용량(+150g) 추가 확장 & 난로/냉풍기 연료 절약',
      baseCost: 7600,
      getBenefit: (oldLv, newLv) => [
        `차체 단열재 등급 상승: Lv.${oldLv} ➔ Lv.${newLv}`,
        `❄️ 트럭 냉장고 최대 보관 용량 +150g 즉시 추가 확장!`,
        `🪵 장작 난로 & 🧊 얼음 냉풍기 연료 지속 시간 +20% 연장!`
      ]
    }
  ],

  CONTAINER_SPECS: [
    { key: 'kettleLv',   type: 'kettle', unit: '회분', name: '🫖 반죽 주전자 확장',          desc: '붕어빵·타코야끼·호떡에 쓰는 반죽 일일 최대 적재 횟수 증가', costs: [0, 6000, 13000, 24000] },
    { key: 'tubLv',      type: 'tub',    unit: '개분', name: '🫘 속재료·시럽 스텐통 확장',    desc: '붕어앙금(3종)·타코속(2종)·호떡꿀소·빙수시럽 최대 적재량 증가', costs: [0, 6000, 13000, 24000] },
    { key: 'odengPotLv', type: 'odeng',  unit: '개',   name: '🍢 어묵·소프트콘 탱크 확장',    desc: '겨울 어묵(1봉=12꼬치) 및 여름 소프트콘 원액 일일 적재 수량 증가', costs: [0, 5000, 11000, 20000] },
    { key: 'trayLv',     type: 'tray',   unit: '개',   name: '♨️ 스텐 보온·보냉 트레이 확장', desc: '본 영업 중 메뉴별로 미리 만들어 쌓아둘 수 있는 최대 한도 증가', costs: [0, 7000, 15000, 27500] },
    { key: 'cartLv',     type: 'cart',   unit: '칸',   name: '🛒 마트 카트 베어링 개조',      desc: '마트 장바구니 최대 칸수 증가 & 물건을 담아도 이동 속도 저하 완화', costs: [0, 4500, 9500, 17500] }
  ],

  // ★ 설비·레시피 해금 5종 (state.js unlocks 키와 1:1 대응)
  UNLOCK_SPECS: [
    { key: 'pizza',      name: '🍕 특선 피자붕어빵 레시피',      cost: 36000,  desc: '마트에서 피자앙금 구매 가능 + 붕어빵 피자 속재료 사용' },
    { key: 'hotteok',    name: '🥞 겨울 호떡 철판 & 누르개 세트', cost: 60000, desc: '가을·겨울 호떡꿀설탕 구매 + 영업 중 호떡(8구) 판매' },
    { key: 'bingsuPlus', name: '🍓 프리미엄 딸기·초코빙수 레시피', cost: 72000, desc: '봄·여름 딸기·초코 시럽 구매 + 과일빙수 3맛 판매' },
    { key: 'takoyaki',   name: '🐙 타코야끼 8구 주물판 & 문어·새우', cost: 108000, desc: '손질문어·새우 구매 + 메인 철판을 타코야끼 판으로 교체 가능' },
    { key: 'icecream',   name: '🍦 여름 소프트콘 급속냉각기',     cost: 132000, desc: '봄·여름 우유원액 구매 + 영업 중 소프트콘(8칸) 판매' }
  ],

  // ★ 4대 도시 영업 허가증 (농촌은 기본 오픈)
  CITY_PERMIT_SPECS: [
    { key: 'school',   name: '🏫 열정 학군지 대학가 허가증', reqRep: 35,  reqTier: 1, cost: 48000 },
    { key: 'downtown', name: '🏢 번화가 오피스 도심 허가증', reqRep: 90,  reqTier: 2, cost: 132000 },
    { key: 'beach',    name: '🏖️ 노을 해변 & 야시장 허가증', reqRep: 180, reqTier: 3, cost: 270000 }
  ],

  COLOR_THEMES: [
    { name: '클래식 크림블루', body: '#f4ebd0', stripe: '#0B4094' },
    { name: '단팥 버건디골드', body: '#f8edeb', stripe: '#9b2226' },
    { name: '민트 초코트럭',   body: '#d8f3dc', stripe: '#2d6a4f' },
    { name: '노을빛 오렌지',   body: '#fff3b0', stripe: '#e07a5f' },
    { name: '미드나잇 퍼플',   body: '#e0d6f5', stripe: '#5a189a' }
  ],

  render(stage) {
    GameState.ensureNewMenuSchema();
    TimeManager.stopClock();
    this.subPhase = 'receipt';
    this.garageTab = 'tuning';
    this.renderReceipt(stage);
  },

  // ★ 영업 마감 시 1회만 호출: 남은 손질재료 폐기 + 조리 실패 + 차량 유지비를 실제 자금에서 차감
  settleDay() {
    const exp = GameState.dailyExpenses;
    const p = GameState.prepared;
    exp.leftoverCost =
      (p.batterAmount || 0) * 70 +
      (p.odengSkewers || 0) * 100 +
      (p.shavedIceBowls || 0) * 60 +
      (p.icecreamMixCups || 0) * 90;
    exp.maintenanceCost = GameState.getDailyMaintenanceCost();
    // ★ 폐기된 재료는 아침에 이미 돈을 내고 산 것이므로 현금에서 또 빼지 않음 (영수증에 '손실'로만 표시)
    const totalDeduct = exp.maintenanceCost;
    GameState.money = Math.max(0, GameState.money - totalDeduct);
    GameState.resumeScene = 'night';
    UIHeader.update();
  },

  renderReceipt(stage) {
    UIHeader.show('🧾 9단계: 오늘 장사 마감 & 일일 정산 영수증');
    const phaseBadge = document.getElementById('topPhaseText');
    if (phaseBadge) phaseBadge.style.display = 'none';

    const d = GameState.date;
    const season = CalendarManager.getCurrentSeason();
    const exp = GameState.dailyExpenses;
    const isWarm = GameState.isWarmSeason();

    // ★ 폐기·유지비 차감은 영업 마감(ShopScene.closeShopAndGoNight → NightScene.settleDay)에서
    //   이미 끝났으므로 여기서는 표시만 합니다. (새로고침/이어하기 시 중복 차감 방지)
    const leftoverTotalCost = exp.leftoverCost || 0;
    const maintenanceCost = exp.maintenanceCost || 0;
    const cookAndTrayWaste = exp.wasteCost || 0;
    const totalWastePenalty = cookAndTrayWaste + leftoverTotalCost;

    const totalIncome = exp.salesRevenue + (exp.resellIncome || 0);
    const totalExpense = exp.martCost + exp.travelCost + maintenanceCost;
    const netProfit = totalIncome - totalExpense;

    const repBonusPct = Math.min(25, Math.floor((GameState.reputation || 0) * 0.2));
    const leftoverLabel = isWarm
      ? '🗑️ 남은 반죽 · 간 빙수얼음 · 소프트원액 폐기'
      : '🗑️ 남은 반죽 · 손질 어묵 폐기';

    stage.innerHTML = `
      <div class="night-receipt-wrap">
        <div class="receipt-paper-card">
          <div class="receipt-title">🧾 [통산 ${d.dayCount}일차] 일일 마감 정산서</div>
          <div class="receipt-date">
            ${season.icon} ${d.year}년차 ${season.name} ${d.day}일 (${CalendarManager.getDayOfWeek()}요일) | 영업지: ${GameState.currentCity} (${GameState.selectedSpot.buildingName} [${GameState.selectedSpot.grade}급])
          </div>

          <div class="receipt-divider">--------------------------------------------------</div>

          <div class="receipt-row">
            <span>👥 오늘 서빙 완료한 손님</span>
            <strong>${exp.servedCount}명 (입소문: ${GameState.reputation}pt / 손님유입 +${repBonusPct}%)</strong>
          </div>
          <div class="receipt-row plus">
            <span>💰 오늘 푸드트럭 판매 매출액</span>
            <strong>+${exp.salesRevenue.toLocaleString()}원</strong>
          </div>
          <div class="receipt-row plus">
            <span>♻️ 마트 재료 되팔기 환급액</span>
            <strong>+${(exp.resellIncome || 0).toLocaleString()}원</strong>
          </div>

          <div class="receipt-divider">--------------------------------------------------</div>

          <div class="receipt-row minus">
            <span>🛒 아침 마트 식재료 구매 지출</span>
            <strong>-${exp.martCost.toLocaleString()}원</strong>
          </div>
          <div class="receipt-row minus">
            <span>⛽ 도로 통행료 및 주유비 지출</span>
            <strong>-${exp.travelCost.toLocaleString()}원</strong>
          </div>
          <div class="receipt-row minus">
            <span>🚚 차량 일일 유지비 (Lv.${GameState.truck.tier})</span>
            <strong>-${maintenanceCost.toLocaleString()}원</strong>
          </div>

          <div class="receipt-divider">--------------------------------------------------</div>

          <div class="receipt-row waste">
            <span>💥 조리 실패 · 트레이 미판매 (버려진 재료값)</span>
            <strong>약 ${cookAndTrayWaste.toLocaleString()}원어치</strong>
          </div>
          <div class="receipt-row waste">
            <span>${leftoverLabel}</span>
            <strong>약 ${leftoverTotalCost.toLocaleString()}원어치</strong>
          </div>
          <div class="receipt-row" style="font-size:max(calc(11px * var(--fs, 1)), var(--tmin, 0px)); opacity:.8;">
            <span>ℹ️ 버린 재료는 아침 장보기 비용에 이미 들어 있어서, 순수익에서 한 번 더 빼지 않아요</span>
          </div>

          <div class="receipt-divider">==================================================</div>

          <div class="receipt-total-row">
            <span>✨ 오늘 최종 순수익</span>
            <strong style="color:${netProfit >= 0 ? 'var(--tx-good)' : 'var(--tx-bad)'};">
              ${netProfit >= 0 ? '+' : ''}${netProfit.toLocaleString()}원
            </strong>
          </div>
          <div class="receipt-row" style="margin-top:6px; font-size:calc(14px * var(--fs, 1));">
            <span>🏦 정산 후 현재 총 보유 자금</span>
            <strong style="color:#d95d39; font-size:calc(16px * var(--fs, 1));">🪙 ${GameState.money.toLocaleString()}원</strong>
          </div>

          <div style="margin-top:14px;">
            <button class="pixel-btn primary" style="width:100%; font-size:calc(16px * var(--fs, 1)); padding:12px;"
              onclick="SoundManager.playSFX('click'); StoryBook.closeDay(() => { NightScene.goToGarage(); NightScene.checkMasterEnding(); });">
              🛠️ 심야 차고로 이동
            </button>
          </div>
        </div>
      </div>
    `;
  },

  goToGarage() {
    this.subPhase = 'garage';
    UIHeader.show('🌙 10단계: 심야 차고');
    const phaseBadge = document.getElementById('topPhaseText');
    if (phaseBadge) phaseBadge.style.display = 'none';
    const stage = document.getElementById('stageContainer');

    const tmw = GameState.tomorrowWeather || GameState.weather;
    const nextDayNum = GameState.date.day >= 10 ? 1 : GameState.date.day + 1;
    const nextSeasonIdx = GameState.date.day >= 10 ? (GameState.date.seasonIndex + 1) % 4 : GameState.date.seasonIndex;
    const nextSeason = CalendarManager.SEASONS[nextSeasonIdx];

    stage.innerHTML = `
      <div class="garage-2-1-layout">
        <section class="garage-left-2-3">
          <div class="garage-top-tabs">
            <button class="g-tab-btn ${this.garageTab === 'tuning' ? 'active' : ''}"
              onclick="NightScene.switchGarageTab('tuning')">
              🔧 1. 차량 6대 부품 튜닝 & 신차 출고
            </button>
            <button class="g-tab-btn ${this.garageTab === 'container' ? 'active' : ''}"
              onclick="NightScene.switchGarageTab('container')">
              📦 2. 설비 해금 · 보관통 확장
            </button>
            <button class="g-tab-btn ${this.garageTab === 'signboard' ? 'active' : ''}"
              onclick="NightScene.switchGarageTab('signboard')">
              🎨 3. 고밀도 펜 간판 & 배너 사이즈
            </button>
          </div>

          <div class="garage-tab-body" id="garageTabBody"></div>
        </section>

        <aside class="garage-right-1-3">
          <div class="truck-preview-card">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
              <span style="font-size:max(calc(12px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-gold); font-weight:bold;">🚚 내 푸드트럭 실시간 모습</span>
              <span style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-cool);">❄️냉장고: ${GameState.getMaxFridgeCapacity()}g | 배너: ${GameState.signW}×${GameState.signH}</span>
            </div>
            <canvas id="garageTruckPreviewCanvas" width="320" height="150"></canvas>
          </div>

          <div class="next-day-brief-card">
            <div style="font-size:max(calc(12px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-good); font-weight:bold; margin-bottom:4px;">
              🔭 내일(${nextSeason.icon}${nextSeason.name} ${nextDayNum}일) 기상청 예보
            </div>
            <div class="ui-card" style="padding:7px 9px; font-size:max(calc(11px * var(--fs, 1)), var(--tmin, 0px)); margin-bottom:6px;">
              <div style="color:var(--tx-gold); font-size:max(calc(13px * var(--fs, 1)), var(--tmin, 0px));">${tmw.icon} ${tmw.name}</div>
              <div style="color:var(--tx-good); margin-top:2px;">✨ 효과: ${tmw.bonusText}</div>
            </div>
            <div style="font-size:max(calc(11px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-sub); line-height:1.5;">
              • ❄️ 트럭 냉장고의 <strong>미개봉 원재료(g)·어묵봉지·얼음·장작</strong>은 내일로 100% 이월됩니다.<br/>
              • 스텐통에 남은 <strong>앙금·타코속·꿀설탕·빙수시럽</strong>은 냉장 보관되어 절반이 이월됩니다.
            </div>
          </div>

          <button class="pixel-btn green" style="width:100%; padding:14px; font-size:calc(15px * var(--fs, 1));"
            onclick="NightScene.sleepAndNextDay()">
            🛌 잠자리에 들기 (${GameState.date.dayCount + 1}일차 아침 맞이하기 ▶)
          </button>
        </aside>
      </div>
    `;

    this.renderGarageTabContent();
    this.drawTruckPreviewCanvas();
  },

  switchGarageTab(tab) {
    SoundManager.playSFX('click');
    this.garageTab = tab;
    this.goToGarage();
  },

  drawTruckPreviewCanvas() {
    const cvs = document.getElementById('garageTruckPreviewCanvas');
    if (!cvs) return;
    const ctx = cvs.getContext('2d');

    ctx.clearRect(0, 0, cvs.width, cvs.height);

    ctx.fillStyle = '#14101d';
    ctx.fillRect(0, 0, cvs.width, 115);
    ctx.fillStyle = '#282138';
    ctx.fillRect(0, 115, cvs.width, 35);

    const tx = 85, ty = 60;
    const bannerScale = 1.3;
    const dispW = Math.round(GameState.signW * bannerScale);
    const dispH = Math.round(GameState.signH * bannerScale);

    SignboardManager.drawOnTruck(
      ctx,
      tx + 55 - Math.floor(dispW / 2),
      ty - dispH - 4,
      dispW,
      dispH
    );

    const bodyW = 115 + (GameState.truck.tier - 1) * 10;
    ctx.fillStyle = GameState.truck.bodyColor || '#f4ebd0';
    ctx.fillRect(tx, ty, bodyW, 54);
    ctx.fillStyle = GameState.truck.stripeColor || '#0B4094';
    ctx.fillRect(tx, ty + 36, bodyW, 18);

    ctx.fillStyle = '#e5dac0';
    ctx.fillRect(tx + bodyW, ty + 14, 28, 40);
    ctx.fillStyle = GameState.truck.stripeColor || '#0B4094';
    ctx.fillRect(tx + bodyW, ty + 36, 28, 18);
    ctx.fillStyle = '#72efdd';
    ctx.fillRect(tx + bodyW + 5, ty + 18, 18, 13);

    ctx.fillStyle = '#ff9f1c';
    ctx.fillRect(tx + 14, ty + 10, bodyW - 28, 19);

    ctx.fillStyle = '#111111';
    ctx.fillRect(tx + 16, ty + 48, 22, 12);
    ctx.fillRect(tx + bodyW - 14, ty + 48, 22, 12);

    ctx.fillStyle = '#ffd166';
    ctx.font = '11px DungGeunMo';
    ctx.fillText(this.TRUCK_TIERS[GameState.truck.tier].name, 12, 138);
  },

  renderGarageTabContent() {
    const box = document.getElementById('garageTabBody');
    if (!box) return;

    if (this.garageTab === 'tuning') {
      this.renderTuningTab(box);
    } else if (this.garageTab === 'container') {
      this.renderContainerTab(box);
    } else if (this.garageTab === 'signboard') {
      this.renderSignboardTab(box);
    }
  },

  renderTuningTab(box) {
    const tier = GameState.truck.tier;
    const parts = GameState.truck.parts;
    const nextTier = tier < 4 ? tier + 1 : null;
    const maxPartLvForCurrentTier = tier + 1;

    const allPartsMaxed = this.PART_SPECS.every((sp) => (parts[sp.key] || 1) >= maxPartLvForCurrentTier);

    const partsCardsHTML = this.PART_SPECS.map((sp) => {
      const curLv = parts[sp.key] || 1;
      const isCapReached = curLv >= maxPartLvForCurrentTier;
      const isAbsoluteMax = curLv >= 4;
      const upgCost = sp.baseCost * curLv;

      return `
        <div class="garage-upg-card ${isCapReached ? 'maxed' : ''}">
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <strong style="font-size:max(calc(12px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-gold);">${sp.name}</strong>
              <span class="lv-pill">Lv.${curLv} / ${maxPartLvForCurrentTier}</span>
            </div>
            <div style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-sub); margin-top:3px; line-height:1.35;">${sp.desc}</div>
          </div>

          <button class="pixel-btn ${isCapReached ? '' : 'primary'}" style="width:100%; padding:6px; font-size:max(calc(11px * var(--fs, 1)), var(--tmin, 0px)); margin-top:6px;"
            ${isCapReached ? 'disabled' : ''}
            onclick="NightScene.upgradeTruckPart('${sp.key}', ${upgCost}, ${maxPartLvForCurrentTier})">
            ${isAbsoluteMax
              ? '★ 최고 레벨(Lv.4) 마스터!'
              : (isCapReached
                  ? '✅ 현 차량 튜닝 완료 (신차 출고 시 상한 해제)'
                  : `🔧 Lv.${curLv + 1} 튜닝 (🪙${upgCost.toLocaleString()}원)`)}
          </button>
        </div>
      `;
    }).join('');

    const colorBtnsHTML = this.COLOR_THEMES.map((th) => `
      <button class="color-theme-btn" style="background:${th.body}; border-color:${th.stripe}; color:#181424;"
        onclick="NightScene.applyTruckTheme('${th.body}', '${th.stripe}')">
        🎨 ${th.name}
      </button>
    `).join('');

    let nextTruckBannerHTML = '';
    if (nextTier) {
      const nSpec = this.TRUCK_TIERS[nextTier];
      nextTruckBannerHTML = `
        <div class="new-truck-banner ${allPartsMaxed ? 'unlocked' : ''}">
          <div>
            <div style="font-size:max(calc(13px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-gold); font-weight:bold;">
              🚚 다음 신차 해금: ${nSpec.name}
            </div>
            <div style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-good); margin-top:2px;">
              ${allPartsMaxed
                ? '🎉 6대 부품 풀튜닝 달성! 지금 바로 신차를 출고할 수 있습니다!'
                : `🔒 조건: 아래 6대 부품을 모두 Lv.${maxPartLvForCurrentTier}까지 풀튜닝하면 해금됩니다!`}
            </div>
          </div>
          <button class="pixel-btn ${allPartsMaxed ? 'green' : ''}" style="padding:8px 14px; font-size:max(calc(12px * var(--fs, 1)), var(--tmin, 0px));"
            ${allPartsMaxed ? '' : 'disabled'}
            onclick="NightScene.buyNextTierTruck(${nextTier}, ${nSpec.cost})">
            🔑 신차 출고 (🪙${nSpec.cost.toLocaleString()}원)
          </button>
        </div>
      `;
    } else {
      nextTruckBannerHTML = `
        <div class="new-truck-banner unlocked">
          <div style="font-size:max(calc(13px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-gold); font-weight:bold;">
            👑 최종 단계 [Lv.4 2.5톤 메가 드림카] 보유 중! (최고 등급 차량 달성)
          </div>
        </div>
      `;
    }

    box.innerHTML = `
      ${nextTruckBannerHTML}
      <div class="parts-grid-2x3">${partsCardsHTML}</div>
      <div class="color-theme-bar">
        <span style="font-size:max(calc(11px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-cool);">🎨 차체 도색 무료 변경:</span>
        ${colorBtnsHTML}
      </div>
    `;
  },

  upgradeTruckPart(partKey, cost, maxLv) {
    const curLv = GameState.truck.parts[partKey] || 1;
    if (curLv >= maxLv) return;
    if (GameState.money < cost) {
      SoundManager.playSFX('error');
      ModalManager.alert('보유 자금이 부족합니다!\n내일 장사로 수익을 모아 다시 도전해 보세요.');
      return;
    }

    const spec = this.PART_SPECS.find((s) => s.key === partKey);
    const newLv = curLv + 1;

    GameState.money -= cost;
    GameState.truck.parts[partKey] = newLv;
    UIHeader.update();
    SaveManager.saveGame();
    this.renderGarageTabContent();
    this.drawTruckPreviewCanvas();

    const benefitLines = spec ? spec.getBenefit(curLv, newLv) : [`Lv.${curLv} ➔ Lv.${newLv} 업그레이드 완료!`];
    ModalManager.showUpgradeCelebration(
      `${spec ? spec.name : '부품'} 튜닝 완료!`,
      GameState.truck.tier,
      benefitLines,
      () => this.checkMasterEnding()
    );
  },

  buyNextTierTruck(nextTier, cost) {
    if (GameState.money < cost) {
      SoundManager.playSFX('error');
      ModalManager.alert('신차 출고 자금이 부족합니다!');
      return;
    }

    const prevTier = GameState.truck.tier;
    const prevSpec = this.TRUCK_TIERS[prevTier];
    const nextSpec = this.TRUCK_TIERS[nextTier];
    const oldFridge = GameState.getMaxFridgeCapacity();
    const oldSign = `${GameState.signW}×${GameState.signH}`;

    GameState.money -= cost;
    GameState.truck.tier = nextTier;

    const nextSignSpec = SignboardManager.TIER_SIZES[nextTier];
    if (nextSignSpec) {
      SignboardManager.resizeKeepCenter(nextSignSpec.w, nextSignSpec.h);
    }

    const newFridge = GameState.getMaxFridgeCapacity();
    const newSign = `${GameState.signW}×${GameState.signH}`;

    UIHeader.update();
    SaveManager.saveGame();
    this.goToGarage();

    ModalManager.showUpgradeCelebration(
      `🎊 축! [${nextSpec.name}] 신차 출고!`,
      nextTier,
      [
        `차량 등급 승급: ${prevSpec.name} ➔ ${nextSpec.name}`,
        `❄️ 트럭 냉장고 최대 용량 확장: ${oldFridge}g ➔ ${newFridge}g (+${newFridge - oldFridge}g 증가!)`,
        `🔧 6대 차량 부품 튜닝 최대 한도 해제: Lv.${prevTier + 1} ➔ Lv.${nextTier + 1}`,
        `🎨 지붕 도트 배너(간판) 크기 확장: ${oldSign} ➔ ${newSign} (기존 도트 그림 중앙 보존!)`,
        GameState.getDailyMaintenanceCost() > 0
          ? `⛽ 차량 일일 유지비: ${GameState.getDailyMaintenanceCost().toLocaleString()}원 (매일 마감 정산 시 차감)`
          : '⛽ 차량 유지비 없음'
      ],
      () => this.checkMasterEnding()
    );
  },

  applyTruckTheme(bodyCol, stripeCol) {
    SoundManager.playSFX('click');
    GameState.truck.bodyColor = bodyCol;
    GameState.truck.stripeColor = stripeCol;
    SaveManager.saveGame();
    this.drawTruckPreviewCanvas();
  },

  renderContainerTab(box) {
    const lvObj = GameState.containerLevels;

    const cardsHTML = this.CONTAINER_SPECS.map((sp) => {
      const curLv = lvObj[sp.key] || 1;
      const isMax = curLv >= 4;
      const curCap = GameState.getMaxCapacity(sp.type);

      lvObj[sp.key] = Math.min(4, curLv + 1);
      const nextCap = GameState.getMaxCapacity(sp.type);
      lvObj[sp.key] = curLv;

      const cost = sp.costs[curLv] || 99999;

      return `
        <div class="container-upg-row ${isMax ? 'maxed' : ''}">
          <div>
            <div style="font-size:max(calc(13px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-gold); font-weight:bold;">
              ${sp.name} <span class="lv-pill">Lv.${curLv} / 4</span>
            </div>
            <div style="font-size:max(calc(11px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-sub); margin-top:2px;">${sp.desc}</div>
            <div style="font-size:max(calc(11px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-good); margin-top:2px;">
              현재 용량: <strong>${curCap}${sp.unit}</strong> ${isMax ? '(최대 확장 완료!)' : `➔ 다음 단계: <strong>${nextCap}${sp.unit}</strong>`}
            </div>
          </div>

          <button class="pixel-btn ${isMax ? '' : 'primary'}" style="min-width:165px; padding:9px 12px; font-size:max(calc(12px * var(--fs, 1)), var(--tmin, 0px));"
            ${isMax ? 'disabled' : ''}
            onclick="NightScene.upgradeContainer('${sp.key}', ${cost})">
            ${isMax ? '★ 최대 용량 달성' : `📦 확장하기 (🪙${cost.toLocaleString()}원)`}
          </button>
        </div>
      `;
    }).join('');

    // ★ 설비·레시피 해금 카드
    const unlockRowsHTML = this.UNLOCK_SPECS.map((sp) => {
      const owned = Boolean(GameState.unlocks[sp.key]);
      return `
        <div class="container-upg-row ${owned ? 'maxed' : ''}">
          <div>
            <div style="font-size:max(calc(13px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-gold); font-weight:bold;">${sp.name}</div>
            <div style="font-size:max(calc(11px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-sub); margin-top:2px;">${sp.desc}</div>
          </div>
          <button class="pixel-btn ${owned ? '' : 'primary'}" style="min-width:165px; padding:9px 12px; font-size:max(calc(12px * var(--fs, 1)), var(--tmin, 0px));"
            ${owned ? 'disabled' : ''}
            onclick="NightScene.buyUnlock('${sp.key}')">
            ${owned ? '✅ 해금 완료' : `🔓 해금하기 (🪙${sp.cost.toLocaleString()}원)`}
          </button>
        </div>
      `;
    }).join('');

    // ★ 도시 영업 허가증 카드
    const tier = GameState.truck.tier;
    const rep = GameState.reputation || 0;
    const permitRowsHTML = this.CITY_PERMIT_SPECS.map((sp) => {
      const owned = GameState.isCityUnlocked(sp.key);
      const repOk = rep >= sp.reqRep;
      const tierOk = tier >= sp.reqTier;
      const condHTML = `
        <span style="color:${repOk ? 'var(--tx-good)' : 'var(--tx-bad)'};">입소문 ${rep}/${sp.reqRep}pt</span>
        ${sp.reqTier > 1 ? ` · <span style="color:${tierOk ? 'var(--tx-good)' : 'var(--tx-bad)'};">트럭 Lv.${tier}/${sp.reqTier}</span>` : ''}
      `;
      const canBuy = !owned && repOk && tierOk;
      return `
        <div class="container-upg-row ${owned ? 'maxed' : ''}">
          <div>
            <div style="font-size:max(calc(13px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-gold); font-weight:bold;">${sp.name}</div>
            <div style="font-size:max(calc(11px * var(--fs, 1)), var(--tmin, 0px)); margin-top:2px;">${owned ? '<span style="color:var(--tx-good);">영업 가능 지역</span>' : `조건: ${condHTML}`}</div>
          </div>
          <button class="pixel-btn ${canBuy ? 'green' : ''}" style="min-width:165px; padding:9px 12px; font-size:max(calc(12px * var(--fs, 1)), var(--tmin, 0px));"
            ${canBuy ? '' : 'disabled'}
            onclick="NightScene.buyCityPermit('${sp.key}')">
            ${owned ? '✅ 허가 완료' : (canBuy ? `📜 허가증 발급 (🪙${sp.cost.toLocaleString()}원)` : `🔒 조건 미달 (🪙${sp.cost.toLocaleString()}원)`)}
          </button>
        </div>
      `;
    }).join('');

    const secTitle = (t) => `<div style="font-size:max(calc(12px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-cool); font-weight:bold; margin:4px 0 2px;">${t}</div>`;

    box.innerHTML = `
      <div style="font-size:max(calc(11px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-cool); margin-bottom:6px;">
        💡 설비를 해금하면 새 메뉴 재료를 마트에서 살 수 있고, 허가증이 있어야 다른 도시에서 장사할 수 있습니다!
      </div>
      <div class="container-upg-list">
        ${secTitle('🔓 설비 · 레시피 해금')}
        ${unlockRowsHTML}
        ${secTitle('🗺️ 도시 영업 허가증')}
        ${permitRowsHTML}
        ${secTitle('📦 보관통 · 트레이 · 카트 확장')}
        ${cardsHTML}
      </div>
    `;
  },

  buyUnlock(key) {
    const spec = this.UNLOCK_SPECS.find((s) => s.key === key);
    if (!spec || GameState.unlocks[key]) return;
    if (GameState.money < spec.cost) {
      SoundManager.playSFX('error');
      ModalManager.alert('보유 자금이 부족합니다!');
      return;
    }
    GameState.money -= spec.cost;
    GameState.unlocks[key] = true;
    UIHeader.update();
    SaveManager.saveGame();
    this.renderGarageTabContent();
    ModalManager.showUpgradeCelebration(
      `${spec.name} 해금!`,
      GameState.truck.tier,
      [spec.desc, '내일 아침 마트에서 새 재료를 구매할 수 있습니다!'],
      () => this.checkMasterEnding()
    );
  },

  buyCityPermit(key) {
    const spec = this.CITY_PERMIT_SPECS.find((s) => s.key === key);
    if (!spec || GameState.isCityUnlocked(key)) return;
    if ((GameState.reputation || 0) < spec.reqRep || GameState.truck.tier < spec.reqTier) {
      SoundManager.playSFX('error');
      ModalManager.alert(`허가 조건을 아직 만족하지 못했습니다!\n(입소문 ${spec.reqRep}pt${spec.reqTier > 1 ? ` · 트럭 Lv.${spec.reqTier}` : ''} 필요)`);
      return;
    }
    if (GameState.money < spec.cost) {
      SoundManager.playSFX('error');
      ModalManager.alert('보유 자금이 부족합니다!');
      return;
    }
    GameState.money -= spec.cost;
    GameState.unlockedCities[key] = true;
    UIHeader.update();
    SaveManager.saveGame();
    this.renderGarageTabContent();
    ModalManager.showUpgradeCelebration(
      `${spec.name} 발급!`,
      GameState.truck.tier,
      ['내일부터 운전석 GPS에서 이 도시로 출발할 수 있습니다!'],
      () => this.checkMasterEnding()
    );
  },

  // ★ 명인 엔딩: 조건 달성 & 아직 안 봤을 때 한 번만 표시
  checkMasterEnding() {
    if (GameState.masterEndingSeen) return;
    if (!GameState.isMasterGoalAchieved()) return;
    ModalManager.showMasterEndingModal();
  },

  upgradeContainer(key, cost) {
    const curLv = GameState.containerLevels[key] || 1;
    if (curLv >= 4) return;
    if (GameState.money < cost) {
      SoundManager.playSFX('error');
      ModalManager.alert('보유 자금이 부족합니다!');
      return;
    }

    const spec = this.CONTAINER_SPECS.find((s) => s.key === key);
    const oldCap = spec ? GameState.getMaxCapacity(spec.type) : 0;

    GameState.money -= cost;
    GameState.containerLevels[key] = curLv + 1;
    const newCap = spec ? GameState.getMaxCapacity(spec.type) : 0;

    UIHeader.update();
    SaveManager.saveGame();
    this.renderGarageTabContent();

    if (spec) {
      ModalManager.showUpgradeCelebration(
        `${spec.name} 완료!`,
        GameState.truck.tier,
        [
          `${spec.name} 등급 상승: Lv.${curLv} ➔ Lv.${curLv + 1}`,
          `최대 적재 용량 증가: ${oldCap}${spec.unit} ➔ ${newCap}${spec.unit} (+${newCap - oldCap}${spec.unit} 확장!)`,
          spec.desc
        ]
      );
    }
  },

  BASE_5_COLORS: ['#181424', '#ffffff', '#ffbe0b', '#fb5607', '#3a86ff'],
  customColors: [],

  selectCustomColor(col) {
    if (!col) return;
    const normCol = col.toLowerCase();
    SoundManager.playSFX('click');
    this.selectedColor = normCol;

    if (!this.BASE_5_COLORS.includes(normCol) && !this.customColors.includes(normCol)) {
      this.customColors.push(normCol);
      if (this.customColors.length > 7) {
        this.customColors.shift();
      }
    }
    this.renderGarageTabContent();
  },

  renderSignboardTab(box) {
    const paletteHTML = this.BASE_5_COLORS.map((col) => `
      <button class="sign-color-swatch ${this.selectedColor === col ? 'active' : ''}"
        style="background:${col}; width:20px; height:20px; flex-shrink:0;"
        title="기본 색상"
        onclick="NightScene.selectColor('${col}')"></button>
    `).join('');

    const customSlotsHTML = (this.customColors || []).map((col) => `
      <button class="sign-color-swatch ${this.selectedColor === col ? 'active' : ''}"
        style="background:${col}; width:20px; height:20px; border-radius:4px; flex-shrink:0;"
        title="내가 고른 색상 (${col})"
        onclick="NightScene.selectColor('${col}')"></button>
    `).join('');

    // ★ 간판 크기는 트럭 등급으로 정해짐 (트럭을 바꿀 때마다 자동으로 커짐)
    const tierNames = { 1: '꼬마 밴', 2: '1톤', 3: '2.5톤', 4: '대형' };
    const curTier = GameState.truck.tier;
    const sizeBtnsHTML = [1, 2, 3, 4].map((t) => {
      const sz = SignboardManager.sizeForTier(t);
      const cls = t === curTier ? 'on' : (t < curTier ? 'past' : 'lock');
      return `<span class="sign-size-chip ${cls}" title="Lv.${t} ${tierNames[t]} 트럭 간판">${t > curTier ? '🔒 ' : ''}${sz.w}×${sz.h}<small>Lv.${t}</small></span>`;
    }).join('<i class="sign-size-arrow">›</i>');
    box.innerHTML = `
      <div class="sign-top-toolbar">
        <div style="display:flex; align-items:center; gap:4px;">
          <span style="font-size:max(calc(12px * var(--fs, 1)), var(--tmin, 0px)); color:#5a3a22; white-space:nowrap;" title="새 트럭을 뽑으면 간판도 커져요">🚚 간판 크기 <small style="opacity:.7">(트럭 따라 커짐)</small></span>
          ${sizeBtnsHTML}
        </div>

        <div style="display:flex; align-items:center; gap:4px;">
          <button class="pixel-btn ${this.brushSize === 1 ? 'primary' : ''}" style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); padding:4px 7px; white-space:nowrap;"
            onclick="NightScene.setBrush(1)">✏️ 1px</button>
          <button class="pixel-btn ${this.brushSize === 2 ? 'primary' : ''}" style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); padding:4px 7px; white-space:nowrap;"
            onclick="NightScene.setBrush(2)">🖌️ 2px</button>
          <button class="pixel-btn ${this.brushSize === 4 ? 'primary' : ''}" style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); padding:4px 7px; white-space:nowrap;"
            onclick="NightScene.setBrush(4)">🖍️ 4px</button>
        </div>
      </div>

      <div class="sign-palette-bar" style="display:flex; align-items:center; gap:5px; flex-wrap:nowrap;">
        <label style="display:flex; align-items:center; gap:4px; background:#fbf3e2; box-shadow:0 0 0 2px #3b2416; padding:2px 6px; cursor:pointer; font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); color:var(--tx-gold); white-space:nowrap; flex-shrink:0;"
          title="원하는 색상을 직접 골라보세요!">
          <span>🌈 직접선택</span>
          <input type="color" value="${this.selectedColor}"
            style="width:18px; height:18px; border:none; padding:0; background:none; cursor:pointer; flex-shrink:0;"
            oninput="NightScene.selectedColor = this.value;"
            onchange="NightScene.selectCustomColor(this.value)" />
        </label>

        ${paletteHTML}
        ${customSlotsHTML}

        <button class="pixel-btn" style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); padding:4px 7px; margin-left:auto; white-space:nowrap; flex-shrink:0;"
          onclick="NightScene.fillSignboard()">🪣 배경채우기</button>
        <button class="pixel-btn" style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); padding:4px 7px; white-space:nowrap; flex-shrink:0;"
          onclick="NightScene.restoreDefaultSignboard()">🐟 기본도안</button>
        <button class="pixel-btn" style="font-size:max(calc(10px * var(--fs, 1)), var(--tmin, 0px)); padding:4px 7px; white-space:nowrap; flex-shrink:0;"
          onclick="NightScene.clearSignboard()">🗑️ 지우기</button>
      </div>

      <div class="sign-canvas-wrap" id="signCanvasWrap">
        <canvas id="signEditorCanvas"></canvas>
      </div>
    `;

    this.fitSignCanvasExactBox();
    this.initSignCanvasEvents();
    this.drawSignEditorCanvas();
  },

  fitSignCanvasExactBox() {
    const wrap = document.getElementById('signCanvasWrap');
    const cvs = document.getElementById('signEditorCanvas');
    if (!wrap || !cvs) return;

    const w = GameState.signW;
    const h = GameState.signH;

    const cellPx = 10;
    cvs.width = w * cellPx;
    cvs.height = h * cellPx;

    const availW = Math.max(320, (wrap.clientWidth || 580) - 20);
    const availH = Math.max(160, (wrap.clientHeight || 240) - 16);

    const scale = Math.min(availW / w, availH / h);
    const exactCssW = Math.floor(w * scale);
    const exactCssH = Math.floor(h * scale);

    cvs.style.width = `${exactCssW}px`;
    cvs.style.height = `${exactCssH}px`;
  },

  changeBannerSize(newW, newH) {
    SoundManager.playSFX('click');
    SignboardManager.resizeKeepCenter(newW, newH);
    SaveManager.saveGame();
    this.goToGarage();
  },

  selectColor(col) {
    SoundManager.playSFX('click');
    this.selectedColor = col;
    this.renderGarageTabContent();
  },

  setBrush(sz) {
    SoundManager.playSFX('click');
    this.brushSize = sz;
    this.renderGarageTabContent();
  },

  paintDotAtGrid(gx, gy) {
    const w = GameState.signW;
    const h = GameState.signH;
    const half = Math.floor(this.brushSize / 2);

    for (let dy = -half; dy < this.brushSize - half; dy++) {
      for (let dx = -half; dx < this.brushSize - half; dx++) {
        const nx = gx + dx;
        const ny = gy + dy;
        if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
          GameState.signPixels[ny * w + nx] = this.selectedColor;
        }
      }
    }
  },

  paintLineBetween(x0, y0, x1, y1) {
    const dist = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    if (dist === 0) {
      this.paintDotAtGrid(x0, y0);
      return;
    }
    for (let step = 0; step <= dist; step++) {
      const t = step / dist;
      const ix = Math.round(x0 + (x1 - x0) * t);
      const iy = Math.round(y0 + (y1 - y0) * t);
      this.paintDotAtGrid(ix, iy);
    }
  },

  initSignCanvasEvents() {
    const cvs = document.getElementById('signEditorCanvas');
    if (!cvs) return;

    const getExactGridCoord = (e) => {
      const rect = cvs.getBoundingClientRect();
      const borderW = 2 * (GameState.viewportScale || 1);
      const innerW = Math.max(1, rect.width - borderW * 2);
      const innerH = Math.max(1, rect.height - borderW * 2);

      const relX = (e.clientX - (rect.left + borderW)) / innerW;
      const relY = (e.clientY - (rect.top + borderW)) / innerH;

      const gx = Math.max(0, Math.min(GameState.signW - 1, Math.floor(relX * GameState.signW)));
      const gy = Math.max(0, Math.min(GameState.signH - 1, Math.floor(relY * GameState.signH)));
      return { gx, gy };
    };

    cvs.onpointerdown = (e) => {
      e.preventDefault();
      cvs.setPointerCapture(e.pointerId);
      this.isDrawingSign = true;
      const { gx, gy } = getExactGridCoord(e);
      this.lastGridX = gx;
      this.lastGridY = gy;
      this.paintDotAtGrid(gx, gy);
      this.drawSignEditorCanvas();
      SignboardManager.rebuildStamp();
      this.drawTruckPreviewCanvas();
    };

    cvs.onpointermove = (e) => {
      if (!this.isDrawingSign) return;
      const { gx, gy } = getExactGridCoord(e);
      this.paintLineBetween(this.lastGridX ?? gx, this.lastGridY ?? gy, gx, gy);
      this.lastGridX = gx;
      this.lastGridY = gy;
      this.drawSignEditorCanvas();
      SignboardManager.rebuildStamp();
      this.drawTruckPreviewCanvas();
    };

    const endDraw = () => {
      if (this.isDrawingSign) {
        this.isDrawingSign = false;
        this.lastGridX = null;
        this.lastGridY = null;
        SaveManager.saveGame();
      }
    };
    cvs.onpointerup = endDraw;
    cvs.onpointercancel = endDraw;
  },

  drawSignEditorCanvas() {
    const cvs = document.getElementById('signEditorCanvas');
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    const w = GameState.signW;
    const h = GameState.signH;
    const cellW = cvs.width / w;
    const cellH = cvs.height / h;

    ctx.clearRect(0, 0, cvs.width, cvs.height);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        ctx.fillStyle = GameState.signPixels[y * w + x] || '#181424';
        ctx.fillRect(x * cellW, y * cellH, cellW, cellH);

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x * cellW, y * cellH, cellW, cellH);
      }
    }
  },

  fillSignboard() {
    SoundManager.playSFX('click');
    GameState.signPixels.fill(this.selectedColor);
    SignboardManager.rebuildStamp();
    SaveManager.saveGame();
    this.drawSignEditorCanvas();
    this.drawTruckPreviewCanvas();
  },

  restoreDefaultSignboard() {
    SoundManager.playSFX('click');
    SignboardManager.createDefaultArt(GameState.signW, GameState.signH);
    SignboardManager.rebuildStamp();
    SaveManager.saveGame();
    this.drawSignEditorCanvas();
    this.drawTruckPreviewCanvas();
  },

  clearSignboard() {
    SoundManager.playSFX('click');
    GameState.signPixels.fill('#181424');
    SignboardManager.rebuildStamp();
    SaveManager.saveGame();
    this.drawSignEditorCanvas();
    this.drawTruckPreviewCanvas();
  },

  sleepAndNextDay() {
    SoundManager.playSFX('click');
    GameState.ensureNewMenuSchema();

    GameState.date.day += 1;
    GameState.date.dayCount += 1;

    if (GameState.date.day > 10) {
      GameState.date.day = 1;
      GameState.date.seasonIndex = (GameState.date.seasonIndex + 1) % 4;
      if (GameState.date.seasonIndex === 0) {
        GameState.date.year += 1;
      }
    }

    GameState.timeMinutes = 360;

    const p = GameState.prepared;
    p.batterAmount = 0;
    p.odengSkewers = 0;
    p.shavedIceBowls = 0;
    p.icecreamMixCups = 0;

    ['redbeanTub', 'creamTub', 'pizzaTub', 'octopusTub', 'shrimpTub', 'hotteokSugarTub', 'melonTub', 'strawTub', 'chocoTub'].forEach((k) => {
      p[k] = Math.floor((p[k] || 0) * 0.5);
    });

    GameState.dailyExpenses = {
      martCost: 0,
      resellIncome: 0,
      travelCost: 0,
      salesRevenue: 0,
      servedCount: 0,
      wasteCost: 0,
      failCount: 0,
      unsoldTrayCount: 0,
      leftoverCost: 0,
      maintenanceCost: 0
    };
    GameState.resumeScene = 'morning';

    let supportMsg = '';
    // 재료비가 올라 응원금도 하루치 기본 재료를 살 수 있는 수준으로 상향
    if (GameState.money < 3000) {
      GameState.money += 6000;
      supportMsg = '\n(💡 보유 자금이 부족해 상인회에서 재기 응원금 6,000원을 지원했습니다!)';
    }

    CalendarManager.rollDailyEnvironment();
    if (typeof MartScene !== 'undefined') MartScene.initializedDay = null;
    SaveManager.saveGame();

    const season = CalendarManager.getCurrentSeason();
    const dow = CalendarManager.getDayOfWeek();
    const w = GameState.weather;

    ModalManager.runSleepTransition(
      `${season.icon} ${season.name} ${GameState.date.day}일 (${dow}요일) 아침이 밝았습니다!`,
      `오늘의 날씨는 [${w.icon} ${w.name}]입니다.\n✨ ${w.bonusText}${supportMsg}`,
      () => {
        SceneManager.changeScene('dayCard');
      }
    );
  }
};