/* =========================================================
   js/opening.js — 시작 연출 + 레트로 도트 로고
   「오늘도 추억을 굽습니다 — 노을빛 트럭 여행일기」
   - 노을 하늘 높은 곳에서 카메라가 천천히 내려와 골목의 트럭을 비추고, 로고가 톡 떨어짐
   - 처음 한 번은 길게(약 8초), 다음부터는 짧게(약 2초). 화면을 누르면 바로 끝으로 건너뜀
   - 로고는 글꼴을 작은 캔버스에 찍은 뒤 도트로 다시 칠함 (노을 그라데이션 · 진한 테두리 · 입체 그림자)
   ========================================================= */
const Opening = {
  SEEN_KEY: 'bungeo_seen_opening_v1',
  UPPER: 300,          // 거리 그림 위에 이어 붙이는 하늘 높이 (칸)
  TITLE: '오늘도 추억을 굽습니다',
  SUB: '노을빛 트럭 여행일기',
  logo: null,          // { main, sub, fish } 캔버스 (한 번 만들어 계속 사용)
  upperSky: null,
  stars: [],

  // ---------- 하늘 (거리 그림 맨 위 색과 이어지게) ----------
  buildUpperSky() {
    const W = Art.W, H = this.UPPER;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const bands = ['#07061a', '#0b0922', '#100c2c', '#150f35', '#1a123e', '#1f1444', '#24174a'];
    const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    const n = bands.length - 1;
    for (let y = 0; y < H; y++) {
      const pos = (y / H) * n, i = Math.min(n - 1, Math.floor(pos)), t = pos - i, td = Math.max(0, Math.min(1, (t - 0.3) / 0.4));
      for (let x = 0; x < W; x++) { g.fillStyle = td * 16 > BAYER[y % 4][x % 4] ? bands[i + 1] : bands[i]; g.fillRect(x, y, 1, 1); }
    }
    // 은하수처럼 옅은 띠
    for (let i = 0; i < 900; i++) {
      const x = Math.random() * W, y = 40 + x * 0.25 + (Math.random() - 0.5) * 50;
      if (y > 0 && y < H * 0.7) { g.fillStyle = Math.random() < 0.5 ? '#2a2058' : '#352a66'; g.fillRect(x | 0, y | 0, 1, 1); }
    }
    // 아래쪽 옅은 보랏빛 구름 몇 조각
    const cloud = (cx, cy, len) => {
      for (let k = 0; k < len; k += 5) {
        const r = 4 + Math.round(Math.sin((k / len) * Math.PI) * 6);
        for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r && yy < r - 2) { g.fillStyle = yy > r * 0.4 ? '#4a2a6a' : '#3a2260'; g.fillRect(cx + k + xx, cy + yy, 1, 1); }
      }
    };
    cloud(40, 210, 80); cloud(300, 240, 110); cloud(190, 270, 70);
    this.upperSky = c;
    this.stars = [];
    for (let i = 0; i < 140; i++) this.stars.push({ x: Math.random() * W | 0, y: Math.random() * H * 0.85 | 0, p: Math.random() * 6.28, big: Math.random() < 0.07 });
  },

  drawStars(ctx, tick, offY) {
    this.stars.forEach((s) => {
      const y = s.y + offY; if (y < -2 || y > Art.H + 2) return;
      const v = Math.sin(tick * 0.05 + s.p);
      if (v < -0.2) return;
      ctx.fillStyle = v > 0.75 ? '#ffffff' : '#a8a4e8'; ctx.fillRect(s.x, y, 1, 1);
      if (s.big && v > 0.55) { ctx.fillStyle = '#6a66c0'; ctx.fillRect(s.x - 1, y, 1, 1); ctx.fillRect(s.x + 1, y, 1, 1); ctx.fillRect(s.x, y - 1, 1, 1); ctx.fillRect(s.x, y + 1, 1, 1); }
    });
  },

  // ---------- 로고 ----------
  textMask(text, size) {
    const c = document.createElement('canvas'); c.width = size * text.length + 8; c.height = size + 6;
    const g = c.getContext('2d');
    g.font = `${size}px DungGeunMo, monospace`; g.textBaseline = 'top'; g.fillStyle = '#000';
    g.fillText(text, 2, 2);
    const w = Math.ceil(g.measureText(text).width) + 4, d = g.getImageData(0, 0, c.width, c.height).data;
    const m = [];
    for (let y = 0; y < c.height; y++) { m.push([]); for (let x = 0; x < w; x++) m[y].push(d[(y * c.width + x) * 4 + 3] > 110); }
    return { m, w, h: c.height };
  },

  buildMain() {
    const { m, w, h } = this.textMask(this.TITLE, 16);
    const P = 4, W = w + P * 2, H = h + P * 2;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const at = (x, y) => y >= 0 && x >= 0 && y < h && x < w && m[y][x];
    // 위에서 아래로 노을빛 띠 (크림 → 노랑 → 주황 → 다홍)
    let top = h, bot = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y][x]) { top = Math.min(top, y); bot = Math.max(bot, y); }
    const bands = ['#fff6d6', '#ffe48e', '#ffc65a', '#ff9e48', '#f4733e', '#dc5244'];
    const solid = new Set();
    const put = (x, y, col) => { g.fillStyle = col; g.fillRect(x + P, y + P, 1, 1); solid.add(x + ',' + y); };
    // 입체 그림자 (오른쪽 아래로 2칸)
    for (let y = -2; y < h + 2; y++) for (let x = -2; x < w + 2; x++) {
      if (at(x, y)) continue;
      if (at(x - 1, y - 1) || at(x - 2, y - 2) || at(x - 1, y - 2) || at(x - 2, y - 1)) put(x, y, '#6a2a5a');
    }
    // 글자 채우기
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!m[y][x]) continue;
      const t = (y - top) / Math.max(1, bot - top);
      let col = bands[Math.min(bands.length - 1, Math.floor(t * bands.length))];
      if (!at(x, y - 1)) col = '#fffbe8';                       // 획 윗면은 반짝
      put(x, y, col);
    }
    // 진한 테두리 (글자 + 그림자 바깥 둘레)
    const filled = (x, y) => solid.has(x + ',' + y);
    const snap = [];
    for (let y = -P; y < h + P; y++) for (let x = -P; x < w + P; x++) {
      if (filled(x, y)) continue;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && filled(x + dx, y + dy)) { snap.push([x, y]); dy = dx = 2; }
    }
    snap.forEach(([x, y]) => put(x, y, '#2a1430'));
    return c;
  },

  buildSub() {
    // 작은 부제목: 크림색 글자 + 진한 테두리 + 아래 그림자 (리본 없이)
    const { m, w, h } = this.textMask(this.SUB, 16);
    const P = 2, c = document.createElement('canvas'); c.width = w + P * 2; c.height = h + P * 2 + 1;
    const g = c.getContext('2d');
    const at = (x, y) => y >= 0 && x >= 0 && y < h && x < w && m[y][x];
    const put = (x, y, col) => { g.fillStyle = col; g.fillRect(x + P, y + P, 1, 1); };
    for (let y = -P; y < h + P; y++) for (let x = -P; x < w + P; x++) {
      if (at(x, y)) continue;
      if (at(x, y - 2) || at(x - 1, y - 2) || at(x + 1, y - 2)) put(x, y, '#6a2a5a');
    }
    for (let y = -P; y < h + P; y++) for (let x = -P; x < w + P; x++) {
      if (at(x, y)) continue;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (at(x + dx, y + dy)) { near = true; break; }
      if (near) put(x, y, '#2a1430');
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y][x]) put(x, y, at(x, y - 1) ? '#ffe2b0' : '#fff6dc');
    return c;
  },

  buildFish() {
    const c = document.createElement('canvas'); c.width = CookArt.FW; c.height = CookArt.FH;
    if (typeof CookArt !== 'undefined' && CookArt.drawFish) CookArt.drawFish(c.getContext('2d'), 'B', 3, null, { noCavity: true });
    return c;
  },

  async ensureLogo() {
    if (this.logo) return this.logo;
    try { await document.fonts.load('16px DungGeunMo'); } catch (e) { /* 글꼴이 없으면 기본 글꼴로 */ }
    this.logo = { main: this.buildMain(), sub: this.buildSub(), fish: this.buildFish() };
    return this.logo;
  },

  // 로고 그리기 (drop: 0~1 떨어지는 진행도, 1이면 제자리)
  drawLogo(ctx, tick, topY, drop) {
    const L = this.logo; if (!L) return;
    const W = Art.W;
    const ease = (t) => { if (t >= 1) return 1; const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
    const e = ease(Math.max(0, Math.min(1, drop)));
    const mainW = L.main.width * 2, mainH = L.main.height * 2;
    const mx = Math.round((W - mainW) / 2), my = Math.round(topY - (1 - e) * 90);
    // 네모난 화면(태블릿)에서 양끝이 잘리면 두 줄로: 오늘도 추억을 / 굽습니다
    const box = document.getElementById('stageContainer');
    const seenW = box ? box.clientWidth / Math.max(box.clientWidth / W, box.clientHeight / Art.H) : W;
    let down = 0;
    if (mainW + 14 > seenW) {
      const cut = Math.round(L.main.width * 0.614), rest = L.main.width - cut;
      ctx.drawImage(L.main, 0, 0, cut, L.main.height, Math.round(W / 2 - cut), my, cut * 2, mainH);
      down = Math.round(mainH * 0.82);
      ctx.drawImage(L.main, cut, 0, rest, L.main.height, Math.round(W / 2 - rest), my + down, rest * 2, mainH);
    } else ctx.drawImage(L.main, mx, my, mainW, mainH);
    // 작은 부제목 (조금 늦게 따라 내려옴)
    const e2 = ease(Math.max(0, Math.min(1, drop * 1.15 - 0.15)));
    if (drop > 0.15) {
      const sx = Math.round((W - L.sub.width) / 2), sy = Math.round(my + down + mainH + 1 - (1 - e2) * 30);
      ctx.globalAlpha = Math.min(1, Math.max(0, (drop - 0.15) * 2.5));
      ctx.drawImage(L.sub, sx, sy);
      ctx.globalAlpha = 1;
    }
    // 반짝임 (글자 둘레에서 가끔)
    if (drop >= 1 && !down) {
      const spots = [[mx + 6, my + 6], [mx + mainW - 10, my + 8], [mx + mainW * 0.45, my + 2], [mx + mainW * 0.7, my + mainH - 8]];
      spots.forEach(([x, y], i) => {
        const ph = Math.floor((tick + i * 37) / 10) % 16;
        if (ph > 2) return;
        x = Math.round(x); y = Math.round(y);
        ctx.fillStyle = '#fffbe8'; ctx.fillRect(x, y, 1, 1);
        if (ph === 1) { ctx.fillStyle = '#ffe08a'; ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x, y + 1, 1, 1); ctx.fillRect(x - 2, y, 1, 1); ctx.fillRect(x + 2, y, 1, 1); }
      });
    }
  },

  // 화면에서 실제로 보이는 거리 그림 맨 위 줄 (캔버스가 화면보다 커서 위가 잘릴 때)
  visibleTop(cvs, stage) {
    const bw = stage.clientWidth, bh = stage.clientHeight;
    const s = Math.max(bw / Art.W, bh / Art.H);
    return Math.max(0, Math.round(Art.H - bh / s));
  },

  /* ---------- 타이틀: 연출 → 로고 → "터치해서 시작" ----------
     mode 'opening' 은 카메라 연출, 'static' 은 로고만 (메인 메뉴) */
  mount(stage, mode) {
    const cvs = stage.querySelector('canvas.scene-canvas');
    if (!cvs) return;
    cvs.width = Art.W; cvs.height = Art.H;
    Art.fitCanvas(cvs, stage);
    const ctx = cvs.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const street = IntroScene.street;
    const buf = document.createElement('canvas'); buf.width = Art.W; buf.height = Art.H;
    const bctx = buf.getContext('2d');
    if (!this.upperSky) this.buildUpperSky();
    this.ensureLogo();

    const seen = localStorage.getItem(this.SEEN_KEY) === '1';
    const long = mode === 'opening' && !seen;
    const U = this.UPPER;
    // 시간표 (밀리초)
    const T = mode === 'static' ? { hold: 0, pan: 0, settle: 0, drop: 0, start: U }
      : long ? { hold: 1400, pan: 5600, settle: 500, drop: 1000, start: 0 }
        : { hold: 150, pan: 1100, settle: 150, drop: 650, start: U - 110 };
    const t0 = performance.now();
    let skipped = mode === 'static';
    const press = stage.querySelector('.title-press');
    if (press) press.style.visibility = 'hidden';
    this.skip = () => { if (!skipped) { skipped = true; localStorage.setItem(this.SEEN_KEY, '1'); return true; } return false; };

    if (IntroScene.animId) cancelAnimationFrame(IntroScene.animId);
    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const loop = () => {
      if (!cvs.isConnected) { IntroScene.animId = null; return; }
      IntroScene.tick++;
      const tick = IntroScene.tick;
      const el = skipped ? 1e9 : performance.now() - t0;
      let cam, drop;
      if (el < T.hold) { cam = T.start; drop = 0; }
      else if (el < T.hold + T.pan) { cam = T.start + (U - T.start) * easeInOut((el - T.hold) / T.pan); drop = 0; }
      else { cam = U; drop = T.drop ? (el - T.hold - T.pan - T.settle) / T.drop : 1; }
      if (drop >= 1 && !skipped) { skipped = true; localStorage.setItem(this.SEEN_KEY, '1'); }
      const off = U - Math.round(cam);   // 거리 그림이 놓이는 y
      // 1) 위쪽 하늘 + 별
      if (off > 0) { ctx.drawImage(this.upperSky, 0, off - U); this.drawStars(ctx, tick, off - U); }
      // 2) 거리 장면 (보일 때만)
      if (off < Art.H) { street.draw(bctx, tick); ctx.drawImage(buf, 0, off); }
      // 3) 로고 (거리 그림에서 보이는 맨 위 기준)
      if (drop > 0) {
        if (press && drop >= 1 && press.style.visibility === 'hidden') press.style.visibility = 'visible';
        this.drawLogo(ctx, tick, this.visibleTop(cvs, stage) + 8, drop);
      }
      IntroScene.animId = requestAnimationFrame(loop);
    };
    loop();
  }
};

