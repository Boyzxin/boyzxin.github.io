// boyzxin Studio Web Audio Motoru v2 — 5 Farklı Müzik İstasyonu + Stereo Reverb + SFX
(function () {
  const LS_MUSIC = "boyzxin_music_on";
  const LS_SFX = "boyzxin_sfx_on";
  const LS_VOL = "boyzxin_volume";
  const LS_TRACK = "boyzxin_music_track";

  const TRACKS = [
    { id: "lofi", name: "🌧️ Yağmurlu Lo-Fi (Piyano)", bpm: 76 },
    { id: "outrun", name: "🌆 Gece Sürüşü (80s Synth)", bpm: 104 },
    { id: "ambient", name: "🌌 Uzay Boşluğu (Sakin Ambient)", bpm: 60 },
    { id: "cyber", name: "⚡ Siber Arena (Elektro)", bpm: 118 },
    { id: "retro", name: "👾 Retro Atari (Chiptune)", bpm: 128 }
  ];

  // MIDI notasından frekansa dönüşüm (A4 = 69 = 440Hz)
  function mtof(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  let ctx = null;
  let compressor = null;
  let masterGain = null;
  let musicBus = null;
  let dryBus = null;
  let reverbNode = null;
  let reverbGain = null;
  let delayNode = null;
  let sessionDry = null;
  let sessionWet = null;
  let sfxBus = null;
  let noiseBuffer = null;
  let rainSource = null;
  let rainGain = null;

  let musicEnabled = localStorage.getItem(LS_MUSIC) !== "0";
  let sfxEnabled = localStorage.getItem(LS_SFX) !== "0";
  let currentTrackId = (() => {
    const saved = localStorage.getItem(LS_TRACK);
    return TRACKS.some((t) => t.id === saved) ? saved : "lofi";
  })();
  let volume = (() => {
    const raw = parseFloat(localStorage.getItem(LS_VOL));
    return Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0.45;
  })();

  let isPlayingLoop = false;
  let schedulerTimer = null;
  let nextStepTime = 0;
  let currentStep = 0;
  let lastScoreSfxAt = 0;

  const listeners = new Set();
  function notify() {
    const st = getState();
    listeners.forEach((fn) => fn(st));
  }

  function getTrackDef() {
    return TRACKS.find((t) => t.id === currentTrackId) || TRACKS[0];
  }

  function rotateSessionBuses() {
    if (!ctx || !dryBus || !reverbNode) return;
    if (sessionDry) {
      const oldD = sessionDry;
      const oldW = sessionWet;
      oldD.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
      oldW.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
      setTimeout(() => {
        try { oldD.disconnect(); oldW.disconnect(); } catch {}
      }, 280);
    }
    sessionDry = ctx.createGain();
    sessionWet = ctx.createGain();
    sessionDry.gain.value = 1;
    sessionWet.gain.value = 1;
    sessionDry.connect(dryBus);
    sessionWet.connect(reverbNode);
  }

  function createReverbImpulse(c, seconds, decay) {
    const rate = c.sampleRate;
    const length = Math.floor(rate * seconds);
    const impulse = c.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const channel = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        channel[i] = (Math.random() * 2 - 1) * env * 0.5;
      }
    }
    return impulse;
  }

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();

      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 24;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.01;
      compressor.release.value = 0.22;

      masterGain = ctx.createGain();
      masterGain.gain.value = volume;

      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      musicBus = ctx.createGain();
      musicBus.gain.value = musicEnabled ? 0.8 : 0.0001;
      musicBus.connect(compressor);

      dryBus = ctx.createGain();
      dryBus.gain.value = 0.85;
      dryBus.connect(musicBus);

      // Stüdyo Stereo Reverb (Yumuşak ve derin atmosfer)
      reverbNode = ctx.createConvolver();
      reverbNode.buffer = createReverbImpulse(ctx, 2.3, 2.8);
      const revFilter = ctx.createBiquadFilter();
      revFilter.type = "lowpass";
      revFilter.frequency.value = 2400;
      reverbGain = ctx.createGain();
      reverbGain.gain.value = 0.42;

      reverbNode.connect(revFilter);
      revFilter.connect(reverbGain);
      reverbGain.connect(musicBus);

      rotateSessionBuses();

      // Yumuşak Stereo Delay
      delayNode = ctx.createDelay(1.2);
      delayNode.delayTime.value = 0.34;
      const delayFb = ctx.createGain();
      delayFb.gain.value = 0.26;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = "lowpass";
      delayFilter.frequency.value = 1500;
      const delayOut = ctx.createGain();
      delayOut.gain.value = 0.24;

      delayNode.connect(delayFilter);
      delayFilter.connect(delayFb);
      delayFb.connect(delayNode);
      delayFilter.connect(delayOut);
      delayOut.connect(musicBus);

      sfxBus = ctx.createGain();
      sfxBus.gain.value = sfxEnabled ? 0.78 : 0.0001;
      sfxBus.connect(compressor);

      // 2 saniyelik yumuşak pembe/beyaz gürültü tamponu (davul + lo-fi yağmur dokusu için)
      const len = ctx.sampleRate * 2;
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.08) * 0.45;
      }
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    updateRainLayer();
    return ctx;
  }

  // Lo-Fi İstasyonu İçin Çok Hafif Huzurlu Yağmur / Plak Dokusu
  function updateRainLayer() {
    if (!ctx || !noiseBuffer) return;
    const shouldPlayRain = isPlayingLoop && musicEnabled && currentTrackId === "lofi";

    if (shouldPlayRain && !rainSource) {
      rainSource = ctx.createBufferSource();
      rainSource.buffer = noiseBuffer;
      rainSource.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1100;
      bp.Q.value = 0.6;

      rainGain = ctx.createGain();
      rainGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      rainGain.gain.setTargetAtTime(0.026, ctx.currentTime, 0.4);

      rainSource.connect(bp);
      bp.connect(rainGain);
      rainGain.connect(dryBus);
      rainSource.start();
    } else if (!shouldPlayRain && rainSource) {
      try {
        rainGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15);
        const old = rainSource;
        setTimeout(() => { try { old.stop(); } catch {} }, 250);
      } catch {}
      rainSource = null;
      rainGain = null;
    }
  }

  // ENSTRÜMAN 1: Sıcak FM Rhodes Elektrik Piyano
  function playRhodes(midi, time, dur, gainVal = 0.1, panVal = 0) {
    const freq = mtof(midi);
    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const env = ctx.createGain();
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;

    carrier.type = "sine";
    carrier.frequency.setValueAtTime(freq, time);

    mod.type = "sine";
    mod.frequency.setValueAtTime(freq * 2, time);
    modGain.gain.setValueAtTime(freq * 1.15, time);
    modGain.gain.exponentialRampToValueAtTime(Math.max(1, freq * 0.08), time + 0.18);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainVal, time + 0.014);
    env.gain.exponentialRampToValueAtTime(gainVal * 0.45, time + 0.25);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(env);

    if (pan) {
      pan.pan.setValueAtTime(panVal, time);
      env.connect(pan);
      pan.connect(sessionDry);
      pan.connect(sessionWet);
    } else {
      env.connect(sessionDry);
      env.connect(sessionWet);
    }

    mod.start(time);
    carrier.start(time);
    mod.stop(time + dur + 0.04);
    carrier.stop(time + dur + 0.04);
  }

  // ENSTRÜMAN 2: Geniş Stereo Analog Pad
  function playWarmPad(midis, time, dur, gainVal = 0.055, cutoff = 950) {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff * 0.7, time);
    filter.frequency.linearRampToValueAtTime(cutoff, time + dur * 0.45);
    filter.frequency.linearRampToValueAtTime(cutoff * 0.65, time + dur);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainVal, time + Math.min(0.8, dur * 0.28));
    env.gain.setValueAtTime(gainVal * 0.9, time + dur * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.15);

    filter.connect(env);
    env.connect(sessionDry);
    env.connect(sessionWet);

    midis.forEach((m, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(mtof(m), time);
      osc.detune.setValueAtTime((idx - (midis.length - 1) / 2) * 7, time);

      if (ctx.createStereoPanner) {
        const pan = ctx.createStereoPanner();
        pan.pan.value = ((idx % 2 === 0 ? -1 : 1) * 0.38);
        osc.connect(pan);
        pan.connect(filter);
      } else {
        osc.connect(filter);
      }

      osc.start(time);
      osc.stop(time + dur + 0.2);
    });
  }

  // ENSTRÜMAN 3: Derin Kadife Bas
  function playBass(midi, time, dur, style = "warm") {
    const freq = mtof(midi);
    const osc = ctx.createOscillator();
    osc.type = style === "punchy" ? "sawtooth" : "triangle";
    osc.frequency.setValueAtTime(freq, time);

    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.setValueAtTime(freq, time);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    if (style === "punchy") {
      filter.frequency.setValueAtTime(620, time);
      filter.frequency.exponentialRampToValueAtTime(150, time + Math.min(0.22, dur));
    } else {
      filter.frequency.setValueAtTime(260, time);
    }

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(style === "punchy" ? 0.15 : 0.17, time + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(env);
    env.connect(sessionDry);

    osc.start(time);
    sub.start(time);
    osc.stop(time + dur + 0.03);
    sub.stop(time + dur + 0.03);
  }

  // ENSTRÜMAN 4: Melodik Synth Lead / Pluck / Bell
  function playMelody(midi, time, dur, mode = "pluck") {
    const freq = mtof(midi);
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    if (mode === "lead") {
      osc.type = "sawtooth";
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1850, time);
      filter.frequency.exponentialRampToValueAtTime(750, time + dur);

      // Hafif vibrato
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 5.2;
      lfoGain.gain.value = 8;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.detune);
      lfo.start(time);
      lfo.stop(time + dur + 0.05);

      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(0.075, time + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    } else if (mode === "chip") {
      osc.type = "square";
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2400, time);
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(0.055, time + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    } else {
      // Kristal / Pluck
      osc.type = "triangle";
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2200, time);
      filter.frequency.exponentialRampToValueAtTime(500, time + dur);
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(0.085, time + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    }

    osc.frequency.setValueAtTime(freq, time);
    osc.connect(filter);
    filter.connect(env);
    env.connect(sessionDry);
    env.connect(delayNode);
    env.connect(sessionWet);

    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  // ENSTRÜMAN 5: Yumuşak Stüdyo Davulları
  function playDrum(kind, time) {
    if (kind === "kick") {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(125, time);
      osc.frequency.exponentialRampToValueAtTime(44, time + 0.11);
      env.gain.setValueAtTime(0.22, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.19);
      osc.connect(env);
      env.connect(dryBus);
      osc.start(time);
      osc.stop(time + 0.21);
    } else if (kind === "rim") {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(390, time);
      osc.frequency.exponentialRampToValueAtTime(190, time + 0.045);
      env.gain.setValueAtTime(0.09, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.06);
      osc.connect(env);
      env.connect(dryBus);
      env.connect(reverbNode);
      osc.start(time);
      osc.stop(time + 0.07);
    } else if (kind === "snare" && noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1450;
      filter.Q.value = 0.9;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.11, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
      src.connect(filter);
      filter.connect(env);
      env.connect(dryBus);
      env.connect(reverbNode);
      src.start(time);
      src.stop(time + 0.2);
    } else if (kind === "hat" && noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 6500;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.032, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
      src.connect(hp);
      hp.connect(env);
      env.connect(dryBus);
      src.start(time);
      src.stop(time + 0.055);
    }
  }

  // ==================== 5 FARKLI İSTASYON KOMPOZİSYONLARI (64 Adım = 4 Ölçü) ====================

  // 1. YAĞMURLU LO-FI PİYANO (Dm9 -> G13 -> Cmaj9 -> A7alt)
  const LOFI_CHORDS = [
    { bass: 38, keys: [53, 57, 60, 64] }, // Dm9
    { bass: 43, keys: [53, 57, 59, 64] }, // G13
    { bass: 36, keys: [52, 55, 59, 62] }, // Cmaj9
    { bass: 33, keys: [52, 55, 58, 61] }  // A7b13
  ];
  const LOFI_MELODY = {
    2: 72, 6: 69, 10: 67, 14: 64,
    18: 69, 22: 71, 26: 67,
    34: 71, 38: 67, 42: 64, 46: 62,
    50: 64, 54: 67, 58: 69
  };

  // 2. 80s GECE SÜRÜŞÜ SYNTHWAVE (Fm -> Db -> Ab -> Eb)
  const OUTRUN_CHORDS = [
    { bass: 29, pad: [53, 56, 60, 63] }, // Fm7
    { bass: 25, pad: [49, 53, 56, 60] }, // Dbmaj7
    { bass: 32, pad: [56, 60, 63, 68] }, // Ab
    { bass: 27, pad: [51, 55, 58, 63] }  // Eb
  ];
  const OUTRUN_LEAD = {
    0: 65, 3: 68, 6: 72, 10: 70, 14: 68,
    16: 65, 19: 68, 22: 75, 26: 72,
    32: 72, 35: 75, 38: 77, 42: 75, 46: 72,
    48: 70, 52: 68, 56: 67, 60: 63
  };

  // 3. UZAY BOŞLUĞU AMBIENT (Cmaj9 -> Am11 -> Fmaj9 -> G6, Davulsuz Tam Huzur)
  const AMBIENT_CHORDS = [
    { bass: 36, pad: [48, 55, 59, 62, 64], bell: [72, 76, 79] },
    { bass: 33, pad: [45, 52, 55, 59, 62], bell: [69, 74, 76] },
    { bass: 29, pad: [41, 48, 52, 55, 57], bell: [69, 72, 76] },
    { bass: 31, pad: [43, 50, 52, 55, 59], bell: [67, 71, 74] }
  ];

  // 4. SİBER ARENA ELEKTRO (Em -> C -> G -> D)
  const CYBER_CHORDS = [
    { bass: 28, arp: [52, 55, 59, 64, 67, 64, 59, 55] },
    { bass: 24, arp: [48, 52, 55, 60, 64, 60, 55, 52] },
    { bass: 31, arp: [50, 55, 59, 62, 67, 62, 59, 55] },
    { bass: 26, arp: [50, 54, 57, 62, 66, 62, 57, 54] }
  ];

  // 5. RETRO ATARİ CHIPTUNE (C -> Am -> F -> G)
  const RETRO_CHORDS = [
    { bass: 36, arp: [60, 64, 67] },
    { bass: 33, arp: [57, 60, 64] },
    { bass: 29, arp: [53, 57, 60] },
    { bass: 31, arp: [55, 59, 62] }
  ];
  const RETRO_MELODY = {
    0: 72, 2: 76, 4: 79, 6: 76, 8: 74, 12: 72,
    16: 69, 18: 72, 20: 76, 24: 74, 28: 72,
    32: 65, 34: 69, 36: 72, 40: 76, 44: 74,
    48: 74, 50: 76, 52: 79, 56: 74, 60: 71
  };

  function scheduleStep(step, time, stepDur) {
    const bar = Math.floor(step / 16) % 4;
    const s = step % 16;

    if (currentTrackId === "lofi") {
      // Hafif swing hissi
      const swing = s % 2 === 1 ? stepDur * 0.18 : 0;
      const t = time + swing;
      const ch = LOFI_CHORDS[bar];

      if (s === 0) {
        ch.keys.forEach((m, i) => playRhodes(m, t + i * 0.028, stepDur * 14, 0.08, (i - 1.5) * 0.25));
        playBass(ch.bass, t, stepDur * 7, "warm");
      }
      if (s === 10) playBass(ch.bass + 7, t, stepDur * 5, "warm");
      if (LOFI_MELODY[step] !== undefined) {
        playRhodes(LOFI_MELODY[step], t, stepDur * 4.5, 0.095, 0.2);
      }
      if (s === 0 || s === 10) playDrum("kick", t);
      if (s === 4 || s === 12) playDrum("rim", t);
      if (s % 2 === 0) playDrum("hat", t);

    } else if (currentTrackId === "outrun") {
      const ch = OUTRUN_CHORDS[bar];
      if (s === 0) playWarmPad(ch.pad, time, stepDur * 16, 0.06, 1150);
      if (s % 2 === 0) {
        const oct = s === 6 || s === 14 ? 12 : 0;
        playBass(ch.bass + oct, time, stepDur * 1.85, "punchy");
      }
      if (OUTRUN_LEAD[step] !== undefined) {
        playMelody(OUTRUN_LEAD[step], time, stepDur * 3.6, "lead");
      }
      if (s === 0 || s === 8) playDrum("kick", time);
      if (s === 4 || s === 12) playDrum("snare", time);
      if (s % 2 === 1) playDrum("hat", time);

    } else if (currentTrackId === "ambient") {
      const ch = AMBIENT_CHORDS[bar];
      if (s === 0) {
        playWarmPad(ch.pad, time, stepDur * 16, 0.07, 820);
        playBass(ch.bass, time, stepDur * 15, "warm");
      }
      if (s === 4 || s === 11) {
        const note = ch.bell[(bar + s) % ch.bell.length];
        playRhodes(note, time, stepDur * 8, 0.065, s === 4 ? -0.35 : 0.35);
      }

    } else if (currentTrackId === "cyber") {
      const ch = CYBER_CHORDS[bar];
      if (s % 4 === 0) playDrum("kick", time);
      if (s === 4 || s === 12) playDrum("snare", time);
      if (s % 2 === 1) playDrum("hat", time);
      if (s % 4 === 2) playBass(ch.bass + 12, time, stepDur * 1.9, "punchy");
      if (s === 0 || s === 8) playBass(ch.bass, time, stepDur * 1.9, "punchy");

      if (s % 2 === 0) {
        const note = ch.arp[(s / 2) % ch.arp.length];
        playMelody(note, time, stepDur * 1.7, "pluck");
      }

    } else if (currentTrackId === "retro") {
      const ch = RETRO_CHORDS[bar];
      if (s % 4 === 0) playBass(ch.bass + 12, time, stepDur * 2.5, "warm");
      if (s % 2 === 0) {
        const arpNote = ch.arp[(s / 2) % ch.arp.length];
        playMelody(arpNote, time, stepDur * 1.4, "chip");
      }
      if (RETRO_MELODY[step] !== undefined) {
        playMelody(RETRO_MELODY[step], time, stepDur * 2.2, "chip");
      }
      if (s === 0 || s === 8) playDrum("kick", time);
      if (s === 4 || s === 12) playDrum("rim", time);
    }
  }

  function schedulerTick() {
    if (!ctx || !isPlayingLoop) return;
    const stepDur = 60 / getTrackDef().bpm / 4;
    while (nextStepTime < ctx.currentTime + 0.22) {
      scheduleStep(currentStep, nextStepTime, stepDur);
      nextStepTime += stepDur;
      currentStep = (currentStep + 1) % 64;
    }
  }

  function startMusicLoop() {
    const c = ensureContext();
    if (!c) return;
    musicBus.gain.cancelScheduledValues(c.currentTime);
    musicBus.gain.setTargetAtTime(0.82, c.currentTime, 0.2);

    if (!isPlayingLoop) {
      isPlayingLoop = true;
      currentStep = 0;
      nextStepTime = c.currentTime + 0.05;
      schedulerTimer = setInterval(schedulerTick, 80);
    }
    updateRainLayer();
  }

  function stopMusicLoop() {
    if (ctx && musicBus) {
      musicBus.gain.cancelScheduledValues(ctx.currentTime);
      musicBus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
    }
    isPlayingLoop = false;
    clearInterval(schedulerTimer);
    schedulerTimer = null;
    updateRainLayer();
  }

  function setTrack(trackId) {
    if (!TRACKS.some((t) => t.id === trackId)) return getTrackDef();
    currentTrackId = trackId;
    try { localStorage.setItem(LS_TRACK, currentTrackId); } catch {}

    const c = ensureContext();
    if (!musicEnabled) {
      musicEnabled = true;
      try { localStorage.setItem(LS_MUSIC, "1"); } catch {}
    }

    if (c) {
      rotateSessionBuses();
      currentStep = 0;
      nextStepTime = c.currentTime + 0.05;
      if (!isPlayingLoop) {
        startMusicLoop();
      } else {
        musicBus.gain.setTargetAtTime(0.82, c.currentTime, 0.1);
        updateRainLayer();
      }
    }
    notify();
    return getTrackDef();
  }

  function nextTrack() {
    const idx = TRACKS.findIndex((t) => t.id === currentTrackId);
    const next = TRACKS[(idx + 1) % TRACKS.length];
    return setTrack(next.id);
  }

  // Oyun İçi Ses Efektleri (SFX)
  function playSfx(type) {
    if (!sfxEnabled || volume <= 0.001) return;
    const c = ensureContext();
    if (!c || c.state !== "running") return;

    const now = c.currentTime;

    if (type === "score") {
      if (performance.now() - lastScoreSfxAt < 95) return;
      lastScoreSfxAt = performance.now();
      const osc = c.createOscillator();
      const env = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
      env.gain.setValueAtTime(0.14, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(env);
      env.connect(sfxBus);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === "click" || type === "fav") {
      const osc = c.createOscillator();
      const env = c.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(type === "fav" ? 740 : 480, now);
      osc.frequency.exponentialRampToValueAtTime(type === "fav" ? 1108 : 640, now + 0.06);
      env.gain.setValueAtTime(0.11, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      osc.connect(env);
      env.connect(sfxBus);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === "start") {
      [440, 554.37, 659.25].forEach((freq, idx) => {
        const osc = c.createOscillator();
        const env = c.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.055);
        env.gain.setValueAtTime(0.12, now + idx * 0.055);
        env.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.14);
        osc.connect(env);
        env.connect(sfxBus);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.15);
      });
    } else if (type === "gameover") {
      [392, 349.23, 293.66, 220].forEach((freq, idx) => {
        const osc = c.createOscillator();
        const env = c.createGain();
        osc.type = "sawtooth";
        const filter = c.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 900;
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        env.gain.setValueAtTime(0.09, now + idx * 0.08);
        env.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.18);
        osc.connect(filter);
        filter.connect(env);
        env.connect(sfxBus);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.19);
      });
    } else if (type === "achievement" || type === "levelup") {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = c.createOscillator();
        const env = c.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);
        env.gain.setValueAtTime(0.15, now + idx * 0.07);
        env.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.25);
        osc.connect(env);
        env.connect(sfxBus);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.26);
      });
    }
  }

  function toggleMusic() {
    musicEnabled = !musicEnabled;
    try { localStorage.setItem(LS_MUSIC, musicEnabled ? "1" : "0"); } catch {}
    if (musicEnabled) {
      startMusicLoop();
    } else {
      stopMusicLoop();
    }
    notify();
    return musicEnabled;
  }

  function toggleSfx() {
    sfxEnabled = !sfxEnabled;
    try { localStorage.setItem(LS_SFX, sfxEnabled ? "1" : "0"); } catch {}
    if (ctx && sfxBus) {
      sfxBus.gain.setTargetAtTime(sfxEnabled ? 0.78 : 0.0001, ctx.currentTime, 0.05);
    }
    if (sfxEnabled) {
      ensureContext();
      playSfx("click");
    }
    notify();
    return sfxEnabled;
  }

  function setVolume(val) {
    volume = Math.min(1, Math.max(0, Number(val) || 0));
    try { localStorage.setItem(LS_VOL, String(volume)); } catch {}
    if (ctx && masterGain) {
      masterGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.04);
    }
    notify();
  }

  function getState() {
    return {
      musicEnabled,
      sfxEnabled,
      volume,
      trackId: currentTrackId,
      trackName: getTrackDef().name,
      tracks: TRACKS,
      activeRunning: Boolean(ctx && ctx.state === "running" && isPlayingLoop)
    };
  }

  function unlockOnFirstGesture() {
    ensureContext();
    if (musicEnabled && !isPlayingLoop) {
      startMusicLoop();
    }
    notify();
  }

  ["pointerdown", "keydown", "touchstart"].forEach((evt) => {
    window.addEventListener(evt, unlockOnFirstGesture, { once: true, passive: true });
  });

  window.BoyzxinAudio = {
    toggleMusic,
    toggleSfx,
    setVolume,
    setTrack,
    nextTrack,
    getTracks: () => TRACKS,
    playSfx,
    getState,
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    unlock: unlockOnFirstGesture
  };
})();
