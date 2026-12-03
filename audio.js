(function (global) {
  'use strict';

  const SAMPLE_RATE = 22050;
  const ENV_FPS = 30;

  let actx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let speechGain = null;
  let streamDest = null;
  let timerId = 0;
  let stepIndex = 0;
  let activeSpeechSources = [];
  const speechCache = new Map();

  const VOICE_PROFILES = {
    hero: { pitch: 62, speed: 74, throat: 128, mouth: 128 },
    robot: { pitch: 76, speed: 68, throat: 190, mouth: 190 },
    wizard: { pitch: 90, speed: 66, throat: 145, mouth: 112 },
    astronaut: { pitch: 66, speed: 72, throat: 142, mouth: 120 },
    cat: { pitch: 44, speed: 78, throat: 114, mouth: 142 },
    ninja: { pitch: 74, speed: 80, throat: 136, mouth: 120 },
    alien: { pitch: 48, speed: 74, throat: 168, mouth: 155 },
    chef: { pitch: 58, speed: 74, throat: 120, mouth: 135 }
  };

  function ensureContext() {
    if (!actx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      actx = new AudioCtx();
      masterGain = actx.createGain();
      masterGain.gain.value = 0.85;

      musicGain = actx.createGain();
      musicGain.gain.value = 0.24;

      sfxGain = actx.createGain();
      sfxGain.gain.value = 0.45;

      speechGain = actx.createGain();
      speechGain.gain.value = 1.0;

      musicGain.connect(masterGain);
      sfxGain.connect(masterGain);
      speechGain.connect(masterGain);
      masterGain.connect(actx.destination);

      if (actx.createMediaStreamDestination) {
        streamDest = actx.createMediaStreamDestination();
        masterGain.connect(streamDest);
      }
    }
    if (actx.state === 'suspended') {
      actx.resume().catch(() => {});
    }
    return actx;
  }

  function sanitizeForSam(text) {
    return String(text || '')
      .replace(/[’‘]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 220);
  }

  function buildEnvelope(pcm) {
    const step = Math.floor(SAMPLE_RATE / ENV_FPS);
    const len = Math.max(1, Math.ceil(pcm.length / step));
    const env = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const start = i * step;
      const end = Math.min(pcm.length, start + step);
      let sum = 0;
      for (let j = start; j < end; j++) {
        sum += Math.abs(pcm[j]);
      }
      const avg = end > start ? sum / (end - start) : 0;
      env[i] = Math.min(1, avg * 3.8);
    }
    return env;
  }

  function prepareSpeech(text, charType = 'hero', slotIndex = 0) {
    const clean = sanitizeForSam(text);
    if (!clean || typeof global.SamJs !== 'function') return null;

    const key = `${clean}|${charType}|${slotIndex}`;
    if (speechCache.has(key)) return speechCache.get(key);

    const base = VOICE_PROFILES[charType] || VOICE_PROFILES.hero;
    const pitchShift = slotIndex === 1 ? (base.pitch > 60 ? -12 : 10) : 0;
    const opts = {
      pitch: Math.max(25, Math.min(140, base.pitch + pitchShift)),
      speed: base.speed,
      throat: base.throat,
      mouth: base.mouth
    };

    try {
      const sam = new global.SamJs(opts);
      const pcm = sam.buf32(clean);
      if (!pcm || !pcm.length) return null;

      // Normalize softly so volume is consistent across characters
      let peak = 0;
      for (let i = 0; i < pcm.length; i++) {
        const a = Math.abs(pcm[i]);
        if (a > peak) peak = a;
      }
      if (peak > 0.01) {
        const norm = 0.85 / peak;
        for (let i = 0; i < pcm.length; i++) {
          pcm[i] *= norm;
        }
      }

      const result = {
        pcm,
        duration: pcm.length / SAMPLE_RATE,
        envelope: buildEnvelope(pcm),
        audioBuffer: null
      };
      speechCache.set(key, result);
      return result;
    } catch (_) {
      return null;
    }
  }

  function getMouthLevelAt(prepared, elapsedSec) {
    if (!prepared || !prepared.envelope || elapsedSec < 0 || elapsedSec > prepared.duration) {
      return 0;
    }
    const idx = Math.floor(elapsedSec * ENV_FPS);
    if (idx < 0 || idx >= prepared.envelope.length) return 0;
    return prepared.envelope[idx];
  }

  function playPreparedSpeech(prepared, delaySec = 0) {
    if (!prepared || !prepared.pcm) return;
    const ctx = ensureContext();
    if (!ctx) return;

    if (!prepared.audioBuffer) {
      const buf = ctx.createBuffer(1, prepared.pcm.length, SAMPLE_RATE);
      buf.getChannelData(0).set(prepared.pcm);
      prepared.audioBuffer = buf;
    }

    const src = ctx.createBufferSource();
    src.buffer = prepared.audioBuffer;
    src.connect(speechGain);

    const startAt = ctx.currentTime + Math.max(0, delaySec);
    src.start(startAt);
    activeSpeechSources.push(src);

    // Gentle music ducking while speaking
    if (musicGain) {
      musicGain.gain.cancelScheduledValues(startAt);
      musicGain.gain.setTargetAtTime(0.11, startAt, 0.05);
      musicGain.gain.setTargetAtTime(0.24, startAt + prepared.duration, 0.12);
    }

    src.onended = () => {
      activeSpeechSources = activeSpeechSources.filter(s => s !== src);
    };
  }

  function speakBrowserTTS(text, charType = 'hero', slotIndex = 0) {
    if (!global.speechSynthesis || !text) return;
    const utter = new SpeechSynthesisUtterance(text);
    const voices = global.speechSynthesis.getVoices ? global.speechSynthesis.getVoices() : [];
    const enVoices = voices.filter(v => /^en/i.test(v.lang));
    if (enVoices.length > 0) {
      const pick = slotIndex === 1 && enVoices.length > 1 ? enVoices[1] : enVoices[0];
      utter.voice = pick;
    }
    const pitchMap = {
      hero: slotIndex === 1 ? 1.12 : 1.0,
      robot: 0.78,
      wizard: 0.72,
      astronaut: 0.95,
      cat: 1.32,
      ninja: 0.92,
      alien: 1.28,
      chef: 1.05
    };
    utter.pitch = pitchMap[charType] || 1.0;
    utter.rate = charType === 'wizard' ? 0.94 : 1.04;
    global.speechSynthesis.speak(utter);
  }

  function stopSpeech() {
    for (const src of activeSpeechSources) {
      try {
        src.stop();
      } catch (_) {}
    }
    activeSpeechSources = [];
    if (global.speechSynthesis) {
      global.speechSynthesis.cancel();
    }
    if (actx && musicGain) {
      musicGain.gain.cancelScheduledValues(actx.currentTime);
      musicGain.gain.setTargetAtTime(0.24, actx.currentTime, 0.05);
    }
  }

  function playTone(freq, dur, type, destGain, vol = 0.2, delay = 0) {
    const ctx = ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, vol), now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(destGain);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  function playNoiseClick(dur, destGain, vol = 0.08) {
    const ctx = ensureContext();
    if (!ctx) return;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.35));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(g);
    g.connect(destGain);
    src.start();
  }

  const PROGRESSIONS = {
    upbeat: {
      bpm: 118,
      wave: 'triangle',
      chords: [
        [261.63, 329.63, 392.0],
        [220.0, 261.63, 329.63],
        [174.61, 220.0, 261.63],
        [196.0, 246.94, 293.66]
      ],
      arp: [523.25, 659.25, 783.99, 659.25]
    },
    lofi: {
      bpm: 82,
      wave: 'sine',
      chords: [
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 392.0],
        [174.61, 220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66, 349.23]
      ],
      arp: [523.25, 493.88, 392.0, 440.0]
    },
    space: {
      bpm: 72,
      wave: 'sine',
      chords: [
        [196.0, 293.66, 392.0],
        [174.61, 261.63, 349.23],
        [146.83, 220.0, 293.66],
        [164.81, 246.94, 329.63]
      ],
      arp: [587.33, 783.99, 659.25, 880.0]
    },
    chiptune: {
      bpm: 132,
      wave: 'square',
      chords: [
        [261.63, 329.63, 392.0],
        [196.0, 246.94, 293.66],
        [220.0, 261.63, 329.63],
        [174.61, 220.0, 261.63]
      ],
      arp: [523.25, 659.25, 783.99, 1046.5]
    }
  };

  function startMusic(style) {
    stopMusic();
    if (!style || style === 'none') return;
    const cfg = PROGRESSIONS[style] || PROGRESSIONS.upbeat;
    const ctx = ensureContext();
    if (!ctx) return;

    stepIndex = 0;
    const stepMs = Math.round((60 / cfg.bpm / 2) * 1000);

    const tick = () => {
      const barStep = stepIndex % 8;
      const chordIdx = Math.floor(stepIndex / 8) % cfg.chords.length;
      const chord = cfg.chords[chordIdx];

      if (barStep === 0) {
        playTone(chord[0] / 2, 0.75, 'triangle', musicGain, 0.22);
        chord.forEach(freq => {
          playTone(freq, style === 'space' ? 1.4 : 0.7, cfg.wave, musicGain, style === 'chiptune' ? 0.04 : 0.09);
        });
      }

      if (style !== 'space' && (barStep === 0 || barStep === 4)) {
        playTone(95, 0.12, 'sine', musicGain, 0.24);
      }
      if (style !== 'space' && barStep % 2 === 1) {
        playNoiseClick(0.05, musicGain, 0.035);
      }

      if (barStep % 2 === 0 || style === 'chiptune') {
        const note = cfg.arp[(stepIndex + chordIdx) % cfg.arp.length];
        playTone(note, 0.22, style === 'chiptune' ? 'square' : 'triangle', musicGain, style === 'chiptune' ? 0.035 : 0.07);
      }

      stepIndex++;
    };

    tick();
    timerId = setInterval(tick, stepMs);
  }

  function stopMusic() {
    if (timerId) {
      clearInterval(timerId);
      timerId = 0;
    }
  }

  function playSceneSFX(action, enabled) {
    if (!enabled) return;
    const ctx = ensureContext();
    if (!ctx) return;

    switch (action) {
      case 'celebrate':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          playTone(f, 0.22, 'triangle', sfxGain, 0.16, i * 0.07);
        });
        break;
      case 'magic':
        [660, 880, 1174, 1567].forEach((f, i) => {
          playTone(f, 0.25, 'sine', sfxGain, 0.12, i * 0.055);
        });
        break;
      case 'jump':
        playTone(320, 0.14, 'sine', sfxGain, 0.18, 0);
        playTone(540, 0.18, 'sine', sfxGain, 0.16, 0.07);
        break;
      case 'code':
        [0, 0.08, 0.16].forEach(d => setTimeout(() => playNoiseClick(0.04, sfxGain, 0.08), d * 1000));
        break;
      case 'sad':
        playTone(330, 0.22, 'sine', sfxGain, 0.13, 0);
        playTone(260, 0.3, 'sine', sfxGain, 0.13, 0.15);
        break;
      default:
        playTone(440, 0.09, 'sine', sfxGain, 0.11, 0);
        playTone(620, 0.11, 'sine', sfxGain, 0.10, 0.04);
        break;
    }
  }

  function getExportStream() {
    ensureContext();
    return streamDest ? streamDest.stream : null;
  }

  global.StudioAudio = {
    ensureContext,
    prepareSpeech,
    getMouthLevelAt,
    playPreparedSpeech,
    speakBrowserTTS,
    stopSpeech,
    startMusic,
    stopMusic,
    playSceneSFX,
    getExportStream
  };
})(window);
