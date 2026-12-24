/* =========================================================
   js/minigame.js — 장사 중 미니게임 2개 (7단계)
   1) 🧽 철판 청소: 붕어빵을 구울수록 철판에 그을음이 쌓이고(GameState.truck.soot),
      그을음이 많을수록 빵이 더 빨리 탐. 손가락으로 문질러 닦으면 깨끗해짐.
   2) 🐱 동네 고양이: 장사 중 가끔 트럭 옆에 고양이가 찾아옴.
      눌러서 쓰다듬어 주면 2시간 동안 손님들이 덜 조급해함 (인내심 줄어드는 속도 ×0.7).
   - 두 게임 모두 손님이 있어도 할 수 있음 (게임 중 시간은 그대로 흐르니 손님이 기다림)
   ========================================================= */
const MiniGames = (() => {
  const O = '#3b2416';
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];

  function idle() { return ShopScene.customers.length === 0; }
  function soot() { const t = GameState.truck; if (typeof t.soot !== 'number' || isNaN(t.soot)) t.soot = 0; return t.soot; }
  function setSoot(v) { GameState.truck.soot = Math.max(0, Math.min(100, Math.round(v * 10) / 10)); updateSootUI(); }
  function say(text, color = '#e8b46a') { ShopScene.floatingReactions.push({ x: ShopScene.myTruckX + 60, y: 150, text, color, timer: 90 }); }

  /* ---------------- 공통: 오버레이 창 ---------------- */
  function openCard(cls, title, bodyHTML) {
    closeCard();
    const host = document.querySelector('.shop-2-1-layout');
    if (!host) return null;
    const ov = document.createElement('div');
    ov.className = 'mg-overlay ' + cls; ov.id = 'mgOverlay';
    ov.innerHTML = `<div class="mg-card"><div class="mg-head">${title}</div>${bodyHTML}</div>`;
    host.appendChild(ov);
    return ov;
  }
  function closeCard() { const o = document.getElementById('mgOverlay'); if (o) o.remove(); }
  function canvasPoint(cvs, e) { const r = cvs.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * cvs.width, y: ((e.clientY - r.top) / r.height) * cvs.height }; }

  /* ================= 1) 철판 청소 ================= */
  const PW = 160, PH = 96;
  let clean = null;

  // 사용자 붕어빵 그림의 윤곽만 (철판 홈 모양)
  function fishMask(w, h) {
    const m = new Uint8Array(w * h);
    if (typeof FISH_SPRITE === 'undefined') return m;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const row = FISH_SPRITE.ROWS[Math.floor((y + 0.5) * FISH_SPRITE.H / h)] || '';
      if (row[Math.floor((x + 0.5) * FISH_SPRITE.W / w)] && row[Math.floor((x + 0.5) * FISH_SPRITE.W / w)] !== '.') m[y * w + x] = 1;
    }
    return m;
  }

  function buildPlate() {
    const c = Art.layer(PW, PH), g = c.getContext('2d');
    // 무쇠 판
    R(g, 0, 0, PW, PH, O); R(g, 1, 1, PW - 2, PH - 2, '#4a4248'); R(g, 2, 2, PW - 4, PH - 4, '#3a3338');
    R(g, 2, 2, PW - 4, 1, '#6a6068'); R(g, 2, PH - 3, PW - 4, 1, '#26222a');
    const rnd = Art.mk(21); g.fillStyle = '#423a40';
    for (let k = 0; k < 400; k++) g.fillRect(rnd() * PW | 0, rnd() * PH | 0, 1, 1);
    // 붕어 모양 홈 8개 (4×2)
    const fw = 32, fh = 20, m = fishMask(fw, fh), cav = new Uint8Array(PW * PH);
    for (let i = 0; i < 8; i++) {
      const ox = 6 + (i % 4) * 38, oy = 12 + Math.floor(i / 4) * 40;
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (m[y * fw + x]) cav[(oy + y) * PW + ox + x] = 1;
    }
    for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) {
      const i = y * PW + x;
      if (cav[i]) {
        const up = !cav[i - PW], dn = !cav[i + PW];
        R(g, x, y, 1, 1, up ? '#16121a' : dn ? '#6a6068' : ((x + y) % 7 === 0 ? '#2a2430' : '#221e26'));
      }
    }
    return { img: c, cav };
  }

  function openClean() {
    if (soot() < 3) { SoundManager.playSFX('click'); say('✨ 철판이 이미 반짝반짝해요!', '#80ed99'); return; }
    SoundManager.playSFX('click');
    const ov = openCard('mg-clean', '🧽 철판 닦기', `
      <canvas id="mgCleanCvs" class="mg-cvs" width="${PW}" height="${PH}"></canvas>
      <div class="mg-row"><span class="mg-label">깨끗함</span><div class="mg-bar"><i id="mgCleanBar"></i></div><b id="mgCleanPct">0%</b></div>
      <div class="mg-hint" id="mgCleanHint">손가락으로 철판을 문질러 그을음을 닦아 주세요</div>
      <div class="mg-actions"><button class="pixel-btn" id="mgCleanStop">그만하기</button></div>`);
    if (!ov) return;
    const plate = buildPlate();
    const s0 = soot() / 100, G = new Float32Array(PW * PH), rnd = Art.mk(Date.now() % 9973);
    // 얇은 기름때 + 덩어리 그을음 (홈 안이 더 심함)
    for (let i = 0; i < PW * PH; i++) G[i] = (0.25 + rnd() * 0.2) * s0 + (plate.cav[i] ? 0.25 * s0 : 0);
    const blobs = Math.round(10 + s0 * 26);
    for (let b = 0; b < blobs; b++) {
      const cx = rnd() * PW, cy = rnd() * PH, r = 4 + rnd() * 10, v = 0.5 + rnd() * 0.5;
      for (let y = Math.max(0, cy - r | 0); y < Math.min(PH, cy + r + 1); y++) for (let x = Math.max(0, cx - r | 0); x < Math.min(PW, cx + r + 1); x++) {
        const d = Math.hypot(x - cx, y - cy) / r; if (d < 1) G[y * PW + x] = Math.min(1.4, G[y * PW + x] + v * (1 - d * d) * (0.6 + s0));
      }
    }
    let total0 = 0; for (let i = 0; i < G.length; i++) total0 += G[i];
    clean = { G, total0, plate, foam: [], spark: [], pointer: null, down: false, done: false, lastSfx: 0, rubbed: 0 };

    const cvs = document.getElementById('mgCleanCvs'), g = cvs.getContext('2d');
    const rub = (x, y, len) => {
      const r = 14;   // 수세미 크기 (크게 → 덜 문질러도 됨)
      for (let yy = Math.max(0, y - r | 0); yy < Math.min(PH, y + r + 1); yy++) for (let xx = Math.max(0, x - r | 0); xx < Math.min(PW, x + r + 1); xx++) {
        const d = Math.hypot(xx - x, yy - y) / r; if (d < 1) { const i = yy * PW + xx; G[i] = Math.max(0, G[i] - (0.05 + len * 0.012) * (1 - d * 0.6)); }
      }
      if (Math.random() < 0.6) clean.foam.push({ x: x + (Math.random() - 0.5) * 22, y: y + (Math.random() - 0.5) * 14, t: 40 + Math.random() * 30 });
      clean.rubbed += len;
      if (clean.rubbed - clean.lastSfx > 60) { clean.lastSfx = clean.rubbed; SoundManager.playSFX('whisk'); }
    };
    cvs.onpointerdown = (e) => { const p = canvasPoint(cvs, e); clean.down = true; clean.pointer = p; try { cvs.setPointerCapture(e.pointerId); } catch (err) {} rub(p.x, p.y, 2); };
    cvs.onpointermove = (e) => {
      const p = canvasPoint(cvs, e), q = clean.pointer; clean.pointer = p;
      if (!clean.down || !q || clean.done) return;
      const len = Math.hypot(p.x - q.x, p.y - q.y), n = Math.max(1, Math.ceil(len / 3));
      for (let k = 1; k <= n; k++) rub(q.x + (p.x - q.x) * k / n, q.y + (p.y - q.y) * k / n, len / n);
    };
    cvs.onpointerup = cvs.onpointercancel = () => { clean.down = false; };
    document.getElementById('mgCleanStop').onclick = () => finishClean(false);

    let tick = 0;
    const loop = () => {
      if (!cvs.isConnected || !clean) return;
      tick++;
      g.drawImage(plate.img, 0, 0);
      // 그을음: 순서 디더로 도트처럼
      let sum = 0;
      for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
        const v = G[y * PW + x]; sum += v;
        if (v <= 0.02) continue;
        const th = B4[(y & 3) * 4 + (x & 3)] / 16;
        if (v > th + 0.55) R(g, x, y, 1, 1, '#120a06');
        else if (v > th * 0.8 + 0.12) R(g, x, y, 1, 1, v > 0.5 ? '#2a1a0e' : '#5a3a1a');
      }
      // 거품
      for (let i = clean.foam.length - 1; i >= 0; i--) {
        const f = clean.foam[i]; f.t--; f.y -= 0.05;
        if (f.t <= 0) { clean.foam.splice(i, 1); continue; }
        g.globalAlpha = Math.min(1, f.t / 25); R(g, Math.round(f.x), Math.round(f.y), 2, 2, '#ffffff'); R(g, Math.round(f.x) + 1, Math.round(f.y), 1, 1, '#c8ecff'); g.globalAlpha = 1;
      }
      // 반짝이
      for (let i = clean.spark.length - 1; i >= 0; i--) {
        const s = clean.spark[i]; s.t--; if (s.t <= 0) { clean.spark.splice(i, 1); continue; }
        const a = s.t > 10 ? 2 : 1; R(g, s.x - a, s.y, a * 2 + 1, 1, '#fff6dc'); R(g, s.x, s.y - a, 1, a * 2 + 1, '#fff6dc');
      }
      // 수세미
      if (clean.pointer && !clean.done) {
        const SWd = 26, SHd = 18;   // 큰 수세미 (노란 스펀지 + 초록 거친 면)
        const px = Math.round(clean.pointer.x) - (SWd >> 1), py = Math.round(clean.pointer.y) - (SHd >> 1) + (clean.down ? 1 : 0);
        R(g, px - 1, py - 1, SWd + 2, SHd + 2, O); R(g, px, py, SWd, 11, '#ffd23a'); R(g, px, py, SWd, 2, '#fff08a'); R(g, px, py + 11, SWd, 7, '#3f9a5a'); R(g, px, py + 16, SWd, 2, '#2a6a3a');
        for (let k = 0; k < 8; k++) { R(g, px + 2 + k * 3, py + 4 + (k & 1) * 2, 1, 1, '#e8b020'); R(g, px + 1 + k * 3, py + 13 + (k & 1), 1, 1, '#5aba72'); }
      }
      const left = sum / Math.max(0.001, clean.total0), pct = Math.round((1 - left) * 100);
      if (tick % 6 === 0) {
        const bar = document.getElementById('mgCleanBar'), pe = document.getElementById('mgCleanPct'), hint = document.getElementById('mgCleanHint');
        if (bar) bar.style.width = Math.min(100, pct) + '%';
        if (pe) pe.textContent = Math.min(100, pct) + '%';
        if (hint && !clean.done) hint.textContent = idle() ? '손가락으로 철판을 문질러 그을음을 닦아 주세요' : '🔔 손님이 기다려요! 닦는 동안에도 시간이 흘러요';
      }
      clean.left = left;
      if (!clean.done && left < 0.05) { clean.done = true; G.fill(0); for (let k = 0; k < 24; k++) clean.spark.push({ x: Math.random() * PW | 0, y: Math.random() * PH | 0, t: 10 + Math.random() * 30 }); finishClean(true); }
      if (clean.done && tick % 4 === 0 && clean.spark.length < 12) clean.spark.push({ x: Math.random() * PW | 0, y: Math.random() * PH | 0, t: 20 });
      requestAnimationFrame(loop);
    };
    loop();
  }

  function finishClean(full) {
    if (!clean) return;
    if (full) {
      setSoot(0);
      SoundManager.playSFX('perfect');
      if (typeof StoryBook !== 'undefined') StoryBook.note('cleaned');
      const hint = document.getElementById('mgCleanHint'); if (hint) { hint.textContent = '✨ 반짝반짝! 이제 빵이 덜 타요'; hint.classList.remove('warn'); }
      const ov = document.getElementById('mgOverlay'); if (ov) ov.classList.add('mg-done');
      setTimeout(() => { closeCard(); clean = null; say('✨ 철판을 깨끗이 닦았어요!', '#80ed99'); }, 1300);
    } else {
      setSoot(soot() * Math.max(0, Math.min(1, clean.left == null ? 1 : clean.left)));
      SoundManager.playSFX('click');
      closeCard(); clean = null;
    }
  }

  /* ---------- 그을음 표시: 거리 화면 왼쪽 위 버튼 + 철판 위 얼룩 ---------- */
  function updateSootUI() {
    const v = Math.round(soot());
    const btn = document.getElementById('btnSoot');
    if (btn) {
      btn.querySelector('b').textContent = v + '%';
      btn.querySelector('i').style.width = v + '%';
      btn.classList.toggle('dirty', v >= 50);
      btn.classList.toggle('ready', v >= 25);
    }
    const body = document.getElementById('cookStationBody');
    if (body) body.style.setProperty('--soot', (Math.min(100, v) / 100 * 0.85).toFixed(2));
  }

  /* ================= 2) 동네 고양이 ================= */
  // 사용자가 직접 그린 고양이 3마리 (img/cats/*.png 원본)
  // 화면에는 CatPixel(js/cat_pixel.js)이 게임 도트 크기로 다시 찍은 그림을 씀
  const CATS = {
    cheese: { name: '치즈냥이', NC: 44, NR: 68, F: 1, sleep: false, ink: [0x7a, 0x3e, 0x1e] },
    tuxedo: { name: '턱시도냥이', NC: 67, NR: 72, F: 1, sleep: false, ink: [0x18, 0x16, 0x1a] },
    calico: { name: '삼색이', NC: 84, NR: 57, F: 1, sleep: true, ink: [0x3a, 0x22, 0x16] }
  };
  Object.keys(CATS).forEach((k) => { const im = new Image(); im.src = `img/cats/cat_${k}.png`; CATS[k].img = im; });

  function drawHeart(g, x, y, c) { HEART.forEach((row, ry) => { for (let rx = 0; rx < row.length; rx++) if (row[rx] === '#') { g.fillStyle = c; g.fillRect(x + rx, y + ry, 1, 1); } }); }
  function drawZ(g, x, y, n) {
    for (let i = 0; i < n; i++) {
      const zx = x + i * 4, zy = y - i * 5;
      g.fillStyle = '#2a1a2e'; g.fillRect(zx - 1, zy - 1, 5, 6);
      g.fillStyle = '#fff6dc'; g.fillRect(zx, zy, 3, 1); g.fillRect(zx + 2, zy + 1, 1, 1); g.fillRect(zx + 1, zy + 2, 1, 1); g.fillRect(zx, zy + 3, 3, 1);
    }
  }

  // 거리 위 고양이 상태: none → appear(살며시 나타남) → sit(쓰다듬기 가능) → happy(효과 중) → leave(사라짐)
  // waitFrames: 고양이가 없던 시간 (손님이 있어도 셈 → 바쁜 날에도 찾아옴)
  const cat = { state: 'none', key: 'cheese', x: 0, timer: 0, fade: 0, visits: 0, until: -1, waitFrames: 0 };
  // 난로 오른쪽에 앉음. 화면이 짧은 휴대폰은 거기가 화면 밖이라 손님 줄 왼쪽에 앉음 (430 = '내 트럭' 카메라 자리)
  function catSpot() { const right = ShopScene.myTruckX + 258; return right - 430 < (ShopScene._cw || 700) - 40 ? right : ShopScene.myTruckX - 215; }
  function catCalm() { return GameState.timeMinutes < cat.until ? 0.7 : 1; }

  function updateStreet(tick) {
    if (cat.state === 'none') {
      cat.waitFrames++;
      if (cat.visits < 2 && cat.waitFrames > 600 && GameState.timeMinutes < 1320 && Math.random() < 1 / 300) {
        cat.state = 'appear'; cat.x = catSpot(); cat.fade = 0; cat.visits++;
      }
    } else if (cat.state === 'appear') {
      cat.fade = Math.min(1, cat.fade + 1 / 40); if (cat.fade >= 1) { cat.state = 'sit'; cat.timer = 60 * 45; }
    } else if (cat.state === 'sit') {
      if (--cat.timer <= 0 && !document.querySelector('.mg-cat')) cat.state = 'leave';
    } else if (cat.state === 'happy') {
      if (GameState.timeMinutes >= cat.until) cat.state = 'leave';
    } else if (cat.state === 'leave') {
      cat.fade = Math.max(0, cat.fade - 1 / 40); if (cat.fade <= 0) { cat.state = 'none'; cat.waitFrames = 0; }
    }
    if (tick % 30 === 0) updateSootUI();
  }

  function drawStreet(ctx, cvs, tick) {
    ShopScene._catRect = null;
    if (cat.state === 'none') return;
    const c = CATS[cat.key], k = ShopScene._k || (390 / 270);
    const camX = Math.max(0, Math.min(ShopScene.worldWidth - (ShopScene._cw || 700), ShopScene.camX));
    const feet = Math.round(Art.LINES.NS_FEET * k), cx = Math.round(((cat.x - camX) / k) * k);
    // 게임 도트 크기로 옮긴 고양이 (한 칸 = 거리 그림 한 칸)
    const im = CatPixel.get(cat.key, c.sleep ? 12 : 17);
    if (!im) return;
    const w = Math.round(im.width * k), H = Math.round(im.height * k);
    if (cx < -w || cx > (ShopScene._cw || 700) + w) return;
    const x = cx - (w >> 1), y = feet - H + Math.round((1 - cat.fade) * -6 * k);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = cat.fade;
    ctx.globalAlpha = 0.3 * cat.fade; ctx.fillStyle = '#0a0718'; ctx.fillRect(x + 2, feet - 1, w - 4, Math.round(2 * k));
    ctx.globalAlpha = cat.fade; ctx.drawImage(im, x, y, w, H);
    // 머리 위 표시: 쓰다듬기 가능(하트) · 효과 중(삼색이는 Zz, 나머지는 작은 하트)
    const mark = Art.layer(20, 16), mg = mark.getContext('2d');
    if (cat.state === 'sit') drawHeart(mg, 6, 6 + (Math.floor(tick / 20) % 2), '#ff6a8a');
    if (cat.state === 'happy') { if (c.sleep) drawZ(mg, 4, 10, Math.floor(tick / 30) % 3 + 1); else if (Math.floor(tick / 40) % 3 === 0) drawHeart(mg, 6, 7 - (tick % 40) / 10 | 0, '#ff9ac0'); }
    ctx.drawImage(mark, cx - 10 * k + (c.sleep ? 6 * k : 0), y - 15 * k, 20 * k, 16 * k);
    ctx.restore();
    // 누르는 범위는 손가락보다 넉넉하게: 하트 위부터 발아래 주문서 테두리까지 (왼쪽은 난로가 있어 조금만)
    if (cat.state !== 'leave') ShopScene._catRect = { x: x / k - 16, y: y / k - 46, w: w / k + 62, h: H / k + 60 };
  }

  /* ---------- 쓰다듬기 창 ---------- */
  const SW = 160, SH = 96;
  function openPet() {
    if (document.getElementById('mgOverlay')) return;
    if (cat.state === 'appear') { cat.state = 'sit'; cat.fade = 1; cat.timer = 60 * 45; }
    // 이미 쓰다듬은 고양이도 눌리면 대답해 줌
    if (cat.state === 'happy') {
      if (performance.now() - (cat.purrAt || -9999) < 1200) return;
      cat.purrAt = performance.now(); SoundManager.playSFX('pop');
      say(`🐱 골골골… 벌써 기분이 좋아요 (${Math.max(1, Math.ceil(cat.until - GameState.timeMinutes))}분 남음)`, '#ff9ac0');
      return;
    }
    if (cat.state !== 'sit') return;
    const c = CATS[cat.key];
    SoundManager.playSFX('pop');
    const ov = openCard('mg-cat', `🐱 동네 고양이 · ${c.name}`, `
      <canvas id="mgCatCvs" class="mg-cvs" width="${SW}" height="${SH}"></canvas>
      <div class="mg-row"><span class="mg-label">기분</span><div class="mg-hearts" id="mgHearts">${'<i></i>'.repeat(5)}</div></div>
      <div class="mg-hint" id="mgCatHint">고양이를 쓰다듬거나 톡톡 눌러 주세요</div>
      <div class="mg-actions"><button class="pixel-btn" id="mgCatStop">그만하기</button></div>`);
    if (!ov) return;
    const cvs = document.getElementById('mgCatCvs'), g = cvs.getContext('2d');
    const st = { love: 0, down: false, p: null, hearts: [], stroking: 0, done: false, lastSfx: 0 };
    const pc = CatPixel.get(cat.key, c.sleep ? 30 : 42);   // 쓰다듬기 창도 굵은 도트 고양이
    const NC = pc ? pc.width : c.NC, NR = pc ? pc.height : c.NR;
    const cx0 = Math.round((SW - NC) / 2), cy0 = SH - 5 - NR;
    const onCat = (p) => p.x >= cx0 - 14 && p.x <= cx0 + NC + 14 && p.y >= cy0 - 12;
    cvs.onpointerdown = (e) => {
      st.down = true; st.p = canvasPoint(cvs, e); try { cvs.setPointerCapture(e.pointerId); } catch (err) {}
      // 문지르지 않고 톡톡 눌러도 좋아함
      if (st.done || !onCat(st.p)) return;
      st.love = Math.min(100, st.love + 8); st.stroking = 20; SoundManager.playSFX('pop'); st.hearts.push({ x: st.p.x - 3, y: st.p.y - 8, t: 50 });
      if (st.love >= 100) finish();
    };
    cvs.onpointermove = (e) => {
      const p = canvasPoint(cvs, e), q = st.p; st.p = p;
      if (!st.down || !q || st.done || !onCat(p)) return;
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      st.love = Math.min(100, st.love + d * 0.35); st.stroking = 20;
      if (st.love - st.lastSfx > 14) { st.lastSfx = st.love; SoundManager.playSFX('pop'); st.hearts.push({ x: p.x - 3, y: p.y - 8, t: 50 }); }
      if (st.love >= 100) finish();
    };
    cvs.onpointerup = cvs.onpointercancel = () => { st.down = false; };
    document.getElementById('mgCatStop').onclick = () => { SoundManager.playSFX('click'); closeCard(); };
    const finish = () => {
      st.done = true;
      cat.state = 'happy'; cat.until = GameState.timeMinutes + 120; cat.fade = 1;
      SoundManager.playSFX('perfect');
      if (typeof StoryBook !== 'undefined') StoryBook.note('petted');
      const hint = document.getElementById('mgCatHint'); if (hint) hint.textContent = '골골골… 2시간 동안 손님들이 느긋해져요!';
      ov.classList.add('mg-done');
      for (let k = 0; k < 7; k++) st.hearts.push({ x: cx0 + 6 + Math.random() * (NC - 16), y: cy0 + Math.random() * 14, t: 40 + Math.random() * 30 });
      setTimeout(() => { closeCard(); say(`🐱 ${c.name} 덕분에 손님들이 느긋해져요 (2시간)`, '#ff9ac0'); }, 1800);
    };

    let tick = 0;
    const loop = () => {
      if (!cvs.isConnected) return;
      tick++;
      // 배경: 트럭 옆면 · 인도
      R(g, 0, 0, SW, SH, '#f6e2c0');
      R(g, 0, 8, SW, 44, '#fbf1dc'); R(g, 0, 8, SW, 1, '#ffffff'); R(g, 0, 18, SW, 4, '#e2483a'); R(g, 0, 22, SW, 1, '#a8302a');
      for (let x = 6; x < SW; x += 32) { R(g, x, 28, 20, 13, O); R(g, x + 1, 29, 18, 11, '#8ac8e8'); R(g, x + 2, 30, 6, 1, '#d8f0ff'); R(g, x + 2, 31, 1, 4, '#d8f0ff'); }
      R(g, 0, 52, SW, 3, '#6a4a3a'); R(g, 0, 55, SW, SH - 55, '#c8a888');
      for (let x = 0; x < SW; x += 16) R(g, x, 55, 1, SH - 55, '#b89878');
      R(g, 0, 74, SW, 1, '#b89878');
      g.globalAlpha = 0.28; R(g, cx0 + 6, SH - 6, NC - 12, 3, '#3a2418'); R(g, cx0 + 10, SH - 4, NC - 20, 2, '#3a2418'); g.globalAlpha = 1;
      const bob = (st.stroking > 0 || st.done) && Math.floor(tick / 10) % 2 ? 1 : 0;
      if (pc) g.drawImage(pc, cx0, cy0 + bob); else if (c.img.complete) g.drawImage(c.img, 0, 0, c.NC, c.NR, cx0, cy0 + bob, c.NC, c.NR);
      if (c.sleep) drawZ(g, cx0 + NC - 14, cy0 + 2, Math.floor(tick / 30) % 3 + 1);
      if (st.stroking > 0) st.stroking--;
      for (let i = st.hearts.length - 1; i >= 0; i--) {
        const h = st.hearts[i]; h.t--; h.y -= 0.35; if (h.t <= 0) { st.hearts.splice(i, 1); continue; }
        g.globalAlpha = Math.min(1, h.t / 20); drawHeart(g, Math.round(h.x), Math.round(h.y), '#ff6a8a'); g.globalAlpha = 1;
      }
      if (tick % 5 === 0) {
        const n = Math.floor(st.love / 20 + 0.001);
        document.querySelectorAll('#mgHearts i').forEach((el, i) => el.classList.toggle('on', i < n));
        const hint = document.getElementById('mgCatHint');
        if (hint && !st.done) hint.textContent = idle() ? '고양이를 쓰다듬거나 톡톡 눌러 주세요' : '🔔 손님이 기다려요! 쓰다듬는 동안에도 시간이 흘러요';
      }
      requestAnimationFrame(loop);
    };
    loop();
  }

  // 하루에 한 마리: 영업을 시작할 때 셋 중 하나를 고름
  function resetDay() {
    const keys = Object.keys(CATS);
    cat.key = keys[Math.floor(Math.random() * keys.length)];
    cat.state = 'none'; cat.visits = 0; cat.until = -1; cat.waitFrames = 0; cat.fade = 0; clean = null;
  }

  return { openClean, openPet, updateStreet, drawStreet, updateSootUI, catCalm, soot, setSoot, resetDay, cat, CATS };
})();

