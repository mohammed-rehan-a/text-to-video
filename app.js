(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const cv = $('cv');
  const ctx = cv.getContext('2d');
  const bufCv = document.createElement('canvas');
  const bufCtx = bufCv.getContext('2d');

  const SIZES = {
    '16:9': [1280, 720],
    '9:16': [720, 1280],
    '1:1': [900, 900]
  };

  let scenes = [];
  let timeline = [];
  let totalDur = 0;
  let globalDur = 3.5;
  let selectedIdx = 0;
  let currentTime = 0;
  let playing = false;
  let recording = false;
  let rafId = 0;
  let lastSceneEntered = -1;
  let lastObjectUrl = null;
  let browserTimers = [];

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const easeInOut = p => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);

  function formatTime(sec) {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const rem = s - m * 60;
    return `${String(m).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
  }

  function clearBrowserTimers() {
    for (const id of browserTimers) clearTimeout(id);
    browserTimers = [];
  }

  function populateSelect(el, items) {
    el.innerHTML = '';
    for (const it of items) {
      const opt = document.createElement('option');
      opt.value = it.id;
      opt.textContent = it.label;
      el.appendChild(opt);
    }
  }

  function initDropdowns() {
    const P = window.StoryParser;
    populateSelect($('scEnv'), P.ENVIRONMENTS);
    populateSelect($('c1Type'), P.CHARACTER_TYPES);
    populateSelect($('c1Action'), P.ACTIONS);
    populateSelect($('c1Emotion'), P.EMOTIONS);
    populateSelect($('c1Voice'), window.StudioAudio.NEURAL_VOICES);
    populateSelect($('c2Type'), P.CHARACTER_TYPES);
    populateSelect($('c2Action'), P.ACTIONS);
    populateSelect($('c2Emotion'), P.EMOTIONS);
    populateSelect($('c2Voice'), window.StudioAudio.NEURAL_VOICES);
  }

  function buildSceneSpeechPlan(sc) {
    const turns = [];
    let cursor = 0.14;
    const voiceMode = $('voiceMode').value;
    const videoLang = $('videoLang').value;

    const addTurn = (who, text, charObj, slot) => {
      const clean = (text || '').trim();
      if (!clean) return;
      const voiceId = window.StudioAudio.resolveVoiceId(charObj.type, charObj.name, slot, charObj.voice, videoLang, clean);
      let prepared = null;
      if (voiceMode === 'neural') {
        prepared = window.StudioAudio.getCachedNeuralSpeech(clean, voiceId);
      } else if (voiceMode === 'retro') {
        prepared = window.StudioAudio.prepareRetroSpeech(clean, charObj.type, slot);
      }
      const wordEst = Math.max(1.5, clean.split(/\s+/).length * 0.44);
      const speechDur = prepared ? prepared.duration : wordEst;
      turns.push({
        who,
        text: clean,
        speaker: charObj.name || (who === 'c1' ? sc.speaker : ''),
        charType: charObj.type,
        charName: charObj.name || '',
        voiceId,
        slot,
        startOffset: cursor,
        speechDur,
        prepared
      });
      cursor += speechDur + 0.25;
    };

    if (sc.c1 && sc.c1.text) {
      addTurn('c1', sc.c1.text, sc.c1, 0);
    }
    if (sc.c2 && sc.c2.enabled && sc.c2.text) {
      addTurn('c2', sc.c2.text, sc.c2, 1);
    }

    sc._turns = turns;
    sc._speechTotalDur = turns.length ? cursor + 0.25 : 0;
    sc._aiPrompt = $('aiBgEnabled').checked
      ? window.StoryParser.buildAIEnvironmentPrompt(sc.rawLine, sc.env)
      : '';

    if (sc._aiPrompt && !window.SceneEnvironments.getCachedAIImage(sc._aiPrompt, cv.width, cv.height)) {
      window.SceneEnvironments.preloadAIImage(sc._aiPrompt, cv.width, cv.height, sc.env).then(img => {
        if (img && !playing && !recording) {
          drawAt(currentTime);
        }
      });
    }
  }

  function rebuildTimeline() {
    timeline = [];
    let acc = 0;
    const fitSpeech = $('fitSpeech').checked && $('voiceMode').value !== 'none';

    for (const sc of scenes) {
      buildSceneSpeechPlan(sc);
      let d;
      if (sc.duration > 0) {
        d = sc.duration;
      } else if (fitSpeech && sc._speechTotalDur > 0) {
        d = Math.max(globalDur, Math.ceil(sc._speechTotalDur * 10) / 10);
      } else {
        d = globalDur;
      }
      timeline.push({ start: acc, end: acc + d, dur: d });
      acc += d;
    }
    totalDur = acc;
  }

  function renderSceneTabs() {
    const wrap = $('sceneTabs');
    wrap.innerHTML = '';
    scenes.forEach((sc, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'scene-chip' + (idx === selectedIdx ? ' active' : '');
      const names = [sc.c1.name, sc.c2.enabled ? sc.c2.name : ''].filter(Boolean);
      const label = names.length ? `${idx + 1}. ${names.join(' & ')}` : `Scene ${idx + 1}`;
      btn.textContent = label;
      btn.title = sc.rawLine;
      btn.onclick = () => {
        selectedIdx = idx;
        renderSceneTabs();
        syncInspector();
        if (!playing && timeline[idx]) {
          currentTime = timeline[idx].start + 0.35;
          drawAt(currentTime);
          updateTimelineUI();
        }
      };
      wrap.appendChild(btn);
    });
    $('sceneCountBadge').textContent = `${scenes.length} scene${scenes.length === 1 ? '' : 's'}`;
  }

  function syncInspector() {
    const sc = scenes[selectedIdx];
    const insp = $('inspector');
    if (!sc) {
      insp.style.display = 'none';
      return;
    }
    insp.style.display = 'block';
    const durInfo = timeline[selectedIdx] ? ` (${timeline[selectedIdx].dur.toFixed(1)}s)` : '';
    $('inspTitle').textContent = `Scene ${selectedIdx + 1}${durInfo}`;
    $('inspSpeakerHint').textContent = sc.text.length > 36 ? sc.text.slice(0, 36) + '…' : sc.text;

    $('scEnv').value = sc.env;
    $('scDur').value = String(sc.duration || 0);

    if (document.activeElement !== $('c1Text')) $('c1Text').value = sc.c1.text || '';
    $('c1Type').value = sc.c1.type;
    $('c1Color').value = sc.c1.color;
    $('c1Action').value = sc.c1.action;
    $('c1Emotion').value = sc.c1.emotion;
    $('c1Voice').value = sc.c1.voice || 'auto';

    $('c2Enabled').checked = Boolean(sc.c2.enabled);
    $('c2Controls').style.display = sc.c2.enabled ? 'block' : 'none';
    if (document.activeElement !== $('c2Text')) $('c2Text').value = sc.c2.text || '';
    $('c2Type').value = sc.c2.type;
    $('c2Color').value = sc.c2.color;
    $('c2Action').value = sc.c2.action;
    $('c2Emotion').value = sc.c2.emotion;
    $('c2Voice').value = sc.c2.voice || 'auto';
  }

  function renderTimelineTicks() {
    const ticksEl = $('timelineTicks');
    ticksEl.innerHTML = '';
    if (!totalDur || timeline.length <= 1) return;
    for (let i = 1; i < timeline.length; i++) {
      const tick = document.createElement('div');
      tick.className = 'timeline-tick';
      tick.style.left = `${(timeline[i].start / totalDur) * 100}%`;
      ticksEl.appendChild(tick);
    }
  }

  function updateTimelineUI() {
    const pct = totalDur > 0 ? clamp(currentTime / totalDur) * 100 : 0;
    $('timelineFill').style.width = `${pct.toFixed(2)}%`;
    $('timecode').textContent = `${formatTime(currentTime)} / ${formatTime(totalDur)}`;
  }

  function applyResolution() {
    const [w, h] = SIZES[$('ratio').value] || SIZES['16:9'];
    cv.width = w;
    cv.height = h;
    bufCv.width = w;
    bufCv.height = h;
    $('resolutionBadge').textContent = `${w}×${h}`;
  }

  function syncFromScript(preserveManual = true) {
    const autoDirect = $('autoDirect').checked;
    globalDur = +$('dur').value;
    $('durv').textContent = globalDur;

    scenes = window.StoryParser.parseScript($('txt').value, scenes, preserveManual && autoDirect);
    if (selectedIdx >= scenes.length) selectedIdx = Math.max(0, scenes.length - 1);

    applyResolution();
    rebuildTimeline();
    renderSceneTabs();
    syncInspector();
    renderTimelineTicks();

    currentTime = clamp(currentTime, 0, Math.max(0, totalDur - 0.001));
    drawAt(currentTime);
    updateTimelineUI();
  }

  function findSceneAt(t) {
    if (!timeline.length) return { index: 0, lt: 0, dur: 1 };
    const clampedT = clamp(t, 0, Math.max(0, totalDur - 0.0001));
    for (let i = 0; i < timeline.length; i++) {
      if (clampedT < timeline[i].end || i === timeline.length - 1) {
        return {
          index: i,
          lt: clampedT - timeline[i].start,
          dur: timeline[i].dur
        };
      }
    }
    return { index: 0, lt: 0, dur: 1 };
  }

  function getTurnStateAt(sc, lt) {
    const turns = sc._turns || [];
    if (!turns.length) {
      return {
        activeTurn: null,
        displayTurn: null,
        isSpeakingAudio: false,
        mouthLevel: 0
      };
    }

    let current = turns[0];
    for (const tr of turns) {
      if (lt >= tr.startOffset) current = tr;
    }

    const elapsed = lt - current.startOffset;
    const isSpeakingAudio = elapsed >= 0 && elapsed <= current.speechDur;
    let mouthLevel = 0;
    if (isSpeakingAudio) {
      const mode = $('voiceMode').value;
      if ((mode === 'neural' || mode === 'retro') && current.prepared) {
        mouthLevel = window.StudioAudio.getMouthLevelAt(current.prepared, elapsed);
      } else {
        mouthLevel = 0.25 + 0.65 * Math.abs(Math.sin(lt * 13));
      }
    }

    return {
      activeTurn: isSpeakingAudio ? current : null,
      displayTurn: current,
      isSpeakingAudio,
      mouthLevel
    };
  }

  function renderSingleScene(targetCtx, sc, si, lt, dur, globalT) {
    const W = cv.width;
    const H = cv.height;

    if (!sc) {
      targetCtx.fillStyle = '#12111c';
      targetCtx.fillRect(0, 0, W, H);
      targetCtx.fillStyle = '#9a99b5';
      targetCtx.font = '600 24px system-ui, sans-serif';
      targetCtx.textAlign = 'center';
      targetCtx.fillText('Write a line in the script box to animate characters!', W / 2, H / 2);
      return;
    }

    const isMoving = sc.c1.action === 'walk' || sc.c1.action === 'run' || (sc.c2.enabled && (sc.c2.action === 'walk' || sc.c2.action === 'run'));
    const scrollOffset = isMoving ? lt * ((sc.c1.action === 'run' || sc.c2.action === 'run') ? 210 : 95) : globalT * 18;
    const sitAction = sc.c1.action !== 'idle' ? sc.c1.action : (sc.c2.enabled ? sc.c2.action : 'idle');
    const sitEmotion = sc.c1.action !== 'idle' ? sc.c1.emotion : (sc.c2.enabled ? sc.c2.emotion : sc.c1.emotion);
    const groundY = window.SceneEnvironments.drawEnvironment(targetCtx, sc.env, W, H, globalT, scrollOffset, {
      action: sitAction,
      emotion: sitEmotion,
      lt,
      aiPrompt: $('aiBgEnabled').checked ? sc._aiPrompt : ''
    });

    const baseScale = clamp(Math.min(W, H) / 480, 0.85, 1.75);
    const textMode = $('textMode').value;
    const fontFam = $('font').value;

    if (sc.c1.action === 'celebrate' || (sc.c2.enabled && sc.c2.action === 'celebrate')) {
      window.CharacterEngine.drawConfetti(targetCtx, W, H, globalT, 42);
    }

    const hasTwo = Boolean(sc.c2 && sc.c2.enabled);
    let c1X = hasTwo ? W * 0.34 : W * 0.5;
    if (!hasTwo && isMoving) {
      const enterP = clamp(lt / Math.min(1.6, dur * 0.55));
      c1X = W * (0.28 + 0.22 * easeInOut(enterP));
    }
    const c2X = W * 0.66;

    const turnState = getTurnStateAt(sc, lt);
    const dispTurn = turnState.displayTurn;
    const speakingWho = turnState.activeTurn ? turnState.activeTurn.who : (dispTurn ? dispTurn.who : null);

    const c1Speaking = turnState.isSpeakingAudio && speakingWho === 'c1';
    const c2Speaking = turnState.isSpeakingAudio && speakingWho === 'c2';

    const c1EffectiveAction = c1Speaking && sc.c1.action === 'idle' ? 'talk' : sc.c1.action;
    const c2EffectiveAction = c2Speaking && sc.c2.action === 'idle' ? 'talk' : sc.c2.action;

    if (hasTwo) {
      window.CharacterEngine.drawCharacter(targetCtx, {
        x: c2X,
        groundY,
        scale: baseScale * 0.96,
        facing: -1,
        type: sc.c2.type,
        color: sc.c2.color,
        action: c2EffectiveAction,
        emotion: sc.c2.emotion,
        t: globalT + 0.35,
        lt,
        name: sc.c2.name || '',
        talking: c2Speaking,
        mouthOpen: c2Speaking ? turnState.mouthLevel : 0
      });
    }

    window.CharacterEngine.drawCharacter(targetCtx, {
      x: c1X,
      groundY,
      scale: baseScale,
      facing: 1,
      type: sc.c1.type,
      color: sc.c1.color,
      action: c1EffectiveAction,
      emotion: sc.c1.emotion,
      t: globalT,
      lt,
      name: sc.c1.name || '',
      talking: c1Speaking,
      mouthOpen: c1Speaking ? turnState.mouthLevel : 0
    });

    // Anchor bubble & text to the character assigned that text
    if (dispTurn) {
      const bubbleX = dispTurn.who === 'c2' && hasTwo ? c2X : c1X;
      const bubbleY = groundY - 195 * baseScale;
      const turnElapsed = Math.max(0, lt - dispTurn.startOffset);
      const exitAlpha = clamp((dur - lt) / 0.3);

      if (textMode === 'bubble+sub' || textMode === 'bubble') {
        window.CharacterEngine.drawSpeechBubble(targetCtx, {
          text: dispTurn.text,
          speaker: dispTurn.speaker,
          anchorX: bubbleX,
          anchorY: bubbleY,
          W,
          H,
          progress: turnElapsed,
          fontFam,
          scale: baseScale
        });
      }

      if (textMode === 'kinetic') {
        window.CharacterEngine.drawKineticTitle(targetCtx, dispTurn.text, W, H, turnElapsed, Math.max(1.2, dispTurn.speechDur + 0.5), fontFam);
      }

      if (textMode === 'bubble+sub' || textMode === 'sub') {
        window.CharacterEngine.drawSubtitles(targetCtx, dispTurn.text, dispTurn.speaker, W, H, fontFam, exitAlpha);
      }
    }

    if (textMode !== 'none') {
      targetCtx.save();
      targetCtx.fillStyle = 'rgba(255,255,255,0.68)';
      targetCtx.font = `600 ${Math.round(Math.min(W, H) * 0.025)}px ${fontFam}`;
      targetCtx.textAlign = 'right';
      targetCtx.shadowColor = 'rgba(0,0,0,0.5)';
      targetCtx.shadowBlur = 6;
      targetCtx.fillText(`${si + 1} / ${scenes.length}`, W - 18, Math.max(24, H * 0.04));
      targetCtx.restore();
    }
  }

  function drawAt(t) {
    const W = cv.width;
    const H = cv.height;

    if (!scenes.length) {
      renderSingleScene(ctx, null, 0, 0, 1, t);
      return;
    }

    const { index: si, lt, dur } = findSceneAt(t);
    const transitionType = $('transition').value;
    const transDur = Math.min(0.42, dur * 0.25);

    if (si > 0 && lt < transDur && transitionType !== 'cut') {
      const p = easeInOut(clamp(lt / transDur));
      const prevIdx = si - 1;
      const prevDur = timeline[prevIdx].dur;

      renderSingleScene(bufCtx, scenes[prevIdx], prevIdx, prevDur - 0.02, prevDur, Math.max(0, timeline[prevIdx].end - 0.02));
      renderSingleScene(ctx, scenes[si], si, lt, dur, t);

      if (transitionType === 'fade') {
        ctx.save();
        ctx.globalAlpha = 1 - p;
        ctx.drawImage(bufCv, 0, 0);
        ctx.restore();
      } else if (transitionType === 'slide') {
        ctx.save();
        ctx.drawImage(bufCv, -W * p, 0);
        ctx.restore();
      } else if (transitionType === 'zoom') {
        ctx.save();
        ctx.globalAlpha = 1 - p;
        const z = 1 + p * 0.16;
        ctx.translate(W / 2, H / 2);
        ctx.scale(z, z);
        ctx.drawImage(bufCv, -W / 2, -H / 2);
        ctx.restore();
      }
    } else {
      renderSingleScene(ctx, scenes[si], si, lt, dur, t);
    }

    if ($('textMode').value !== 'none' && totalDur > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(0, H - 5, W, 5);
      ctx.fillStyle = '#8b73ff';
      ctx.fillRect(0, H - 5, W * clamp(t / totalDur), 5);
    }
  }

  function onEnterScene(si, ltInScene = 0) {
    const sc = scenes[si];
    if (!sc) return;
    if (si !== selectedIdx) {
      selectedIdx = si;
      renderSceneTabs();
      syncInspector();
    }

    window.StudioAudio.stopSpeech();
    clearBrowserTimers();
    window.StudioAudio.playSceneSFX(sc.c1.action, $('sfxEnabled').checked);

    const voiceMode = $('voiceMode').value;
    if (voiceMode === 'none') return;

    const videoLang = $('videoLang').value;
    const turns = sc._turns || [];

    for (const tr of turns) {
      const delay = tr.startOffset - ltInScene;
      if (delay < -0.25) continue;
      if ((voiceMode === 'neural' || voiceMode === 'retro') && tr.prepared) {
        window.StudioAudio.playPreparedSpeech(tr.prepared, Math.max(0, delay));
      } else if (voiceMode === 'browser' || (voiceMode === 'neural' && !tr.prepared && !recording)) {
        const ms = Math.max(0, delay * 1000);
        if (ms <= 20) {
          window.StudioAudio.speakBrowserTTS(tr.text, tr.charType, tr.charName, tr.slot, videoLang);
        } else {
          const tid = setTimeout(() => {
            if (playing && !recording) {
              window.StudioAudio.speakBrowserTTS(tr.text, tr.charType, tr.charName, tr.slot, videoLang);
            }
          }, ms);
          browserTimers.push(tid);
        }
      }
    }
  }

  function stopPlayback() {
    playing = false;
    cancelAnimationFrame(rafId);
    clearBrowserTimers();
    window.StudioAudio.stopSpeech();
    window.StudioAudio.stopMusic();
    $('play').textContent = '▶ Play';
  }

  function startPlayback(fromStart = false, onComplete = null) {
    if (!scenes.length) {
      $('status').textContent = 'Add some text to the script first.';
      if (onComplete) onComplete(false);
      return;
    }

    if (fromStart || currentTime >= totalDur - 0.05) {
      currentTime = 0;
    }

    window.StudioAudio.ensureContext();
    window.StudioAudio.startMusic($('musicStyle').value);

    playing = true;
    $('play').textContent = '⏸ Pause';
    lastSceneEntered = -1;

    let prevNow = performance.now();

    function frame(now) {
      if (!playing) return;
      const dt = Math.min(0.1, (now - prevNow) / 1000);
      prevNow = now;
      currentTime += dt;

      const { index: si, lt } = findSceneAt(currentTime);
      if (si !== lastSceneEntered) {
        lastSceneEntered = si;
        onEnterScene(si, lt);
      }

      drawAt(currentTime);
      updateTimelineUI();

      if (recording) {
        $('exportProgressFill').style.width = `${clamp(currentTime / totalDur) * 100}%`;
      }

      if (currentTime >= totalDur) {
        currentTime = totalDur;
        updateTimelineUI();
        stopPlayback();
        if (onComplete) onComplete(true);
        return;
      }

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);
  }

  async function prepareAssetsBeforeRun() {
    $('play').disabled = true;
    $('rec').disabled = true;

    const videoLang = $('videoLang').value;
    const shouldTranslate = videoLang !== 'auto' && $('autoTranslate').checked;

    if (shouldTranslate) {
      $('status').textContent = 'Translating character lines…';
      for (const sc of scenes) {
        if (sc._origC1Text === undefined) sc._origC1Text = sc.c1.text;
        if (sc._origC2Text === undefined) sc._origC2Text = sc.c2.text;
        if (sc._origC1Text) {
          sc.c1.text = await window.StudioAudio.translateText(sc._origC1Text, videoLang);
        }
        if (sc.c2.enabled && sc._origC2Text) {
          sc.c2.text = await window.StudioAudio.translateText(sc._origC2Text, videoLang);
        }
        sc.text = sc.c1.text || sc.c2.text || '';
      }
      rebuildTimeline();
    }

    const tasks = [];
    if ($('voiceMode').value === 'neural') {
      for (const sc of scenes) {
        for (const tr of (sc._turns || [])) {
          if (!tr.prepared) tasks.push({ kind: 'voice', tr });
        }
      }
    }

    const aiTasks = [];
    if ($('aiBgEnabled').checked) {
      for (const sc of scenes) {
        if (sc._aiPrompt && !window.SceneEnvironments.getCachedAIImage(sc._aiPrompt, cv.width, cv.height)) {
          aiTasks.push({ prompt: sc._aiPrompt, env: sc.env });
        }
      }
    }

    const totalAssets = tasks.length + aiTasks.length;
    let done = 0;

    if (aiTasks.length) {
      $('status').textContent = `Generating AI realistic backgrounds (${aiTasks.length}) & voices…`;
    }

    const aiPromises = aiTasks.map(item =>
      window.SceneEnvironments.preloadAIImage(item.prompt, cv.width, cv.height, item.env).then(res => {
        done++;
        if (totalAssets > 0) {
          $('status').textContent = `Preparing AI scenes & real voices… (${done}/${totalAssets})`;
        }
        return res;
      })
    );

    let voiceOk = tasks.length === 0;
    const voicePromise = (async () => {
      for (const item of tasks) {
        const prep = await window.StudioAudio.prepareNeuralSpeech(item.tr.text, item.tr.voiceId);
        if (prep) voiceOk = true;
        done++;
        $('status').textContent = `Preparing AI scenes & real voices… (${done}/${totalAssets})`;
      }
    })();

    await Promise.all([voicePromise, ...aiPromises]);

    rebuildTimeline();
    renderSceneTabs();
    syncInspector();
    renderTimelineTicks();
    updateTimelineUI();
    drawAt(currentTime);

    $('play').disabled = false;
    $('rec').disabled = false;

    if ($('voiceMode').value === 'neural' && tasks.length > 0 && !voiceOk) {
      $('status').textContent = 'Neural TTS API unreachable locally; using Browser Natural Voices for preview.';
      return false;
    }
    $('status').textContent = '';
    return true;
  }

  // Transport & Timeline events
  $('play').onclick = async () => {
    if (recording) return;
    $('status').textContent = '';
    if (playing) {
      stopPlayback();
      return;
    }
    window.StudioAudio.ensureContext();
    await prepareAssetsBeforeRun();
    startPlayback(false);
  };

  $('restartBtn').onclick = () => {
    if (recording) return;
    currentTime = 0;
    lastSceneEntered = -1;
    drawAt(0);
    updateTimelineUI();
    if (playing) {
      stopPlayback();
      startPlayback(true);
    }
  };

  $('prevScene').onclick = () => {
    if (recording || !timeline.length) return;
    const { index } = findSceneAt(currentTime);
    const target = Math.max(0, index - 1);
    currentTime = timeline[target].start + 0.01;
    selectedIdx = target;
    lastSceneEntered = -1;
    renderSceneTabs();
    syncInspector();
    drawAt(currentTime);
    updateTimelineUI();
  };

  $('nextScene').onclick = () => {
    if (recording || !timeline.length) return;
    const { index } = findSceneAt(currentTime);
    const target = Math.min(timeline.length - 1, index + 1);
    currentTime = timeline[target].start + 0.01;
    selectedIdx = target;
    lastSceneEntered = -1;
    renderSceneTabs();
    syncInspector();
    drawAt(currentTime);
    updateTimelineUI();
  };

  let scrubbing = false;
  function scrubFromClientX(clientX) {
    if (!totalDur || recording) return;
    const rect = $('timelineTrack').getBoundingClientRect();
    const frac = clamp((clientX - rect.left) / rect.width);
    currentTime = frac * totalDur;
    const { index } = findSceneAt(currentTime);
    if (index !== selectedIdx) {
      selectedIdx = index;
      renderSceneTabs();
      syncInspector();
    }
    drawAt(currentTime);
    updateTimelineUI();
  }

  $('timelineTrack').addEventListener('pointerdown', e => {
    scrubbing = true;
    $('timelineTrack').setPointerCapture(e.pointerId);
    if (playing) stopPlayback();
    scrubFromClientX(e.clientX);
  });
  $('timelineTrack').addEventListener('pointermove', e => {
    if (scrubbing) scrubFromClientX(e.clientX);
  });
  $('timelineTrack').addEventListener('pointerup', () => {
    scrubbing = false;
  });

  $('snapBtn').onclick = () => {
    const a = document.createElement('a');
    a.download = `character-scene-${selectedIdx + 1}.png`;
    a.href = cv.toDataURL('image/png');
    a.click();
    $('status').textContent = 'Saved current frame as PNG.';
  };

  $('rec').onclick = async () => {
    if (recording) return;
    if (!window.MediaRecorder || !cv.captureStream) {
      $('status').textContent = 'Video recording (MediaRecorder) is not supported in this browser.';
      return;
    }

    syncFromScript(true);
    if (!scenes.length) {
      $('status').textContent = 'Add at least one line to your script first.';
      return;
    }

    stopPlayback();
    window.StudioAudio.ensureContext();
    await prepareAssetsBeforeRun();

    recording = true;
    $('rec').disabled = true;
    $('play').disabled = true;
    $('exportProgress').classList.add('show');
    $('exportProgressFill').style.width = '0%';
    $('status').textContent = 'Rendering animated character video with voices in real time…';

    const fps = +$('fps').value || 30;
    const canvasStream = cv.captureStream(fps);
    const hasAnyAudio = $('musicStyle').value !== 'none' || $('sfxEnabled').checked || $('voiceMode').value !== 'none';
    const audioStream = hasAnyAudio ? window.StudioAudio.getExportStream() : null;

    let combinedStream;
    if (audioStream && audioStream.getAudioTracks().length > 0) {
      combinedStream = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...audioStream.getAudioTracks()
      ]);
    } else {
      combinedStream = canvasStream;
    }

    const mimeCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
      'video/mp4'
    ];
    const mimeType = mimeCandidates.find(t => {
      try {
        return MediaRecorder.isTypeSupported(t);
      } catch (_) {
        return false;
      }
    });

    const chunks = [];
    let recorder;
    try {
      recorder = new MediaRecorder(
        combinedStream,
        mimeType ? { mimeType, videoBitsPerSecond: 6000000 } : {}
      );
    } catch (_) {
      recorder = new MediaRecorder(canvasStream);
    }

    recorder.ondataavailable = e => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      recording = false;
      $('rec').disabled = false;
      $('play').disabled = false;
      $('exportProgress').classList.remove('show');

      if (lastObjectUrl) URL.revokeObjectURL(lastObjectUrl);
      const outType = (mimeType && mimeType.includes('mp4')) ? 'video/mp4' : 'video/webm';
      const ext = outType === 'video/mp4' ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: outType });
      lastObjectUrl = URL.createObjectURL(blob);

      $('vid').src = lastObjectUrl;
      $('dl').href = lastObjectUrl;
      $('dl').download = `character-story.${ext}`;
      $('out').style.display = 'block';
      const mb = (blob.size / (1024 * 1024)).toFixed(2);
      $('exportMetaBadge').textContent = `${ext.toUpperCase()} • ${mb} MB`;
      $('status').textContent = 'Done! Your character video with voices is ready below.';
    };

    recorder.start(200);
    startPlayback(true, () => {
      setTimeout(() => {
        if (recorder.state !== 'inactive') recorder.stop();
      }, 280);
    });
  };

  function updateSelectedScene(mutator) {
    const sc = scenes[selectedIdx];
    if (!sc) return;
    mutator(sc);
    sc.manual = true;
    sc.text = sc.c1.text || sc.c2.text || '';
    sc.speaker = sc.c1.text ? sc.c1.name : sc.c2.name;
    rebuildTimeline();
    renderSceneTabs();
    syncInspector();
    renderTimelineTicks();
    if (!playing) {
      drawAt(currentTime);
      updateTimelineUI();
    }
  }

  $('scEnv').onchange = () => updateSelectedScene(sc => { sc.env = $('scEnv').value; });
  $('scDur').onchange = () => updateSelectedScene(sc => { sc.duration = +$('scDur').value; });
  $('c1Text').oninput = () => updateSelectedScene(sc => {
    sc.c1.text = $('c1Text').value;
    sc._origC1Text = sc.c1.text;
  });
  $('c1Type').onchange = () => updateSelectedScene(sc => { sc.c1.type = $('c1Type').value; });
  $('c1Color').oninput = () => updateSelectedScene(sc => { sc.c1.color = $('c1Color').value; });
  $('c1Action').onchange = () => updateSelectedScene(sc => { sc.c1.action = $('c1Action').value; });
  $('c1Emotion').onchange = () => updateSelectedScene(sc => { sc.c1.emotion = $('c1Emotion').value; });
  $('c1Voice').onchange = () => updateSelectedScene(sc => { sc.c1.voice = $('c1Voice').value; });

  $('c2Enabled').onchange = () => {
    updateSelectedScene(sc => {
      sc.c2.enabled = $('c2Enabled').checked;
    });
  };
  $('c2Text').oninput = () => updateSelectedScene(sc => {
    sc.c2.text = $('c2Text').value;
    sc._origC2Text = sc.c2.text;
  });
  $('c2Type').onchange = () => updateSelectedScene(sc => { sc.c2.type = $('c2Type').value; });
  $('c2Color').oninput = () => updateSelectedScene(sc => { sc.c2.color = $('c2Color').value; });
  $('c2Action').onchange = () => updateSelectedScene(sc => { sc.c2.action = $('c2Action').value; });
  $('c2Emotion').onchange = () => updateSelectedScene(sc => { sc.c2.emotion = $('c2Emotion').value; });
  $('c2Voice').onchange = () => updateSelectedScene(sc => { sc.c2.voice = $('c2Voice').value; });

  $('reparseBtn').onclick = () => {
    if (playing) stopPlayback();
    syncFromScript(false);
    $('status').textContent = 'Re-detected characters, dialogue, actions, and scenes from your script.';
  };

  $('presetSelect').onchange = () => {
    const key = $('presetSelect').value;
    if (!key) return;
    if (playing) stopPlayback();
    if (key === 'hindi_story' || key === 'kannada_story') {
      $('videoLang').value = 'auto';
    }
    $('txt').value = window.StoryParser.PRESETS[key] || '';
    selectedIdx = 0;
    currentTime = 0;
    syncFromScript(false);
    $('presetSelect').value = '';
    $('status').textContent = 'Loaded preset story! Press ▶ Play to watch & hear the characters.';
  };

  $('themeToggle').onclick = () => {
    const root = document.documentElement;
    const cur = root.getAttribute('data-theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const next = cur ? (cur === 'dark' ? 'light' : 'dark') : (prefersDark ? 'light' : 'dark');
    root.setAttribute('data-theme', next);
  };

  ['txt', 'ratio', 'textMode', 'transition', 'font', 'dur', 'voiceMode', 'fitSpeech', 'videoLang', 'aiBgEnabled', 'autoTranslate'].forEach(id => {
    $(id).addEventListener('input', () => {
      if (playing && (id === 'txt' || id === 'voiceMode' || id === 'videoLang')) stopPlayback();
      if (id === 'videoLang' && $('videoLang').value === 'auto') {
        for (const sc of scenes) {
          if (sc._origC1Text !== undefined) sc.c1.text = sc._origC1Text;
          if (sc._origC2Text !== undefined) sc.c2.text = sc._origC2Text;
          sc.text = sc.c1.text || sc.c2.text || '';
        }
      }
      syncFromScript(true);
    });
  });

  $('musicStyle').addEventListener('change', () => {
    if (playing) window.StudioAudio.startMusic($('musicStyle').value);
  });

  initDropdowns();
  syncFromScript(false);
})();
