(function (global) {
  'use strict';

  let actx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let streamDest = null;
  let timerId = 0;
  let stepIndex = 0;

  function ensureContext() {
    if (!actx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      actx = new AudioCtx();
      masterGain = actx.createGain();
      masterGain.gain.value = 0.7;

      musicGain = actx.createGain();
      musicGain.gain.value = 0.42;

      sfxGain = actx.createGain();
      sfxGain.gain.value = 0.55;

      musicGain.connect(masterGain);
      sfxGain.connect(masterGain);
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
        // Bass + warm pad chord
        playTone(chord[0] / 2, 0.75, 'triangle', musicGain, 0.24);
        chord.forEach(freq => {
          playTone(freq, style === 'space' ? 1.4 : 0.7, cfg.wave, musicGain, style === 'chiptune' ? 0.05 : 0.11);
        });
      }

      if (style !== 'space' && (barStep === 0 || barStep === 4)) {
        // Kick pulse
        playTone(95, 0.12, 'sine', musicGain, 0.28);
      }
      if (style !== 'space' && barStep % 2 === 1) {
        // Soft hat
        playNoiseClick(0.05, musicGain, 0.045);
      }

      // Melody arpeggio
      if (barStep % 2 === 0 || style === 'chiptune') {
        const note = cfg.arp[(stepIndex + chordIdx) % cfg.arp.length];
        playTone(note, 0.22, style === 'chiptune' ? 'square' : 'triangle', musicGain, style === 'chiptune' ? 0.045 : 0.085);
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
          playTone(f, 0.22, 'triangle', sfxGain, 0.18, i * 0.07);
        });
        break;
      case 'magic':
        [660, 880, 1174, 1567].forEach((f, i) => {
          playTone(f, 0.25, 'sine', sfxGain, 0.14, i * 0.055);
        });
        break;
      case 'jump':
        playTone(320, 0.14, 'sine', sfxGain, 0.2, 0);
        playTone(540, 0.18, 'sine', sfxGain, 0.18, 0.07);
        break;
      case 'code':
        [0, 0.08, 0.16].forEach(d => setTimeout(() => playNoiseClick(0.04, sfxGain, 0.09), d * 1000));
        break;
      case 'sad':
        playTone(330, 0.22, 'sine', sfxGain, 0.15, 0);
        playTone(260, 0.3, 'sine', sfxGain, 0.15, 0.15);
        break;
      default:
        // Soft pop transition
        playTone(440, 0.09, 'sine', sfxGain, 0.13, 0);
        playTone(620, 0.11, 'sine', sfxGain, 0.12, 0.04);
        break;
    }
  }

  function speakLine(text, enabled) {
    if (!global.speechSynthesis) return;
    global.speechSynthesis.cancel();
    if (!enabled || !text) return;
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.05;
    utter.pitch = 1.05;
    global.speechSynthesis.speak(utter);
  }

  function stopVoiceover() {
    if (global.speechSynthesis) {
      global.speechSynthesis.cancel();
    }
  }

  function getExportStream() {
    ensureContext();
    return streamDest ? streamDest.stream : null;
  }

  global.StudioAudio = {
    ensureContext,
    startMusic,
    stopMusic,
    playSceneSFX,
    speakLine,
    stopVoiceover,
    getExportStream
  };
})(window);
