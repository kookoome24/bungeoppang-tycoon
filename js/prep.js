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
    guideMsg: '좌측 선반에서 어묵 봉지(12개입)를 골라 도마에 올리세요!'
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

    if (GameState.prepared.mainPanType === 'takoyaki') {
      this.fillingType = 'octopus';
      this.selectedGrade = 'mid';
    } else {
      this.fillingType = 'redbean';
      this.selectedGrade = 'low';
    }

    const isWarm = GameState.isWarmSeason();
    const sub1Title = isWarm ? '🍧 3. 과일빙수' : '🍢 3. 어묵(12개)';
    const sub2Title = isWarm ? '🍦 4. 소프트콘' : '🥞 4. 호떡꿀소';

    stage.innerHTML = `
      <div class="prep-classic-layout">
        <!-- 좌측: 메인 철판 선택 + 공정 4탭 + 재료 선반 -->
        <aside class="prep-left-shelf">
          <div class="ui-card" style="padding:5px; margin-bottom:6px;">
            <div style="font-size:calc(10px * var(--fs, 1)); color:var(--tx-gold); text-align:center; margin-bottom:4px;">
              🔥 오늘 장착할 메인 철판 선택
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px;">
              <button class="pixel-btn ${GameState.prepared.mainPanType === 'bungeo' ? 'primary' : ''}"
                id="panBtn_bungeo" style="font-size:calc(11px * var(--fs, 1)); padding:5px 2px;"
                onclick="PrepScene.selectMainPan('bungeo')">
                🐟 붕어빵 틀
              </button>
              <button class="pixel-btn ${GameState.prepared.mainPanType === 'takoyaki' ? 'primary' : ''}"
                id="panBtn_takoyaki" style="font-size:calc(11px * var(--fs, 1)); padding:5px 2px;"
                onclick="PrepScene.selectMainPan('takoyaki')">
                ${GameState.isRecipeUnlocked('takoyaki') ? '🐙' : '🔒'} 타코야끼 판
              </button>
            </div>
          </div>

          <div class="prep-vertical-tabs">
            <button class="pv-tab-btn active" id="pTab_batter" onclick="PrepScene.switchTab('batter')">
              🥣 1. 반죽 배합
            </button>
            <button class="pv-tab-btn" id="pTab_filling" onclick="PrepScene.switchTab('filling')">
              <span id="pTabFillingLabel">${GameState.prepared.mainPanType === 'takoyaki' ? '🐙 2. 타코속재료' : '🫘 2. 붕어속재료'}</span>
            </button>
            <button class="pv-tab-btn" id="pTab_sub1" onclick="PrepScene.switchTab('sub1')">
              ${sub1Title}
            </button>
            <button class="pv-tab-btn" id="pTab_sub2" onclick="PrepScene.switchTab('sub2')">
              ${sub2Title}
            </button>
          </div>

          <div class="prep-shelf-body" id="prepLeftShelfBody"></div>
        </aside>

        <!-- 중앙: 와이드 작업대 -->
        <section class="prep-center-stage">
          <canvas id="prepCanvas" width="540" height="360"></canvas>
        </section>

        <!-- 우측: 오늘 적재량(상단 고정) + 트럭 냉장고 현황(하단 단독 스크롤) -->
        <aside class="prep-right-panel">
          <div class="prep-info-box" id="prepRightInfo"
            style="display:flex; flex-direction:column; overflow:hidden; flex:1;"></div>

          <div class="prep-footer-btns">
            <button class="pixel-btn" style="width:100%; padding:9px; font-size:calc(12px * var(--fs, 1));"
              onclick="PrepScene.goBackToMart()">
              🛒 마트로 다시 이동하기 (재료 구매/판매)
            </button>
            <button class="pixel-btn green" style="width:100%; padding:11px; font-size:calc(13px * var(--fs, 1));"
              onclick="PrepScene.finishPrepAndDrive()">
              🚚 손질 완료! 운전석으로 출발 ▶
            </button>
          </div>
        </aside>
      </div>
    `;

    this.renderLeftShelf();
    this.updateRightPanel();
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

    const bBtn = document.getElementById('panBtn_bungeo');
    const tBtn = document.getElementById('panBtn_takoyaki');
    if (bBtn) bBtn.classList.toggle('primary', panType === 'bungeo');
    if (tBtn) tBtn.classList.toggle('primary', panType === 'takoyaki');

    const lbl = document.getElementById('pTabFillingLabel');
    if (lbl) lbl.textContent = panType === 'takoyaki' ? '🐙 2. 타코속재료' : '🫘 2. 붕어속재료';

    this.renderLeftShelf();
    this.updateRightPanel();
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

    ['batter', 'filling', 'sub1', 'sub2'].forEach((t) => {
      const btn = document.getElementById(`pTab_${t}`);
      if (btn) btn.classList.toggle('active', t === tab);
    });
    this.renderLeftShelf();
    this.updateRightPanel();
  },

  selectGrade(grade) {
    SoundManager.playSFX('click');
    this.selectedGrade = grade;
    this.piping.squeezeAccum = 0;
    this.renderLeftShelf();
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
    this.renderLeftShelf();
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
    this.renderLeftShelf();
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
    this.renderLeftShelf();
  },

  renderLeftShelf() {
    const shelf = document.getElementById('prepLeftShelfBody');
    if (!shelf) return;
    const rm = GameState.rawMaterials;
    const isWarm = GameState.isWarmSeason();

    if (this.currentTab === 'batter') {
      const f = rm.flour;
      const isReady = this.bowl.mixProgress >= 90 && !this.bowl.isFailed;

      shelf.innerHTML = `
        <div class="shelf-sec-title">🌾 1. 밀가루 (클릭 또는 볼로 드래그)</div>
        <div class="shelf-item-card ${this.selectedTool === 'flour' && this.selectedGrade === 'low' ? 'selected' : ''}"
          onpointerdown="PrepScene.startShelfDrag(event, 'flour', 'low')">
          <div><strong>하급 밀가루</strong> <span class="g-tag">가성비</span></div>
          <div class="g-amount">냉장고 잔량: <strong style="color:${f.low > 0 ? 'var(--tx-good)' : 'var(--tx-bad)'};">${f.low}g</strong></div>
        </div>
        <div class="shelf-item-card ${this.selectedTool === 'flour' && this.selectedGrade === 'mid' ? 'selected' : ''}"
          onpointerdown="PrepScene.startShelfDrag(event, 'flour', 'mid')">
          <div><strong>중급 밀가루</strong> <span class="g-tag mid">표준</span></div>
          <div class="g-amount">냉장고 잔량: <strong style="color:${f.mid > 0 ? 'var(--tx-good)' : 'var(--tx-bad)'};">${f.mid}g</strong></div>
        </div>
        <div class="shelf-item-card ${this.selectedTool === 'flour' && this.selectedGrade === 'high' ? 'selected' : ''}"
          onpointerdown="PrepScene.startShelfDrag(event, 'flour', 'high')">
          <div><strong>★상급 유기농</strong> <span class="g-tag high">고급</span></div>
          <div class="g-amount">냉장고 잔량: <strong style="color:${f.high > 0 ? 'var(--tx-good)' : 'var(--tx-bad)'};">${f.high}g</strong></div>
        </div>

        <div class="shelf-sec-title" style="margin-top:4px;">💧 2. 물 & 반죽기 (클릭 또는 드래그)</div>
        <div class="shelf-item-card tool-card ${this.selectedTool === 'water' ? 'selected' : ''}"
          onpointerdown="PrepScene.startShelfDrag(event, 'water', null)">
          <div><strong>🚰 정수기 물 주전자</strong></div>
          <div style="font-size:calc(10px * var(--fs, 1)); color:var(--tx-cool);">스텐볼 위에서 누르면 물 붓기</div>
        </div>
        <div class="shelf-item-card tool-card ${this.selectedTool === 'whisk' ? 'selected' : ''}"
          onpointerdown="PrepScene.startShelfDrag(event, 'whisk', null)">
          <div><strong>🥄 스텐 거품기 (반죽 도구)</strong></div>
          <div style="font-size:calc(10px * var(--fs, 1)); color:var(--tx-gold);">볼 안에서 좌우로 저어주기!</div>
        </div>

        ${isReady ? `
          <button class="pixel-btn green" style="width:100%; margin-top:4px; padding:8px; font-size:calc(11px * var(--fs, 1));"
            onclick="PrepScene.pourBowlIntoKettle()">
            🫖 완성된 반죽 주전자에 담기 (+${Math.floor(this.bowl.flourG / 2)}회분)
          </button>
        ` : ''}
        ${this.bowl.isFailed ? `
          <button class="pixel-btn danger" style="width:100%; margin-top:4px; font-size:calc(11px * var(--fs, 1)); padding:8px;"
            onclick="PrepScene.discardFailedBowl()">
            🗑️ 망친 반죽 버리고 볼 비우기
          </button>
        ` : ''}
      `;
    } else if (this.currentTab === 'filling') {
      const isTako = GameState.prepared.mainPanType === 'takoyaki';

      if (!isTako) {
        const fObj = rm[this.fillingType] || rm.redbean;
        const nameMap = { redbean: '통팥', cream: '슈크림', pizza: '피자앙금' };
        const fName = nameMap[this.fillingType] || '통팥';

        shelf.innerHTML = `
          <div class="shelf-sec-title">🐟 붕어빵 앙금 3종 선택</div>
          <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:3px; margin-bottom:6px;">
            <button class="pixel-btn ${this.fillingType === 'redbean' ? 'primary' : ''}" style="font-size:calc(10px * var(--fs, 1)); padding:5px 2px;"
              onclick="PrepScene.selectFillingType('redbean')">🫘통팥</button>
            <button class="pixel-btn ${this.fillingType === 'cream' ? 'primary' : ''}" style="font-size:calc(10px * var(--fs, 1)); padding:5px 2px;"
              onclick="PrepScene.selectFillingType('cream')">🍮슈크림</button>
            <button class="pixel-btn ${this.fillingType === 'pizza' ? 'primary' : ''}" style="font-size:calc(10px * var(--fs, 1)); padding:5px 2px;"
              onclick="PrepScene.selectFillingType('pizza')">${GameState.isRecipeUnlocked('pizza') ? '🍕' : '🔒'}피자</button>
          </div>

          <div class="shelf-sec-title">📦 짤주머니 선택 후 스텐통에 짜기 (2g=1개)</div>
          ${this.fillingType === 'pizza' ? `
            <div class="shelf-item-card selected" onpointerdown="PrepScene.startShelfDrag(event, 'piping', 'mid')">
              <div><strong>🍕 특선 피자앙금 짤주머니</strong></div>
              <div class="g-amount">냉장고 잔량: <strong style="color:${(fObj.mid || 0) > 0 ? 'var(--tx-good)' : 'var(--tx-bad)'};">${fObj.mid || 0}g</strong></div>
            </div>
          ` : `
            <div class="shelf-item-card ${this.selectedGrade === 'low' ? 'selected' : ''}"
              onpointerdown="PrepScene.startShelfDrag(event, 'piping', 'low')">
              <div><strong>하급 ${fName} 짤주머니</strong></div>
              <div class="g-amount">냉장고 잔량: <strong style="color:${(fObj.low || 0) > 0 ? 'var(--tx-good)' : 'var(--tx-bad)'};">${fObj.low || 0}g</strong></div>
            </div>
            <div class="shelf-item-card ${this.selectedGrade === 'mid' ? 'selected' : ''}"
              onpointerdown="PrepScene.startShelfDrag(event, 'piping', 'mid')">
              <div><strong>중급 ${fName} 짤주머니</strong></div>
              <div class="g-amount">냉장고 잔량: <strong style="color:${(fObj.mid || 0) > 0 ? 'var(--tx-good)' : 'var(--tx-bad)'};">${fObj.mid || 0}g</strong></div>
            </div>
            <div class="shelf-item-card ${this.selectedGrade === 'high' ? 'selected' : ''}"
              onpointerdown="PrepScene.startShelfDrag(event, 'piping', 'high')">
              <div><strong>★상급 ${fName} 짤주머니</strong></div>
              <div class="g-amount">냉장고 잔량: <strong style="color:${(fObj.high || 0) > 0 ? 'var(--tx-good)' : 'var(--tx-bad)'};">${fObj.high || 0}g</strong></div>
            </div>
          `}
          <div style="font-size:calc(10px * var(--fs, 1)); color:var(--tx-sub); margin-top:4px; line-height:1.35;">
            💡 잔량이 있는 짤주머니를 잡고 중앙 스텐통 위에서 누르면 앙금이 짜집니다!
          </div>
        `;
      } else {
        const tKey = (this.fillingType === 'octopus' || this.fillingType === 'shrimp') ? this.fillingType : 'octopus';
        const fObj = rm[tKey];
        const fName = tKey === 'octopus' ? '🐙 손질문어' : '🦐 통통새우';
        const remainG = (fObj && fObj.mid) || 0;

        shelf.innerHTML = `
          <div class="shelf-sec-title">🐙 타코야끼 속재료 2종 선택</div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px; margin-bottom:6px;">
            <button class="pixel-btn ${tKey === 'octopus' ? 'primary' : ''}" style="font-size:calc(11px * var(--fs, 1)); padding:6px 4px;"
              onclick="PrepScene.selectFillingType('octopus')">🐙 문어</button>
            <button class="pixel-btn ${tKey === 'shrimp' ? 'primary' : ''}" style="font-size:calc(11px * var(--fs, 1)); padding:6px 4px;"
              onclick="PrepScene.selectFillingType('shrimp')">🦐 새우</button>
          </div>

          <div class="shelf-sec-title">📦 스텐통으로 드래그해 담기 (2g=1개)</div>
          <div class="shelf-item-card selected" onpointerdown="PrepScene.startShelfDrag(event, 'piping', 'mid')">
            <div><strong>${fName} 팩 (타코용)</strong></div>
            <div class="g-amount">냉장고 잔량: <strong style="color:${remainG > 0 ? 'var(--tx-good)' : 'var(--tx-bad)'};">${remainG}g</strong></div>
          </div>
          <div style="font-size:calc(10px * var(--fs, 1)); color:var(--tx-sub); margin-top:6px; line-height:1.4;">
            💡 카드를 잡고 중앙 스텐통 위에서 누르고 있으면 문어·새우가 채워집니다!
          </div>
        `;
      }
    } else if (this.currentTab === 'sub1') {
      if (!isWarm) {
        const o = rm.odengPack;
        shelf.innerHTML = `
          <div class="shelf-sec-title">🍢 어묵 봉지 선택 (1봉지 = 12꼬치)</div>
          <div class="shelf-item-card ${this.selectedGrade === 'low' ? 'selected' : ''}" onclick="PrepScene.selectGrade('low')">
            <div><strong>하급 어묵 (12개입)</strong></div>
            <div class="g-amount">냉장고 보유: <strong style="color:${o.low > 0 ? 'var(--tx-good)' : 'var(--tx-bad)'};">${o.low}봉지</strong></div>
          </div>
          <div class="shelf-item-card ${this.selectedGrade === 'mid' ? 'selected' : ''}" onclick="PrepScene.selectGrade('mid')">
            <div><strong>중급 어묵 (12개입)</strong></div>
            <div class="g-amount">냉장고 보유: <strong style="color:${o.mid > 0 ? 'var(--tx-good)' : 'var(--tx-bad)'};">${o.mid}봉지</strong></div>
          </div>
          <div class="shelf-item-card ${this.selectedGrade === 'high' ? 'selected' : ''}" onclick="PrepScene.selectGrade('high')">
            <div><strong>★상급 부산어묵 (12개입)</strong></div>
            <div class="g-amount">냉장고 보유: <strong style="color:${o.high > 0 ? 'var(--tx-good)' : 'var(--tx-bad)'};">${o.high}봉지</strong></div>
          </div>
          <button class="pixel-btn primary" style="width:100%; margin-top:8px; padding:10px; font-size:calc(12px * var(--fs, 1));"
            ${this.odengWork.packLoaded ? 'disabled' : ''} onclick="PrepScene.openOdengPack()">
            ${this.odengWork.packLoaded ? '👇 중앙의 노란 손잡이를 내리세요!' : '✂️ 1봉지(12꼬치) 도마에 올리기'}
          </button>
        `;
      } else {
        const syr = rm[this.bingsuFlavor] || rm.melonSyrup;
        const remainSyr = syr.mid || 0;
        shelf.innerHTML = `
          <div class="shelf-sec-title">🧊 1. 빙수 얼음 갈기 (1개=12그릇)</div>
          <div class="shelf-item-card tool-card ${this.selectedTool === 'bingsuIce' ? 'selected' : ''}"
            onpointerdown="PrepScene.startShelfDrag(event, 'bingsuIce', null)">
            <div><strong>🧊 대형 각얼음 (빙수기로 드래그)</strong></div>
            <div class="g-amount">냉장고 보유: <strong style="color:${(rm.ice || 0) > 0 ? 'var(--tx-good)' : 'var(--tx-bad)'};">${rm.ice || 0}개</strong></div>
          </div>

          <div class="shelf-sec-title" style="margin-top:6px;">🍧 2. 과일빙수 시럽 3맛 채우기</div>
          <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:3px; margin-bottom:5px;">
            <button class="pixel-btn ${this.bingsuFlavor === 'melonSyrup' ? 'primary' : ''}" style="font-size:calc(10px * var(--fs, 1)); padding:5px 2px;"
              onclick="PrepScene.selectBingsuFlavor('melonSyrup')">🍈메론</button>
            <button class="pixel-btn ${this.bingsuFlavor === 'strawSyrup' ? 'primary' : ''}" style="font-size:calc(10px * var(--fs, 1)); padding:5px 2px;"
              onclick="PrepScene.selectBingsuFlavor('strawSyrup')">${GameState.isRecipeUnlocked('strawSyrup') ? '🍓' : '🔒'}딸기</button>
            <button class="pixel-btn ${this.bingsuFlavor === 'chocoSyrup' ? 'primary' : ''}" style="font-size:calc(10px * var(--fs, 1)); padding:5px 2px;"
              onclick="PrepScene.selectBingsuFlavor('chocoSyrup')">${GameState.isRecipeUnlocked('chocoSyrup') ? '🍫' : '🔒'}초코</button>
          </div>
          <div class="shelf-item-card ${this.selectedTool === 'bingsuSyrup' ? 'selected' : ''}"
            onpointerdown="PrepScene.startShelfDrag(event, 'bingsuSyrup', 'mid')">
            <div><strong>선택한 시럽 병 (드래그해 붓기)</strong></div>
            <div class="g-amount">냉장고 잔량: <strong style="color:${remainSyr > 0 ? 'var(--tx-good)' : 'var(--tx-bad)'};">${remainSyr}g</strong></div>
          </div>
        `;
      }
    } else if (this.currentTab === 'sub2') {
      const sub2Key = isWarm ? 'icecream' : 'hotteok';
      if (!GameState.isRecipeUnlocked(sub2Key)) {
        shelf.innerHTML = `
          <div class="ui-warn">
            🔒 ${isWarm ? '🍦 여름 소프트콘 급속냉각기' : '🥞 겨울 호떡 철판 & 누르개 세트'}가 아직 해금되지 않았습니다.<br/>
            <span style="color:var(--tx-sub); font-size:calc(11px * var(--fs, 1));">심야 차고 → [📦 2. 설비 해금 · 보관통 확장] 탭에서 해금하세요.</span>
          </div>
        `;
        return;
      }
      if (!isWarm) {
        const hs = rm.hotteokSugar;
        shelf.innerHTML = `
          <div class="shelf-sec-title">🥞 호떡 꿀설탕 채우기 (2g=1개)</div>
          <div class="shelf-item-card ${this.selectedGrade === 'low' ? 'selected' : ''}"
            onpointerdown="PrepScene.startShelfDrag(event, 'hotteokSugar', 'low')">
            <div><strong>하급 호떡 꿀설탕</strong></div>
            <div class="g-amount">냉장고 잔량: <strong style="color:${(hs.low || 0) > 0 ? 'var(--tx-good)' : 'var(--tx-bad)'};">${hs.low || 0}g</strong></div>
          </div>
          <div class="shelf-item-card ${this.selectedGrade === 'high' ? 'selected' : ''}"
            onpointerdown="PrepScene.startShelfDrag(event, 'hotteokSugar', 'high')">
            <div><strong>★상급 씨앗 호떡꿀설탕</strong></div>
            <div class="g-amount">냉장고 잔량: <strong style="color:${(hs.high || 0) > 0 ? 'var(--tx-good)' : 'var(--tx-bad)'};">${hs.high || 0}g</strong></div>
          </div>
          <div style="font-size:calc(10px * var(--fs, 1)); color:var(--tx-sub); margin-top:6px; line-height:1.4;">
            💡 중앙 호떡 설탕통으로 드래그해 채우세요! (영업 시 반죽 1회 + 꿀설탕 1개로 호떡을 굽습니다)
          </div>
        `;
      } else {
        const mm = rm.milkMix;
        const remainMilk = mm.mid || 0;
        shelf.innerHTML = `
          <div class="shelf-sec-title">🍦 소프트 아이스크림 원액 (10g=1콘)</div>
          <div class="shelf-item-card selected"
            onpointerdown="PrepScene.startShelfDrag(event, 'milkMix', 'mid')">
            <div><strong>🍦 목장 우유원액 팩 (드래그!)</strong></div>
            <div class="g-amount">냉장고 잔량: <strong style="color:${remainMilk > 0 ? 'var(--tx-good)' : 'var(--tx-bad)'};">${remainMilk}g</strong></div>
          </div>
          <div style="font-size:calc(10px * var(--fs, 1)); color:var(--tx-sub); margin-top:6px; line-height:1.4;">
            💡 우유원액을 중앙 냉각 탱크로 드래그하면 소프트 아이스크림 원액이 채워집니다!
          </div>
        `;
      }
    }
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

  getMixingStatusMessage() {
    const b = this.bowl;
    if (b.isFailed) return `💥 반죽 실패: ${b.failReason}`;
    if (this.bowlHint && performance.now() < this.bowlHint.until) return this.bowlHint.text;
    if (b.mixProgress <= 0) {
      if (b.flourG === 0 && b.waterMl === 0) return '좌측 선반에서 [밀가루]와 [물 주전자]를 스텐볼에 부어주세요!';
      return '좌측 선반에서 [🥄스텐 거품기]를 골라 볼 안에서 좌우로 비벼주세요!';
    }
    if (b.mixProgress < 40) return '🥣 반죽이 진행 중...';
    if (b.mixProgress < 90) return '✨ 반죽이 찰지게 잘되고 있어요!';
    if (b.mixProgress <= 122) return '🌟 반죽이 완벽해요! (스텐볼을 터치해 주전자에 담으세요!)';
    return '⚠️ 너무 오래 저어 반죽이 질겨지기 직전이에요! 멈추세요!';
  },

  triggerBowlFailure(reason) {
    const b = this.bowl;
    if (b.isFailed) return;
    SoundManager.playSFX('error');
    b.isFailed = true;
    this.activeTool = null;
    b.failReason = reason;
    this.renderLeftShelf();
  },

  discardFailedBowl() {
    SoundManager.playSFX('click');
    const lostCost = Math.round(this.bowl.flourG * 15);
    GameState.dailyExpenses.wasteCost = (GameState.dailyExpenses.wasteCost || 0) + lostCost;
    this.resetBowlState();
    this.renderLeftShelf();
    this.updateRightPanel();
  },

  pourBowlIntoKettle() {
    const b = this.bowl;
    if (b.isFailed) return;
    if (b.flourG < 10) {
      SoundManager.playSFX('error');
      ModalManager.alert('밀가루가 너무 적습니다! 최소 10g(5회분) 이상 넣고 반죽해 주세요.');
      return;
    }
    if (b.mixProgress < 90) {
      SoundManager.playSFX('error');
      ModalManager.alert('아직 반죽이 완성되지 않았습니다!');
      return;
    }

    const visc = this.getBowlViscosity();
    if (visc < 22 || visc > 78) {
      this.triggerBowlFailure(visc < 22 ? '물이 너무 많아 한강물 반죽이 되었습니다!' : '물이 부족해 날가루 떡이 되었습니다!');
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
    this.renderLeftShelf();
    this.updateRightPanel();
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
    this.odengWork.guideMsg = '👇 노란색 [아래로 드래그] 손잡이를 잡고 밑으로 쭈욱 내려주세요!';
    this.renderLeftShelf();
    this.updateRightPanel();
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
            this.triggerBowlFailure('물을 넣지 않고 쌩날가루만 저어 반죽에 실패했습니다!');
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
              this.triggerBowlFailure(visc < 22 ? '물이 너무 많아 한강물 반죽이 되었습니다!' : '물이 부족해 날가루 떡이 되었습니다!');
              return;
            }
            if (b.mixProgress >= 135) {
              this.triggerBowlFailure('완벽한 반죽을 너무 오래 저어 글루텐 과다로 실패했습니다!');
              return;
            }
            if (!wasReady && b.mixProgress >= 90) {
              SoundManager.playSFX('ready');
              this.renderLeftShelf();
            }
          }
        }
      }

      if (this.currentTab === 'sub1' && !GameState.isWarmSeason() && this.activeTool === 'odeng' && this.odengWork.packLoaded) {
        const ow = this.odengWork;
        const targetY = Math.max(58, Math.min(278, pos.y));
        const dy = targetY - ow.handleY;

        if (dy > 0) {
          ow.guideMsg = '🍢 지그재그 결을 따라 어묵 12꼬치가 부드럽게 꽂히는 중...';
          ow.handleY += Math.min(dy, 2.6);
          ow.progress = Math.min(100, Math.round(((ow.handleY - 58) / 216) * 100));
          ow.handleX = 270 + Math.sin((ow.progress / 100) * Math.PI * 5) * 42;
          if (ow.progress >= 100) this.completeOdengPack();
        }
      }
    };

    window.onpointerup = () => {
      this.activeTool = null;
    };
  },

  completeOdengPack() {
    const ow = this.odengWork;
    if (!ow.packLoaded) return;
    ow.packLoaded = false;
    this.activeTool = null;
    ow.progress = 100;
    ow.guideMsg = '✨ 어묵 1봉지(12꼬치) 손질 완료! 어묵통에 12개 담겼습니다!';

    const gScore = GameState.getGradePoint(ow.loadedGrade);
    const cur = GameState.prepared.odengSkewers;
    GameState.prepared.odengQuality = Number(
      ((GameState.prepared.odengQuality * cur + gScore * 12) / (cur + 12)).toFixed(2)
    );
    GameState.prepared.odengSkewers += 12;

    SoundManager.playSFX('fanfare');
    this.renderLeftShelf();
    this.updateRightPanel();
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
            this.showBowlHint('🥣 볼이 꽉 찼어요! 밀가루는 여기까지 (물 넣을 자리 남겨두기)');
            this.renderLeftShelf(); this.updateRightPanel();
          } else if ((rm.flour[this.selectedGrade] || 0) > 0) {
            rm.flour[this.selectedGrade] -= 1;
            b.flourG += 1;
            if (tick % 12 === 0) SoundManager.playSFX('flour');
            b.qualityWeightedSum += GameState.getGradePoint(this.selectedGrade);
            if (b.mixProgress > 0) b.mixProgress = Math.max(0, b.mixProgress - 1.0);
            if ((rm.flour[this.selectedGrade] || 0) <= 0) this.activeTool = null;
            if (tick % 6 === 0 || !this.activeTool) { this.renderLeftShelf(); this.updateRightPanel(); }
          } else {
            this.activeTool = null;
          }
        } else if (this.activeTool === 'water' && tick % 3 === 0) {
          if (b.flourG + b.waterMl >= b.maxVolume) {
            this.activeTool = null;
            this.showBowlHint('💧 볼이 꽉 찼어요! 물은 여기까지');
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
          this.renderLeftShelf();
          this.updateRightPanel();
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
            this.renderLeftShelf();
            this.updateRightPanel();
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
            this.renderLeftShelf();
            this.updateRightPanel();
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
            this.renderLeftShelf();
            this.updateRightPanel();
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
            this.renderLeftShelf();
            this.updateRightPanel();
          } else {
            this.activeTool = null;
          }
        }
      }

    }
  },

  // (그림 그리기 함수들은 js/prep_art.js 로 옮겼습니다)

  updateRightPanel() {
    const box = document.getElementById('prepRightInfo');
    if (!box) return;

    const prevFridgeScroll = document.getElementById('fridgeOnlyScrollBox');
    const savedScrollTop = prevFridgeScroll ? prevFridgeScroll.scrollTop : 0;

    const rm = GameState.rawMaterials;
    const p = GameState.prepared;
    const isWarm = GameState.isWarmSeason();
    const isTako = p.mainPanType === 'takoyaki';

    const maxKettle = GameState.getMaxCapacity('kettle');
    const maxTub = GameState.getMaxCapacity('tub');
    const maxOdeng = GameState.getMaxCapacity('odeng');

    const curFridgeW = GameState.getCurrentFridgeWeight();
    const maxFridgeW = GameState.getMaxFridgeCapacity();
    const fridgePct = Math.min(100, Math.round((curFridgeW / maxFridgeW) * 100));

    const makeFridgeItemCard = (title, obj, unit) => {
      const l = (obj && obj.low) || 0;
      const m = (obj && obj.mid) || 0;
      const h = (obj && obj.high) || 0;
      return `
        <div class="ui-card" style="padding:4px 6px;">
          <div style="font-size:calc(11px * var(--fs, 1)); color:var(--tx-gold); font-weight:bold; border-bottom:1px dashed var(--ui-line); padding-bottom:2px; margin-bottom:3px;">
            ${title}
          </div>
          <div style="font-size:calc(10px * var(--fs, 1)); line-height:1.4;">
            <div style="display:flex; justify-content:space-between; color:${l > 0 ? 'var(--tx-main)' : 'var(--tx-off)'};"><span>하 :</span><strong>${l}${unit}</strong></div>
            <div style="display:flex; justify-content:space-between; color:${m > 0 ? 'var(--tx-cool)' : 'var(--tx-off)'};"><span>중 :</span><strong>${m}${unit}</strong></div>
            <div style="display:flex; justify-content:space-between; color:${h > 0 ? 'var(--tx-good)' : 'var(--tx-off)'};"><span>상 :</span><strong>${h}${unit}</strong></div>
          </div>
        </div>
      `;
    };

    const mainFillingRowsHTML = isTako
      ? `
        <div class="p-stat-row"><span>🐙 문어 타코통</span><strong style="color:var(--tx-gold);">${p.octopusTub} / ${maxTub}개</strong></div>
        <div class="p-stat-row"><span>🦐 새우 타코통</span><strong style="color:var(--tx-gold);">${p.shrimpTub} / ${maxTub}개</strong></div>
      `
      : `
        <div class="p-stat-row"><span>🫘 통팥 / 🍮 슈크림</span><strong style="color:var(--tx-gold);">${p.redbeanTub} / ${p.creamTub} (최대${maxTub})</strong></div>
        <div class="p-stat-row"><span>🍕 피자 앙금통</span><strong style="color:var(--tx-gold);">${p.pizzaTub} / ${maxTub}개</strong></div>
      `;

    const subMenuRowsHTML = !isWarm
      ? `
        <div class="p-stat-row"><span>🍢 어묵 조리통</span><strong style="color:var(--tx-cool);">${p.odengSkewers} / ${maxOdeng}꼬치</strong></div>
        <div class="p-stat-row"><span>🥞 호떡 꿀설탕통</span><strong style="color:var(--tx-cool);">${p.hotteokSugarTub} / ${maxTub}개</strong></div>
      `
      : `
        <div class="p-stat-row"><span>🍧 빙수얼음 / 시럽(메·딸·초)</span><strong style="color:var(--tx-cool);">🧊${p.shavedIceBowls} (${p.melonTub}/${p.strawTub}/${p.chocoTub})</strong></div>
        <div class="p-stat-row"><span>🍦 소프트콘 원액</span><strong style="color:var(--tx-cool);">${p.icecreamMixCups} / ${maxOdeng}콘</strong></div>
      `;

    box.innerHTML = `
      <div style="flex-shrink:0;">
        <div class="shelf-title" style="color:var(--tx-gold); margin-bottom:4px;">
          🚚 오늘 영업 적재량 [${isTako ? '🐙타코야끼' : '🐟붕어빵'} + ${isWarm ? '☀️여름메뉴' : '❄️겨울메뉴'}]
        </div>
        <div class="prep-stat-card" style="padding:6px 8px; line-height:1.5;">
          <div class="p-stat-row">
            <span>🫖 반죽 주전자</span>
            <strong style="color:var(--tx-good);">${p.batterAmount} / ${maxKettle}회</strong>
          </div>
          ${mainFillingRowsHTML}
          ${subMenuRowsHTML}
        </div>
      </div>

      <div style="display:flex; flex-direction:column; flex:1; min-height:0; margin-top:7px;">
        <div class="shelf-title" style="color:var(--tx-cool); margin-bottom:4px; flex-shrink:0;">
          ❄️ 트럭 냉장고 보관 현황 (Lv.${GameState.truck.tier})
        </div>

        <div class="prep-raw-card" style="padding:7px 8px; display:flex; flex-direction:column; flex:1; min-height:0; overflow:hidden;">
          <div style="flex-shrink:0;">
            <div style="display:flex; justify-content:space-between; font-size:calc(11px * var(--fs, 1));">
              <span>냉장고 적재 무게:</span>
              <strong style="color:var(--tx-good);">${curFridgeW}g / ${maxFridgeW}g (${fridgePct}%)</strong>
            </div>
            <div class="fridge-gauge-bar">
              <div class="fridge-gauge-fill" style="width:${fridgePct}%;"></div>
            </div>
          </div>

          <div id="fridgeOnlyScrollBox" style="flex:1; overflow-y:auto; display:grid; grid-template-columns:1fr 1fr; gap:5px; margin-top:4px;">
            ${makeFridgeItemCard('🌾 밀가루', rm.flour, 'g')}
            ${makeFridgeItemCard('🫘 통팥앙금', rm.redbean, 'g')}
            ${makeFridgeItemCard('🍮 슈크림', rm.cream, 'g')}
            ${makeFridgeItemCard('🍕 피자앙금', rm.pizza, 'g')}
            ${makeFridgeItemCard('🐙 손질문어', rm.octopus, 'g')}
            ${makeFridgeItemCard('🦐 손질새우', rm.shrimp, 'g')}
            ${makeFridgeItemCard('🍢 어묵(12개입)', rm.odengPack, '봉')}
            ${makeFridgeItemCard('🥞 호떡꿀설탕', rm.hotteokSugar, 'g')}
            ${makeFridgeItemCard('🍈 메론시럽', rm.melonSyrup, 'g')}
            ${makeFridgeItemCard('🍓 딸기시럽', rm.strawSyrup, 'g')}
            ${makeFridgeItemCard('🍫 초코시럽', rm.chocoSyrup, 'g')}
            ${makeFridgeItemCard('🍦 우유원액', rm.milkMix, 'g')}

            <div class="ui-card" style="padding:4px 6px;">
              <div style="font-size:calc(11px * var(--fs, 1)); color:var(--tx-gold); font-weight:bold; border-bottom:1px dashed var(--ui-line); padding-bottom:2px; margin-bottom:3px;">🪵 참나무 장작</div>
              <div style="font-size:calc(11px * var(--fs, 1)); display:flex; justify-content:space-between; color:var(--tx-gold);"><span>보유 :</span><strong>${rm.firewood || 0}개</strong></div>
            </div>
            <div class="ui-card" style="padding:4px 6px;">
              <div style="font-size:calc(11px * var(--fs, 1)); color:var(--tx-cool); font-weight:bold; border-bottom:1px dashed var(--ui-line); padding-bottom:2px; margin-bottom:3px;">🧊 각얼음</div>
              <div style="font-size:calc(11px * var(--fs, 1)); display:flex; justify-content:space-between; color:var(--tx-cool);"><span>보유 :</span><strong>${rm.ice || 0}개</strong></div>
            </div>
          </div>
        </div>
      </div>
    `;

    const newFridgeScroll = document.getElementById('fridgeOnlyScrollBox');
    if (newFridgeScroll) newFridgeScroll.scrollTop = savedScrollTop;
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
        '아직 손질된 반죽이나 서브 메뉴 재료가 없습니다!\n그래도 운전석으로 출발하시겠습니까?',
        goDrive
      );
    } else {
      goDrive();
    }
  }
};
