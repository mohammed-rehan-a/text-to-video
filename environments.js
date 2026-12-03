(function (global) {
  'use strict';

  function seeded(i) {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function drawStars(ctx, W, H, t, count, maxY) {
    for (let i = 0; i < count; i++) {
      const sx = seeded(i + 1) * W;
      const sy = seeded(i + 101) * maxY;
      const r = 1 + seeded(i + 201) * 2.2;
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (1.8 + seeded(i + 301) * 2.5) + i));
      ctx.fillStyle = `rgba(255,255,255,${tw.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCloud(ctx, x, y, scale, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.arc(24, -8, 32, 0, Math.PI * 2);
    ctx.arc(54, -2, 24, 0, Math.PI * 2);
    ctx.arc(26, 10, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawAurora(ctx, W, H, t, groundY) {
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, '#070b24');
    sky.addColorStop(0.55, '#121844');
    sky.addColorStop(1, '#1d2d58');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    drawStars(ctx, W, H, t, 55, groundY * 0.78);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const ribbons = [
      { y: H * 0.22, amp: H * 0.06, c1: 'rgba(0,255,190,0.22)', c2: 'rgba(108,76,255,0.0)' },
      { y: H * 0.30, amp: H * 0.05, c1: 'rgba(110,160,255,0.20)', c2: 'rgba(0,229,255,0.0)' }
    ];
    ribbons.forEach((rb, idx) => {
      const grad = ctx.createLinearGradient(0, rb.y - 80, 0, rb.y + 110);
      grad.addColorStop(0, rb.c2);
      grad.addColorStop(0.5, rb.c1);
      grad.addColorStop(1, rb.c2);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, rb.y + 120);
      for (let x = 0; x <= W; x += W / 18) {
        const yOff = Math.sin(x * 0.006 + t * (0.9 + idx * 0.3) + idx) * rb.amp;
        ctx.lineTo(x, rb.y + yOff);
      }
      ctx.lineTo(W, rb.y + 140);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();

    ctx.fillStyle = '#0e1736';
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    const peaks = [0, 0.14, 0.28, 0.44, 0.58, 0.74, 0.88, 1];
    const heights = [0.68, 0.54, 0.64, 0.49, 0.62, 0.52, 0.65, 0.7];
    peaks.forEach((px, i) => ctx.lineTo(W * px, H * heights[i]));
    ctx.lineTo(W, groundY);
    ctx.closePath();
    ctx.fill();

    const gnd = ctx.createLinearGradient(0, groundY, 0, H);
    gnd.addColorStop(0, '#16284c');
    gnd.addColorStop(1, '#0b1224');
    ctx.fillStyle = gnd;
    ctx.fillRect(0, groundY, W, H - groundY);

    for (let i = 0; i < 14; i++) {
      const fx = ((seeded(i + 9) * W + t * (12 + (i % 4) * 5)) % (W + 40)) - 20;
      const fy = groundY - 20 - seeded(i + 50) * (H * 0.28) + Math.sin(t * 2 + i) * 10;
      const a = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * 3 + i * 2));
      ctx.fillStyle = `rgba(120, 255, 220, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCity(ctx, W, H, t, groundY, scrollOffset) {
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, '#100c2a');
    sky.addColorStop(0.6, '#2b1954');
    sky.addColorStop(1, '#58287f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    drawStars(ctx, W, H, t, 30, groundY * 0.45);

    ctx.fillStyle = 'rgba(255, 236, 179, 0.9)';
    ctx.beginPath();
    ctx.arc(W * 0.82, H * 0.18, Math.min(W, H) * 0.055, 0, Math.PI * 2);
    ctx.fill();

    const layers = [
      { count: 14, speed: 0.18, color: '#1b143b', maxH: H * 0.46, winAlpha: 0.18 },
      { count: 11, speed: 0.35, color: '#261b50', maxH: H * 0.36, winAlpha: 0.38 }
    ];

    layers.forEach((layer, li) => {
      const bw = W / (layer.count - 2);
      for (let i = -1; i < layer.count + 1; i++) {
        const idx = i + li * 40;
        const bh = layer.maxH * (0.45 + seeded(idx + 5) * 0.55);
        const shift = (scrollOffset * layer.speed) % bw;
        const bx = i * bw - shift;
        const by = groundY - bh;
        ctx.fillStyle = layer.color;
        ctx.fillRect(bx, by, bw - 4, bh);

        ctx.fillStyle = `rgba(125, 249, 255, ${layer.winAlpha})`;
        const cols = 3;
        const rows = Math.floor(bh / 26);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (seeded(idx * 17 + r * 7 + c) > 0.45) {
              ctx.fillRect(bx + 8 + c * ((bw - 20) / cols), by + 10 + r * 24, 8, 12);
            }
          }
        }
      }
    });

    ctx.fillStyle = '#18182e';
    ctx.fillRect(0, groundY, W, H - groundY);
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(0, groundY, W, 3);

    ctx.fillStyle = 'rgba(255, 209, 102, 0.55)';
    const dashW = 48;
    const gap = 80;
    const dashShift = (t * 140 + scrollOffset * 1.2) % (dashW + gap);
    for (let x = -dashW; x < W + dashW; x += dashW + gap) {
      ctx.fillRect(x - dashShift, groundY + (H - groundY) * 0.52, dashW, 5);
    }
  }

  function drawForest(ctx, W, H, t, groundY, scrollOffset) {
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, '#5ec8ff');
    sky.addColorStop(0.7, '#aee4ff');
    sky.addColorStop(1, '#dff7ff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    const sunX = W * 0.16;
    const sunY = H * 0.17;
    const sunR = Math.min(W, H) * 0.07;
    const sg = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 2.2);
    sg.addColorStop(0, 'rgba(255, 240, 140, 0.95)');
    sg.addColorStop(0.5, 'rgba(255, 215, 90, 0.35)');
    sg.addColorStop(1, 'rgba(255, 215, 90, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 2.2, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 4; i++) {
      const cx = ((seeded(i + 10) * W + t * (14 + i * 4)) % (W + 160)) - 80;
      const cy = H * (0.13 + (i % 3) * 0.08);
      drawCloud(ctx, cx, cy, 0.8 + (i % 2) * 0.3, 0.82);
    }

    ctx.fillStyle = '#7ad17b';
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    for (let x = 0; x <= W; x += W / 16) {
      ctx.lineTo(x, groundY - 45 - Math.sin(x * 0.005 + 1.2) * 35);
    }
    ctx.lineTo(W, groundY);
    ctx.closePath();
    ctx.fill();

    const treeCount = 7;
    const spacing = W / treeCount;
    for (let i = 0; i <= treeCount + 1; i++) {
      const shift = (scrollOffset * 0.45) % spacing;
      const tx = i * spacing - shift;
      const th = H * (0.14 + seeded(i + 33) * 0.08);
      const sway = Math.sin(t * 1.6 + i) * 4;
      ctx.fillStyle = '#7b5333';
      ctx.fillRect(tx - 7, groundY - th * 0.5, 14, th * 0.5);
      ctx.fillStyle = i % 2 === 0 ? '#2f9e59' : '#3bb268';
      ctx.beginPath();
      ctx.arc(tx + sway, groundY - th * 0.72, th * 0.38, 0, Math.PI * 2);
      ctx.arc(tx - th * 0.22 + sway, groundY - th * 0.55, th * 0.28, 0, Math.PI * 2);
      ctx.arc(tx + th * 0.22 + sway, groundY - th * 0.55, th * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }

    const gnd = ctx.createLinearGradient(0, groundY, 0, H);
    gnd.addColorStop(0, '#46b85a');
    gnd.addColorStop(1, '#267839');
    ctx.fillStyle = gnd;
    ctx.fillRect(0, groundY, W, H - groundY);
  }

  function drawSpace(ctx, W, H, t, groundY) {
    const sky = ctx.createLinearGradient(0, 0, W, H);
    sky.addColorStop(0, '#050314');
    sky.addColorStop(0.5, '#12082e');
    sky.addColorStop(1, '#1d0b3d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const ng = ctx.createRadialGradient(W * 0.3, H * 0.35, 10, W * 0.3, H * 0.35, Math.min(W, H) * 0.55);
    ng.addColorStop(0, 'rgba(138, 43, 226, 0.24)');
    ng.addColorStop(1, 'rgba(138, 43, 226, 0)');
    ctx.fillStyle = ng;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    drawStars(ctx, W, H, t, 85, groundY);

    const px = W * 0.78;
    const py = H * 0.24 + Math.sin(t * 0.7) * 6;
    const pr = Math.min(W, H) * 0.085;
    ctx.save();
    ctx.translate(px, py);
    const pg = ctx.createLinearGradient(-pr, -pr, pr, pr);
    pg.addColorStop(0, '#ff9f43');
    pg.addColorStop(1, '#ee5253');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(0, 0, pr, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 220, 160, 0.7)';
    ctx.lineWidth = Math.max(4, pr * 0.14);
    ctx.rotate(-0.3);
    ctx.beginPath();
    ctx.ellipse(0, 0, pr * 1.75, pr * 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const cycle = t % 4.5;
    if (cycle < 0.7) {
      const p = cycle / 0.7;
      const sx = W * (0.2 + p * 0.55);
      const sy = H * (0.08 + p * 0.22);
      ctx.strokeStyle = `rgba(255,255,255,${(1 - p).toFixed(2)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 45, sy - 18);
      ctx.stroke();
    }

    const gnd = ctx.createLinearGradient(0, groundY, 0, H);
    gnd.addColorStop(0, '#393857');
    gnd.addColorStop(1, '#1d1c33');
    ctx.fillStyle = gnd;
    ctx.fillRect(0, groundY, W, H - groundY);

    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let i = 0; i < 5; i++) {
      const cx = W * (0.12 + i * 0.2);
      const cy = groundY + (H - groundY) * (0.35 + (i % 2) * 0.25);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 38, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSunset(ctx, W, H, t, groundY) {
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, '#2c1654');
    sky.addColorStop(0.45, '#b8336a');
    sky.addColorStop(0.85, '#ff7b54');
    sky.addColorStop(1, '#ffd166');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    const sunY = groundY * 0.72;
    const sunR = Math.min(W, H) * 0.11;
    ctx.fillStyle = 'rgba(255, 228, 122, 0.92)';
    ctx.beginPath();
    ctx.arc(W * 0.5, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    const seaTop = groundY * 0.82;
    const sea = ctx.createLinearGradient(0, seaTop, 0, groundY);
    sea.addColorStop(0, '#c44569');
    sea.addColorStop(1, '#4834d4');
    ctx.fillStyle = sea;
    ctx.fillRect(0, seaTop, W, groundY - seaTop);

    ctx.fillStyle = 'rgba(255, 230, 140, 0.45)';
    for (let i = 0; i < 6; i++) {
      const ry = seaTop + 8 + i * ((groundY - seaTop) / 6);
      const rw = (sunR * 1.4 - i * 10) + Math.sin(t * 3 + i) * 14;
      ctx.fillRect(W * 0.5 - rw / 2, ry, Math.max(20, rw), 3);
    }

    const sand = ctx.createLinearGradient(0, groundY, 0, H);
    sand.addColorStop(0, '#e6b87d');
    sand.addColorStop(1, '#b57c45');
    ctx.fillStyle = sand;
    ctx.fillRect(0, groundY, W, H - groundY);
  }

  function drawStudio(ctx, W, H, t, groundY) {
    const wall = ctx.createLinearGradient(0, 0, 0, groundY);
    wall.addColorStop(0, '#2a2438');
    wall.addColorStop(1, '#3b3355');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, W, groundY);

    const winW = W * 0.24;
    const winH = H * 0.30;
    const winX = W * 0.10;
    const winY = H * 0.14;
    ctx.fillStyle = '#73b9ff';
    ctx.fillRect(winX, winY, winW, winH);
    drawCloud(ctx, winX + ((t * 15) % (winW + 40)) - 20, winY + winH * 0.4, 0.45, 0.8);
    ctx.strokeStyle = '#5c4d7d';
    ctx.lineWidth = 8;
    ctx.strokeRect(winX, winY, winW, winH);
    ctx.beginPath();
    ctx.moveTo(winX + winW / 2, winY);
    ctx.lineTo(winX + winW / 2, winY + winH);
    ctx.moveTo(winX, winY + winH / 2);
    ctx.lineTo(winX + winW, winY + winH / 2);
    ctx.stroke();

    const artX = W * 0.72;
    const artY = H * 0.16;
    ctx.fillStyle = '#fefae0';
    ctx.fillRect(artX, artY, W * 0.13, H * 0.18);
    ctx.strokeStyle = '#c9a66b';
    ctx.lineWidth = 5;
    ctx.strokeRect(artX, artY, W * 0.13, H * 0.18);
    ctx.fillStyle = '#6c4cff';
    ctx.beginPath();
    ctx.arc(artX + W * 0.065, artY + H * 0.09, Math.min(W, H) * 0.032, 0, Math.PI * 2);
    ctx.fill();

    const px = W * 0.88;
    ctx.fillStyle = '#d97757';
    ctx.fillRect(px - 18, groundY - 36, 36, 36);
    ctx.fillStyle = '#38b000';
    for (let l = -1; l <= 1; l++) {
      ctx.save();
      ctx.translate(px, groundY - 36);
      ctx.rotate(l * 0.42 + Math.sin(t * 1.5 + l) * 0.06);
      ctx.beginPath();
      ctx.ellipse(0, -24, 9, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const fl = ctx.createLinearGradient(0, groundY, 0, H);
    fl.addColorStop(0, '#8d5b4c');
    fl.addColorStop(1, '#54332a');
    ctx.fillStyle = fl;
    ctx.fillRect(0, groundY, W, H - groundY);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, groundY, W, 4);
  }

  function drawStage(ctx, W, H, t, groundY, energetic = false) {
    const bg = ctx.createLinearGradient(0, 0, 0, groundY);
    bg.addColorStop(0, '#090714');
    bg.addColorStop(1, '#1c1538');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const speed = energetic ? 2.1 : 0.9;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const beams = [
      { ox: W * 0.2, tx: W * (0.45 + 0.15 * Math.sin(t * speed)), color: 'rgba(130, 110, 255, 0.25)' },
      { ox: W * 0.8, tx: W * (0.55 - 0.15 * Math.cos(t * speed * 0.9)), color: 'rgba(0, 229, 255, 0.22)' },
      ...(energetic ? [{ ox: W * 0.5, tx: W * (0.5 + 0.2 * Math.sin(t * 2.5)), color: 'rgba(255, 92, 138, 0.20)' }] : [])
    ];
    beams.forEach(b => {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.moveTo(b.ox, 0);
      ctx.lineTo(b.tx - W * 0.14, groundY + 40);
      ctx.lineTo(b.tx + W * 0.14, groundY + 40);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();

    ctx.fillStyle = '#5e1738';
    ctx.fillRect(0, 0, W * 0.06, groundY);
    ctx.fillRect(W * 0.94, 0, W * 0.06, groundY);

    const fl = ctx.createLinearGradient(0, groundY, 0, H);
    fl.addColorStop(0, '#2a204d');
    fl.addColorStop(1, '#0d0a1a');
    ctx.fillStyle = fl;
    ctx.fillRect(0, groundY, W, H - groundY);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(0, groundY, W, 3);
  }

  function drawRain(ctx, W, H, t, groundY) {
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, '#182236');
    sky.addColorStop(1, '#2f405c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 5; i++) {
      const cx = ((seeded(i + 2) * W + t * 18) % (W + 180)) - 90;
      drawCloud(ctx, cx, H * (0.1 + (i % 2) * 0.06), 1.1, 0.22);
    }

    const gnd = ctx.createLinearGradient(0, groundY, 0, H);
    gnd.addColorStop(0, '#1f2838');
    gnd.addColorStop(1, '#101622');
    ctx.fillStyle = gnd;
    ctx.fillRect(0, groundY, W, H - groundY);

    ctx.strokeStyle = 'rgba(150, 210, 255, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const rp = (t * 1.1 + i * 0.28) % 1;
      const rx = W * (0.14 + i * 0.14);
      const ry = groundY + (H - groundY) * (0.3 + (i % 3) * 0.22);
      ctx.globalAlpha = 1 - rp;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 6 + rp * 26, 2 + rp * 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = 'rgba(180, 220, 255, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 70; i++) {
      const rx = ((seeded(i + 77) * W - t * 90) % W + W) % W;
      const ry = ((seeded(i + 99) * H + t * 520) % groundY);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 20);
    }
    ctx.stroke();
  }

  function drawCastle(ctx, W, H, t, groundY) {
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, '#120826');
    sky.addColorStop(0.6, '#2b134d');
    sky.addColorStop(1, '#4c2069');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    drawStars(ctx, W, H, t, 50, groundY * 0.72);

    // Full crescent/mystic moon
    ctx.fillStyle = 'rgba(255, 240, 190, 0.9)';
    ctx.beginPath();
    ctx.arc(W * 0.18, H * 0.2, Math.min(W, H) * 0.075, 0, Math.PI * 2);
    ctx.fill();

    // Castle silhouette
    ctx.fillStyle = '#170c30';
    const cx = W * 0.72;
    ctx.fillRect(cx - 85, groundY - 120, 170, 120);
    ctx.fillRect(cx - 105, groundY - 170, 44, 170);
    ctx.fillRect(cx + 61, groundY - 170, 44, 170);
    ctx.fillRect(cx - 28, groundY - 210, 56, 210);
    // Pointed spires
    [
      [cx - 83, groundY - 170, 28, 48],
      [cx + 83, groundY - 170, 28, 48],
      [cx, groundY - 210, 36, 64]
    ].forEach(([sx, sy, sw, sh]) => {
      ctx.beginPath();
      ctx.moveTo(sx - sw, sy);
      ctx.lineTo(sx, sy - sh);
      ctx.lineTo(sx + sw, sy);
      ctx.closePath();
      ctx.fill();
    });

    // Glowing castle windows
    ctx.fillStyle = '#ffd166';
    [
      [cx - 88, groundY - 135],
      [cx + 78, groundY - 135],
      [cx - 6, groundY - 165],
      [cx - 6, groundY - 115]
    ].forEach(([wx, wy]) => {
      ctx.fillRect(wx, wy, 12, 20);
    });

    // Floating magic lanterns
    for (let i = 0; i < 10; i++) {
      const lx = ((seeded(i + 41) * W + Math.sin(t + i) * 20) % W);
      const ly = groundY - 40 - ((seeded(i + 81) * H * 0.45 + t * 18) % (H * 0.5));
      ctx.fillStyle = 'rgba(255, 209, 102, 0.7)';
      ctx.beginPath();
      ctx.arc(lx, ly, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    const gnd = ctx.createLinearGradient(0, groundY, 0, H);
    gnd.addColorStop(0, '#291a47');
    gnd.addColorStop(1, '#120a24');
    ctx.fillStyle = gnd;
    ctx.fillRect(0, groundY, W, H - groundY);
  }

  function drawSnow(ctx, W, H, t, groundY) {
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, '#4f86c6');
    sky.addColorStop(0.65, '#9ec5eb');
    sky.addColorStop(1, '#dceefb');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Snowy mountain peaks
    const mtn = [
      [0, groundY, W * 0.25, H * 0.34, W * 0.55, groundY, '#6f8fb3'],
      [W * 0.35, groundY, W * 0.65, H * 0.28, W * 0.95, groundY, '#5b7ca3'],
      [W * 0.68, groundY, W * 0.9, H * 0.40, W * 1.1, groundY, '#7ea0c4']
    ];
    mtn.forEach(([x1, y1, px, py, x2, y2, col]) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(px, py);
      ctx.lineTo(x2, y2);
      ctx.closePath();
      ctx.fill();

      // Snow cap
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - (px - x1) * 0.28, py + (y1 - py) * 0.28);
      ctx.lineTo(px + (x2 - px) * 0.28, py + (y2 - py) * 0.28);
      ctx.closePath();
      ctx.fill();
    });

    // Snowy ground
    const gnd = ctx.createLinearGradient(0, groundY, 0, H);
    gnd.addColorStop(0, '#f1f7fd');
    gnd.addColorStop(1, '#c5dcf0');
    ctx.fillStyle = gnd;
    ctx.fillRect(0, groundY, W, H - groundY);

    // Falling snowflakes
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 45; i++) {
      const sx = ((seeded(i + 5) * W + Math.sin(t * 1.5 + i) * 24) % W + W) % W;
      const sy = ((seeded(i + 65) * H + t * (45 + (i % 4) * 18)) % H);
      ctx.beginPath();
      ctx.arc(sx, sy, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSky(ctx, W, H, t, groundY, scrollOffset) {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#1e88e5');
    sky.addColorStop(0.6, '#64b5f6');
    sky.addColorStop(1, '#e1f5fe');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Bright sun
    const sg = ctx.createRadialGradient(W * 0.8, H * 0.2, 8, W * 0.8, H * 0.2, Math.min(W, H) * 0.25);
    sg.addColorStop(0, 'rgba(255, 249, 196, 0.95)');
    sg.addColorStop(0.5, 'rgba(255, 235, 130, 0.35)');
    sg.addColorStop(1, 'rgba(255, 235, 130, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(W * 0.8, H * 0.2, Math.min(W, H) * 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Rushing cloud layers
    for (let i = 0; i < 8; i++) {
      const speed = 35 + (i % 3) * 28;
      const cx = (((seeded(i + 17) * W - (t * speed + scrollOffset * 0.6)) % (W + 220)) + W + 220) % (W + 220) - 110;
      const cy = H * (0.18 + (i % 4) * 0.17);
      drawCloud(ctx, cx, cy, 0.9 + (i % 3) * 0.35, 0.85);
    }

    // Soft cloud floor under character
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 9; i++) {
      const bx = (i / 8) * W;
      ctx.beginPath();
      ctx.arc(bx, groundY + 45, 75, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillRect(0, groundY + 45, W, H - groundY);
  }

  function drawCafe(ctx, W, H, t, groundY) {
    const wall = ctx.createLinearGradient(0, 0, 0, groundY);
    wall.addColorStop(0, '#4a2c2a');
    wall.addColorStop(1, '#7a4939');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, W, groundY);

    // Warm hanging string lights
    ctx.strokeStyle = '#2d1a18';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.08);
    ctx.quadraticCurveTo(W * 0.5, H * 0.16, W, H * 0.08);
    ctx.stroke();

    for (let i = 1; i <= 9; i++) {
      const f = i / 10;
      const lx = W * f;
      const ly = H * 0.08 + Math.sin(f * Math.PI) * (H * 0.06);
      const glow = 0.7 + 0.3 * Math.sin(t * 3 + i);
      ctx.fillStyle = `rgba(255, 224, 130, ${glow})`;
      ctx.beginPath();
      ctx.arc(lx, ly + 6, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chalkboard menu on back wall
    ctx.fillStyle = '#1b3a2f';
    ctx.fillRect(W * 0.12, H * 0.2, W * 0.24, H * 0.24);
    ctx.strokeStyle = '#c9a66b';
    ctx.lineWidth = 5;
    ctx.strokeRect(W * 0.12, H * 0.2, W * 0.24, H * 0.24);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(W * 0.15, H * 0.25, W * 0.14, 4);
    ctx.fillRect(W * 0.15, H * 0.29, W * 0.18, 4);
    ctx.fillRect(W * 0.15, H * 0.33, W * 0.11, 4);

    // Cafe counter on right with steaming coffee cup
    const cntX = W * 0.73;
    ctx.fillStyle = '#5c382c';
    ctx.fillRect(cntX, groundY - 56, W * 0.22, 56);
    ctx.fillStyle = '#d4a373';
    ctx.fillRect(cntX - 6, groundY - 62, W * 0.23, 10);

    // Coffee mug + steam
    const mx = cntX + 46;
    const my = groundY - 62;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mx - 10, my - 18, 20, 18);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    const steamOff = (t * 20) % 16;
    ctx.beginPath();
    ctx.moveTo(mx - 3, my - 22 - steamOff);
    ctx.quadraticCurveTo(mx + 4, my - 30 - steamOff, mx - 2, my - 38 - steamOff);
    ctx.stroke();

    const fl = ctx.createLinearGradient(0, groundY, 0, H);
    fl.addColorStop(0, '#9c6644');
    fl.addColorStop(1, '#582f0e');
    ctx.fillStyle = fl;
    ctx.fillRect(0, groundY, W, H - groundY);
  }

  function applySituationMood(ctx, W, H, t, groundY, situation) {
    if (!situation) return;
    const { action, emotion } = situation;

    if (action === 'celebrate' || action === 'dance' || emotion === 'excited') {
      // Subtle celebratory sky pulse & sparkle bursts
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 2; i++) {
        const bx = W * (0.22 + i * 0.56);
        const by = H * (0.22 + 0.08 * Math.sin(t * 2 + i));
        const r = Math.min(W, H) * (0.12 + 0.04 * Math.sin(t * 5 + i));
        const g = ctx.createRadialGradient(bx, by, 2, bx, by, r);
        g.addColorStop(0, i === 0 ? 'rgba(255, 209, 102, 0.22)' : 'rgba(0, 229, 255, 0.20)');
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (action === 'magic') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8; i++) {
        const wx = ((seeded(i + 19) * W + Math.sin(t * 1.4 + i) * 35) % W + W) % W;
        const wy = groundY * (0.25 + 0.5 * seeded(i + 37)) + Math.cos(t * 2 + i) * 14;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(180, 130, 255, 0.45)' : 'rgba(255, 215, 100, 0.45)';
        ctx.beginPath();
        ctx.arc(wx, wy, 4 + Math.sin(t * 4 + i) * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (action === 'sad' || emotion === 'sad') {
      ctx.fillStyle = 'rgba(15, 25, 48, 0.24)';
      ctx.fillRect(0, 0, W, H);
    } else if (action === 'sleep') {
      ctx.fillStyle = 'rgba(8, 10, 28, 0.30)';
      ctx.fillRect(0, 0, W, H);
    } else if (action === 'think') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(W * 0.5, groundY * 0.65, 10, W * 0.5, groundY * 0.65, Math.min(W, H) * 0.45);
      g.addColorStop(0, 'rgba(255, 225, 130, 0.14)');
      g.addColorStop(1, 'rgba(255, 225, 130, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  const aiImageCache = new Map();
  const aiPending = new Map();

  function hashPrompt(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h >>> 0) % 100000;
  }

  function aiCacheKey(prompt, W, H) {
    const rw = W >= H ? 960 : 540;
    const rh = W >= H ? 540 : (W === H ? 640 : 960);
    return `${prompt}|${rw}x${rh}`;
  }

  function preloadAIImage(prompt, W, H, envId = 'aurora') {
    if (!prompt) return Promise.resolve(null);
    if (global.location && global.location.protocol === 'file:') return Promise.resolve(null);

    const rw = W >= H ? (W === H ? 720 : 960) : 540;
    const rh = W >= H ? (W === H ? 720 : 540) : 960;
    const key = aiCacheKey(prompt, W, H);
    if (aiImageCache.has(key)) return Promise.resolve(aiImageCache.get(key));
    if (aiPending.has(key)) return aiPending.get(key);

    const seed = hashPrompt(prompt);
    const url = `/api/bg?prompt=${encodeURIComponent(prompt)}&env=${encodeURIComponent(envId)}&w=${rw}&h=${rh}&seed=${seed}`;

    const p = new Promise(resolve => {
      const img = new Image();
      const timeout = setTimeout(() => {
        aiPending.delete(key);
        resolve(null);
      }, 26000);
      img.onload = () => {
        clearTimeout(timeout);
        aiImageCache.set(key, img);
        aiPending.delete(key);
        resolve(img);
      };
      img.onerror = () => {
        clearTimeout(timeout);
        aiPending.delete(key);
        resolve(null);
      };
      img.src = url;
    });

    aiPending.set(key, p);
    return p;
  }

  function getCachedAIImage(prompt, W, H) {
    if (!prompt) return null;
    return aiImageCache.get(aiCacheKey(prompt, W, H)) || null;
  }

  function drawAIBackground(ctx, img, envId, W, H, t, lt, groundY) {
    // Cover-fit with subtle Ken Burns cinematic motion
    const zoom = 1.02 + Math.min(0.08, lt * 0.014);
    const panX = Math.sin(lt * 0.35) * (W * 0.015);
    const baseScale = Math.max(W / img.width, H / img.height) * zoom;
    const dw = img.width * baseScale;
    const dh = img.height * baseScale;
    const dx = (W - dw) / 2 + panX;
    const dy = (H - dh) / 2;

    ctx.drawImage(img, dx, dy, dw, dh);

    // Subtle ground-anchor atmospheric gradient so characters sit naturally in foreground
    const gnd = ctx.createLinearGradient(0, groundY * 0.85, 0, H);
    gnd.addColorStop(0, 'rgba(8, 10, 20, 0)');
    gnd.addColorStop(0.55, 'rgba(8, 10, 20, 0.25)');
    gnd.addColorStop(1, 'rgba(8, 10, 20, 0.52)');
    ctx.fillStyle = gnd;
    ctx.fillRect(0, groundY * 0.85, W, H - groundY * 0.85);

    // Live animated atmospheric particles over the AI backdrop
    if (envId === 'rain') {
      ctx.strokeStyle = 'rgba(195, 228, 255, 0.5)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 65; i++) {
        const rx = ((seeded(i + 77) * W - t * 90) % W + W) % W;
        const ry = ((seeded(i + 99) * H + t * 520) % H);
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 7, ry + 20);
      }
      ctx.stroke();
    } else if (envId === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 40; i++) {
        const sx = ((seeded(i + 5) * W + Math.sin(t * 1.5 + i) * 24) % W + W) % W;
        const sy = ((seeded(i + 65) * H + t * (45 + (i % 4) * 18)) % H);
        ctx.beginPath();
        ctx.arc(sx, sy, 2 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (envId === 'aurora' || envId === 'forest' || envId === 'castle') {
      for (let i = 0; i < 14; i++) {
        const fx = ((seeded(i + 9) * W + t * (12 + (i % 4) * 5)) % (W + 40)) - 20;
        const fy = groundY - 20 - seeded(i + 50) * (H * 0.35) + Math.sin(t * 2 + i) * 10;
        const a = 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(t * 3 + i * 2));
        ctx.fillStyle = envId === 'forest' ? `rgba(255, 248, 170, ${a.toFixed(2)})` : `rgba(140, 255, 220, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (envId === 'stage') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const beams = [
        { ox: W * 0.2, tx: W * (0.45 + 0.15 * Math.sin(t * 1.8)), color: 'rgba(130, 110, 255, 0.22)' },
        { ox: W * 0.8, tx: W * (0.55 - 0.15 * Math.cos(t * 1.5)), color: 'rgba(0, 229, 255, 0.18)' }
      ];
      beams.forEach(b => {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.moveTo(b.ox, 0);
        ctx.lineTo(b.tx - W * 0.14, groundY + 40);
        ctx.lineTo(b.tx + W * 0.14, groundY + 40);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();
    }
  }

  function drawEnvironment(ctx, envId, W, H, t, scrollOffset = 0, situation = null) {
    const groundY = Math.round(H * 0.77);
    const energetic = situation && (situation.action === 'celebrate' || situation.action === 'dance' || situation.emotion === 'excited');

    if (situation && situation.aiPrompt) {
      const aiImg = getCachedAIImage(situation.aiPrompt, W, H);
      if (aiImg) {
        drawAIBackground(ctx, aiImg, envId, W, H, t, situation.lt || 0, groundY);
        applySituationMood(ctx, W, H, t, groundY, situation);
        return groundY;
      }
    }

    switch (envId) {
      case 'city':
        drawCity(ctx, W, H, t, groundY, scrollOffset);
        break;
      case 'forest':
        drawForest(ctx, W, H, t, groundY, scrollOffset);
        break;
      case 'space':
        drawSpace(ctx, W, H, t, groundY);
        break;
      case 'sunset':
        drawSunset(ctx, W, H, t, groundY);
        break;
      case 'studio':
        drawStudio(ctx, W, H, t, groundY);
        break;
      case 'stage':
        drawStage(ctx, W, H, t, groundY, energetic);
        break;
      case 'rain':
        drawRain(ctx, W, H, t, groundY);
        break;
      case 'castle':
        drawCastle(ctx, W, H, t, groundY);
        break;
      case 'snow':
        drawSnow(ctx, W, H, t, groundY);
        break;
      case 'sky':
        drawSky(ctx, W, H, t, groundY, scrollOffset);
        break;
      case 'cafe':
        drawCafe(ctx, W, H, t, groundY);
        break;
      case 'aurora':
      default:
        drawAurora(ctx, W, H, t, groundY);
        break;
    }

    applySituationMood(ctx, W, H, t, groundY, situation);
    return groundY;
  }

  global.SceneEnvironments = {
    drawEnvironment,
    preloadAIImage,
    getCachedAIImage
  };
})(window);
