(function (global) {
  'use strict';

  function clamp(v, a = 0, b = 1) {
    return Math.min(b, Math.max(a, v));
  }

  function easeOutBack(p) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
  }

  function shadeHex(hex, percent) {
    const clean = (hex || '#6c4cff').replace('#', '');
    const num = parseInt(clean.length === 3
      ? clean.split('').map(c => c + c).join('')
      : clean, 16);
    if (Number.isNaN(num)) return '#6c4cff';
    const r = clamp(((num >> 16) & 255) + percent, 0, 255);
    const g = clamp(((num >> 8) & 255) + percent, 0, 255);
    const b = clamp((num & 255) + percent, 0, 255);
    return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function computePose(action, t, lt) {
    const pose = {
      dx: 0,
      dy: 0,
      squashX: 1,
      squashY: 1,
      torsoTilt: 0,
      headTilt: 0,
      leftLegA: 0.1,
      leftKneeA: 0.05,
      rightLegA: -0.1,
      rightKneeA: 0.05,
      leftArmA: 0.25,
      leftElbowA: -0.2,
      rightArmA: -0.25,
      rightElbowA: -0.2,
      talking: false
    };

    const breathe = Math.sin(t * 2.6);

    switch (action) {
      case 'wave': {
        pose.dy = Math.abs(Math.sin(t * 3.2)) * -4;
        pose.torsoTilt = Math.sin(t * 2.4) * 0.05;
        pose.headTilt = Math.sin(t * 2.4) * 0.08;
        pose.rightArmA = -2.45 + Math.sin(t * 9.5) * 0.35;
        pose.rightElbowA = -0.55 + Math.sin(t * 9.5) * 0.35;
        pose.leftArmA = 0.25 + breathe * 0.08;
        pose.talking = true;
        break;
      }
      case 'talk': {
        pose.dy = Math.abs(Math.sin(t * 4.5)) * -3;
        pose.torsoTilt = Math.sin(t * 2.2) * 0.05;
        pose.headTilt = Math.sin(t * 3.6) * 0.09;
        pose.rightArmA = -0.75 + Math.sin(t * 6.5) * 0.45;
        pose.rightElbowA = -0.9 + Math.cos(t * 7.2) * 0.35;
        pose.leftArmA = 0.45 + Math.cos(t * 5.3) * 0.28;
        pose.leftElbowA = -0.7;
        pose.talking = true;
        break;
      }
      case 'walk': {
        const w = t * 6.2;
        const s = Math.sin(w);
        pose.dy = -Math.abs(Math.cos(w)) * 7;
        pose.torsoTilt = 0.07;
        pose.headTilt = -0.04;
        pose.leftLegA = s * 0.58;
        pose.leftKneeA = s > 0 ? 0.15 : 0.48;
        pose.rightLegA = -s * 0.58;
        pose.rightKneeA = -s > 0 ? 0.15 : 0.48;
        pose.leftArmA = -s * 0.52;
        pose.leftElbowA = -0.35;
        pose.rightArmA = s * 0.52;
        pose.rightElbowA = -0.35;
        break;
      }
      case 'run': {
        const r = t * 11.5;
        const s = Math.sin(r);
        pose.dy = -Math.abs(Math.cos(r)) * 13;
        pose.torsoTilt = 0.26;
        pose.headTilt = -0.14;
        pose.leftLegA = s * 0.92;
        pose.leftKneeA = s > 0 ? 0.25 : 0.95;
        pose.rightLegA = -s * 0.92;
        pose.rightKneeA = -s > 0 ? 0.25 : 0.95;
        pose.leftArmA = -s * 0.85;
        pose.leftElbowA = -1.1;
        pose.rightArmA = s * 0.85;
        pose.rightElbowA = -1.1;
        break;
      }
      case 'jump': {
        const cycle = (t * 1.15) % 1;
        if (cycle < 0.18) {
          const p = cycle / 0.18;
          pose.squashX = 1 + 0.14 * p;
          pose.squashY = 1 - 0.14 * p;
          pose.dy = 6 * p;
          pose.leftLegA = 0.35 * p;
          pose.leftKneeA = 0.7 * p;
          pose.rightLegA = -0.35 * p;
          pose.rightKneeA = 0.7 * p;
          pose.leftArmA = 0.6;
          pose.rightArmA = -0.6;
        } else if (cycle < 0.82) {
          const airP = (cycle - 0.18) / 0.64;
          const arc = Math.sin(airP * Math.PI);
          pose.dy = -arc * 78;
          pose.squashX = 1 - 0.08 * arc;
          pose.squashY = 1 + 0.09 * arc;
          pose.leftArmA = -2.3;
          pose.rightArmA = -2.3;
          pose.leftLegA = -0.25 * arc;
          pose.rightLegA = 0.25 * arc;
          pose.leftKneeA = 0.5 * arc;
          pose.rightKneeA = 0.5 * arc;
        } else {
          const lp = 1 - (cycle - 0.82) / 0.18;
          pose.squashX = 1 + 0.12 * lp;
          pose.squashY = 1 - 0.12 * lp;
        }
        break;
      }
      case 'dance': {
        const beat = t * 7.5;
        const b = Math.sin(beat);
        pose.dy = -Math.abs(Math.sin(beat)) * 16;
        pose.squashY = 1 - Math.abs(b) * 0.06;
        pose.squashX = 1 + Math.abs(b) * 0.05;
        pose.torsoTilt = b * 0.16;
        pose.headTilt = -b * 0.18;
        pose.leftLegA = 0.2 + b * 0.28;
        pose.rightLegA = -0.2 + b * 0.28;
        pose.leftArmA = -1.3 + Math.sin(beat * 0.5) * 0.9;
        pose.leftElbowA = -0.8;
        pose.rightArmA = -1.3 - Math.sin(beat * 0.5) * 0.9;
        pose.rightElbowA = -0.8;
        break;
      }
      case 'celebrate': {
        const c = Math.sin(t * 9);
        pose.dy = -Math.abs(c) * 26;
        pose.torsoTilt = Math.sin(t * 4.5) * 0.09;
        pose.headTilt = Math.sin(t * 5) * 0.12;
        pose.leftArmA = -2.55 + c * 0.25;
        pose.rightArmA = -2.55 - c * 0.25;
        pose.leftElbowA = -0.25;
        pose.rightElbowA = -0.25;
        pose.leftLegA = 0.22 + Math.abs(c) * 0.15;
        pose.rightLegA = -0.22 - Math.abs(c) * 0.15;
        break;
      }
      case 'think': {
        pose.dy = breathe * 1.5;
        pose.torsoTilt = -0.05;
        pose.headTilt = -0.16 + Math.sin(t * 1.4) * 0.05;
        pose.rightArmA = -0.9;
        pose.rightElbowA = -1.65;
        pose.leftArmA = 0.35;
        pose.leftElbowA = -0.6;
        break;
      }
      case 'code': {
        pose.dy = 8 + Math.sin(t * 14) * 1.2;
        pose.torsoTilt = 0.18;
        pose.headTilt = 0.14;
        pose.leftArmA = -0.95 + Math.sin(t * 22) * 0.14;
        pose.leftElbowA = -0.75;
        pose.rightArmA = -0.95 + Math.cos(t * 24) * 0.14;
        pose.rightElbowA = -0.75;
        pose.leftLegA = 0.16;
        pose.rightLegA = -0.16;
        break;
      }
      case 'magic': {
        pose.dy = -6 + Math.sin(t * 3.5) * 5;
        pose.torsoTilt = -0.1;
        pose.headTilt = -0.08;
        pose.rightArmA = -2.1 + Math.sin(t * 5) * 0.22;
        pose.rightElbowA = -0.25;
        pose.leftArmA = -0.9 + Math.cos(t * 4) * 0.2;
        pose.leftElbowA = -0.5;
        break;
      }
      case 'fly': {
        pose.dy = -56 + Math.sin(t * 3.4) * 14;
        pose.torsoTilt = 0.42;
        pose.headTilt = -0.25;
        pose.leftLegA = 0.35 + Math.sin(t * 5) * 0.12;
        pose.rightLegA = 0.2 + Math.cos(t * 5) * 0.12;
        pose.leftArmA = 0.6;
        pose.rightArmA = -2.4;
        break;
      }
      case 'sleep': {
        pose.dy = 12 + Math.sin(t * 1.8) * 2.5;
        pose.torsoTilt = 0.14;
        pose.headTilt = 0.26 + Math.sin(t * 1.8) * 0.05;
        pose.leftArmA = 0.18;
        pose.rightArmA = -0.18;
        pose.leftKneeA = 0.35;
        pose.rightKneeA = 0.35;
        break;
      }
      case 'sad': {
        pose.dy = 6 + breathe * 1.5;
        pose.torsoTilt = 0.16;
        pose.headTilt = 0.28;
        pose.leftArmA = 0.12;
        pose.rightArmA = 0.08;
        pose.leftElbowA = 0.1;
        pose.rightElbowA = 0.1;
        break;
      }
      case 'idle':
      default: {
        pose.dy = breathe * 2.5;
        pose.headTilt = Math.sin(t * 1.3) * 0.05;
        pose.leftArmA = 0.22 + breathe * 0.06;
        pose.rightArmA = -0.22 - breathe * 0.06;
        break;
      }
    }

    return pose;
  }

  function drawLimb(ctx, x1, y1, len1, ang1, len2, ang2, width, color, handColor) {
    const jx = x1 + Math.sin(ang1) * len1;
    const jy = y1 + Math.cos(ang1) * len1;
    const ex = jx + Math.sin(ang1 + ang2) * len2;
    const ey = jy + Math.cos(ang1 + ang2) * len2;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(jx, jy);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    if (handColor) {
      ctx.fillStyle = handColor;
      ctx.beginPath();
      ctx.arc(ex, ey, width * 0.58, 0, Math.PI * 2);
      ctx.fill();
    }

    return { jx, jy, ex, ey };
  }

  function drawFace(ctx, charType, emotion, t, talking, action, mouthOpen = null) {
    const isSleeping = action === 'sleep';
    const blinkCycle = t % 3.4;
    const isBlinking = blinkCycle > 3.24 || isSleeping;

    const eyeY = -4;
    const eyeSpan = 10;

    // Eyebrows
    if (charType !== 'robot') {
      ctx.strokeStyle = charType === 'alien' ? '#1c4d2e' : '#231f33';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      const browLift = emotion === 'surprised' || emotion === 'excited' ? -3 : emotion === 'sad' ? 2 : 0;
      const browTilt = emotion === 'sad' ? -0.3 : emotion === 'focused' ? 0.25 : emotion === 'curious' ? -0.18 : 0;

      [-1, 1].forEach(side => {
        ctx.save();
        ctx.translate(side * eyeSpan + 2, eyeY - 9 + browLift);
        ctx.rotate(side * browTilt);
        ctx.beginPath();
        ctx.moveTo(-5, 0);
        ctx.lineTo(5, 0);
        ctx.stroke();
        ctx.restore();
      });
    }

    // Eyes
    if (emotion === 'cool' && !isSleeping) {
      // Sunglasses
      ctx.fillStyle = '#11111d';
      roundRectPath(ctx, -17, eyeY - 6, 15, 11, 3);
      ctx.fill();
      roundRectPath(ctx, 2, eyeY - 6, 15, 11, 3);
      ctx.fill();
      ctx.fillRect(-3, eyeY - 3, 6, 2.5);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-14, eyeY - 3);
      ctx.lineTo(-9, eyeY + 2);
      ctx.moveTo(5, eyeY - 3);
      ctx.lineTo(10, eyeY + 2);
      ctx.stroke();
    } else if (emotion === 'love' && !isSleeping) {
      ctx.fillStyle = '#ff477e';
      [-eyeSpan + 2, eyeSpan + 2].forEach(ex => {
        ctx.beginPath();
        ctx.arc(ex - 2.2, eyeY - 1, 2.6, 0, Math.PI * 2);
        ctx.arc(ex + 2.2, eyeY - 1, 2.6, 0, Math.PI * 2);
        ctx.moveTo(ex - 4.8, eyeY);
        ctx.lineTo(ex, eyeY + 5);
        ctx.lineTo(ex + 4.8, eyeY);
        ctx.fill();
      });
    } else if (isBlinking) {
      ctx.strokeStyle = charType === 'robot' ? '#00f5d4' : '#1b172b';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-eyeSpan - 2, eyeY);
      ctx.lineTo(-eyeSpan + 6, eyeY + (isSleeping ? 2 : 0));
      ctx.moveTo(eyeSpan - 2, eyeY);
      ctx.lineTo(eyeSpan + 6, eyeY + (isSleeping ? 2 : 0));
      ctx.stroke();
    } else {
      const eyeColor = charType === 'robot' ? '#00f5d4' : '#1b172b';
      const eyeR = charType === 'alien' ? 5.2 : emotion === 'surprised' ? 4.4 : 3.6;
      [-eyeSpan + 2, eyeSpan + 2].forEach(ex => {
        if (charType === 'alien') {
          ctx.fillStyle = '#0c0c14';
          ctx.beginPath();
          ctx.ellipse(ex, eyeY, 4.6, 6.4, ex < 0 ? 0.2 : -0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ex + 1.5, eyeY - 2, 1.8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = eyeColor;
          ctx.beginPath();
          ctx.arc(ex, eyeY, eyeR, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ex + 1.2, eyeY - 1.2, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    // Cheek blush for happy/love
    if (emotion === 'happy' || emotion === 'love' || emotion === 'excited') {
      ctx.fillStyle = 'rgba(255, 105, 145, 0.35)';
      ctx.beginPath();
      ctx.ellipse(-13, 5, 4.5, 2.5, 0, 0, Math.PI * 2);
      ctx.ellipse(16, 5, 4.5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Animal snout / beak / nose details
    if (charType === 'dog' || charType === 'lion' || charType === 'panda') {
      ctx.fillStyle = charType === 'lion' ? '#ffe099' : '#f8f5f0';
      ctx.beginPath();
      ctx.ellipse(2, 6, 11, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1f1d2b';
      ctx.beginPath();
      ctx.ellipse(2, 2, 4.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (charType === 'bunny') {
      ctx.fillStyle = '#ff6b9d';
      ctx.beginPath();
      ctx.ellipse(2, 2, 3.5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (charType === 'bird') {
      const openAmt = talking ? (typeof mouthOpen === 'number' ? clamp(mouthOpen, 0, 1) : Math.abs(Math.sin(t * 14))) : 0;
      ctx.fillStyle = '#ff9f1c';
      // Upper beak
      ctx.beginPath();
      ctx.moveTo(4, 2);
      ctx.lineTo(22, 5);
      ctx.lineTo(4, 8);
      ctx.closePath();
      ctx.fill();
      // Lower beak opens when speaking
      ctx.fillStyle = '#e67e00';
      ctx.beginPath();
      ctx.moveTo(4, 8);
      ctx.lineTo(18, 9 + openAmt * 6);
      ctx.lineTo(4, 12 + openAmt * 5);
      ctx.closePath();
      ctx.fill();
      return;
    } else if (charType === 'elephant') {
      // Animated trunk curving forward
      const sway = Math.sin(t * 3.5) * 4 + (action === 'celebrate' || action === 'wave' ? -10 : 0);
      ctx.strokeStyle = '#9aa8bd';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(4, 4);
      ctx.quadraticCurveTo(22, 8 + sway * 0.4, 24, 24 + sway);
      ctx.stroke();
      // Cute white tusks
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-4, 10);
      ctx.quadraticCurveTo(-8, 19, -2, 22);
      ctx.lineTo(1, 13);
      ctx.closePath();
      ctx.fill();
      return;
    }

    // Cat nose & whiskers
    if (charType === 'cat') {
      ctx.fillStyle = '#ff6b9d';
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(4, 2);
      ctx.lineTo(2, 6);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(40,40,60,0.6)';
      ctx.lineWidth = 1.4;
      [-1, 1].forEach(s => {
        ctx.beginPath();
        ctx.moveTo(s * 12, 3);
        ctx.lineTo(s * 24, 1);
        ctx.moveTo(s * 12, 7);
        ctx.lineTo(s * 24, 8);
        ctx.stroke();
      });
    }

    // Mouth / Lip-sync
    const mouthX = 2;
    const mouthY = 10;
    const talkOpen = talking
      ? (typeof mouthOpen === 'number' ? clamp(mouthOpen, 0, 1) : Math.abs(Math.sin(t * 14)))
      : 0;

    if (charType === 'robot') {
      ctx.fillStyle = '#00f5d4';
      const bars = 4;
      for (let b = 0; b < bars; b++) {
        const bh = talking ? 2 + talkOpen * (4 + (b % 2) * 3) + Math.abs(Math.sin(t * 16 + b)) * 2 : 2.5;
        ctx.fillRect(mouthX - 9 + b * 5, mouthY - bh / 2, 3.5, bh);
      }
      return;
    }

    if (isSleeping) {
      ctx.fillStyle = '#231f33';
      ctx.beginPath();
      ctx.arc(mouthX, mouthY, 3 + Math.sin(t * 1.8) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (talking && talkOpen > 0.14) {
      ctx.fillStyle = '#3c1528';
      ctx.beginPath();
      ctx.ellipse(mouthX, mouthY, 5.5, 2.5 + talkOpen * 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff7597';
      ctx.beginPath();
      ctx.ellipse(mouthX, mouthY + 2, 3, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (emotion === 'sad') {
      ctx.strokeStyle = '#231f33';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(mouthX, mouthY + 5, 6, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (emotion === 'surprised') {
      ctx.fillStyle = '#3c1528';
      ctx.beginPath();
      ctx.ellipse(mouthX, mouthY, 4.5, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (emotion === 'excited') {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#231f33';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mouthX, mouthY - 2, 8.5, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (emotion === 'curious' || emotion === 'focused') {
      ctx.strokeStyle = '#231f33';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(mouthX - 4, mouthY);
      ctx.lineTo(mouthX + 5, mouthY - 1);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#231f33';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(mouthX, mouthY - 2, 6.8, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  }

  function drawHead(ctx, charType, color, emotion, t, talking, action, mouthOpen = null) {
    const dark = shadeHex(color, -45);
    const light = shadeHex(color, 45);

    if (charType === 'robot') {
      // Antenna
      const sway = Math.sin(t * 5) * 3;
      ctx.strokeStyle = '#a0abc4';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(sway, -40);
      ctx.stroke();
      ctx.fillStyle = '#00f5d4';
      ctx.beginPath();
      ctx.arc(sway, -42, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Metal head
      ctx.fillStyle = '#dbe2ef';
      roundRectPath(ctx, -26, -25, 52, 44, 14);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Visor screen
      ctx.fillStyle = '#14172b';
      roundRectPath(ctx, -20, -16, 40, 28, 9);
      ctx.fill();

      drawFace(ctx, charType, emotion, t, talking, action, mouthOpen);
      return;
    }

    if (charType === 'astronaut') {
      // Helmet outer shell
      ctx.fillStyle = '#f1f3f9';
      ctx.beginPath();
      ctx.arc(0, -2, 29, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Face inside visor
      ctx.fillStyle = '#ffe0c2';
      ctx.beginPath();
      ctx.arc(2, -1, 20, 0, Math.PI * 2);
      ctx.fill();

      drawFace(ctx, 'hero', emotion, t, talking, action, mouthOpen);

      // Visor glass reflection
      ctx.fillStyle = 'rgba(120, 225, 255, 0.22)';
      ctx.beginPath();
      ctx.arc(2, -1, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -3, 18, -2.5, -1.6);
      ctx.stroke();
      return;
    }

    if (charType === 'cat') {
      // Ears
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-21, -14);
      ctx.lineTo(-26, -37);
      ctx.lineTo(-6, -24);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(21, -14);
      ctx.lineTo(26, -37);
      ctx.lineTo(6, -24);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffb3c6';
      ctx.beginPath();
      ctx.moveTo(-18, -17);
      ctx.lineTo(-22, -31);
      ctx.lineTo(-10, -22);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(18, -17);
      ctx.lineTo(22, -31);
      ctx.lineTo(10, -22);
      ctx.closePath();
      ctx.fill();

      // Head
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(0, -1, 25, 23, 0, 0, Math.PI * 2);
      ctx.fill();

      drawFace(ctx, 'cat', emotion, t, talking, action, mouthOpen);
      return;
    }

    if (charType === 'dog') {
      const earBob = Math.sin(t * 7) * 0.12;
      // Floppy ears
      [-1, 1].forEach(side => {
        ctx.save();
        ctx.translate(side * 22, -10);
        ctx.rotate(side * (0.25 + earBob));
        ctx.fillStyle = '#7c4d2b';
        ctx.beginPath();
        ctx.ellipse(0, 12, 8, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      ctx.fillStyle = '#d49a6a';
      ctx.beginPath();
      ctx.ellipse(0, -1, 24, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      drawFace(ctx, 'dog', emotion, t, talking, action, mouthOpen);
      return;
    }

    if (charType === 'lion') {
      // Fluffy scalloped mane
      ctx.fillStyle = '#c8641e';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 24, -2 + Math.sin(a) * 24, 11, 0, Math.PI * 2);
        ctx.fill();
      }
      // Round ears
      ctx.fillStyle = '#f4a242';
      ctx.beginPath();
      ctx.arc(-18, -20, 7, 0, Math.PI * 2);
      ctx.arc(18, -20, 7, 0, Math.PI * 2);
      ctx.fill();
      // Face
      ctx.fillStyle = '#f8be5a';
      ctx.beginPath();
      ctx.arc(0, -1, 22, 0, Math.PI * 2);
      ctx.fill();
      drawFace(ctx, 'lion', emotion, t, talking, action, mouthOpen);
      return;
    }

    if (charType === 'bunny') {
      const earWiggle = Math.sin(t * 5) * 0.08;
      [-1, 1].forEach(side => {
        ctx.save();
        ctx.translate(side * 11, -20);
        ctx.rotate(side * (0.14 + earWiggle));
        ctx.fillStyle = '#f8f7fc';
        ctx.beginPath();
        ctx.ellipse(0, -19, 7.5, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffb3c6';
        ctx.beginPath();
        ctx.ellipse(0, -18, 4, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, -1, 24, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      drawFace(ctx, 'bunny', emotion, t, talking, action, mouthOpen);
      return;
    }

    if (charType === 'panda') {
      // Black ears
      ctx.fillStyle = '#1b1b26';
      ctx.beginPath();
      ctx.arc(-18, -20, 9, 0, Math.PI * 2);
      ctx.arc(18, -20, 9, 0, Math.PI * 2);
      ctx.fill();
      // White head
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(0, -1, 25, 23, 0, 0, Math.PI * 2);
      ctx.fill();
      // Black eye patches
      ctx.fillStyle = '#1b1b26';
      ctx.beginPath();
      ctx.ellipse(-9, -4, 7.5, 9, 0.25, 0, Math.PI * 2);
      ctx.ellipse(11, -4, 7.5, 9, -0.25, 0, Math.PI * 2);
      ctx.fill();
      drawFace(ctx, 'panda', emotion, t, talking, action, mouthOpen);
      return;
    }

    if (charType === 'bird') {
      // Crest feathers
      ctx.fillStyle = shadeHex(color, -30);
      ctx.beginPath();
      ctx.moveTo(-4, -22);
      ctx.lineTo(-10, -37);
      ctx.lineTo(3, -25);
      ctx.lineTo(7, -34);
      ctx.lineTo(10, -21);
      ctx.closePath();
      ctx.fill();
      // Feathered head
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, -2, 23, 0, Math.PI * 2);
      ctx.fill();
      drawFace(ctx, 'bird', emotion, t, talking, action, mouthOpen);
      return;
    }

    if (charType === 'elephant') {
      const flap = Math.sin(t * 4) * 3;
      // Large flapping ears
      ctx.fillStyle = '#8d9cb3';
      ctx.beginPath();
      ctx.ellipse(-26, -2 + flap * 0.4, 15, 22, -0.15, 0, Math.PI * 2);
      ctx.ellipse(26, -2 + flap * 0.4, 15, 22, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5b8c8';
      ctx.beginPath();
      ctx.ellipse(-26, 0 + flap * 0.4, 8, 14, -0.15, 0, Math.PI * 2);
      ctx.ellipse(26, 0 + flap * 0.4, 8, 14, 0.15, 0, Math.PI * 2);
      ctx.fill();
      // Head
      ctx.fillStyle = '#a8b5c9';
      ctx.beginPath();
      ctx.arc(0, -2, 24, 0, Math.PI * 2);
      ctx.fill();
      drawFace(ctx, 'elephant', emotion, t, talking, action, mouthOpen);
      return;
    }

    if (charType === 'alien') {
      // Two antennae
      [-10, 10].forEach((ax, i) => {
        const tipX = ax + Math.sin(t * 4 + i) * 4;
        ctx.strokeStyle = '#6ee7b7';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ax, -22);
        ctx.lineTo(tipX, -38);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(tipX, -40, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = '#80ed99';
      ctx.beginPath();
      ctx.ellipse(0, -2, 24, 25, 0, 0, Math.PI * 2);
      ctx.fill();

      drawFace(ctx, 'alien', emotion, t, talking, action, mouthOpen);
      return;
    }

    // Standard human-based heads (hero, wizard, ninja, chef)
    const skin = charType === 'ninja' ? '#242336' : '#ffd8b8';
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(0, -2, 23, 0, Math.PI * 2);
    ctx.fill();

    if (charType === 'ninja') {
      // Skin slit for eyes
      ctx.fillStyle = '#ffd8b8';
      roundRectPath(ctx, -17, -11, 34, 15, 7);
      ctx.fill();

      // Flowing headband tails
      const wave = Math.sin(t * 8) * 6;
      ctx.strokeStyle = color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-20, -15);
      ctx.quadraticCurveTo(-34, -18 + wave, -44, -10 - wave * 0.6);
      ctx.moveTo(-20, -13);
      ctx.quadraticCurveTo(-32, -8 - wave * 0.5, -40, -1 + wave * 0.5);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.fillRect(-23, -18, 46, 6);
      drawFace(ctx, 'ninja', emotion, t, talking, action, mouthOpen);
      return;
    }

    drawFace(ctx, charType, emotion, t, talking, action, mouthOpen);

    if (charType === 'wizard') {
      // Wizard beard
      ctx.fillStyle = '#f3f4fa';
      ctx.beginPath();
      ctx.moveTo(-12, 12);
      ctx.quadraticCurveTo(0, 34, 12, 12);
      ctx.closePath();
      ctx.fill();

      // Pointed wizard hat
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.ellipse(0, -19, 31, 6, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-21, -20);
      ctx.lineTo(4, -62);
      ctx.lineTo(20, -20);
      ctx.closePath();
      ctx.fill();

      // Hat gold band
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(-17, -25, 34, 5);
    } else if (charType === 'chef') {
      // Chef hat (toque)
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#d9dce8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-10, -34, 12, 0, Math.PI * 2);
      ctx.arc(0, -38, 14, 0, Math.PI * 2);
      ctx.arc(10, -34, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      roundRectPath(ctx, -18, -32, 36, 15, 4);
      ctx.fill();
      ctx.strokeRect(-18, -32, 36, 15);
    } else {
      // Hero stylized hair
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.arc(0, -7, 24, Math.PI, Math.PI * 2);
      ctx.quadraticCurveTo(20, -18, 6, -13);
      ctx.quadraticCurveTo(-8, -10, -22, -16);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawActionEffects(ctx, action, t, color, charType) {
    if (action === 'magic') {
      // Swirling magic orb & sparkles
      const ox = 46;
      const oy = -126 + Math.sin(t * 5) * 6;
      const g = ctx.createRadialGradient(ox, oy, 2, ox, oy, 26);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.4, '#ffd166');
      g.addColorStop(1, 'rgba(139,115,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ox, oy, 26, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 6; i++) {
        const a = t * 3.5 + (i * Math.PI) / 3;
        const rx = ox + Math.cos(a) * 22;
        const ry = oy + Math.sin(a) * 14;
        ctx.fillStyle = i % 2 === 0 ? '#ffd166' : '#7df9ff';
        ctx.beginPath();
        ctx.arc(rx, ry, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (action === 'code') {
      // Glowing laptop in front
      ctx.save();
      ctx.translate(32, -74);
      ctx.fillStyle = '#1e2036';
      roundRectPath(ctx, -18, 0, 36, 5, 2);
      ctx.fill();
      ctx.fillStyle = '#2d325a';
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.lineTo(18, -24);
      ctx.lineTo(23, -22);
      ctx.lineTo(9, 0);
      ctx.closePath();
      ctx.fill();

      // Screen glow
      const glow = ctx.createRadialGradient(-4, -18, 2, -4, -18, 36);
      glow.addColorStop(0, 'rgba(0, 229, 255, 0.35)');
      glow.addColorStop(1, 'rgba(0, 229, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(-4, -18, 36, 0, Math.PI * 2);
      ctx.fill();

      // Floating code symbols
      ctx.fillStyle = '#7df9ff';
      ctx.font = 'bold 13px monospace';
      const fy = -34 - ((t * 18) % 26);
      ctx.globalAlpha = 1 - ((t * 18) % 26) / 26;
      ctx.fillText('</>', 0, fy);
      ctx.restore();
    } else if (action === 'think') {
      const pulse = 0.7 + 0.3 * Math.sin(t * 5);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(24, -172, 3, 0, Math.PI * 2);
      ctx.arc(32, -184, 5, 0, Math.PI * 2);
      ctx.fill();

      // Glowing idea bulb
      ctx.save();
      ctx.translate(42, -204 + Math.sin(t * 3) * 4);
      ctx.fillStyle = `rgba(255, 220, 90, ${pulse})`;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff59d';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6b7280';
      ctx.fillRect(-4, 10, 8, 5);
      ctx.restore();
    } else if (action === 'sleep') {
      ctx.fillStyle = '#e0e7ff';
      ctx.font = 'bold 16px sans-serif';
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.6 + i * 0.33) % 1;
        ctx.save();
        ctx.globalAlpha = Math.sin(p * Math.PI);
        ctx.fillText('Z', 24 + p * 22, -162 - p * 42);
        ctx.restore();
      }
    } else if (action === 'dance') {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 20px sans-serif';
      ['♪', '♫'].forEach((sym, i) => {
        const p = (t * 0.8 + i * 0.5) % 1;
        ctx.save();
        ctx.globalAlpha = Math.sin(p * Math.PI);
        ctx.fillText(sym, (i === 0 ? -36 : 30) + Math.sin(p * 6) * 6, -155 - p * 45);
        ctx.restore();
      });
    } else if (action === 'sad') {
      const p = (t * 1.4) % 1;
      ctx.fillStyle = '#74c0fc';
      ctx.beginPath();
      ctx.arc(16, -142 + p * 28, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (action === 'run') {
      // Dust puffs behind feet
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (let i = 0; i < 3; i++) {
        const p = (t * 2.2 + i * 0.33) % 1;
        ctx.save();
        ctx.globalAlpha = (1 - p) * 0.6;
        ctx.beginPath();
        ctx.arc(-22 - p * 36, -6 - p * 10, 5 + p * 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (action === 'fly' && charType === 'astronaut') {
      // Jetpack thruster flame
      const fl = 14 + Math.sin(t * 28) * 6;
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath();
      ctx.moveTo(-22, -78);
      ctx.lineTo(-14, -78);
      ctx.lineTo(-18, -78 + fl);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawCharacter(ctx, opts) {
    const {
      x,
      groundY,
      scale = 1,
      facing = 1,
      type = 'hero',
      color = '#6c4cff',
      action = 'wave',
      emotion = 'happy',
      t = 0,
      lt = 0,
      name = '',
      talking = false,
      mouthOpen = null
    } = opts;

    const pose = computePose(action, t, lt);
    const isTalking = talking || pose.talking;

    // Ground shadow (shrinks when jumping or flying)
    const airRatio = clamp(1 - Math.abs(pose.dy) / 110, 0.35, 1);
    ctx.save();
    ctx.translate(x, groundY);
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.32 * airRatio).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(0, 4, 34 * scale * airRatio, 9 * scale * airRatio, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Main articulated character transform
    ctx.save();
    ctx.translate(x + pose.dx * scale, groundY + pose.dy * scale);
    ctx.scale(facing * scale * pose.squashX, scale * pose.squashY);

    const suitDark = shadeHex(color, -40);
    const animalLimbs = {
      dog: '#b57b4c',
      lion: '#d98a2b',
      bunny: '#e6e4f0',
      panda: '#1b1b26',
      bird: shadeHex(color, -25),
      elephant: '#8291a8'
    };
    const animalHands = {
      dog: '#d49a6a',
      lion: '#f8be5a',
      bunny: '#ffffff',
      panda: '#1b1b26',
      bird: color,
      elephant: '#a8b5c9'
    };
    const limbColor = type === 'robot' ? '#94a3b8' : type === 'ninja' ? '#1c1b29' : (animalLimbs[type] || suitDark);
    const handColor = type === 'robot' ? color : type === 'alien' ? '#80ed99' : type === 'cat' ? shadeHex(color, 45) : (animalHands[type] || '#ffd8b8');

    // Animal tails
    if (type === 'cat' || type === 'dog' || type === 'lion') {
      const wag = Math.sin(t * (type === 'dog' ? 11 : 6)) * 14;
      ctx.strokeStyle = type === 'dog' ? '#b57b4c' : type === 'lion' ? '#d98a2b' : color;
      ctx.lineWidth = type === 'lion' ? 5 : 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, -64);
      ctx.quadraticCurveTo(-36, -74 + wag, -40, -96 + wag * 0.6);
      ctx.stroke();
      if (type === 'lion') {
        ctx.fillStyle = '#9e4711';
        ctx.beginPath();
        ctx.arc(-40, -96 + wag * 0.6, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (type === 'bunny') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-18, -64, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'bird') {
      // Tail feathers
      ctx.fillStyle = shadeHex(color, -35);
      ctx.beginPath();
      ctx.moveTo(-12, -64);
      ctx.lineTo(-34, -52);
      ctx.lineTo(-30, -72);
      ctx.closePath();
      ctx.fill();
    }

    // Wizard or Hero flowing cape when flying/magic
    if (type === 'wizard' || (type === 'hero' && action === 'fly')) {
      const flap = Math.sin(t * 7) * 8;
      ctx.fillStyle = shadeHex(color, -25);
      ctx.beginPath();
      ctx.moveTo(-10, -110);
      ctx.quadraticCurveTo(-42, -72 + flap, -34, -36 - flap * 0.5);
      ctx.lineTo(-4, -58);
      ctx.closePath();
      ctx.fill();
    }

    // Back arm
    ctx.save();
    ctx.translate(0, -62);
    ctx.rotate(pose.torsoTilt);
    drawLimb(ctx, -10, -44, 22, pose.leftArmA, 20, pose.leftElbowA, 10, limbColor, handColor);
    ctx.restore();

    // Legs (from hip at y=-62)
    drawLimb(ctx, -9, -62, 29, pose.leftLegA, 29, pose.leftKneeA, 12, '#1f2338', color);
    drawLimb(ctx, 9, -62, 29, pose.rightLegA, 29, pose.rightKneeA, 12, '#2a2f4a', color);

    // Torso
    ctx.save();
    ctx.translate(0, -62);
    ctx.rotate(pose.torsoTilt);

    if (type === 'astronaut') {
      // Backpack
      ctx.fillStyle = '#cbd5e1';
      roundRectPath(ctx, -25, -48, 12, 34, 5);
      ctx.fill();
    }

    const torsoFill =
      type === 'astronaut' ? '#f8fafc' :
      type === 'chef' || type === 'bunny' || type === 'panda' ? '#ffffff' :
      type === 'ninja' ? '#242336' :
      type === 'dog' ? '#d49a6a' :
      type === 'lion' ? '#f4a242' :
      type === 'elephant' ? '#a8b5c9' :
      color;
    ctx.fillStyle = torsoFill;
    roundRectPath(ctx, -17, -50, 34, 52, 13);
    ctx.fill();

    // Outfit / animal chest detail
    if (type === 'panda') {
      ctx.fillStyle = '#1b1b26';
      roundRectPath(ctx, -17, -50, 34, 16, 8);
      ctx.fill();
    } else if (type === 'dog') {
      ctx.fillStyle = color;
      ctx.fillRect(-16, -48, 32, 7);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(4, -40, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'bird') {
      // Flapping wing
      const wingFlap = (action === 'fly' || action === 'dance' || action === 'celebrate') ? Math.sin(t * 16) * 0.55 : Math.sin(t * 3) * 0.08;
      ctx.save();
      ctx.translate(-4, -36);
      ctx.rotate(wingFlap);
      ctx.fillStyle = shadeHex(color, 35);
      ctx.beginPath();
      ctx.ellipse(-8, 8, 16, 9, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (type === 'robot') {
      ctx.fillStyle = '#1e293b';
      roundRectPath(ctx, -10, -38, 20, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#00f5d4';
      ctx.beginPath();
      ctx.arc(-4, -30, 2.5, 0, Math.PI * 2);
      ctx.arc(4, -30, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'astronaut') {
      ctx.fillStyle = color;
      roundRectPath(ctx, -10, -38, 20, 14, 4);
      ctx.fill();
    } else if (type === 'chef') {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, -34, 3, 0, Math.PI * 2);
      ctx.arc(0, -22, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'wizard') {
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(-17, -14, 34, 6);
    }

    // Head
    ctx.save();
    ctx.translate(0, -76);
    ctx.rotate(pose.headTilt);
    drawHead(ctx, type, color, emotion, t, isTalking, action, mouthOpen);
    ctx.restore();

    // Front arm
    const frontArmColor =
      type === 'dog' ? '#d49a6a' :
      type === 'lion' ? '#f4a242' :
      type === 'bunny' ? '#f1eff8' :
      type === 'panda' ? '#1b1b26' :
      type === 'elephant' ? '#a8b5c9' :
      color;
    const armInfo = drawLimb(ctx, 11, -44, 22, pose.rightArmA, 20, pose.rightElbowA, 10, frontArmColor, handColor);

    // Wizard wand/staff
    if (type === 'wizard' && (action === 'magic' || action === 'celebrate')) {
      ctx.strokeStyle = '#8b5a2b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(armInfo.ex, armInfo.ey);
      ctx.lineTo(armInfo.ex + 18, armInfo.ey - 28);
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(armInfo.ex + 18, armInfo.ey - 30, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore(); // end torso tilt

    // Action props & particles in character local space
    drawActionEffects(ctx, action, t, color, type);

    ctx.restore(); // end character transform

    // Optional name tag below feet
    if (name) {
      ctx.save();
      ctx.font = `600 ${Math.round(13 * scale)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 6;
      ctx.fillText(name, x, groundY + 22 * scale);
      ctx.restore();
    }
  }

  function drawConfetti(ctx, W, H, t, count = 44) {
    const colors = ['#ff5c8a', '#ffd166', '#00e5ff', '#8ac926', '#9b6dff', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const seed = Math.sin(i * 91.7) * 43758.5453;
      const frac = seed - Math.floor(seed);
      const cx = ((frac * W + Math.sin(t * 2 + i) * 35) % W + W) % W;
      const speed = 130 + (i % 5) * 40;
      const cy = ((i * 37 + t * speed) % (H * 0.95));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * (3 + (i % 4)) + i);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(-5, -3, 10, 6);
      ctx.restore();
    }
  }

  function drawSpeechBubble(ctx, opts) {
    const { text, speaker, anchorX, anchorY, W, H, progress, fontFam, scale = 1 } = opts;
    if (!text) return;

    const pop = easeOutBack(clamp(progress / 0.25));
    const fs = Math.max(15, Math.round(Math.min(W, H) * 0.032));
    ctx.save();
    ctx.font = `700 ${fs}px ${fontFam}`;

    const maxBoxW = Math.min(W * 0.72, 520);
    const words = text.split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width > maxBoxW - 36 && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);

    const lh = fs * 1.3;
    const textW = Math.max(...lines.map(l => ctx.measureText(l).width), speaker ? ctx.measureText(speaker).width : 40);
    const boxW = Math.min(maxBoxW, textW + 38);
    const headerH = speaker ? fs * 0.85 : 0;
    const boxH = lines.length * lh + headerH + 24;

    const bx = clamp(anchorX - boxW / 2, 18, W - boxW - 18);
    const by = clamp(anchorY - boxH - 18, 18, H * 0.55);

    ctx.translate(bx + boxW / 2, by + boxH / 2);
    ctx.scale(pop, pop);
    ctx.translate(-(bx + boxW / 2), -(by + boxH / 2));

    // Shadow & bubble body
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    roundRectPath(ctx, bx, by, boxW, boxH, 18);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Pointer tail toward character
    const tailX = clamp(anchorX, bx + 26, bx + boxW - 26);
    ctx.beginPath();
    ctx.moveTo(tailX - 10, by + boxH - 1);
    ctx.lineTo(tailX, by + boxH + 16 * scale);
    ctx.lineTo(tailX + 12, by + boxH - 1);
    ctx.closePath();
    ctx.fill();

    // Speaker label
    let ty = by + 16;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    if (speaker) {
      ctx.fillStyle = '#6c4cff';
      ctx.font = `800 ${Math.round(fs * 0.72)}px ${fontFam}`;
      ctx.fillText(speaker.toUpperCase(), bx + 18, ty - 2);
      ty += headerH;
    }

    // Grapheme-safe soft reveal (preserves Hindi/Kannada/Tamil ligatures)
    const revealFrac = clamp(progress / 0.5);
    const segmenter = (typeof Intl !== 'undefined' && Intl.Segmenter) ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
    const lineGraphemes = lines.map(ln => segmenter ? [...segmenter.segment(ln)].map(s => s.segment) : Array.from(ln));
    const totalG = lineGraphemes.reduce((acc, g) => acc + g.length, 0);
    const charLimit = Math.ceil(totalG * revealFrac);
    let shown = 0;

    ctx.fillStyle = '#18172b';
    ctx.font = `700 ${fs}px ${fontFam}`;
    lineGraphemes.forEach((gr, idx) => {
      const rem = Math.max(0, charLimit - shown);
      const part = gr.slice(0, rem).join('');
      shown += gr.length;
      ctx.fillText(part, bx + 18, ty + idx * lh);
    });

    ctx.restore();
  }

  function drawSubtitles(ctx, text, speaker, W, H, fontFam, alpha = 1) {
    if (!text) return;
    const fs = Math.max(15, Math.round(Math.min(W, H) * 0.032));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `600 ${fs}px ${fontFam}`;
    const display = speaker ? `${speaker}: ${text}` : text;

    const maxW = W * 0.86;
    const words = display.split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width > maxW - 36 && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);

    const lh = fs * 1.3;
    const w = Math.min(maxW, Math.max(...lines.map(l => ctx.measureText(l).width)) + 38);
    const h = lines.length * lh + 18;
    const x = W / 2 - w / 2;
    const y = H - h - Math.max(24, H * 0.045);

    ctx.fillStyle = 'rgba(10, 10, 22, 0.78)';
    roundRectPath(ctx, x, y, w, h, 12);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    lines.forEach((ln, i) => {
      ctx.fillText(ln, W / 2, y + 10 + i * lh);
    });
    ctx.restore();
  }

  function drawKineticTitle(ctx, text, W, H, lt, dur, fontFam) {
    if (!text) return;
    const fs = Math.max(18, Math.round(Math.min(W, H) * 0.048));
    ctx.save();
    ctx.font = `800 ${fs}px ${fontFam}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 16;

    const words = text.split(/\s+/);
    const lines = [];
    let cur = [];
    for (const w of words) {
      const t = [...cur, w].join(' ');
      if (ctx.measureText(t).width > W * 0.82 && cur.length) {
        lines.push(cur);
        cur = [w];
      } else {
        cur.push(w);
      }
    }
    lines.push(cur);

    const lh = fs * 1.25;
    const topY = H * 0.14;
    const sp = ctx.measureText(' ').width;
    const exit = clamp((dur - lt) / 0.35);
    let idx = 0;

    lines.forEach((ln, r) => {
      const ws = ln.map(w => ctx.measureText(w).width);
      const tot = ws.reduce((a, b) => a + b, 0) + sp * (ln.length - 1);
      let wx = W / 2 - tot / 2;
      const wy = topY + r * lh;
      ln.forEach((w, k) => {
        const p = clamp((lt - idx * 0.08) / 0.38);
        const s = Math.max(0, easeOutBack(p));
        ctx.save();
        ctx.globalAlpha = clamp(p * 2) * exit;
        ctx.translate(wx + ws[k] / 2, wy);
        ctx.scale(s, s);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(w, 0, 0);
        ctx.restore();
        wx += ws[k] + sp;
        idx++;
      });
    });

    ctx.restore();
  }

  global.CharacterEngine = {
    drawCharacter,
    drawConfetti,
    drawSpeechBubble,
    drawSubtitles,
    drawKineticTitle
  };
})(window);