/* ---------- IntroScene 덮어쓰기: 타이틀과 메인 메뉴에 새 로고 · 시작 연출 ---------- */
(function () {
  IntroScene.render = function (stage) {
    this.prepareStreet();
    stage.innerHTML = `
      <div class="title-screen opening-screen" onclick="IntroScene.onTitleTap()">
        <canvas class="scene-canvas"></canvas>
        <div class="title-press">▼ 화면을 터치해서 시작 ▼</div>
      </div>
    `;
    Opening.mount(stage, 'opening');
  };

  // 연출 중에 누르면 바로 끝 장면으로, 끝난 뒤에 누르면 메뉴로
  IntroScene.onTitleTap = function () {
    if (Opening.skip && Opening.skip()) { SoundManager.init(); return; }
    this.goToMenu();
  };

  // 메인 메뉴: 상자 없이 배경 위에 글자 버튼만 (고를 때 ▶ 표시)
  IntroScene.renderMenu = function (stage) {
    this.prepareStreet();
    const saved = SaveManager.getSaveSummary();
    let saveDesc = '저장된 장사 기록이 없어요';
    if (saved && saved.date) {
      const sName = CalendarManager.SEASONS[(saved.date.seasonIndex || 0) % 4].name;
      const who = saved.playerName ? `${saved.playerName} 사장님 · ` : '';
      saveDesc = `${who}${saved.date.year || 1}년차 ${sName} ${saved.date.day}일 · ${saved.money.toLocaleString()}원`;
    }
    const item = (label, sub, onclick, cls = '') =>
      `<button class="tm-item ${cls}" ${onclick ? `onclick="${onclick}"` : 'disabled'}><span class="tm-label">${label}</span>${sub ? `<small>${sub}</small>` : ''}</button>`;
    const items = saved
      ? item('이어서 장사하기', saveDesc, 'IntroScene.continueGame()', 'on')
        + item('새로 시작하기', '', 'IntroScene.requestNewGameWithConfirm()')
        + item('기록 지우기', '', 'IntroScene.confirmResetSave()', 'warn')
      : item('새로운 장사 시작', '1년차 가을 1일부터', 'IntroScene.startNewGame()', 'on')
        + item('이어서 장사하기', saveDesc, null);

    stage.innerHTML = `
      <div class="title-screen opening-screen" style="cursor:default;">
        <canvas class="scene-canvas"></canvas>
        <div class="title-menu-flat">${items}</div>
        <div class="title-version">v0.4</div>
      </div>
    `;
    // 손가락이 닿은 버튼으로 ▶ 이동
    stage.querySelectorAll('.tm-item:not([disabled])').forEach((b) => {
      const pick = () => { stage.querySelectorAll('.tm-item').forEach((x) => x.classList.remove('on')); b.classList.add('on'); };
      b.addEventListener('pointerenter', pick); b.addEventListener('pointerdown', pick);
    });
    Opening.mount(stage, 'static');
  };

  // 새 장사: 할머니의 레시피 수첩 첫 장에 이름 쓰기 → 아침 브리핑
  IntroScene.startNewGame = function () {
    SoundManager.playSFX('click');
    NameBook.open((name) => {
      GameState.resetForNewGame();
      GameState.playerName = name;
      SignboardManager.initSignboard();
      CalendarManager.rollDailyEnvironment();
      if (typeof MartScene !== 'undefined') MartScene.initializedDay = null;
      SaveManager.saveGame();
      // 이름을 적고 나면 프롤로그 「할머니의 차고」 → 첫날 아침
      if (typeof StoryScenes !== 'undefined') StoryScenes.play('prologue', () => SceneManager.changeScene('dayCard'));
      else SceneManager.changeScene('dayCard');
    });
  };
})();

