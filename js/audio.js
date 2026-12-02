// boyzxin Web Audio API Synthwave / Lo-Fi Müzik & SFX Motoru
// Harici ses dosyası gerektirmez, %100 tarayıcı içinde gerçek zamanlı sentezlenir.
(function () {
  const LS_MUSIC = "boyzxin_music_on";
  const LS_SFX = "boyzxin_sfx_on";
  const LS_VOL = "boyzxin_volume";

  let ctx = null;
  let masterGain = null;
  let musicBus = null;
  let sfxBus = null;
  let delayNode = null;
  let delayFeedback = null;

  let musicEnabled = localStorage.getItem(LS_MUSIC) !== "0"; // Varsayılan açık
  let sfxEnabled = localStorage.getItem(LS_SFX) !== "0";     // Varsayılan açık
  let volume = (() => {
    const raw = parseFloat(localStorage.getItem(LS_VOL));
    return Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0.45;
  })();

  let isPlayingLoop = false;
  let schedulerTimer = null;
  let nextStepTime = 0;
  let currentStep = 0;
  let lastScoreSfxAt = 0;
  let noiseBuffer = null;

  const listeners = new Set();
  function notify() {
    const state = getState();
    listeners.forEach((fn) => fn(state));
  }

  // Synthwave / Lo-Fi Akor Dizisi (Am9 -> Fmaj7 -> Cmaj7 -> G6, 86 BPM, 16'lık adımlar)
  const BPM = 84;
  const STEP_DUR = 60 / BPM / 4; // 16th note (~0.178s)
  const CHORDS = [
    { bass: 110.0, pad: [220.0, 261.63, 329.63, 392.0], arp: [329.63, 392.0, 493.88, 523.25, 659.25, 523.25, 493.88, 392.0] }, // Am9
    { bass: 87.31, pad: [174.61, 220.0, 261.63, 329.63], arp: [261.63, 329.63, 392.0, 523.25, 659.25, 523.25, 392.0, 329.63] }, // Fmaj7
    { bass: 130.81, pad: [196.0, 261.63, 329.63, 392.0], arp: [329.63, 392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 392.0] }, // Cmaj7
    { bass: 98.0, pad: [196.0, 246.94, 293.66, 329.63], arp: [293.66, 329.63, 392.0, 493.88, 587.33, 493.88, 392.0, 329.63] }   // G6
  ];

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();

      masterGain = ctx.createGain();
      masterGain.gain.value = volume;
      masterGain.connect(ctx.destination);

      musicBus = ctx.createGain();
      musicBus.gain.value = musicEnabled ? 0.55 : 0.0001;
      musicBus.connect(masterGain);

      // Yumuşak atmosferik eko (Delay)
      delayNode = ctx.createDelay(1.0);
      delayNode.delayTime.value = STEP_DUR * 3;
      delayFeedback = ctx.createGain();
      delayFeedback.gain.value = 0.28;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = "lowpass";
      delayFilter.frequency.value = 1400;

      delayNode.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delayNode);
      delayFilter.connect(musicBus);

      sfxBus = ctx.createGain();
      sfxBus.gain.value = sfxEnabled ? 0.75 : 0.0001;
      sfxBus.connect(masterGain);

      // Lo-fi yumuşak shaker/hi-hat için gürültü tamponu
      const bufferSize = ctx.sampleRate * 0.2;
      noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.5;
      }
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  // Yumuşak Lo-Fi Pad Sentezi
  function schedulePad(chordFreqs, time, duration) {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(680, time);
    filter.frequency.linearRampToValueAtTime(1050, time + duration * 0.5);
    filter.frequency.linearRampToValueAtTime(650, time + duration);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.085, time + 0.45);
    env.gain.setValueAtTime(0.075, time + duration - 0.5);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.08);

    filter.connect(env);
    env.connect(musicBus);

    chordFreqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime((i - 1.5) * 5, time); // Hafif sıcak chorus detune
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.12);
    });
  }

  // Sıcak Synthwave Alt Bas
  function scheduleBass(freq, time, duration) {
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, time);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(320, time);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.16, time + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(musicBus);

    osc.start(time);
    osc.stop(time + duration + 0.03);
  }

  // Kristal Arpej / Rhodes Pluck
  function scheduleArp(freq, time) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.065, time + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.42);

    osc.connect(env);
    env.connect(musicBus);
    env.connect(delayNode);

    osc.start(time);
    osc.stop(time + 0.45);
  }

  // Çok hafif Lo-Fi Ritim Dokunuşu (Kick & Soft Hat)
  function scheduleSoftKick(time) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(115, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.14, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);

    osc.connect(env);
    env.connect(musicBus);
    osc.start(time);
    osc.stop(time + 0.18);
  }

  function scheduleSoftHat(time) {
    if (!noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 6200;
    filter.Q.value = 1.8;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.028, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);

    src.connect(filter);
    filter.connect(env);
    env.connect(musicBus);
    src.start(time);
    src.stop(time + 0.055);
  }

  function scheduleStep(stepIndex, time) {
    const bar = Math.floor(stepIndex / 16) % CHORDS.length;
    const stepInBar = stepIndex % 16;
    const chord = CHORDS[bar];

    // Her ölçünün başında sıcak akor pad'i
    if (stepInBar === 0) {
      schedulePad(chord.pad, time, STEP_DUR * 16);
    }

    // Synthwave bas yürüyüşü
    if (stepInBar % 2 === 0) {
      const octaveBoost = stepInBar === 6 || stepInBar === 14 ? 2 : 1;
      scheduleBass(chord.bass * octaveBoost, time, STEP_DUR * 1.8);
    }

    // Nazik melodik arpej (bazı adımlarda nefes boşluğu bırakır)
    if (stepInBar % 2 === 0 || stepInBar === 11) {
      const arpNote = chord.arp[Math.floor(stepInBar / 2) % chord.arp.length];
      scheduleArp(arpNote, time);
    }

    // Yumuşak lo-fi nabız
    if (stepInBar === 0 || stepInBar === 8) {
      scheduleSoftKick(time);
    }
    if (stepInBar % 4 === 2) {
      scheduleSoftHat(time);
    }
  }

  function schedulerTick() {
    if (!ctx || !isPlayingLoop) return;
    while (nextStepTime < ctx.currentTime + 0.22) {
      scheduleStep(currentStep, nextStepTime);
      nextStepTime += STEP_DUR;
      currentStep = (currentStep + 1) % (16 * CHORDS.length);
    }
  }

  function startMusicLoop() {
    const c = ensureContext();
    if (!c) return;
    musicBus.gain.cancelScheduledValues(c.currentTime);
    musicBus.gain.setTargetAtTime(0.55, c.currentTime, 0.25);

    if (!isPlayingLoop) {
      isPlayingLoop = true;
      nextStepTime = c.currentTime + 0.05;
      schedulerTimer = setInterval(schedulerTick, 90);
    }
  }

  function stopMusicLoop() {
    if (ctx && musicBus) {
      musicBus.gain.cancelScheduledValues(ctx.currentTime);
      musicBus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
    }
    isPlayingLoop = false;
    clearInterval(schedulerTimer);
    schedulerTimer = null;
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
      env.gain.setValueAtTime(0.12, now);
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
        env.gain.setValueAtTime(0.13, now + idx * 0.055);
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
        env.gain.setValueAtTime(0.1, now + idx * 0.08);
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
        env.gain.setValueAtTime(0.16, now + idx * 0.07);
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
      sfxBus.gain.setTargetAtTime(sfxEnabled ? 0.75 : 0.0001, ctx.currentTime, 0.05);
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
      activeRunning: Boolean(ctx && ctx.state === "running" && isPlayingLoop)
    };
  }

  // Tarayıcı Otomatik Oynatma Kısıtlaması İçin İlk Etkileşimde Sorunsuz Başlatma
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
    playSfx,
    getState,
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    unlock: unlockOnFirstGesture
  };
})();
