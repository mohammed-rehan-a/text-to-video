(function (global) {
  'use strict';

  const SAMPLE_RATE = 22050;
  const ENV_FPS = 30;

  const NEURAL_VOICES = [
    { id: 'auto', label: 'Auto (Match Character & Language)' },
    { id: 'en-US-AndrewNeural', label: 'English: Andrew (Male US)' },
    { id: 'en-US-AriaNeural', label: 'English: Aria (Female US)' },
    { id: 'en-US-JennyNeural', label: 'English: Jenny (Female US)' },
    { id: 'en-US-GuyNeural', label: 'English: Guy (Male US)' },
    { id: 'en-US-BrianNeural', label: 'English: Brian (Narrator US)' },
    { id: 'en-US-AnaNeural', label: 'English: Ana (Bright Youth US)' },
    { id: 'en-GB-RyanNeural', label: 'English: Ryan (Male UK)' },
    { id: 'en-GB-SoniaNeural', label: 'English: Sonia (Female UK)' },
    { id: 'en-AU-NatashaNeural', label: 'English: Natasha (Female AU)' },
    { id: 'en-US-ChristopherNeural', label: 'English: Christopher (Deep US)' },
    { id: 'hi-IN-MadhurNeural', label: 'Hindi: Madhur (Male IN)' },
    { id: 'hi-IN-SwaraNeural', label: 'Hindi: Swara (Female IN)' },
    { id: 'kn-IN-GaganNeural', label: 'Kannada: Gagan (Male IN)' },
    { id: 'kn-IN-SapnaNeural', label: 'Kannada: Sapna (Female IN)' },
    { id: 'ta-IN-ValluvarNeural', label: 'Tamil: Valluvar (Male IN)' },
    { id: 'ta-IN-PallaviNeural', label: 'Tamil: Pallavi (Female IN)' },
    { id: 'te-IN-MohanNeural', label: 'Telugu: Mohan (Male IN)' },
    { id: 'te-IN-ShrutiNeural', label: 'Telugu: Shruti (Female IN)' },
    { id: 'es-ES-AlvaroNeural', label: 'Spanish: Alvaro (Male ES)' },
    { id: 'es-ES-ElviraNeural', label: 'Spanish: Elvira (Female ES)' },
    { id: 'fr-FR-HenriNeural', label: 'French: Henri (Male FR)' },
    { id: 'fr-FR-DeniseNeural', label: 'French: Denise (Female FR)' },
    { id: 'ar-SA-HamedNeural', label: 'Arabic: Hamed (Male SA)' },
    { id: 'ar-SA-ZariyahNeural', label: 'Arabic: Zariyah (Female SA)' },
    { id: 'ja-JP-KeitaNeural', label: 'Japanese: Keita (Male JP)' },
    { id: 'ja-JP-NanamiNeural', label: 'Japanese: Nanami (Female JP)' }
  ];

  const LANG_VOICE_PAIRS = {
    hi: { male: 'hi-IN-MadhurNeural', female: 'hi-IN-SwaraNeural' },
    kn: { male: 'kn-IN-GaganNeural', female: 'kn-IN-SapnaNeural' },
    ta: { male: 'ta-IN-ValluvarNeural', female: 'ta-IN-PallaviNeural' },
    te: { male: 'te-IN-MohanNeural', female: 'te-IN-ShrutiNeural' },
    es: { male: 'es-ES-AlvaroNeural', female: 'es-ES-ElviraNeural' },
    fr: { male: 'fr-FR-HenriNeural', female: 'fr-FR-DeniseNeural' },
    ar: { male: 'ar-SA-HamedNeural', female: 'ar-SA-ZariyahNeural' },
    ja: { male: 'ja-JP-KeitaNeural', female: 'ja-JP-NanamiNeural' }
  };

  const FEMALE_NAMES = /^(maya|nova|emma|alice|sara|sarah|sofia|sophia|luna|lily|anna|aria|jenny|chloe|zoe|mia|ella|elena|माया|नोवा|ಮಾಯಾ|ನೋವಾ)$/i;
  const MALE_NAMES = /^(alex|leo|sam|max|merlin|astro|andrew|guy|ryan|brian|david|john|liam|noah|ethan|अलेक्स|शेर|हाथी|ಅಲೆಕ್ಸ್|ಸಿಂಹ|ಆನೆ)$/i;

  const translationCache = new Map();

  let actx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let speechGain = null;
  let streamDest = null;
  let timerId = 0;
  let stepIndex = 0;
  let activeSpeechSources = [];
  const retroCache = new Map();
  const neuralCache = new Map();

  const RETRO_PROFILES = {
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
      masterGain.gain.value = 0.88;

      musicGain = actx.createGain();
      musicGain.gain.value = 0.22;

      sfxGain = actx.createGain();
      sfxGain.gain.value = 0.45;

      speechGain = actx.createGain();
      speechGain.gain.value = 1.05;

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

  function detectTextLanguage(text) {
    const s = String(text || '');
    if (/[\u0C80-\u0CFF]/.test(s)) return 'kn';
    if (/[\u0900-\u097F]/.test(s)) return 'hi';
    if (/[\u0B80-\u0BFF]/.test(s)) return 'ta';
    if (/[\u0C00-\u0C7F]/.test(s)) return 'te';
    if (/[\u0600-\u06FF]/.test(s)) return 'ar';
    if (/[\u3040-\u30FF\u4E00-\u9FAF]/.test(s)) return 'ja';
    return 'en';
  }

  async function translateText(text, targetLang) {
    const clean = String(text || '').trim();
    if (!clean || !targetLang || targetLang === 'auto') return clean;
    if (detectTextLanguage(clean) === targetLang) return clean;
    if (global.location && global.location.protocol === 'file:') return clean;

    const key = `${targetLang}|${clean}`;
    if (translationCache.has(key)) return translationCache.get(key);

    try {
      const url = `/api/translate?text=${encodeURIComponent(clean)}&to=${encodeURIComponent(targetLang)}`;
      const resp = await fetch(url);
      if (!resp.ok) return clean;
      const data = await resp.json();
      const out = (data && data.text) ? String(data.text).trim() : clean;
      translationCache.set(key, out);
      return out;
    } catch (_) {
      return clean;
    }
  }

  function resolveVoiceId(charType = 'hero', charName = '', slotIndex = 0, explicitVoice = 'auto', lang = 'auto', textSample = '') {
    if (explicitVoice && explicitVoice !== 'auto') return explicitVoice;

    const effectiveLang = (lang && lang !== 'auto') ? lang : detectTextLanguage(textSample || charName);
    const nm = (charName || '').trim();
    const wantsFemale = FEMALE_NAMES.test(nm) || (!MALE_NAMES.test(nm) && (slotIndex === 1 || charType === 'cat' || charType === 'bunny' || charType === 'alien' || charType === 'chef'));

    if (effectiveLang && effectiveLang !== 'en' && LANG_VOICE_PAIRS[effectiveLang]) {
      return wantsFemale ? LANG_VOICE_PAIRS[effectiveLang].female : LANG_VOICE_PAIRS[effectiveLang].male;
    }

    if (FEMALE_NAMES.test(nm)) {
      return slotIndex === 1 ? 'en-US-JennyNeural' : 'en-US-AriaNeural';
    }
    if (MALE_NAMES.test(nm)) {
      if (charType === 'wizard') return 'en-GB-RyanNeural';
      if (charType === 'astronaut') return 'en-US-BrianNeural';
      return slotIndex === 1 ? 'en-US-GuyNeural' : 'en-US-AndrewNeural';
    }
    switch (charType) {
      case 'wizard':
        return 'en-GB-RyanNeural';
      case 'cat':
      case 'bunny':
      case 'bird':
        return 'en-US-AnaNeural';
      case 'lion':
      case 'elephant':
        return 'en-US-ChristopherNeural';
      case 'dog':
      case 'panda':
        return 'en-US-GuyNeural';
      case 'alien':
        return 'en-AU-NatashaNeural';
      case 'robot':
        return slotIndex === 1 ? 'en-US-AriaNeural' : 'en-US-ChristopherNeural';
      case 'astronaut':
        return 'en-US-BrianNeural';
      case 'chef':
        return 'en-US-JennyNeural';
      case 'ninja':
        return 'en-US-EricNeural';
      case 'hero':
      default:
        return slotIndex === 1 ? 'en-US-AriaNeural' : 'en-US-AndrewNeural';
    }
  }

  function buildEnvelope(pcm, sampleRate) {
    const step = Math.max(1, Math.floor(sampleRate / ENV_FPS));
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
      env[i] = Math.min(1, avg * 4.2);
    }
    return env;
  }

  async function prepareNeuralSpeech(text, voiceId) {
    const clean = String(text || '').trim().slice(0, 400);
    if (!clean) return null;
    if (global.location && global.location.protocol === 'file:') return null;

    const key = `${clean}|${voiceId}`;
    if (neuralCache.has(key)) return neuralCache.get(key);

    const ctx = ensureContext();
    if (!ctx) return null;

    try {
      const url = `/api/tts?text=${encodeURIComponent(clean)}&voice=${encodeURIComponent(voiceId)}`;
      const resp = await fetch(url);
      if (!resp.ok) return null;
      const arr = await resp.arrayBuffer();
      const audioBuffer = await ctx.decodeAudioData(arr);
      const chan = audioBuffer.getChannelData(0);
      const result = {
        audioBuffer,
        pcm: null,
        duration: audioBuffer.duration,
        envelope: buildEnvelope(chan, audioBuffer.sampleRate),
        mode: 'neural'
      };
      neuralCache.set(key, result);
      return result;
    } catch (_) {
      return null;
    }
  }

  function getCachedNeuralSpeech(text, voiceId) {
    const clean = String(text || '').trim().slice(0, 400);
    return neuralCache.get(`${clean}|${voiceId}`) || null;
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

  function prepareRetroSpeech(text, charType = 'hero', slotIndex = 0) {
    const clean = sanitizeForSam(text);
    if (!clean || typeof global.SamJs !== 'function') return null;

    const key = `${clean}|${charType}|${slotIndex}`;
    if (retroCache.has(key)) return retroCache.get(key);

    const base = RETRO_PROFILES[charType] || RETRO_PROFILES.hero;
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
        envelope: buildEnvelope(pcm, SAMPLE_RATE),
        audioBuffer: null,
        mode: 'retro'
      };
      retroCache.set(key, result);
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
    if (!prepared) return;
    const ctx = ensureContext();
    if (!ctx) return;

    if (!prepared.audioBuffer && prepared.pcm) {
      const buf = ctx.createBuffer(1, prepared.pcm.length, SAMPLE_RATE);
      buf.getChannelData(0).set(prepared.pcm);
      prepared.audioBuffer = buf;
    }
    if (!prepared.audioBuffer) return;

    const src = ctx.createBufferSource();
    src.buffer = prepared.audioBuffer;
    src.connect(speechGain);

    const startAt = ctx.currentTime + Math.max(0, delaySec);
    src.start(startAt);
    activeSpeechSources.push(src);

    if (musicGain) {
      musicGain.gain.cancelScheduledValues(startAt);
      musicGain.gain.setTargetAtTime(0.09, startAt, 0.05);
      musicGain.gain.setTargetAtTime(0.22, startAt + prepared.duration, 0.14);
    }

    src.onended = () => {
      activeSpeechSources = activeSpeechSources.filter(s => s !== src);
    };
  }

  function pickNaturalBrowserVoice(voices, wantsFemale, langCode = 'en') {
    const prefix = langCode && langCode !== 'auto' ? langCode : 'en';
    const matching = voices.filter(v => (v.lang || '').toLowerCase().startsWith(prefix));
    const pool = matching.length ? matching : voices.filter(v => /^en/i.test(v.lang));
    if (!pool.length) return null;
    const scored = pool.map(v => {
      let score = 0;
      const n = v.name || '';
      if (/natural|neural|online/i.test(n)) score += 30;
      if (/google/i.test(n)) score += 20;
      if (/samantha|daniel|karen|moira|aria|andrew|jenny|guy|ryan|sonia|swara|madhur|sapna|gagan/i.test(n)) score += 15;
      const isFemale = /aria|jenny|sonia|natasha|ana|zira|samantha|karen|victoria|swara|sapna|pallavi|shruti|female/i.test(n);
      const isMale = /andrew|guy|ryan|brian|david|mark|daniel|george|madhur|gagan|valluvar|mohan|male/i.test(n);
      if (wantsFemale && isFemale) score += 25;
      if (!wantsFemale && isMale) score += 25;
      return { v, score };
    });
    scored.sort((a, b) => b.score - a.score);
    return scored[0].v;
  }

  function speakBrowserTTS(text, charType = 'hero', charName = '', slotIndex = 0, lang = 'auto') {
    if (!global.speechSynthesis || !text) return;
    const utter = new SpeechSynthesisUtterance(text);
    const effectiveLang = (lang && lang !== 'auto') ? lang : detectTextLanguage(text);
    const voices = global.speechSynthesis.getVoices ? global.speechSynthesis.getVoices() : [];
    const nm = (charName || '').trim();
    const wantsFemale = FEMALE_NAMES.test(nm) || (!MALE_NAMES.test(nm) && (slotIndex === 1 || charType === 'cat' || charType === 'bunny' || charType === 'alien' || charType === 'chef'));
    const chosen = pickNaturalBrowserVoice(voices, wantsFemale, effectiveLang);
    if (chosen) utter.voice = chosen;
    utter.lang = effectiveLang === 'hi' ? 'hi-IN' : effectiveLang === 'kn' ? 'kn-IN' : effectiveLang === 'ta' ? 'ta-IN' : effectiveLang === 'te' ? 'te-IN' : effectiveLang;
    utter.pitch = (charType === 'cat' || charType === 'bunny' || charType === 'bird') ? 1.18 : charType === 'wizard' ? 0.88 : 1.0;
    utter.rate = 1.0;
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
      musicGain.gain.setTargetAtTime(0.22, actx.currentTime, 0.05);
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
    NEURAL_VOICES,
    ensureContext,
    detectTextLanguage,
    translateText,
    resolveVoiceId,
    prepareNeuralSpeech,
    getCachedNeuralSpeech,
    prepareRetroSpeech,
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