/* ---------- 이름 쓰는 수첩 ---------- */
const NameBook = {
  MAX: 8,
  open(onDone) {
    const old = document.getElementById('nameBook'); if (old) old.remove();
    const host = document.getElementById('stageContainer') || document.body;
    const wrap = document.createElement('div');
    wrap.id = 'nameBook';
    wrap.innerHTML = `
      <div class="nb-book">
        <div class="nb-page nb-left">
          <div class="nb-stain"></div>
          <div class="nb-cover-title">할머니의<br/>레시피 수첩</div>
          <canvas class="nb-fish" width="${CookArt.FW}" height="${CookArt.FH}"></canvas>
          <div class="nb-note">"반죽은 서두르지 말고,<br/>손님 얼굴은 꼭 기억하렴."</div>
        </div>
        <div class="nb-rings"><i></i><i></i><i></i><i></i><i></i></div>
        <div class="nb-page nb-right">
          <div class="nb-head">첫 장</div>
          <div class="nb-label">이 수첩의 새 주인:</div>
          <button class="nb-line" id="nbName" type="button"><span class="empty">여기를 눌러 적어요</span></button>
          <div class="nb-warn" id="nbWarn"></div>
          <div class="nb-actions">
            <button class="tm-item nb-cancel" type="button"><span class="tm-label">돌아가기</span></button>
            <button class="tm-item on nb-ok" type="button"><span class="tm-label">이름 적기</span></button>
          </div>
        </div>
      </div>`;
    host.appendChild(wrap);
    const fishCv = wrap.querySelector('.nb-fish');
    if (Opening.logo && Opening.logo.fish) fishCv.getContext('2d').drawImage(Opening.logo.fish, 0, 0);
    else { const f = Opening.buildFish(); fishCv.getContext('2d').drawImage(f, 0, 0); }
    const line = wrap.querySelector('#nbName'), warn = wrap.querySelector('#nbWarn');
    let name = '';
    const write = () => this.openPop(name, (v) => {
      name = v; warn.textContent = '';
      line.innerHTML = name ? `<span>${name}</span>` : '<span class="empty">여기를 눌러 적어요</span>';
    });
    line.addEventListener('click', write);
    const ok = () => {
      if (!name) { SoundManager.playSFX('click'); write(); return; }
      wrap.classList.add('nb-done');
      wrap.querySelector('.nb-right').insertAdjacentHTML('beforeend', `<div class="nb-stamp">${name}</div>`);
      SoundManager.playSFX('coin');
      setTimeout(() => { wrap.remove(); onDone(name); }, 900);
    };
    wrap.querySelector('.nb-ok').addEventListener('click', ok);
    wrap.querySelector('.nb-cancel').addEventListener('click', () => wrap.remove());
  },

  clean(s) { return s.replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, this.MAX); },

  // 이름 쓰는 창: 게임판 밖(화면 맨 위)에 떠서 키보드에 가리지 않고 글자도 크게 보임
  openPop(value, onDone) {
    const old = document.getElementById('namePop'); if (old) old.remove();
    const pop = document.createElement('div');
    pop.id = 'namePop';
    pop.innerHTML = `
      <form class="np-card">
        <label class="np-title" for="npInput">이름을 적어 주세요 <span id="npCount"></span></label>
        <div class="np-row">
          <input id="npInput" maxlength="${this.MAX}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" />
          <button class="np-ok" type="submit">확인</button>
          <button class="np-no" type="button">취소</button>
        </div>
      </form>`;
    document.body.appendChild(pop);
    const card = pop.querySelector('.np-card'), input = pop.querySelector('input'), cnt = pop.querySelector('#npCount'), vv = window.visualViewport;
    const count = () => { cnt.textContent = `${input.value.length}/${this.MAX}`; };
    // 키보드 위에 남은 자리의 가운데. (키보드 높이를 안 알려 주는 휴대폰도 있어 위쪽 42% 안에 둠)
    const touch = navigator.maxTouchPoints > 0;
    const place = () => {
      const seen = vv ? vv.height : innerHeight, room = touch ? Math.min(seen, innerHeight * 0.42) : seen;
      card.style.top = `${(vv ? vv.offsetTop : 0) + Math.max(6, (room - card.offsetHeight) / 2)}px`;
    };
    const close = () => {
      if (vv) { vv.removeEventListener('resize', place); vv.removeEventListener('scroll', place); }
      input.blur(); pop.remove();
      // 키보드가 내려간 뒤 화면 크기 다시 맞추기
      [0, 300, 700].forEach((ms) => setTimeout(() => { window.scrollTo(0, 0); if (typeof fitGameToScreen === 'function') fitGameToScreen(); }, ms));
    };
    input.value = value; count(); place();
    if (vv) { vv.addEventListener('resize', place); vv.addEventListener('scroll', place); }
    input.addEventListener('input', count);
    card.addEventListener('submit', (e) => { e.preventDefault(); const v = this.clean(input.value); if (!v) { input.focus(); return; } SoundManager.playSFX('click'); close(); onDone(v); });
    pop.querySelector('.np-no').addEventListener('click', () => { SoundManager.playSFX('click'); close(); });
    input.focus();
  }
};