/* ---------------- 장사 화면에 연결 ---------------- */
(function hookShop() {
  const _init = ShopScene.initShopState;
  ShopScene.initShopState = function () { _init.call(this); MiniGames.resetDay(); };

  const _render = ShopScene.render;
  ShopScene.render = function (stage) {
    _render.call(this, stage);
    const wrap = document.querySelector('.street-view-wrap');
    if (wrap && !document.getElementById('btnSoot')) {
      const b = document.createElement('button');
      b.className = 'cam-pan-btn soot-btn'; b.id = 'btnSoot';
      b.innerHTML = '<span>🧽 철판</span><em><i></i></em><b>0%</b>';
      b.onclick = () => MiniGames.openClean();
      wrap.appendChild(b);
    }
    MiniGames.updateSootUI();
  };

  const _rcb = ShopScene.renderCookStationBody;
  ShopScene.renderCookStationBody = function () { _rcb.call(this); MiniGames.updateSootUI(); };

  // 구운 빵을 꺼낼 때마다 그을음 +, 탄 빵을 버릴 땐 더 많이
  const _im = ShopScene.interactWithMold;
  ShopScene.interactWithMold = function (idx) {
    const m = this.molds[idx], before = m && m.state;
    const r = _im.apply(this, arguments);
    if (m && before !== m.state && m.state === 'empty' && (before === 'sideB' || before === 'burnt' || before === 'failed')) {
      MiniGames.setSoot(MiniGames.soot() + (before === 'sideB' ? 1.4 : 5));
    }
    return r;
  };

  const _draw = ShopScene.drawShopStreetCanvas;
  ShopScene.drawShopStreetCanvas = function (ctx, cvs, tick) {
    MiniGames.updateStreet(tick);
    _draw.call(this, ctx, cvs, tick);
    MiniGames.drawStreet(ctx, cvs, tick);
  };

  const _bind = ShopScene.bindStreetCanvasEvents;
  ShopScene.bindStreetCanvasEvents = function () {
    _bind.call(this);
    const cvs = document.getElementById('shopStreetCanvas');
    if (!cvs) return;
    // 거리 그림만이 아니라 왼쪽 칸 전체에서 먼저 확인 (고양이 발 바로 아래는 주문서 테두리라 그림 밖임)
    const side = cvs.closest('.shop-left-2-3') || cvs;
    side.addEventListener('pointerdown', (e) => {
      const R = this._catRect;
      if (R && !e.target.closest('button, .ocard')) {
        const r = cvs.getBoundingClientRect(), k = this._k || (390 / 270);
        const bx = ((e.clientX - r.left) / r.width) * (this._cw || 700) / k, by = ((e.clientY - r.top) / r.height) * 390 / k;
        if (bx >= R.x && bx <= R.x + R.w && by >= R.y && by <= R.y + R.h) { e.stopPropagation(); MiniGames.openPet(); }
      }
    }, true);
  };
})();
