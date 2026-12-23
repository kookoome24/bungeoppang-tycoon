/* =========================================================
   js/story.js — 할머니의 레시피 수첩 (스토리 수첩)
   ---------------------------------------------------------
   네 개의 장: 레시피 · 동네 이야기 · 추억 조각 · 엔딩
   - 조건을 채우면 그 장에 새 글이 "적히고", 화면 위에 작은 쪽지가 떠요
   - 아직 안 읽은 글이 있으면 수첩 버튼에 빨간 점
   - 저장: GameState.story = { got:{id:일차}, read:{id:true}, servedIn:{동네:명}, petted, cleaned }
   - 여는 곳: 밤 차고(잠자리 버튼 위), 운전석 길 고르기 화면
   ========================================================= */
const StoryBook = (() => {
  // ───────── 이름 뒤에 붙는 말 (받침 있으면 '아', 없으면 '야') ─────────
  const callName = () => {
    const n = (GameState.playerName || '').trim() || '우리 강아지';
    const last = n.charCodeAt(n.length - 1);
    if (last >= 0xac00 && last <= 0xd7a3) return n + ((last - 0xac00) % 28 ? '아' : '야');
    return n;
  };
  const won = (v) => Math.round(v || 0).toLocaleString();

  // ───────── 1장: 할머니의 레시피 (할머니 손글씨) ─────────
  const R = (id, icon, title, cond, hint, body) => ({ id: 'r:' + id, chap: 'recipe', icon, title, cond, hint, body, who: 'grandma' });
  const U = (k) => () => Boolean(GameState.unlocks && GameState.unlocks[k]);
  const always = () => true;
  const RECIPES = [
    R('redbean', '🐟', '팥 붕어빵', always, '',
      '팥은 전날 밤에 미리 불려 두렴.\n서두르면 껍질이 입에 걸린단다.\n설탕은 살짝 모자란 듯 넣어.\n모자란 단맛은\n손님이 웃을 때 채워지는 거야.'),
    R('cream', '🐟', '슈크림 붕어빵', always, '',
      '네가 여섯 살 때, 팥이 싫다고 울어서\n처음 만든 게 슈크림이었지.\n그 뒤로 동네 아이들이 죄다\n"슈크림이요!" 하더라.\n네 덕분에 생긴 맛이란다.'),
    R('odeng', '🍢', '어묵 꼬치', always, '',
      '추운 날엔 국물부터 한 컵 건네렴.\n돈은 안 받아도 돼.\n국물 한 컵 마신 사람은\n꼭 다시 오더라.'),
    R('melon', '🍧', '메론 빙수', always, '',
      '여름엔 붕어빵이 잘 안 팔려.\n그래서 얼음을 갈기 시작했지.\n초록 시럽은 네 할아버지가\n제일 좋아하던 색이란다.'),
    R('pizza', '🍕', '피자 붕어빵', U('pizza'), '밤 차고 › 설비 해금에서 피자 레시피를 들이면 적혀요',
      '학생 하나가\n"할머니, 피자 맛도 돼요?" 묻길래\n해 봤더니 되더라.\n틀은 그대로여도\n속은 얼마든지 바꿀 수 있어.\n사람도 그렇단다.'),
    R('hotteok', '🥞', '꿀 호떡', U('hotteok'), '밤 차고 › 설비 해금에서 호떡 철판을 들이면 적혀요',
      '누르개는 꾹, 딱 한 번만.\n두 번 누르면 꿀이 도망간단다.\n뜨거우니 종이컵에 담아 주는 것\n잊지 말고.'),
    R('bingsuPlus', '🍓', '딸기·초코 빙수', U('bingsuPlus'), '밤 차고 › 설비 해금에서 딸기·초코 시럽을 들이면 적혀요',
      '딸기는 봄에 제일 달아.\n계절을 거스르지 말고\n계절에 기대어 장사하렴.\n초코는… 그냥 할머니가 좋아해서 넣었다.'),
    R('takoyaki', '🐙', '타코야끼', U('takoyaki'), '밤 차고 › 설비 해금에서 타코야끼 판을 들이면 적혀요',
      '바닷가 야시장 아저씨한테\n어깨너머로 배웠어.\n동그랗게 굴리는 게\n붕어빵보다 훨씬 어렵더구나.\n서툴러도 웃으면서 굴리면\n손님도 기다려 준단다.'),
    R('icecream', '🍦', '소프트콘', U('icecream'), '밤 차고 › 설비 해금에서 아이스크림 기계를 들이면 적혀요',
      '이 기계는 네 엄마가 사 준 거야.\n비싼 걸 왜 샀냐고 혼냈는데…\n사실은 트럭에서\n제일 아끼는 물건이었단다.')
  ];

  // ───────── 2장: 동네 이야기 (내 일기) ─────────
  const served = (k) => (st().servedIn[k] || 0);
  const T = (city, n, icon, title, place, need, body) => ({
    id: `t:${city}:${n}`, chap: 'town', icon, title, place, who: 'me',
    cond: () => GameState.isCityUnlocked(city) && served(city) >= need,
    hint: () => (!GameState.isCityUnlocked(city) ? '밤 차고에서 이 동네 영업 허가증을 받으면 갈 수 있어요'
      : need <= 1 ? '이 동네에서 첫 손님을 맞으면 적혀요' : `이 동네 손님 ${need}명을 맞으면 적혀요 (지금 ${served(city)}명)`),
    body
  });
  const TOWNS = [
    T('rural', 1, '🌾', '돌아온 트럭', '농촌 마을', 1,
      '할머니가 처음 트럭을 세웠다는 정류장 앞.\n지나가던 어르신이 트럭을 보더니\n"아이고, 노을빛 트럭이 돌아왔네!"\n하셨다.\n다들 아직 기억하고 있었다.'),
    T('rural', 2, '🌾', '할머니 몫', '농촌 마을', 40,
      '장날마다 오시는 할아버지는\n늘 팥 붕어빵 두 개를 사 가신다.\n하나는 할머니 몫이었다고.\n오늘은 "이제 자네 몫이야" 하시며\n하나를 내 손에 쥐여 주셨다.'),
    T('school', 1, '🏫', '시험 기간', '대학가', 1,
      '대학가는 밤이 길다.\n붕어빵 열 개를 사 간 학생이\n"고등학생 때도 이 트럭에서\n사 먹었어요" 했다.\n할머니는 학교 앞에도 오셨구나.'),
    T('school', 2, '🏫', '졸업 축하', '대학가', 40,
      '단골 학생이 졸업한다고 인사를 왔다.\n첫 월급 타면 친구들 데리고 오겠단다.\n붕어빵 봉투에 크게\n"졸업 축하해요"라고 적어 주었다.'),
    T('downtown', 1, '🏢', '잠깐 멈추는 걸음', '도심', 1,
      '빌딩 사이로 해가 지면\n사람들이 쏟아져 나온다.\n다들 바쁜 걸음인데\n붕어빵 냄새 앞에서는 잠깐 멈춘다.\n나는 그 잠깐이 좋다.'),
    T('downtown', 2, '🏢', '똑같은 맛', '도심', 40,
      '넥타이 맨 아저씨가\n"어릴 때 먹던 할머니 트럭 맛이랑\n똑같네요" 하며\n한참을 서 있다 갔다.\n똑같이 만들려고 얼마나 애썼는지\n아저씨는 모르겠지.'),
    T('beach', 1, '🏖️', '수첩 첫 장의 바다', '노을 해변', 1,
      '수첩 맨 앞에 그려진 노을이\n바로 이 바다였다.\n할머니는 여기서 해 지는 걸 보며\n그날의 마지막 반죽을 부었다고\n적어 두셨다.'),
    T('beach', 2, '🏖️', '굴리는 손', '노을 해변', 40,
      '야시장 타코야끼 아저씨가 나를 알아봤다.\n"그 할머니 손주구나.\n굴리는 손이 똑같네."\n오늘 노을은\n유난히 붉었다.')
  ];

  // ───────── 3장: 추억 조각 (내 일기) ─────────
  const M = (id, icon, title, cond, hint, body) => ({ id: 'm:' + id, chap: 'memory', icon, title, cond, hint, body, who: 'me' });
  const seasonReached = (i) => () => GameState.date.year > 1 || GameState.date.seasonIndex >= i;
  // 글은 '장면 한 줄'씩 묶은 배열: 수첩에서는 이어서 보여 주고, 업적 장면에서는 한 줄씩 대사로 씀 (\n 은 수첩 줄바꿈)
  const servedAll = (n) => () => (GameState.totalServed || 0) >= n;
  const MEMORIES = [
    M('first_day', '🌅', '첫 장사', () => GameState.date.dayCount >= 2 || Boolean(st().firstClose), '첫 영업을 마치면',
      ['혼자 하는 첫 장사.\n반죽을 두 번이나 태웠다.', '"맛있어요!"\n첫 손님이 웃어 주었다.', '할머니도 첫날엔 태웠을까?']),
    M('cat', '🐱', '트럭 옆 고양이', () => st().petted >= 1, '트럭 옆에 찾아온 고양이를 쓰다듬으면',
      ['트럭 옆에\n고양이가 와서 앉았다.', '할머니가 챙겨 주던 밥을\n아직 기억하는 걸까.', '걱정 마.\n이제 내가 챙겨 줄게.']),
    M('clean', '✨', '반짝이는 철판', () => st().cleaned >= 1, '그을린 철판을 깨끗이 닦으면',
      ['철판을 닦다가\n구석에 새겨진 작은 글씨를 찾았다.', '「서두르지 말 것.」', '수첩에서 본 그 글씨.\n할머니였다.']),
    M('served_50', '👋', '쉰 번의 인사', servedAll(50), '손님 50명을 맞으면',
      ['이제 "어서 오세요!"가\n입에 붙었다.', '할머니 목소리를 흉내 내 보다가\n혼자 웃었다.']),
    M('served_333', '🛍️', '봉투 접는 손', servedAll(333), '손님 333명을 맞으면',
      ['봉투 접는 손이\n제법 빨라졌다.', '할머니가 접던 모양 그대로,\n끝을 한 번 더 접어서.']),
    M('winter', '❄️', '첫눈', seasonReached(1), '겨울이 오면',
      ['첫눈이 왔다.\n줄이 처음으로 골목 끝까지 섰다.', '손은 꽁꽁 얼었는데\n마음은 이상하게 따뜻했다.']),
    M('served_555', '🙂', '기억하는 얼굴', servedAll(555), '손님 555명을 맞으면',
      ['이제 얼굴만 봐도 안다.\n이분은 팥, 저 아이는 슈크림.', '「손님 얼굴은 꼭 기억하렴.」', '할머니,\n이런 뜻이었군요.']),
    M('spring', '🌸', '봄날의 사진', seasonReached(2), '봄이 오면',
      ['꽃구경 나온 아이들이\n트럭 앞에서 사진을 찍었다.', '"하나, 둘, 셋!"', '트럭도 같이 웃는 것 같았다.']),
    M('summer', '🍧', '얼음 가는 소리', seasonReached(3), '여름이 오면',
      ['사각사각, 얼음 가는 소리에\n아이들이 몰려왔다.', '할머니가 여름에도\n트럭을 세우지 않은 까닭을\n알 것 같다.']),
    M('tier2', '🚚', '새 트럭 냄새', () => (GameState.truck.tier || 1) >= 2, '트럭을 Lv.2로 바꾸면',
      ['트럭을 새로 바꿨다.', '할머니 트럭에 걸려 있던\n붕어빵 방향제만은\n그대로 옮겨 달았다.', '이제야 우리 트럭 같다.']),
    M('rep100', '📣', '소문', () => (GameState.reputation || 0) >= 100, '입소문이 100이 되면',
      ['"노을빛 트럭 붕어빵 먹어 봤어?"', '줄 선 손님들끼리\n하는 말을 들었다.', '할머니가 시작한 이야기를\n이제 내가 이어 쓰고 있다.']),
    M('served_1000', '🎉', '천 번째 손님', servedAll(1000), '손님 1,000명을 맞으면',
      ['천 번째 손님은\n첫날의 그 첫 손님이었다.', '"그때도 맛있었는데,\n더 맛있어졌네요."', '오늘은 하나 더 넣어 드렸다.']),
    M('year2', '🍂', '한 바퀴', () => GameState.date.year >= 2, '한 해가 지나 다시 가을이 오면',
      ['다시 가을.\n차고 셔터를 올린 날로부터\n꼭 한 해가 지났다.', '비어 있던 장들이\n어느새 빼곡해졌다.']),
    M('tier4', '🌟', '꿈의 트럭', () => (GameState.truck.tier || 1) >= 4, '트럭을 Lv.4로 바꾸면',
      ['수첩 구석에 그려진\n「언젠가 갖고 싶은 트럭」.', '오늘, 그 트럭의 열쇠를 받았다.', '할머니,\n그림이랑 똑같아요.']),
    M('served_9999', '🐟', '만 번째 붕어빵', servedAll(9999), '손님 9,999명을 맞으면',
      ['구천구백구십구 번째 손님을\n맞았다.', '만 번째 붕어빵은\n팔지 않기로 했다.', '할머니 몫으로 구워\n창가에 올려놓았다.'])
  ];

  // ───────── 4장: 엔딩 ─────────
  const ENDING = [
    { id: 'e:letter', chap: 'ending', icon: '💌', title: '뒤표지 속 편지', who: 'grandma', letter: true,
      cond: () => Boolean(GameState.masterEndingSeen), hint: '모든 목표를 이루면 뒤표지에서 무언가 나와요',
      body: () => `${callName()},\n이 편지를 읽고 있다면\n네가 이 수첩을 끝까지 채웠다는 뜻이겠지.\n사실 레시피보다 남기고 싶은 게 있었단다.\n붕어빵 하나 건네며\n"오늘 하루 어땠어요?" 묻는 그 마음.\n이제 그 마음은 네 손에 있구나.\n트럭도, 노을도, 다 네 것이야. 많이 사랑한다.` },
    { id: 'e:last', chap: 'ending', icon: '🖊️', title: '비워 둔 다음 장', who: 'me',
      cond: () => Boolean(GameState.masterEndingSeen), hint: '편지를 찾은 뒤에 적혀요',
      body: () => `${GameState.date.dayCount}일 동안\n${won(GameState.totalServed)}명의 손님에게\n${won(GameState.totalEarned)}원어치 추억을 구웠다.\n다음 장은 비워 둔다.\n내일 또 채울 거니까.` }
  ];

  const ALL = [...RECIPES, ...TOWNS, ...MEMORIES, ...ENDING];
  const CHAPTERS = [
    { key: 'recipe', name: '할머니의 레시피', tab: '레시피', color: '#c0503a',
      intro: '할머니가 트럭에서 굽던 맛들이\n한 장에 하나씩 적혀 있다.\n새 메뉴를 들일 때마다\n할머니 글씨가 한 장씩 나타난다.' },
    { key: 'town', name: '동네 이야기', tab: '동네', color: '#4a8a4a',
      intro: '할머니 트럭이 다니던 동네들.\n그곳에서 만난 사람들 이야기를\n내 글씨로 이어 적는다.' },
    { key: 'memory', name: '추억 조각', tab: '추억', color: '#3a6aa8',
      intro: '장사하며 생긴 작은 일들.\n하나씩 모으다 보면\n할머니의 마음도\n조금씩 알게 될까.' },
    { key: 'ending', name: '마지막 장', tab: '엔딩', color: '#b88a2a',
      intro: '아직 비어 있는 뒤쪽 장들.\n수첩을 끝까지 채우면\n뒤표지에서 무언가 나온다고 했다.' }
  ];

  // ───────── 저장 상태 ─────────
  function st() {
    let s = GameState.story;
    if (!s || typeof s !== 'object') {
      s = GameState.story = { got: {}, read: {}, servedIn: {}, petted: 0, cleaned: 0 };
      check(true);   // 처음 만든 수첩: 이미 채운 장은 쪽지 없이 조용히 적어 둠
    }
    s.got = s.got || {}; s.read = s.read || {}; s.servedIn = s.servedIn || {};
    s.petted = s.petted || 0; s.cleaned = s.cleaned || 0;
    if (!s.seen) { s.seen = {}; Object.keys(s.got).forEach((id) => { s.seen[id] = true; }); }   // 업적 장면을 본 기록 (장면이 생기기 전에 얻은 추억은 이미 본 것으로)
    return s;
  }
  const has = (id) => Boolean(st().got[id]);
  const textOf = (e) => (typeof e.body === 'function' ? e.body() : Array.isArray(e.body) ? e.body.join('\n') : e.body);
  const hintOf = (e) => (typeof e.hint === 'function' ? e.hint() : e.hint);
  const unreadCount = () => ALL.filter((e) => has(e.id) && !st().read[e.id]).length;

  // 조건을 채운 글을 새로 적고, 쪽지를 띄움
  function check(silent = false) {
    const s = GameState.story; if (!s) return [];
    const fresh = [];
    ALL.forEach((e) => {
      if (s.got[e.id]) return;
      let ok = false; try { ok = e.cond(); } catch (_) { ok = false; }
      if (ok) { s.got[e.id] = GameState.date.dayCount || 1; fresh.push(e); }
    });
    if (fresh.length) {
      if (!silent) { toast(fresh.filter((e) => e.chap !== 'memory')); SaveManager.saveGame(); }   // 추억은 장사 중에 알리지 않고, 정산 뒤 업적 장면으로 보여 줌
      refreshBadges();
    }
    return fresh;
  }

  // 장사·미니게임에서 생긴 일 적기
  function note(kind) {
    const s = st();
    if (kind === 'served') { const k = GameState.currentCityKey || 'rural'; s.servedIn[k] = (s.servedIn[k] || 0) + 1; }
    else if (kind === 'petted') s.petted += 1;
    else if (kind === 'cleaned') s.cleaned += 1;
    check();
  }

  // ───────── 업적 장면 (정산 → 오늘의 추억 → 차고) ─────────
  // 추억 글의 배열 한 칸이 대사 한 줄. 「」만 있는 줄은 할머니 글씨, "" 만 있는 줄은 손님 말
  const sceneLines = (id) => {
    const e = MEMORIES.find((m) => m.id === id); if (!e) return [];
    return e.body.map((t) => { const text = t.replace(/\n/g, ' '); return { who: /^「.*」$/.test(text) ? 'book' : /^".*"$/.test(text) ? 'guest' : 'me', text }; });
  };
  const titleOf = (id) => (MEMORIES.find((m) => m.id === id) || {}).title || '';
  let playing = false;
  function playNew(onDone) {
    if (playing) return;
    const s = st(), done = () => { playing = false; if (onDone) onDone(); };
    check();
    const list = MEMORIES.filter((e) => s.got[e.id] && !s.seen[e.id]);
    if (!list.length || typeof StoryScenes === 'undefined') return done();
    playing = true;
    const step = (i) => {
      if (i >= list.length) return done();
      const id = list[i].id, next = () => { s.seen[id] = true; SaveManager.saveGame(); step(i + 1); };
      SoundManager.playSFX && SoundManager.playSFX('coin');
      try { StoryScenes.play(id, next, list.length > 1 ? `오늘의 추억 ${i + 1}/${list.length}` : '오늘의 추억'); } catch (err) { console.error(err); next(); }
    };
    step(0);
  }
  // 정산 영수증의 "심야 차고로 이동"
  function closeDay(goGarage) { st().firstClose = true; playNew(goGarage); }

  // ───────── 화면 위 쪽지 ─────────
  let toastQ = [], toastBusy = false;
  function toast(list) {
    list.forEach((e) => toastQ.push(e));
    if (!toastBusy) nextToast();
  }
  function nextToast() {
    const e = toastQ.shift(); if (!e) { toastBusy = false; return; }
    if (document.getElementById('storyBook')) { toastQ.length = 0; toastBusy = false; return; }   // 수첩을 펼쳐 둔 동안엔 쪽지 대신 '새 글' 표시로
    toastBusy = true;
    const host = document.getElementById('gameViewport') || document.body;
    const el = document.createElement('div');
    const ch = CHAPTERS.find((c) => c.key === e.chap);
    el.className = 'sb-toast';
    el.style.setProperty('--tab', ch.color);
    el.innerHTML = `<span class="sb-toast-tag">${ch.tab}</span>📖 수첩에 새 글: <b>${e.title}</b>`;
    host.appendChild(el);
    SoundManager.playSFX && SoundManager.playSFX('coin');
    setTimeout(() => el.classList.add('out'), 2600);
    setTimeout(() => { el.remove(); nextToast(); }, 3000);
  }

  // 수첩 버튼 빨간 점
  function refreshBadges() {
    const n = GameState.story ? unreadCount() : 0;
    document.querySelectorAll('.sb-open-btn').forEach((b) => {
      b.classList.toggle('has-new', n > 0);
      const d = b.querySelector('.sb-dot'); if (d) d.textContent = n > 9 ? '9+' : String(n);
    });
  }
  const buttonHTML = (extraClass = '', label = '📖 할머니의 수첩') =>
    `<button class="pixel-btn sb-open-btn ${extraClass}" type="button" onclick="StoryBook.open()">${label}<span class="sb-dot"></span></button>`;

  // ───────── 수첩 화면 ─────────
  let cur = { chap: 'recipe', id: null };

  function open(chap, id) {
    st(); check();
    if (chap) cur.chap = chap;
    cur.id = id || null;
    toastQ.length = 0; document.querySelectorAll(".sb-toast").forEach((t) => t.remove());
    if (!cur.id) { const firstNew = ALL.find((e) => e.chap === cur.chap && has(e.id) && !st().read[e.id]); if (firstNew) cur.id = firstNew.id; }
    SoundManager.playSFX && SoundManager.playSFX('click');
    let wrap = document.getElementById('storyBook');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'storyBook';
      (document.getElementById('gameViewport') || document.body).appendChild(wrap);
      wrap.addEventListener('pointerdown', (ev) => { if (ev.target === wrap) close(); });
    }
    render();
  }
  function close() {
    const w = document.getElementById('storyBook');
    if (w) { w.classList.add('sb-closing'); setTimeout(() => w.remove(), 180); }
    SaveManager.saveGame();
    refreshBadges();
  }

  // 추억 쪽에 붙이는 작은 그림 (장면의 한순간)
  const thumbs = {};
  function drawThumb(cvs, id) {
    if (typeof MemoryScenes === 'undefined' || !MemoryScenes[id]) return;
    if (!thumbs[id]) { const c = document.createElement('canvas'); c.width = 160; c.height = 90; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; MemoryScenes[id]().draw(g, 300); thumbs[id] = c; }
    cvs.getContext('2d').drawImage(thumbs[id], 0, 0);
  }

  function render() {
    const wrap = document.getElementById('storyBook'); if (!wrap) return;
    const s = st();
    const ch = CHAPTERS.find((c) => c.key === cur.chap);
    const list = ALL.filter((e) => e.chap === cur.chap);
    const gotN = list.filter((e) => has(e.id)).length;
    if (cur.id && has(cur.id)) s.read[cur.id] = true;   // 지금 펼친 글은 바로 읽음 표시

    const tabs = CHAPTERS.map((c) => {
      const L = ALL.filter((e) => e.chap === c.key);
      const n = L.filter((e) => has(e.id)).length;
      const nw = L.some((e) => has(e.id) && !s.read[e.id]);
      return `<button type="button" class="sb-tab ${c.key === cur.chap ? 'on' : ''} ${nw ? 'new' : ''}" style="--tab:${c.color}" data-chap="${c.key}">${c.tab}<small>${n}/${L.length}</small></button>`;
    }).join('');

    const items = list.map((e, i) => {
      const got = has(e.id);
      const cls = ['sb-item', got ? 'got' : 'locked', e.id === cur.id ? 'on' : '', got && !s.read[e.id] ? 'new' : ''].join(' ');
      return `<button type="button" class="${cls}" data-id="${e.id}"><span class="sb-no">${i + 1}</span>${got ? `${e.icon} ${e.title}` : '? ? ?'}</button>`;
    }).join('');

    const e = ALL.find((x) => x.id === cur.id);
    let right;
    if (!e) {
      right = `<div class="sb-head">${ch.name}</div>
        <div class="sb-title">${ch.tab === '엔딩' ? '💌' : '📖'} ${ch.name}</div>
        <div class="sb-body me">${ch.intro.replace(/\n/g, '<br/>')}</div>
        <div class="sb-progress">모은 글 ${gotN} / ${list.length}</div>
        ${cur.chap === "recipe" ? `<button type="button" class="sb-replay" data-scene="prologue">🎞 프롤로그 다시 보기</button>` : ""}`;
    } else if (!has(e.id)) {
      right = `<div class="sb-head">${ch.name} · ${list.indexOf(e) + 1}</div>
        <div class="sb-title locked">? ? ?</div>
        <div class="sb-body locked">아직 비어 있는 장이에요.</div>
        <div class="sb-hint">🔒 ${hintOf(e)}</div>`;
    } else {
      s.read[e.id] = true;
      const day = s.got[e.id];
      const sign = e.who === 'grandma' ? (e.letter ? '— 노을빛 트럭에서, 할머니가' : '— 할머니') : `— ${GameState.playerName || '나'}, ${day}일차`;
      right = `<div class="sb-head">${ch.name} · ${list.indexOf(e) + 1}${e.place ? ` · ${e.place}` : ""}</div>
        <div class="sb-title">${e.icon} ${e.title}</div>
        <div class="sb-body ${e.who === 'grandma' ? 'grandma' : 'me'} ${e.letter ? 'letter' : ''}">${textOf(e).replace(/\n/g, '<br/>')}</div>
        <div class="sb-sign">${sign}</div>
        ${e.letter ? `<button type="button" class="sb-replay" data-scene="ending">🎞 엔딩 장면 다시 보기</button>` : ""}
        ${cur.chap === 'memory' ? `<button type="button" class="sb-replay sb-thumb" data-scene="${e.id}"><canvas width="160" height="66"></canvas><span>▶ 다시 보기</span></button>` : ''}`;
    }

    wrap.innerHTML = `
      <div class="sb-book">
        <div class="sb-tabs">${tabs}</div>
        <div class="nb-page sb-left ${list.length > 9 ? 'wide' : ''}">
          <div class="sb-chap" style="color:${ch.color}">${ch.name}</div>
          <div class="sb-list ${list.length > 9 ? 'two' : ''}">${items}</div>
        </div>
        <div class="nb-rings"><i></i><i></i><i></i><i></i><i></i><i></i></div>
        <div class="nb-page sb-right">${right}</div>
        <button type="button" class="sb-close">✕ 덮기</button>
      </div>`;

    wrap.querySelectorAll('.sb-tab').forEach((b) => b.addEventListener('click', () => {
      cur.chap = b.dataset.chap; cur.id = null; SoundManager.playSFX && SoundManager.playSFX('click'); render();
    }));
    wrap.querySelectorAll('.sb-item').forEach((b) => b.addEventListener('click', () => {
      cur.id = b.dataset.id; SoundManager.playSFX && SoundManager.playSFX('click'); render();
    }));
    const th = wrap.querySelector('.sb-thumb canvas'); if (th) drawThumb(th, cur.id);
    wrap.querySelector('.sb-close').addEventListener('click', close);
    wrap.querySelectorAll(".sb-replay").forEach((b) => b.addEventListener("click", () => { if (typeof StoryScenes !== "undefined") StoryScenes.play(b.dataset.scene); }));
    refreshBadges();
  }

  // ───────── 게임과 잇기 ─────────
  function hook() {
    // 밤 차고: 잠자리 버튼 위에 수첩 버튼
    if (typeof NightScene !== 'undefined') {
      const goG = NightScene.goToGarage;
      NightScene.goToGarage = function (...a) {
        const r = goG.apply(this, a);
        st();
        GameState.story.firstClose = true;
        const g2Tabs = document.querySelector('.g2-tabs');
        const sleepBtn = document.querySelector('.garage-right-1-3 > .pixel-btn.green');
        if (g2Tabs && !g2Tabs.querySelector('.sb-open-btn')) {
          const at = g2Tabs.querySelector('.g2-wallet');
          const html = '<button class="g2-tab sb-open-btn sb-g2tab" type="button" onclick="StoryBook.open()">📖 수첩<span class="sb-dot"></span></button>';
          if (at) at.insertAdjacentHTML('beforebegin', html); else g2Tabs.insertAdjacentHTML('beforeend', html);
        } else if (sleepBtn && !document.querySelector('.garage-right-1-3 .sb-open-btn')) sleepBtn.insertAdjacentHTML('beforebegin', buttonHTML('sb-garage'));
        check(); refreshBadges();
        return r;
      };
      ['buyUnlock', 'buyCityPermit', 'buyNextTierTruck'].forEach((fn) => {
        const orig = NightScene[fn]; if (typeof orig !== 'function') return;
        NightScene[fn] = function (...a) { const r = orig.apply(this, a); st(); check(); return r; };
      });
    }
    // 트럭을 새로 사면: 축하 창을 닫은 뒤 바로 그 추억 장면
    if (typeof ModalManager !== 'undefined' && ModalManager.showUpgradeCelebration) {
      const uc = ModalManager.showUpgradeCelebration;
      ModalManager.showUpgradeCelebration = function (title, tier, lines, onOk) { return uc.call(this, title, tier, lines, () => playNew(onOk)); };
    }
    // 운전석: 계기판 위 빨간 수첩을 누르면 펼쳐짐 (안 읽은 글이 있으면 반짝이는 빨간 점)
    if (typeof DriveScene !== "undefined" && typeof DriveScene.renderCockpit === "function") {
      const NB = { x0: 100, x1: 132, y0: 84, y1: 106 };   // 수첩 그림 자리 (운전석 그림 칸 단위)
      const rc = DriveScene.renderCockpit;
      DriveScene.renderCockpit = function (...a) {
        const r = rc.apply(this, a);
        const cvs = document.getElementById("cockpitCanvas");
        if (cvs) {
          cvs.addEventListener("pointerdown", (e) => {
            const b = DriveScene._cabBuf; if (!b) return;
            const cr = cvs.getBoundingClientRect();
            const x = (e.clientX - cr.left) * b.width / cr.width, y = (e.clientY - cr.top) * b.height / cr.height;
            if (x >= NB.x0 && x <= NB.x1 && y >= NB.y0 && y <= NB.y1) open();
          });
          cvs.addEventListener("pointermove", (e) => {
            const b = DriveScene._cabBuf; if (!b) return;
            const cr = cvs.getBoundingClientRect();
            const x = (e.clientX - cr.left) * b.width / cr.width, y = (e.clientY - cr.top) * b.height / cr.height;
            cvs.style.cursor = x >= NB.x0 && x <= NB.x1 && y >= NB.y0 && y <= NB.y1 ? "pointer" : "";
          });
        }
        st();
        return r;
      };
      const dc = DriveScene.drawCab;
      if (typeof dc === "function") {
        DriveScene.drawCab = function (g, W, H, tick) {
          dc.call(this, g, W, H, tick);
          if (!GameState.story || !unreadCount()) return;
          const up = Math.floor(tick / 20) % 2;
          const x = 126, y = 84 - up;
          g.fillStyle = "#2a1430"; g.fillRect(x - 1, y - 1, 7, 7);
          g.fillStyle = "#e0402a"; g.fillRect(x, y, 5, 5);
          g.fillStyle = "#fff4d8"; g.fillRect(x + 2, y + 0, 1, 2); g.fillRect(x + 2, y + 3, 1, 1);   // 느낌표
          if (Math.floor(tick / 12) % 6 === 0) { g.fillStyle = "#ffe6a0"; g.fillRect(x - 4, y + 1, 1, 1); g.fillRect(x - 5, y + 2, 3, 1); g.fillRect(x - 4, y + 3, 1, 1); }
        };
      }
    }
    // 명인 엔딩: 축하 창을 닫으면 수첩 뒤표지 편지가 열림
    if (typeof ModalManager !== 'undefined' && ModalManager.showMasterEndingModal) {
      const me = ModalManager.showMasterEndingModal;
      ModalManager.showMasterEndingModal = function (onOk = null) {
        return me.call(this, () => {
          st(); check(true);
          const after = () => { open('ending', 'e:letter'); if (onOk) onOk(); };
          if (typeof StoryScenes !== 'undefined') StoryScenes.play('ending', after); else after();
        });
      };
    }
  }

  return { open, close, check, closeDay, sceneLines, titleOf, note, hook, refreshBadges, unreadCount, ALL, CHAPTERS, _st: st };
})();
StoryBook.hook();
