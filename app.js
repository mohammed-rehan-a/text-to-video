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

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const easeInOut = p => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);

  function formatTime(sec) {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const rem = s - m * 60;
    return `${String(m).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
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
    populateSelect($('c2Type'), P.CHARACTER_TYPES);
    populateSelect($('c2Action'), P.ACTIONS);
    populateSelect($('c2Emotion'), P.EMOTIONS);
  }

  function rebuildTimeline() {
    timeline = [];
    let acc = 0;
    for (const sc of scenes) {
      const d = sc.duration > 0 ? sc.duration : globalDur;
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
      const label = sc.speaker ? `${idx + 1}. ${sc.speaker}` : `Scene ${idx + 1}`;
      btn.textContent = label;
      btn.title = sc.rawLine;
      btn.onclick = () => {
        selectedIdx = idx;
        renderSceneTabs();
        syncInspector();
        if (!playing && timeline[idx]) {
          currentTime = timeline[idx].start + 0.45;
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
    $('inspTitle').textContent = `Scene ${selectedIdx + 1}`;
    $('inspSpeakerHint').textContent = sc.text.length > 38 ? sc.text.slice(0, 38) + '…' : sc.text;

    $('scEnv').value = sc.env;
    $('scDur').value = String(sc.duration || 0);

    $('c1Type').value = sc.c1.type;
    $('c1Color').value = sc.c1.color;
    $('c1Action').value = sc.c1.action;
    $('c1Emotion').value = sc.c1.emotion;

    $('c2Enabled').checked = Boolean(sc.c2.enabled);
    $('c2Controls').style.display = sc.c2.enabled ? 'block' : 'none';
    $('c2Type').value = sc.c2.type;
    $('c2Color').value = sc.c2.color;
    $('c2Action').value = sc.c2.action;
    $('c2Emotion').value = sc.c2.emotion;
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

    const isMoving = sc.c1.action === 'walk' || sc.c1.action === 'run';
    const scrollOffset = isMoving ? lt * (sc.c1.action === 'run' ? 210 : 95) : globalT * 18;
    const groundY = window.SceneEnvironments.drawEnvironment(targetCtx, sc.env, W, H, globalT, scrollOffset);

    const baseScale = clamp(Math.min(W, H) / 480, 0.85, 1.75);
    const textMode = $('textMode').value;
    const fontFam = $('font').value;

    // Celebrate confetti behind/around characters
    if (sc.c1.action === 'celebrate' || (sc.c2.enabled && sc.c2.action === 'celebrate')) {
      window.CharacterEngine.drawConfetti(targetCtx, W, H, globalT, 42);
    }

    // Character positioning
    const hasTwo = Boolean(sc.c2 && sc.c2.enabled);
    let c1X = hasTwo ? W * 0.34 : W * 0.5;
    if (!hasTwo && isMoving) {
      const enterP = clamp(lt / Math.min(1.6, dur * 0.55));
      c1X = W * (0.28 + 0.22 * easeInOut(enterP));
    }

    // Draw Character 2 first if enabled
    if (hasTwo) {
      const c2X = W * 0.66;
      window.CharacterEngine.drawCharacter(targetCtx, {
        x: c2X,
        groundY,
        scale: baseScale * 0.96,
        facing: -1,
        type: sc.c2.type,
        color: sc.c2.color,
        action: sc.c2.action,
        emotion: sc.c2.emotion,
        t: globalT + 0.35,
        lt,
        name: sc.c2.name || ''
      });
    }

    // Draw Lead Character (c1)
    const isSpeaking = textMode === 'bubble+sub' || textMode === 'bubble' || sc.c1.action === 'talk';
    window.CharacterEngine.drawCharacter(targetCtx, {
      x: c1X,
      groundY,
      scale: baseScale,
      facing: 1,
      type: sc.c1.type,
      color: sc.c1.color,
      action: sc.c1.action,
      emotion: sc.c1.emotion,
      t: globalT,
      lt,
      name: sc.c1.name || sc.speaker || '',
      talking: isSpeaking && lt < dur * 0.85
    });

    // Text / Captions Overlays
    const bubbleAnchorY = groundY - 195 * baseScale;
    const exitAlpha = clamp((dur - lt) / 0.3);

    if (textMode === 'bubble+sub' || textMode === 'bubble') {
      window.CharacterEngine.drawSpeechBubble(targetCtx, {
        text: sc.text,
        speaker: sc.speaker,
        anchorX: c1X,
        anchorY: bubbleAnchorY,
        W,
        H,
        progress: lt,
        fontFam,
        scale: baseScale
      });
    }

    if (textMode === 'kinetic') {
      window.CharacterEngine.drawKineticTitle(targetCtx, sc.text, W, H, lt, dur, fontFam);
    }

    if (textMode === 'bubble+sub' || textMode === 'sub') {
      window.CharacterEngine.drawSubtitles(targetCtx, sc.text, sc.speaker, W, H, fontFam, exitAlpha);
    }

    // Subtle scene badge top-right (except in pure no-text mode)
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

      // Render outgoing scene to buffer
      renderSingleScene(bufCtx, scenes[prevIdx], prevIdx, prevDur - 0.02, prevDur, Math.max(0, timeline[prevIdx].end - 0.02));

      // Render incoming scene to main canvas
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

    // Subtle bottom playback progress hairline inside video
    if ($('textMode').value !== 'none' && totalDur > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(0, H - 5, W, 5);
      ctx.fillStyle = '#8b73ff';
      ctx.fillRect(0, H - 5, W * clamp(t / totalDur), 5);
    }
  }

  function onEnterScene(si) {
    const sc = scenes[si];
    if (!sc) return;
    if (si !== selectedIdx) {
      selectedIdx = si;
      renderSceneTabs();
      syncInspector();
    }
    window.StudioAudio.playSceneSFX(sc.c1.action, $('sfxEnabled').checked);
    window.StudioAudio.speakLine(sc.text, $('ttsEnabled').checked && !recording);
  }

  function stopPlayback() {
    playing = false;
    cancelAnimationFrame(rafId);
    window.StudioAudio.stopMusic();
    window.StudioAudio.stopVoiceover();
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

      const { index: si } = findSceneAt(currentTime);
      if (si !== lastSceneEntered) {
        lastSceneEntered = si;
        onEnterScene(si);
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

  // Transport & Timeline events
  $('play').onclick = () => {
    if (recording) return;
    $('status').textContent = '';
    if (playing) {
      stopPlayback();
    } else {
      startPlayback(false);
    }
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

  // Timeline scrubbing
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

  // Snapshot PNG
  $('snapBtn').onclick = () => {
    const a = document.createElement('a');
    a.download = `character-scene-${selectedIdx + 1}.png`;
    a.href = cv.toDataURL('image/png');
    a.click();
    $('status').textContent = 'Saved current frame as PNG.';
  };

  // Export Video (Canvas + Web Audio)
  $('rec').onclick = () => {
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
    recording = true;
    $('rec').disabled = true;
    $('play').disabled = true;
    $('exportProgress').classList.add('show');
    $('exportProgressFill').style.width = '0%';
    $('status').textContent = 'Rendering animated character video in real time…';

    const fps = +$('fps').value || 30;
    const canvasStream = cv.captureStream(fps);
    const audioStream = ($('musicStyle').value !== 'none' || $('sfxEnabled').checked)
      ? window.StudioAudio.getExportStream()
      : null;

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
      $('status').textContent = 'Done! Your character video is ready to play and download below.';
    };

    recorder.start(200);
    startPlayback(true, () => {
      setTimeout(() => {
        if (recorder.state !== 'inactive') recorder.stop();
      }, 250);
    });
  };

  // Inspector edits
  function updateSelectedScene(mutator) {
    const sc = scenes[selectedIdx];
    if (!sc) return;
    mutator(sc);
    sc.manual = true;
    rebuildTimeline();
    renderSceneTabs();
    renderTimelineTicks();
    if (!playing) {
      drawAt(currentTime);
      updateTimelineUI();
    }
  }

  $('scEnv').onchange = () => updateSelectedScene(sc => { sc.env = $('scEnv').value; });
  $('scDur').onchange = () => updateSelectedScene(sc => { sc.duration = +$('scDur').value; });
  $('c1Type').onchange = () => updateSelectedScene(sc => { sc.c1.type = $('c1Type').value; });
  $('c1Color').oninput = () => updateSelectedScene(sc => { sc.c1.color = $('c1Color').value; });
  $('c1Action').onchange = () => updateSelectedScene(sc => { sc.c1.action = $('c1Action').value; });
  $('c1Emotion').onchange = () => updateSelectedScene(sc => { sc.c1.emotion = $('c1Emotion').value; });

  $('c2Enabled').onchange = () => {
    updateSelectedScene(sc => {
      sc.c2.enabled = $('c2Enabled').checked;
    });
    syncInspector();
  };
  $('c2Type').onchange = () => updateSelectedScene(sc => { sc.c2.type = $('c2Type').value; });
  $('c2Color').oninput = () => updateSelectedScene(sc => { sc.c2.color = $('c2Color').value; });
  $('c2Action').onchange = () => updateSelectedScene(sc => { sc.c2.action = $('c2Action').value; });
  $('c2Emotion').onchange = () => updateSelectedScene(sc => { sc.c2.emotion = $('c2Emotion').value; });

  $('reparseBtn').onclick = () => {
    if (playing) stopPlayback();
    syncFromScript(false);
    $('status').textContent = 'Re-detected characters, actions, and scenes from your script.';
  };

  // Presets & global controls
  $('presetSelect').onchange = () => {
    const key = $('presetSelect').value;
    if (!key) return;
    if (playing) stopPlayback();
    $('txt').value = window.StoryParser.PRESETS[key] || '';
    selectedIdx = 0;
    currentTime = 0;
    syncFromScript(false);
    $('presetSelect').value = '';
    $('status').textContent = 'Loaded preset story! Press ▶ Play to watch.';
  };

  $('themeToggle').onclick = () => {
    const root = document.documentElement;
    const cur = root.getAttribute('data-theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const next = cur ? (cur === 'dark' ? 'light' : 'dark') : (prefersDark ? 'light' : 'dark');
    root.setAttribute('data-theme', next);
  };

  ['txt', 'ratio', 'textMode', 'transition', 'font', 'dur'].forEach(id => {
    $(id).addEventListener('input', () => {
      if (playing && id === 'txt') stopPlayback();
      syncFromScript(true);
    });
  });

  $('musicStyle').addEventListener('change', () => {
    if (playing) window.StudioAudio.startMusic($('musicStyle').value);
  });

  // Boot
  initDropdowns();
  syncFromScript(false);
})();
