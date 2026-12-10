/* =========================================================
   🛠️ night_ui.js — 정산 후 "심야 차고(업그레이드)" 화면 UX 정리
   - 왼쪽: 내 트럭 · 핵심 수치 · 내일 날씨 · 잠자기
   - 오른쪽: 같은 모양의 업그레이드 카드 (아이콘 · 한 줄 효과 · 레벨 칸 · 가격 버튼)
   - 구매 규칙(night.js)은 그대로, 화면 구성만 바꿉니다.
   (night_art.js 보다 먼저 불러와야 차고 배경 그림이 함께 적용됩니다)
   ========================================================= */
(function () {
  const splitIcon = (name) => {
    const m = String(name).match(/^(\S+)\s+(.*)$/);
    return m ? { icon: m[1], label: m[2] } : { icon: '•', label: name };
  };
  const pips = (cur, cap, max) => {
    let h = '';
    for (let i = 1; i <= max; i++) h += `<i class="${i <= cur ? 'on' : (i <= cap ? '' : 'lock')}"></i>`;
    return `<span class="upg-pips">${h}</span>`;
  };
  const money = () => GameState.money || 0;
  const priceBtn = (cost, onclick, opts = {}) => {
    if (opts.done) return `<button class="upg-buy done" disabled>${opts.doneText || '완료'}</button>`;
    if (opts.locked) return `<button class="upg-buy locked" disabled>🔒 ${opts.lockText || '조건 필요'}</button>`;
    const can = money() >= cost;
    return `<button class="upg-buy ${can ? 'can' : 'cant'}" onclick="${onclick}">🪙 ${cost.toLocaleString()}</button>`;
  };

  NightScene.goToGarage = function () {
    this.subPhase = 'garage';
    UIHeader.show('🌙 심야 차고');
    const phaseBadge = document.getElementById('topPhaseText');
    if (phaseBadge) phaseBadge.style.display = 'none';
    const stage = document.getElementById('stageContainer');

    const tmw = GameState.tomorrowWeather || GameState.weather;
    const nextDayNum = GameState.date.day >= 10 ? 1 : GameState.date.day + 1;
    const nextSeasonIdx = GameState.date.day >= 10 ? (GameState.date.seasonIndex + 1) % 4 : GameState.date.seasonIndex;
    const nextSeason = CalendarManager.SEASONS[nextSeasonIdx];
    const tierSpec = this.TRUCK_TIERS[GameState.truck.tier];
    const maint = GameState.getDailyMaintenanceCost();
    const tab = this.garageTab || 'tuning';

    stage.innerHTML = `
      <div class="garage-2-1-layout g2">
        <aside class="g2-left">
          <div class="g2-truck-card">
            <canvas id="garageTruckPreviewCanvas" width="320" height="150"></canvas>
            <div class="g2-truck-name">${tierSpec ? tierSpec.name : ''}</div>
            <div class="g2-stats">
              <span>❄️ 냉장고 <b>${GameState.getMaxFridgeCapacity()}g</b></span>
              <span>🎨 간판 <b>${GameState.signW}×${GameState.signH}</b></span>
              <span>⭐ 입소문 <b>${GameState.reputation || 0}</b></span>
              <span>⛽ 유지비 <b>${maint ? maint.toLocaleString() + '원' : '없음'}</b></span>
            </div>
          </div>
          <div class="g2-weather">
            <div class="g2-w-title">내일 · ${nextSeason.icon} ${nextSeason.name} ${nextDayNum}일</div>
            <div class="g2-w-main">${tmw.icon} ${tmw.name}</div>
            <div class="g2-w-sub">${tmw.bonusText}</div>
          </div>
          <button class="g2-sleep" onclick="NightScene.sleepAndNextDay()">🛌 자고 내일로 <small>${GameState.date.dayCount + 1}일차 아침</small></button>
        </aside>

        <section class="g2-right">
          <div class="g2-tabs">
            <button class="g2-tab ${tab === 'tuning' ? 'on' : ''}" onclick="NightScene.switchGarageTab('tuning')">🔧 트럭</button>
            <button class="g2-tab ${tab === 'container' ? 'on' : ''}" onclick="NightScene.switchGarageTab('container')">📦 설비</button>
            <button class="g2-tab ${tab === 'signboard' ? 'on' : ''}" onclick="NightScene.switchGarageTab('signboard')">🎨 간판</button>
            <span class="g2-wallet">🪙 ${money().toLocaleString()}원</span>
          </div>
          <div class="garage-tab-body g2-body" id="garageTabBody"></div>
        </section>
      </div>
    `;
    this.renderGarageTabContent();
    this.drawTruckPreviewCanvas();
  };

  // ★ 업그레이드를 사고 나서 내일 장볼 돈이 너무 적게 남으면 한 번 더 물어봄
  const SHOPPING_RESERVE = 6000;
  const guardSpend = (name, getCost) => {
    const orig = NightScene[name];
    NightScene[name] = function (...args) {
      const cost = getCost.apply(this, args) || 0;
      const left = (GameState.money || 0) - cost;
      if (cost > 0 && left >= 0 && left < SHOPPING_RESERVE && !this._spendConfirmed) {
        SoundManager.playSFX('click');
        ModalManager.confirm(
          `이걸 사면 ${left.toLocaleString()}원만 남아요.\n내일 아침 재료 살 돈이 모자랄 수 있어요!\n(재료비로 ${SHOPPING_RESERVE.toLocaleString()}원 정도 남겨 두는 걸 추천해요)\n\n그래도 살까요?`,
          () => { this._spendConfirmed = true; try { orig.apply(this, args); } finally { this._spendConfirmed = false; } },
          null,
          '💸 남는 돈 확인'
        );
        return;
      }
      return orig.apply(this, args);
    };
  };
  guardSpend('upgradeTruckPart', (key, cost) => cost);
  guardSpend('upgradeContainer', (key, cost) => cost);
  guardSpend('buyNextTierTruck', (tier, cost) => cost);
  guardSpend('buyUnlock', function (key) { const sp = this.UNLOCK_SPECS.find((s) => s.key === key); return sp ? sp.cost : 0; });
  guardSpend('buyCityPermit', function (key) { const sp = this.CITY_PERMIT_SPECS.find((s) => s.key === key); return sp ? sp.cost : 0; });

  // 지갑 표시도 함께 갱신
  const renderTab0 = NightScene.renderGarageTabContent;
  NightScene.renderGarageTabContent = function () {
    renderTab0.call(this);
    const w = document.querySelector('.g2-wallet');
    if (w) w.textContent = `🪙 ${money().toLocaleString()}원`;
  };

  /* ---------------- 🔧 트럭 탭 ---------------- */
  NightScene.renderTuningTab = function (box) {
    const tier = GameState.truck.tier;
    const parts = GameState.truck.parts;
    const nextTier = tier < 4 ? tier + 1 : null;
    const cap = tier + 1;
    const doneCount = this.PART_SPECS.filter((sp) => (parts[sp.key] || 1) >= cap).length;
    const allDone = doneCount === this.PART_SPECS.length;

    let banner;
    if (nextTier) {
      const n = this.TRUCK_TIERS[nextTier];
      banner = `
        <div class="g2-next ${allDone ? 'ready' : ''}">
          <div class="g2-next-txt">
            <b>🚚 다음 트럭: ${n.name}</b>
            <span>${allDone ? '부품 튜닝 완료! 새 트럭을 뽑을 수 있어요' : `부품 ${doneCount}/${this.PART_SPECS.length}개를 Lv.${cap}까지 올리면 열려요`}</span>
            <div class="g2-bar"><i style="width:${Math.round(doneCount / this.PART_SPECS.length * 100)}%"></i></div>
          </div>
          ${priceBtn(n.cost, `NightScene.buyNextTierTruck(${nextTier}, ${n.cost})`, { locked: !allDone, lockText: `${doneCount}/${this.PART_SPECS.length}` })}
        </div>`;
    } else {
      banner = `<div class="g2-next ready"><div class="g2-next-txt"><b>👑 최고 등급 트럭 보유 중!</b><span>더 이상 바꿀 트럭이 없어요</span></div></div>`;
    }

    const cards = this.PART_SPECS.map((sp) => {
      const lv = parts[sp.key] || 1;
      const capped = lv >= cap;
      const absMax = lv >= 4;
      const cost = sp.baseCost * lv;
      const { icon, label } = splitIcon(sp.name);
      return `
        <div class="upg-card ${capped ? 'maxed' : ''}">
          <div class="upg-ico">${icon}</div>
          <div class="upg-main">
            <div class="upg-name">${label}</div>
            <div class="upg-desc">${sp.desc}</div>
            <div class="upg-foot">
              ${pips(lv, cap, 4)}
              ${priceBtn(cost, `NightScene.upgradeTruckPart('${sp.key}', ${cost}, ${cap})`, { done: capped, doneText: absMax ? 'MAX' : '새 트럭 필요' })}
            </div>
          </div>
        </div>`;
    }).join('');

    const colors = this.COLOR_THEMES.map((th) => `
      <button class="g2-color ${GameState.truck.bodyColor === th.body ? 'on' : ''}" title="${th.name}"
        style="background:linear-gradient(180deg, ${th.body} 0 62%, ${th.stripe} 62% 100%);"
        onclick="NightScene.applyTruckTheme('${th.body}', '${th.stripe}'); NightScene.renderGarageTabContent();"></button>`).join('');

    box.innerHTML = `
      ${banner}
      <div class="upg-grid">${cards}</div>
      <div class="g2-colors"><span>🎨 트럭 색 (무료)</span>${colors}</div>
    `;
  };

  /* ---------------- 📦 설비 탭 (해금 · 허가증 · 확장) ---------------- */
  NightScene.renderContainerTab = function (box) {
    const seg = this.containerSeg || 'unlock';
    const segBtn = (k, t) => `<button class="g2-seg ${seg === k ? 'on' : ''}" onclick="NightScene.containerSeg='${k}'; NightScene.renderGarageTabContent();">${t}</button>`;
    let cards = '';

    if (seg === 'unlock') {
      cards = this.UNLOCK_SPECS.map((sp) => {
        const owned = Boolean(GameState.unlocks[sp.key]);
        const { icon, label } = splitIcon(sp.name);
        return `
          <div class="upg-card ${owned ? 'maxed' : ''}">
            <div class="upg-ico">${icon}</div>
            <div class="upg-main">
              <div class="upg-name">${label}</div>
              <div class="upg-desc">${sp.desc}</div>
              <div class="upg-foot"><span></span>${priceBtn(sp.cost, `NightScene.buyUnlock('${sp.key}')`, { done: owned, doneText: '해금 완료' })}</div>
            </div>
          </div>`;
      }).join('');
    } else if (seg === 'permit') {
      const tier = GameState.truck.tier, rep = GameState.reputation || 0;
      cards = this.CITY_PERMIT_SPECS.map((sp) => {
        const owned = GameState.isCityUnlocked(sp.key);
        const repOk = rep >= sp.reqRep, tierOk = tier >= sp.reqTier;
        const { icon, label } = splitIcon(sp.name);
        return `
          <div class="upg-card ${owned ? 'maxed' : ''}">
            <div class="upg-ico">${icon}</div>
            <div class="upg-main">
              <div class="upg-name">${label}</div>
              <div class="upg-desc">
                <span class="cond ${repOk ? 'ok' : ''}">⭐ 입소문 ${rep}/${sp.reqRep}</span>
                ${sp.reqTier > 1 ? `<span class="cond ${tierOk ? 'ok' : ''}">🚚 트럭 Lv.${tier}/${sp.reqTier}</span>` : ''}
              </div>
              <div class="upg-foot"><span></span>${priceBtn(sp.cost, `NightScene.buyCityPermit('${sp.key}')`, { done: owned, doneText: '허가 완료', locked: !owned && !(repOk && tierOk), lockText: '조건 부족' })}</div>
            </div>
          </div>`;
      }).join('');
    } else {
      const lvObj = GameState.containerLevels;
      cards = this.CONTAINER_SPECS.map((sp) => {
        const lv = lvObj[sp.key] || 1;
        const isMax = lv >= 4;
        const curCap = GameState.getMaxCapacity(sp.type);
        lvObj[sp.key] = Math.min(4, lv + 1);
        const nextCap = GameState.getMaxCapacity(sp.type);
        lvObj[sp.key] = lv;
        const cost = sp.costs[lv] || 99999;
        const { icon, label } = splitIcon(sp.name);
        return `
          <div class="upg-card ${isMax ? 'maxed' : ''}">
            <div class="upg-ico">${icon}</div>
            <div class="upg-main">
              <div class="upg-name">${label}</div>
              <div class="upg-desc"><b>${curCap}${sp.unit}</b>${isMax ? ' (최대)' : ` → <b class="up">${nextCap}${sp.unit}</b>`}</div>
              <div class="upg-foot">${pips(lv, 4, 4)}${priceBtn(cost, `NightScene.upgradeContainer('${sp.key}', ${cost})`, { done: isMax, doneText: 'MAX' })}</div>
            </div>
          </div>`;
      }).join('');
    }

    box.innerHTML = `
      <div class="g2-segs">${segBtn('unlock', '🔓 새 메뉴 해금')}${segBtn('permit', '🗺️ 도시 허가증')}${segBtn('cap', '📦 용량 늘리기')}</div>
      <div class="upg-grid">${cards}</div>
    `;
  };
})();
