/* 노을빛 붕어빵 타이쿤 — 소리 (효과음 + 배경음악)
   녹음 파일 없이 브라우저가 그 자리에서 소리를 만들어 냅니다 (Web Audio).
   - 효과음: SoundManager.playSFX('종류')
   - 배경음악: 화면이 바뀌면 그 화면의 곡으로 부드럽게 넘어갑니다
   - 위쪽 소리 버튼: 모두 켜짐 → 효과음만 → 모두 꺼짐 (설정은 저장됨) */

const SoundManager = (() => {
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const nm = (tok) => {
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(tok);
    if (!m) return null;
    return 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  };
  // 8분음표 한 칸씩: 음이름 | '-' 앞 음 이어서 | '.' 쉼
  const seq = (str) => {
    const toks = str.trim().split(/\s+/);
    const out = new Array(toks.length).fill(null);
    toks.forEach((t, i) => {
      if (t === '-' || t === '.') return;
      let len = 1;
      while (toks[i + len] === '-') len++;
      out[i] = { m: nm(t), len };
    });
    return out;
  };
  const QUAL = {
    '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10],
    sus: [0, 5, 7, 10], add9: [0, 4, 7, 14], '6': [0, 4, 7, 9]
  };
  const chordTones = (sym, oct) => {
    const m = /^([A-G][#b]?)(.*)$/.exec(sym);
    let root = nm(m[1] + oct);
    if (root > 12 * (oct + 1) + 4) root -= 12;   // 너무 높은 화음은 한 옥타브 내림
    return (QUAL[m[2]] || QUAL['']).map((x) => root + x);
  };

  // ───────── 배경음악 (모두 이 게임을 위해 새로 지은 짧은 곡) ─────────
  const TRACKS = {
    // 타이틀 · 메뉴: 노을 지는 골목, 느긋한 로파이
    title: {
      bpm: 82, swing: 0.2, crackle: true, gain: 1,
      chords: ['Fmaj7', 'Am7', 'Bbmaj7', 'C7', 'Fmaj7', 'Dm7', 'Gm7', 'C7'],
      comp: 'x.....x...x.....', compInst: 'ep', compOct: 4,
      bass: 'F2 - - . C3 . F2 .  A2 - - . E3 . A2 .  Bb2 - - . F3 . Bb2 .  C3 - - . G2 . Bb2 .  F2 - - . A2 . C3 .  D3 - - . A2 . D3 .  G2 - - . D3 . F2 .  C3 - - . E2 . G2 .',
      bassInst: 'bass',
      mel: '. . A4 C5 E5 - - .  D5 C5 - A4 - - . .  . . F4 A4 D5 - C5 -  Bb4 - G4 - - - . .  . . A4 C5 F5 - E5 -  D5 - C5 A4 - . F4 -  G4 - A4 Bb4 - D5 C5 -  . . . . . . . .',
      melInst: 'lead',
      drums: { k: 'x.........x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
      vol: { comp: 0.2, bass: 0.42, mel: 0.26, drum: 0.75 }
    },
    // 아침 브리핑 · 마트: 상쾌하고 통통 튀는 아침
    morning: {
      bpm: 112, swing: 0.08, gain: 0.95,
      chords: ['Cadd9', 'Am7', 'Fmaj7', 'G', 'Cadd9', 'Em7', 'Fmaj7', 'G7'],
      comp: '..x...x...x...x.', compInst: 'bell', compOct: 4,
      bass: 'C3 . G2 . C3 . E3 .  A2 . E3 . A2 . C3 .  F2 . C3 . F2 . A2 .  G2 . D3 . G2 . B2 .  C3 . G2 . C3 . E3 .  E3 . B2 . E3 . G2 .  F2 . C3 . F2 . A2 .  G2 . B2 . D3 . F3 .',
      bassInst: 'bass',
      mel: 'E5 . G5 . E5 D5 C5 .  A4 - C5 . E5 - . .  F5 . E5 . D5 C5 A4 .  B4 - D5 . G5 - . .  E5 . G5 . C6 - B5 A5  G5 - E5 . B4 - . .  A4 C5 F5 . E5 D5 C5 .  D5 - - . B4 . G4 .',
      melInst: 'pluck',
      drums: { k: 'x.......x.......', s: '....x.......x...', sh: '..x...x...x...x.' },
      vol: { comp: 0.16, bass: 0.4, mel: 0.2, drum: 0.7 }
    },
    // 재료 손질: 조용한 주방, 마림바와 피리
    kitchen: {
      bpm: 96, swing: 0.15, gain: 0.9,
      chords: ['Gmaj7', 'Em7', 'Am7', 'D7', 'Gmaj7', 'Bm7', 'Cmaj7', 'Dsus'],
      arp: true, compInst: 'bell', compOct: 4,
      bass: 'G2 - - - D3 - - -  E2 - - - B2 - - -  A2 - - - E3 - - -  D3 - - - A2 - - -  G2 - - - D3 - - -  B2 - - - F#2 - - -  C3 - - - G2 - - -  D3 - - - - - - -',
      bassInst: 'bass',
      mel: 'B4 - - . D5 - G5 -  E5 - - - . . . .  . . C5 - E5 - A5 -  F#5 - - - D5 - . .  B4 - D5 - G5 - B5 -  A5 - F#5 - D5 - . .  E5 - G5 - E5 - C5 -  D5 - - - - - . .',
      melInst: 'flute',
      drums: { k: 'x.......x.......', r: '....x.......x...', sh: '..x...x...x...x.' },
      vol: { comp: 0.13, bass: 0.36, mel: 0.2, drum: 0.55 }
    },
    // 운전: 경쾌하게 달리는 길
    road: {
      bpm: 124, swing: 0, gain: 0.9,
      chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'E7'],
      comp: 'x...............', compInst: 'pad', compOct: 4,
      bass: 'A2 A2 A3 A2 A2 A2 A3 A2  F2 F2 F3 F2 F2 F2 F3 F2  C3 C3 C4 C3 C3 C3 C4 C3  G2 G2 G3 G2 G2 G2 G3 G2  A2 A2 A3 A2 A2 A2 A3 A2  F2 F2 F3 F2 F2 F2 F3 F2  G2 G2 G3 G2 G2 G2 G3 G2  E2 E2 E3 E2 G#2 G#2 B2 D3',
      bassInst: 'sawbass',
      mel: 'A4 . C5 . E5 - D5 C5  A4 - - . F4 . A4 .  G4 . C5 . E5 - G5 -  F5 - E5 - D5 - . .  E5 . A5 . G5 - E5 D5  C5 - A4 . C5 . F5 .  E5 - D5 - B4 - G4 -  G#4 - - - B4 - . .',
      melInst: 'pluck',
      drums: { k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
      vol: { comp: 0.11, bass: 0.3, mel: 0.2, drum: 0.6 }
    },
    // 영업: 노을 진 거리, 손님 맞는 흥겨운 리듬
    street: {
      bpm: 104, swing: 0.12, gain: 0.8,
      chords: ['Dmaj7', 'Bm7', 'Em7', 'A7', 'Dmaj7', 'F#m7', 'Gmaj7', 'A7'],
      comp: 'x.....x...x.....', compInst: 'ep', compOct: 4,
      bass: 'D3 - . A2 D3 . F#2 .  B2 - . F#2 B2 . D3 .  E2 - . B2 E3 . G2 .  A2 - . E2 A2 . C#3 .  D3 - . A2 D3 . F#2 .  F#2 - . C#3 F#2 . A2 .  G2 - . D3 G2 . B2 .  A2 - . E2 G2 . A2 .',
      bassInst: 'bass',
      mel: 'F#5 - E5 D5 - . A4 .  B4 - D5 - F#5 - E5 .  G5 - F#5 E5 - . B4 .  C#5 - E5 - A5 - G5 .  F#5 - A5 - D6 - C#6 B5  A5 - F#5 - C#5 - . .  D5 E5 F#5 - G5 - B5 -  A5 - - - . . . .',
      melInst: 'pluck',
      drums: { k: 'x.....x...x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
      vol: { comp: 0.17, bass: 0.38, mel: 0.17, drum: 0.65 }
    },
    // 밤: 보랏빛 밤하늘, 잔잔한 로파이
    night: {
      bpm: 72, swing: 0.22, crackle: true, gain: 1,
      chords: ['Ebmaj7', 'Gm7', 'Abmaj7', 'Bb7', 'Cm7', 'Gm7', 'Fm7', 'Bb7'],
      comp: 'x.........x.....', compInst: 'ep', compOct: 4, pad: true,
      bass: 'Eb2 - - - Bb2 - . .  G2 - - - D3 - . .  Ab2 - - - Eb3 - . .  Bb2 - - - F2 - . .  C3 - - - G2 - . .  G2 - - - D3 - . .  F2 - - - C3 - . .  Bb2 - - - D3 - Bb2 .',
      bassInst: 'bass',
      mel: '. . G5 - Bb5 - - .  D5 - - - . . . .  . . Eb5 - G5 - C6 -  Bb5 - - - . . . .  . . Eb5 - G5 - Bb5 -  D6 - - - Bb5 - . .  Ab5 - - - G5 - F5 -  D5 - - - - - . .',
      melInst: 'bell',
      drums: { k: 'x.........x.....', s: '....x.......x...', h: '..x...x...x...x.' },
      vol: { comp: 0.2, bass: 0.4, mel: 0.2, drum: 0.6 }
    }
  };
  Object.values(TRACKS).forEach((T) => { T._bass = seq(T.bass); T._mel = seq(T.mel); });

  const SCENE_TRACK = { intro: 'title', menu: 'title', dayCard: 'morning', mart: 'morning', prep: 'kitchen', drive: 'road', shop: 'street', night: 'night' };
  const LABELS = ['🔊 소리 켜짐', '🔉 효과음만', '🔇 소리 꺼짐'];
  const SAVE_KEY = 'bungeo_sound_v1';
  const BGM_LEVEL = 0.27, SFX_LEVEL = 0.7;

  const SM = {
    ctx: null, master: null, bgmBus: null, sfxBus: null, echoIn: null, echoDelay: null, noiseBuf: null,
    mode: 0, bgmMuted: false,
    cur: null, curName: null, wantName: 'title', step: 0, nextTime: 0, timer: null, gen: 0,
    last: {},

    // ───────── 준비 ─────────
    load() {
      try { const v = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); this.mode = [0, 1, 2].includes(v.mode) ? v.mode : 0; } catch (e) { this.mode = 0; }
      this.bgmMuted = this.mode >= 1;
    },
    save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ mode: this.mode })); } catch (e) {} },

    init() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        try { this.ctx = new AC(); } catch (e) { return; }
        this.build();
      }
      if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume().catch(() => {});
      if (!this.timer) this.timer = setInterval(() => this.tick(), 25);
      if (!this.curName && this.wantName) this.startTrack(this.wantName);
    },

    build() {
      const c = this.ctx;
      this.master = c.createGain(); this.master.gain.value = 0.9;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
      this.master.connect(comp); comp.connect(c.destination);

      this.bgmBus = c.createGain(); this.bgmBus.gain.value = 0;
      const warm = c.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 5200;
      this.bgmBus.connect(warm); warm.connect(this.master);

      // 은은한 울림 (멜로디·화음에만)
      this.echoIn = c.createGain();
      this.echoDelay = c.createDelay(1.5); this.echoDelay.delayTime.value = 0.3;
      const fb = c.createGain(); fb.gain.value = 0.25;
      const ef = c.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 2000;
      const wet = c.createGain(); wet.gain.value = 0.5;
      this.echoIn.connect(this.echoDelay); this.echoDelay.connect(ef); ef.connect(fb); fb.connect(this.echoDelay); ef.connect(wet); wet.connect(this.bgmBus);

      this.sfxBus = c.createGain(); this.sfxBus.gain.value = this.mode >= 2 ? 0 : SFX_LEVEL;
      this.sfxBus.connect(this.master);

      const n = c.sampleRate * 2, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    },

    // ───────── 소리 재료 ─────────
    // 음 하나: {type, f, f2(미끄러질 음), slide, t, dur, vol, a, sus, decay, r, lp, q, vib, det, bus, echo}
    voice(o) {
      const c = this.ctx, t = o.t, a = o.a ?? 0.004, r = o.r ?? 0.08;
      const end = t + Math.max(o.dur, a + 0.005);
      const osc = c.createOscillator();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(o.f, t);
      if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + (o.slide ?? o.dur));
      if (o.det) osc.detune.value = o.det;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(o.vol, t + a);
      if (o.sus !== undefined && o.sus < 1) g.gain.setTargetAtTime(Math.max(0.0001, o.vol * o.sus), t + a, o.decay ?? 0.1);
      g.gain.setTargetAtTime(0.0001, end, r / 3);
      let node = osc;
      if (o.lp) {
        const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = o.q ?? 0.7;
        fl.frequency.setValueAtTime(o.lpFrom || o.lp, t);
        if (o.lpFrom) fl.frequency.exponentialRampToValueAtTime(o.lp, t + 0.15);
        osc.connect(fl); node = fl;
      }
      node.connect(g);
      g.connect(o.bus || this.sfxBus);
      if (o.echo) { const e = c.createGain(); e.gain.value = o.echo; g.connect(e); e.connect(this.echoIn); }
      let lfo = null;
      if (o.vib) {
        lfo = c.createOscillator(); lfo.frequency.value = 5.2;
        const lg = c.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(o.f * 0.007, t + 0.25);
        lfo.connect(lg); lg.connect(osc.frequency); lfo.start(t); lfo.stop(end + r + 0.05);
      }
      osc.start(t); osc.stop(end + r + 0.05);
    },

    // 바람·지글·쉭 같은 잡음: {t, dur, vol, type, f, f2, q, a, bus}
    noise(o) {
      const c = this.ctx, src = c.createBufferSource();
      src.buffer = this.noiseBuf; src.loop = true;
      const fl = c.createBiquadFilter(); fl.type = o.type || 'bandpass'; fl.Q.value = o.q ?? 1;
      fl.frequency.setValueAtTime(o.f || 3000, o.t);
      if (o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2, o.t + o.dur);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, o.t);
      g.gain.linearRampToValueAtTime(o.vol, o.t + (o.a ?? 0.003));
      g.gain.exponentialRampToValueAtTime(0.0001, o.t + o.dur);
      src.connect(fl); fl.connect(g); g.connect(o.bus || this.sfxBus);
      src.start(o.t, Math.random() * 1.5); src.stop(o.t + o.dur + 0.03);
    },

    // 전자피아노 (FM)
    ep(t, m, dur, vol) {
      const c = this.ctx, f = mtof(m), end = t + dur;
      const car = c.createOscillator(); car.type = 'sine'; car.frequency.value = f;
      const mod = c.createOscillator(); mod.type = 'sine'; mod.frequency.value = f;
      const mg = c.createGain(); mg.gain.setValueAtTime(f * 1.4, t); mg.gain.setTargetAtTime(f * 0.2, t, 0.2);
      mod.connect(mg); mg.connect(car.frequency);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006);
      g.gain.setTargetAtTime(vol * 0.35, t + 0.006, 0.35);
      g.gain.setTargetAtTime(0.0001, end, 0.12);
      car.connect(g); g.connect(this.bgmBus);
      const e = c.createGain(); e.gain.value = 0.35; g.connect(e); e.connect(this.echoIn);
      car.start(t); mod.start(t); car.stop(end + 0.6); mod.stop(end + 0.6);
    },

    inst(name, t, m, dur, vol) {
      const f = mtof(m), B = this.bgmBus;
      switch (name) {
        case 'ep': this.ep(t, m, dur, vol); break;
        case 'pad':
          [-9, 9].forEach((det) => this.voice({ type: 'sawtooth', f, det, t, dur, vol: vol * 0.5, a: 0.3, r: 0.6, lp: 1100, bus: B, echo: 0.2 }));
          break;
        case 'bell':
          this.voice({ type: 'sine', f, t, dur: Math.max(dur, 0.3), vol, a: 0.002, sus: 0.0001, decay: 0.16, r: 0.2, bus: B, echo: 0.4 });
          this.voice({ type: 'sine', f: f * 4, t, dur: 0.05, vol: vol * 0.22, a: 0.001, sus: 0.0001, decay: 0.02, r: 0.03, bus: B });
          break;
        case 'pluck':
          this.voice({ type: 'square', f, t, dur, vol, a: 0.003, sus: 0.3, decay: 0.08, r: 0.08, lp: 1800, lpFrom: 4200, bus: B, echo: 0.3 });
          break;
        case 'lead':
          this.voice({ type: 'triangle', f, t, dur, vol, a: 0.02, sus: 0.8, decay: 0.25, r: 0.15, vib: 1, bus: B, echo: 0.45 });
          this.voice({ type: 'square', f, t, dur, vol: vol * 0.18, a: 0.02, sus: 0.7, decay: 0.25, r: 0.15, lp: 1500, bus: B });
          break;
        case 'flute':
          this.voice({ type: 'sine', f, t, dur, vol, a: 0.05, sus: 0.85, decay: 0.3, r: 0.15, vib: 1, bus: B, echo: 0.4 });
          this.voice({ type: 'triangle', f: f * 2, t, dur, vol: vol * 0.08, a: 0.05, r: 0.1, bus: B });
          this.noise({ t, dur: 0.09, vol: vol * 0.12, type: 'bandpass', f: f * 2, q: 2, bus: B });
          break;
        case 'bass':
          this.voice({ type: 'triangle', f, t, dur, vol, a: 0.006, sus: 0.6, decay: 0.2, r: 0.08, lp: 900, bus: B });
          this.voice({ type: 'sine', f: f / 2, t, dur, vol: vol * 0.45, a: 0.006, sus: 0.6, decay: 0.2, r: 0.08, bus: B });
          break;
        case 'sawbass':
          this.voice({ type: 'sawtooth', f, t, dur, vol, a: 0.004, sus: 0.45, decay: 0.08, r: 0.05, lp: 520, lpFrom: 1400, q: 3, bus: B });
          break;
      }
    },

    drum(kind, t, v) {
      const B = this.bgmBus;
      if (kind === 'k') this.voice({ type: 'sine', f: 140, f2: 42, slide: 0.11, t, dur: 0.14, vol: 0.85 * v, a: 0.002, r: 0.08, bus: B });
      else if (kind === 's') {
        this.noise({ t, dur: 0.15, vol: 0.28 * v, type: 'highpass', f: 1800, bus: B });
        this.voice({ type: 'triangle', f: 230, f2: 160, slide: 0.06, t, dur: 0.06, vol: 0.22 * v, r: 0.04, bus: B });
      } else if (kind === 'h') this.noise({ t, dur: 0.035, vol: 0.09 * v, type: 'highpass', f: 7500, bus: B });
      else if (kind === 'sh') this.noise({ t, dur: 0.07, vol: 0.07 * v, type: 'bandpass', f: 6500, q: 2, a: 0.025, bus: B });
      else if (kind === 'r') {
        this.voice({ type: 'triangle', f: 1700, t, dur: 0.02, vol: 0.12 * v, r: 0.02, bus: B });
        this.noise({ t, dur: 0.025, vol: 0.1 * v, type: 'bandpass', f: 3200, q: 3, bus: B });
      }
    },

    // ───────── 배경음악 진행 ─────────
    playStep(T, step, t) {
      const bars = T.chords.length, L = bars * 16;
      const s = step % L, bar = (s / 16) | 0, i = s % 16, loop = (step / L) | 0;
      const e8 = 60 / T.bpm / 2, s16 = e8 / 2;
      const tt = t + (i % 4 === 2 ? T.swing * e8 : 0);
      const D = T.drums || {}, dv = T.vol.drum;
      ['k', 's', 'h', 'sh', 'r'].forEach((k) => { if (D[k] && D[k][i] === 'x') this.drum(k, tt, dv); });

      const sym = T.chords[bar];
      if (T.arp) {
        if (i % 2 === 0) {
          const tones = chordTones(sym, T.compOct);
          const order = [0, 1, 2, 3, 2, 1, 2, 1];
          const k = order[(i / 2) % 8] % tones.length;
          this.inst(T.compInst, tt, tones[k] + (i >= 8 && k === 0 ? 12 : 0), e8 * 1.6, T.vol.comp);
        }
      } else if (T.comp[i] === 'x') {
        let n = i + 1;
        while (n < 16 && T.comp[n] !== 'x') n++;
        const dur = (n - i) * s16 * 0.92;
        chordTones(sym, T.compOct).forEach((m) => this.inst(T.compInst, tt, m, dur, T.vol.comp));
      }
      if (T.pad && i === 0) chordTones(sym, 3).slice(0, 3).forEach((m) => this.inst('pad', t, m + 12, s16 * 16, 0.05));

      if (i % 2 === 0) {
        const idx = bar * 8 + i / 2;
        const bn = T._bass[idx];
        if (bn) this.inst(T.bassInst, tt, bn.m, bn.len * e8 * 0.9, T.vol.bass);
        if (loop % 3 !== 2) {                       // 세 바퀴에 한 번은 멜로디를 쉬어 숨 고르기
          const mn = T._mel[idx];
          if (mn) this.inst(T.melInst, tt, mn.m, mn.len * e8 * 0.95, T.vol.mel);
        }
      }
      if (T.crackle && Math.random() < 0.3) {
        this.noise({ t: t + Math.random() * s16, dur: 0.006, vol: 0.02 + Math.random() * 0.04, type: 'highpass', f: 2200, bus: this.bgmBus });
      }
    },

    tick() {
      const c = this.ctx;
      if (!c || !this.cur) return;
      if (this.mode !== 0 || c.state !== 'running') { this.nextTime = c.currentTime + 0.05; return; }
      if (this.nextTime < c.currentTime - 0.05) this.nextTime = c.currentTime + 0.05;   // 탭이 잠깐 멈췄다 돌아오면 몰아서 치지 않기
      const s16 = 60 / this.cur.bpm / 4;
      while (this.nextTime < c.currentTime + 0.12) {
        this.playStep(this.cur, this.step, this.nextTime);
        this.nextTime += s16;
        this.step++;
      }
    },

    fadeBgm(sec = 0.8) {
      if (!this.ctx) return;
      const g = this.bgmBus.gain, now = this.ctx.currentTime;
      const target = this.mode === 0 && this.cur ? BGM_LEVEL * (this.cur.gain || 1) : 0;
      g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(target, now + sec);
    },

    startTrack(name) {
      const T = TRACKS[name];
      if (!T) return;
      this.cur = T; this.curName = name; this.step = 0;
      this.nextTime = this.ctx.currentTime + 0.08;
      this.echoDelay.delayTime.setValueAtTime(60 / T.bpm * 0.75, this.ctx.currentTime);
      this.fadeBgm(0.9);
    },

    playTrack(name) {
      this.wantName = name;
      if (!this.ctx || this.curName === name) return;
      const gen = ++this.gen;
      if (!this.curName) { this.startTrack(name); return; }
      const g = this.bgmBus.gain, now = this.ctx.currentTime;
      g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + 0.45);
      setTimeout(() => { if (gen === this.gen) this.startTrack(name); }, 480);
    },

    setScene(scene) { this.playTrack(SCENE_TRACK[scene] || 'title'); },

    // ───────── 효과음 ─────────
    playSFX(kind) {
      this.init();
      if (!this.ctx || this.mode >= 2) return;
      const t = this.ctx.currentTime + 0.005;
      if (this.last[kind] && t - this.last[kind] < 0.035) return;   // 같은 소리가 겹겹이 쌓이지 않게
      this.last[kind] = t;
      const fx = FX[kind] || FX.click;
      try { fx.call(this, t); } catch (e) {}
    },

    // 예전 코드 호환용
    playTone(freq, duration, type = 'square', vol = 0.07) {
      this.init();
      if (!this.ctx || this.mode >= 2) return;
      this.voice({ type, f: freq, t: this.ctx.currentTime, dur: duration, vol, r: 0.04 });
    },
    startBGM() { this.init(); },

    toggleMute() {
      this.init();
      this.mode = (this.mode + 1) % 3;
      this.bgmMuted = this.mode >= 1;
      if (this.sfxBus) {
        const now = this.ctx.currentTime;
        this.sfxBus.gain.cancelScheduledValues(now);
        this.sfxBus.gain.setValueAtTime(this.mode >= 2 ? 0 : SFX_LEVEL, now);
      }
      this.fadeBgm(0.4);
      this.save();
      this.updateButton();
      if (this.mode < 2) this.playSFX('click');
    },
    toggleBGM() { this.toggleMute(); },

    updateButton() {
      const btn = document.getElementById('btnSoundToggle');
      if (btn) btn.textContent = LABELS[this.mode];
    }
  };

  const FX = {
    click(t) {
      this.voice({ type: 'triangle', f: 900, f2: 620, slide: 0.04, t, dur: 0.045, vol: 0.3, r: 0.03 });
      this.noise({ t, dur: 0.015, vol: 0.05, type: 'highpass', f: 5000 });
    },
    beep(t) {   // 바코드 삑
      this.voice({ type: 'square', f: 1760, t, dur: 0.08, vol: 0.06, lp: 3500, r: 0.02 });
      this.voice({ type: 'sine', f: 1760, t, dur: 0.08, vol: 0.18, r: 0.02 });
    },
    coin(t) {   // 돈 받는 소리: 철컥 + 맑은 종
      this.noise({ t, dur: 0.035, vol: 0.16, type: 'bandpass', f: 2600, q: 2 });
      [[1318.5, 0.03, 0.2], [1975.5, 0.03, 0.12], [2637, 0.1, 0.15]].forEach(([f, d, v]) =>
        this.voice({ type: 'sine', f, t: t + d, dur: 0.5, vol: v, sus: 0.0001, decay: 0.12, r: 0.1 }));
    },
    pop(t) {    // 다 익은 걸 트레이에 쏙
      this.voice({ type: 'sine', f: 380, f2: 1000, slide: 0.07, t, dur: 0.09, vol: 0.3, r: 0.04 });
      this.voice({ type: 'triangle', f: 1400, t: t + 0.06, dur: 0.08, vol: 0.08, sus: 0.01, decay: 0.03 });
    },
    sizzle(t) { // 지글지글
      this.noise({ t, dur: 0.5, vol: 0.22, type: 'bandpass', f: 5200, q: 0.6, a: 0.03 });
      for (let k = 0; k < 7; k++) this.noise({ t: t + Math.random() * 0.45, dur: 0.01, vol: 0.12 + Math.random() * 0.12, type: 'highpass', f: 4000 });
    },
    pour(t) {   // 반죽 붓기
      this.noise({ t, dur: 0.28, vol: 0.2, type: 'lowpass', f: 500, f2: 1400, q: 2, a: 0.04 });
      this.voice({ type: 'sine', f: 180, f2: 120, slide: 0.2, t, dur: 0.2, vol: 0.14 });
      FX.sizzle.call(this, t + 0.18);
    },
    flip(t) {   // 휙 뒤집기 + 톡
      this.noise({ t, dur: 0.13, vol: 0.2, type: 'bandpass', f: 700, f2: 3200, q: 1.5, a: 0.03 });
      this.voice({ type: 'triangle', f: 520, f2: 260, slide: 0.06, t: t + 0.12, dur: 0.07, vol: 0.32, r: 0.04 });
      this.noise({ t: t + 0.12, dur: 0.02, vol: 0.1, type: 'highpass', f: 3000 });
      FX.sizzle.call(this, t + 0.16);
    },
    drop(t) {   // 속재료 톡
      this.voice({ type: 'sine', f: 320, f2: 130, slide: 0.09, t, dur: 0.1, vol: 0.36, r: 0.04 });
      this.noise({ t, dur: 0.03, vol: 0.06, type: 'lowpass', f: 1200 });
    },
    plop(t) {   // 어묵 국물에 퐁당
      [[0, 240, 520, 0.28], [0.09, 420, 760, 0.12], [0.17, 520, 900, 0.09]].forEach(([d, f, f2, v]) =>
        this.voice({ type: 'sine', f, f2, slide: 0.08, t: t + d, dur: 0.08, vol: v, r: 0.03 }));
    },
    ice(t) {    // 얼음 사각
      for (let k = 0; k < 3; k++) this.noise({ t: t + k * 0.05, dur: 0.045, vol: 0.28, type: 'highpass', f: 3000 + k * 700 });
      this.voice({ type: 'sine', f: 2093, t: t + 0.14, dur: 0.3, vol: 0.16, sus: 0.0001, decay: 0.08 });
    },
    whisk(t) {  // 거품기 휘휘
      this.noise({ t, dur: 0.12, vol: 0.3, type: 'bandpass', f: 1500, f2: 3800, q: 0.8, a: 0.03 });
      this.voice({ type: 'triangle', f: 2600 + Math.random() * 600, t: t + 0.03, dur: 0.025, vol: 0.06, r: 0.02 });
    },
    flour(t) { this.noise({ t, dur: 0.16, vol: 0.26, type: 'bandpass', f: 1400, q: 0.5, a: 0.04 }); },
    water(t) {
      const f = 500 + Math.random() * 500;
      this.voice({ type: 'sine', f, f2: f * 1.6, slide: 0.05, t, dur: 0.05, vol: 0.2, r: 0.03 });
      this.noise({ t, dur: 0.12, vol: 0.08, type: 'bandpass', f: 1800, q: 0.6 });
    },
    ready(t) {  // 반짝! 준비 완료
      [1046.5, 1318.5, 1568, 2093].forEach((f, k) =>
        this.voice({ type: 'triangle', f, t: t + k * 0.06, dur: 0.35, vol: 0.15, sus: 0.0001, decay: 0.1, r: 0.1 }));
      this.voice({ type: 'sine', f: 4186, t: t + 0.24, dur: 0.3, vol: 0.04, sus: 0.0001, decay: 0.08 });
    },
    perfect(t) { FX.ready.call(this, t); FX.pop.call(this, t + 0.26); },
    fanfare(t) {
      [523.25, 659.25, 783.99].forEach((f, k) => {
        this.voice({ type: 'square', f, t: t + k * 0.11, dur: 0.1, vol: 0.06, lp: 2600, r: 0.04 });
        this.voice({ type: 'triangle', f, t: t + k * 0.11, dur: 0.1, vol: 0.17, r: 0.04 });
      });
      [1046.5, 1318.5, 1568].forEach((f) => {
        this.voice({ type: 'square', f, t: t + 0.34, dur: 0.42, vol: 0.045, lp: 3000, vib: 1, sus: 0.6, decay: 0.2, r: 0.2 });
        this.voice({ type: 'triangle', f, t: t + 0.34, dur: 0.42, vol: 0.13, sus: 0.6, decay: 0.2, r: 0.2 });
      });
      for (let k = 0; k < 4; k++) this.noise({ t: t + 0.22 + k * 0.03, dur: 0.05, vol: 0.05, type: 'highpass', f: 2500 });
    },
    error(t) {  // 부드러운 "삐빅"
      this.voice({ type: 'square', f: 330, t, dur: 0.08, vol: 0.08, lp: 1400, r: 0.03 });
      this.voice({ type: 'square', f: 247, t: t + 0.1, dur: 0.12, vol: 0.08, lp: 1200, r: 0.04 });
    },
    fail(t) {   // 실패: 힘 빠지는 내림음
      [392, 370, 349, 262].forEach((f, k) =>
        this.voice({ type: 'triangle', f, t: t + k * 0.13, dur: k === 3 ? 0.3 : 0.11, vol: 0.2, vib: k === 3 ? 1 : 0, r: 0.06 }));
    },
    burnt(t) {  // 탔다: 퍽 연기
      this.noise({ t, dur: 0.4, vol: 0.32, type: 'lowpass', f: 1200, f2: 300, a: 0.02 });
      this.voice({ type: 'square', f: 150, f2: 90, slide: 0.3, t, dur: 0.3, vol: 0.1, lp: 700, r: 0.05 });
    },
    fire(t) {   // 장작 넣기 / 얼음 채우기: 화르르
      this.noise({ t, dur: 0.45, vol: 0.4, type: 'bandpass', f: 300, f2: 1600, q: 0.6, a: 0.1 });
      for (let k = 0; k < 5; k++) this.noise({ t: t + 0.1 + Math.random() * 0.4, dur: 0.012, vol: 0.16, type: 'highpass', f: 3000 });
    },
    hello(t) {  // 손님 왔어요: 딩동
      this.voice({ type: 'sine', f: 1318.5, t, dur: 0.3, vol: 0.13, sus: 0.0001, decay: 0.12, r: 0.1 });
      this.voice({ type: 'sine', f: 1046.5, t: t + 0.16, dur: 0.45, vol: 0.13, sus: 0.0001, decay: 0.16, r: 0.12 });
    }
  };
  FX.cash = FX.coin;

  SM.load();
  return SM;
})();

// 화면이 바뀔 때 그 화면의 배경음악으로
if (typeof SceneManager !== 'undefined') {
  const _changeScene = SceneManager.changeScene;
  SceneManager.changeScene = function (name) {
    const r = _changeScene.apply(this, arguments);
    SoundManager.setScene(name);
    return r;
  };
}
// 브라우저는 화면을 한 번 눌러야 소리를 낼 수 있어서, 첫 터치 때 소리를 켬
window.addEventListener('pointerdown', () => SoundManager.init(), { passive: true });
window.addEventListener('keydown', () => SoundManager.init());
// 다른 앱으로 나가면 잠깐 멈춤
document.addEventListener('visibilitychange', () => {
  const c = SoundManager.ctx;
  if (!c) return;
  (document.hidden ? c.suspend() : c.resume()).catch(() => {});
});
document.addEventListener('DOMContentLoaded', () => SoundManager.updateButton());
if (document.readyState !== 'loading') SoundManager.updateButton();
