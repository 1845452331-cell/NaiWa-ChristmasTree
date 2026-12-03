import * as THREE from 'three';

const SCRATCH_PRIZES = [
  { rank: '🏆 欧皇特等奖', text: '2027 暴富免单 · 0 Bug 护体 · 快乐翻倍' },
  { rank: '👑 奶家人锦鲤奖', text: '心想事成 · 发量浓密 · 好运连连一整年' },
  { rank: '🎄 平安夜隐藏款', text: '烦恼全部清零 · 逢考必过 · 升职加薪' },
  { rank: '✨ 极光许愿大奖', text: '全网呼叫奶家人 · 岁岁常欢愉 · 万事胜意' }
];

const POKE_PHRASES = [
  '快乐 +99!', 'Bug 退散!', '暴富 +1!', '发量浓密!', '哈哈哈哈!', '奶家人认证!', '好运 +100!'
];

const SLOT_COL1 = ['🐸 奶蛙护体', '🎄 圣诞锦鲤', '💻 代码之神', '👑 奶家人VIP', '✨ 极光眷顾'];
const SLOT_COL2 = ['一次编译过', '水逆全退散', '熬夜不秃头', '天天笑出声', '好运连连转'];
const SLOT_COL3 = ['💰 年终暴富', '❤️ 平安喜乐', '🏆 逢考必过', '🎁 愿望全实现', '🚀 万事胜意'];

function drawCoverImage(ctx, imgEl, x, y, w, h) {
  if (!imgEl) return;
  const iw = imgEl.width || 640;
  const ih = imgEl.height || 640;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (iw - sw) * 0.5;
  const sy = (ih - sh) * 0.5;
  ctx.drawImage(imgEl, sx, sy, sw, sh, x, y, w, h);
}

/**
 * Creates a live, interactive 640x640 CanvasTexture controller for a greeting card!
 */
export function createInteractiveCardController(card, maxAniso = 4, audioCallbacks = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;

  let loadedImg = null;
  let dirty = true;
  const gameType = card.gameType || 'photo';

  // --- Game 1: Scratch-off Gold Foil State ---
  let foilCanvas = null;
  let foilCtx = null;
  let scratchRevealed = false;
  let prizeIndex = 0;
  let scratchMoves = 0;
  let lastScratchSound = 0;

  function initFoilLayer() {
    if (!foilCanvas) {
      foilCanvas = document.createElement('canvas');
      foilCanvas.width = 596;
      foilCanvas.height = 596;
      foilCtx = foilCanvas.getContext('2d');
    }
    foilCtx.globalCompositeOperation = 'source-over';
    const g = foilCtx.createLinearGradient(0, 0, 596, 596);
    g.addColorStop(0, '#e9cf8c');
    g.addColorStop(0.35, '#f7e4ad');
    g.addColorStop(0.65, '#cfa552');
    g.addColorStop(1, '#ecd28e');
    foilCtx.fillStyle = g;
    foilCtx.fillRect(0, 0, 596, 596);

    // Subtle festive diagonal sheen & stars on foil
    foilCtx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
    foilCtx.lineWidth = 2;
    foilCtx.strokeRect(18, 18, 560, 560);

    foilCtx.fillStyle = 'rgba(120, 82, 20, 0.16)';
    for (let i = 0; i < 28; i++) {
      foilCtx.beginPath();
      foilCtx.arc(((i * 97) % 540) + 28, ((i * 67) % 520) + 30, 8 + (i % 3) * 5, 0, Math.PI * 2);
      foilCtx.fill();
    }

    foilCtx.textAlign = 'center';
    foilCtx.fillStyle = '#4a310c';
    foilCtx.font = 'bold 38px "PingFang SC", "Microsoft YaHei", sans-serif';
    foilCtx.fillText('🎄 圣诞欧气刮刮乐 🎄', 298, 225);

    foilCtx.fillStyle = '#6b4712';
    foilCtx.font = '600 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    foilCtx.fillText('用鼠标在卡面涂抹刮开金箔', 298, 285);
    foilCtx.fillText('解锁你的专属圣诞奶蛙盲盒签！', 298, 326);

    foilCtx.fillStyle = 'rgba(74, 49, 12, 0.85)';
    foilCtx.beginPath();
    foilCtx.roundRect(148, 372, 300, 50, 25);
    foilCtx.fill();
    foilCtx.fillStyle = '#fef3c7';
    foilCtx.font = 'bold 21px "PingFang SC", sans-serif';
    foilCtx.fillText('✦ 刮开有惊喜 · #奶家人 ✦', 298, 405);

    scratchRevealed = false;
    scratchMoves = 0;
    dirty = true;
  }

  if (gameType === 'scratch') {
    initFoilLayer();
  }

  // --- Game 2: Poke-Naiwa Jelly Bounce & Floating Popups State ---
  let pokeCount = 0;
  let jellyScaleX = 1.0;
  let jellyScaleY = 1.0;
  let jellyVelX = 0;
  let jellyVelY = 0;
  const floatingPopups = []; // { x, y, text, alpha, vy, color }

  // --- Game 3: Christmas Code Fortune Slot Machine State ---
  const reels = [
    { pos: 0, target: 0, speed: 0, spinning: false, items: SLOT_COL1 },
    { pos: 1, target: 1, speed: 0, spinning: false, items: SLOT_COL2 },
    { pos: 0, target: 0, speed: 0, spinning: false, items: SLOT_COL3 }
  ];
  let slotCelebration = 0;

  // --- Game 4: Musical Snowglobe & 5 Bells State ---
  const globeFlakes = Array.from({ length: 56 }, (_, i) => ({
    x: 80 + ((i * 79) % 480),
    y: 90 + ((i * 63) % 440),
    vx: (Math.random() - 0.5) * 25,
    vy: 18 + Math.random() * 28,
    r: 2.5 + (i % 4) * 1.4
  }));
  const bellRipples = []; // { x, y, r, alpha }
  const BELL_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0];
  const BELL_LABELS = ['Do', 'Re', 'Mi', 'So', 'La'];

  // --- Photo Sparkle Burst State ---
  const photoSparkles = [];

  // Load Card Image
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    loadedImg = img;
    dirty = true;
  };
  img.src = card.image;

  // =========================================================================
  // INTERACTION HANDLERS (u, v in [0..1], where v=1 is top, v=0 is bottom)
  // =========================================================================
  function uvToCanvas(u, v) {
    return {
      cx: u * 640,
      cy: (1.0 - v) * 640
    };
  }

  function handlePointerMove(u, v, isDragging) {
    const { cx, cy } = uvToCanvas(u, v);

    if (gameType === 'scratch' && isDragging && !scratchRevealed && foilCtx) {
      const fx = cx - 22;
      const fy = cy - 22;
      foilCtx.globalCompositeOperation = 'destination-out';
      const brush = foilCtx.createRadialGradient(fx, fy, 8, fx, fy, 52);
      brush.addColorStop(0, 'rgba(0,0,0,1)');
      brush.addColorStop(0.75, 'rgba(0,0,0,0.9)');
      brush.addColorStop(1, 'rgba(0,0,0,0)');
      foilCtx.fillStyle = brush;
      foilCtx.beginPath();
      foilCtx.arc(fx, fy, 52, 0, Math.PI * 2);
      foilCtx.fill();

      scratchMoves++;
      const now = performance.now();
      if (now - lastScratchSound > 95) {
        lastScratchSound = now;
        audioCallbacks.playTone?.(720 + (scratchMoves % 5) * 60, 0.04, 0.18);
      }
      if (scratchMoves > 34) {
        scratchRevealed = true;
        audioCallbacks.playChime?.();
      }
      dirty = true;
      return true;
    }

    if (gameType === 'snowglobe') {
      // Stir snowglobe flakes around cursor!
      for (const f of globeFlakes) {
        const dx = f.x - cx;
        const dy = f.y - cy;
        const d = Math.hypot(dx, dy);
        if (d < 120 && d > 1) {
          f.vx += (dx / d) * 38 + (Math.random() - 0.5) * 30;
          f.vy -= 36;
        }
      }
      dirty = true;
    }
    return false;
  }

  function handlePointerTap(u, v) {
    const { cx, cy } = uvToCanvas(u, v);

    if (gameType === 'scratch') {
      if (scratchRevealed) {
        prizeIndex = (prizeIndex + 1) % SCRATCH_PRIZES.length;
        initFoilLayer();
        audioCallbacks.playTone?.(523.25, 0.08, 0.4);
      } else {
        // Big scratch dab on tap too!
        handlePointerMove(u, v, true);
        if (foilCtx) {
          foilCtx.globalCompositeOperation = 'destination-out';
          foilCtx.beginPath();
          foilCtx.arc(cx - 22, cy - 22, 78, 0, Math.PI * 2);
          foilCtx.fill();
          scratchMoves += 8;
          if (scratchMoves > 32) {
            scratchRevealed = true;
            audioCallbacks.playChime?.();
          }
          dirty = true;
        }
      }
      return true;
    }

    if (gameType === 'poke') {
      pokeCount++;
      // Elastic jelly squish impulse!
      jellyScaleX = 1.20;
      jellyScaleY = 0.82;
      jellyVelX = 0;
      jellyVelY = 0;

      const phrase = pokeCount === 10
        ? '👑 解锁 SSR 尊贵奶家人皇冠!'
        : POKE_PHRASES[pokeCount % POKE_PHRASES.length];
      const colors = ['#fde047', '#5eead4', '#fda4af', '#fef08a'];
      floatingPopups.push({
        x: Math.max(120, Math.min(520, cx)),
        y: Math.max(140, Math.min(480, cy)),
        text: phrase,
        alpha: 1.0,
        vy: -95,
        color: colors[pokeCount % colors.length]
      });

      const scaleNotes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      audioCallbacks.playTone?.(scaleNotes[pokeCount % scaleNotes.length], 0.13, 0.55);
      if (pokeCount === 10) audioCallbacks.playChime?.();
      dirty = true;
      return true;
    }

    if (gameType === 'slot') {
      const anySpinning = reels.some((r) => r.spinning);
      if (!anySpinning) {
        reels.forEach((r, idx) => {
          r.spinning = true;
          r.speed = 14 + idx * 2;
          const extraTurns = 6 + idx * 4 + Math.floor(Math.random() * r.items.length);
          r.target = Math.floor(r.pos) + extraTurns;
        });
        slotCelebration = 0;
        audioCallbacks.playTone?.(587.33, 0.10, 0.4);
        dirty = true;
      }
      return true;
    }

    if (gameType === 'snowglobe') {
      // Check which of the 5 bells at top was tapped (or pick nearest bell + shake snow!)
      let bellIdx = Math.floor(((cx - 90) / 460) * 5);
      bellIdx = Math.max(0, Math.min(4, bellIdx));
      const bx = 136 + bellIdx * 92;
      const by = 104;
      bellRipples.push({ x: bx, y: by, r: 16, alpha: 1.0 });
      audioCallbacks.playTone?.(BELL_NOTES[bellIdx], 0.16, 1.3);

      // Shake snowglobe upward!
      for (const f of globeFlakes) {
        f.vx += (Math.random() - 0.5) * 90;
        f.vy = -40 - Math.random() * 80;
      }
      dirty = true;
      return true;
    }

    // Standard photo card: spawn festive golden star burst on tap
    for (let s = 0; s < 6; s++) {
      photoSparkles.push({
        x: cx + (Math.random() - 0.5) * 40,
        y: cy + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 90,
        vy: -50 - Math.random() * 70,
        alpha: 1.0
      });
    }
    audioCallbacks.playTone?.(783.99, 0.08, 0.5);
    dirty = true;
    return false;
  }

  function triggerPrimaryAction() {
    if (gameType === 'scratch') {
      if (!scratchRevealed) {
        scratchRevealed = true;
        audioCallbacks.playChime?.();
        dirty = true;
      } else {
        prizeIndex = (prizeIndex + 1) % SCRATCH_PRIZES.length;
        initFoilLayer();
      }
    } else {
      handlePointerTap(0.5, 0.5);
    }
  }

  // =========================================================================
  // FRAME UPDATE & RENDERING
  // =========================================================================
  function update(dt) {
    // Update Poke jelly physics & floating popups
    if (gameType === 'poke') {
      if (Math.abs(jellyScaleX - 1.0) > 0.002 || Math.abs(jellyVelX) > 0.002) {
        const k = 140;
        const d = 11;
        jellyVelX += ((1.0 - jellyScaleX) * k - jellyVelX * d) * dt;
        jellyVelY += ((1.0 - jellyScaleY) * k - jellyVelY * d) * dt;
        jellyScaleX += jellyVelX * dt;
        jellyScaleY += jellyVelY * dt;
        dirty = true;
      }
      for (let i = floatingPopups.length - 1; i >= 0; i--) {
        const p = floatingPopups[i];
        p.y += p.vy * dt;
        p.alpha -= dt * 0.95;
        if (p.alpha <= 0) floatingPopups.splice(i, 1);
        dirty = true;
      }
    }

    // Update Slot reels
    if (gameType === 'slot') {
      let justFinishedAll = false;
      for (const r of reels) {
        if (r.spinning) {
          const prevFloor = Math.floor(r.pos);
          r.pos += r.speed * dt;
          if (Math.floor(r.pos) !== prevFloor) {
            audioCallbacks.playTone?.(660 + (prevFloor % 4) * 55, 0.03, 0.12);
          }
          if (r.pos >= r.target) {
            r.pos = r.target;
            r.spinning = false;
            if (!reels.some((x) => x.spinning)) {
              justFinishedAll = true;
            }
          }
          dirty = true;
        }
      }
      if (justFinishedAll) {
        slotCelebration = 1.0;
        audioCallbacks.playChime?.();
      }
      if (slotCelebration > 0) {
        slotCelebration = Math.max(0, slotCelebration - dt * 0.6);
        dirty = true;
      }
    }

    // Update Snowglobe continuous gentle snow + ripples
    if (gameType === 'snowglobe') {
      for (const f of globeFlakes) {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vx *= Math.exp(-1.8 * dt);
        f.vy += (28 - f.vy) * 1.5 * dt;
        if (f.y > 530) { f.y = 85; f.x = 70 + Math.random() * 500; }
        if (f.x < 50) f.x = 590;
        if (f.x > 590) f.x = 50;
      }
      for (let i = bellRipples.length - 1; i >= 0; i--) {
        const br = bellRipples[i];
        br.r += dt * 110;
        br.alpha -= dt * 1.4;
        if (br.alpha <= 0) bellRipples.splice(i, 1);
      }
      dirty = true;
    }

    if (photoSparkles.length > 0) {
      for (let i = photoSparkles.length - 1; i >= 0; i--) {
        const s = photoSparkles[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.alpha -= dt * 1.3;
        if (s.alpha <= 0) photoSparkles.splice(i, 1);
      }
      dirty = true;
    }

    if (!dirty) return;
    dirty = false;
    renderCanvas();
  }

  function renderCanvas() {
    // Outer soft ivory mat liner
    ctx.fillStyle = '#e8e4da';
    ctx.fillRect(0, 0, 640, 640);
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, 604, 604);

    ctx.save();
    ctx.beginPath();
    ctx.rect(22, 22, 596, 596);
    ctx.clip();

    if (gameType === 'scratch') {
      // Prize interior underneath foil!
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(22, 22, 596, 596);
      drawCoverImage(ctx, loadedImg, 22, 22, 596, 480);

      const prize = SCRATCH_PRIZES[prizeIndex % SCRATCH_PRIZES.length];
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.beginPath();
      ctx.roundRect(38, 415, 564, 112, 16);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 26px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(prize.rank, 320, 456);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 20px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(prize.text, 320, 494);

      if (!scratchRevealed && foilCanvas) {
        ctx.drawImage(foilCanvas, 22, 22);
      } else {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.9)';
        ctx.beginPath();
        ctx.roundRect(195, 42, 250, 38, 19);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 18px "PingFang SC", sans-serif';
        ctx.fillText('🎉 已开奖！点击再抽一张', 320, 67);
      }
    } else if (gameType === 'poke') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(22, 22, 596, 596);

      ctx.save();
      ctx.translate(320, 340);
      ctx.scale(jellyScaleX, jellyScaleY);
      drawCoverImage(ctx, loadedImg, -298, -318, 596, 596);
      if (pokeCount >= 10) {
        ctx.font = 'bold 64px serif';
        ctx.textAlign = 'center';
        ctx.fillText('👑', 0, -210);
      }
      ctx.restore();

      // Live Poke Counter Pill at top
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(38, 38, 310, 46, 23);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 20px "PingFang SC", sans-serif';
      ctx.fillText(`🐸 戳肚皮攒快乐：${pokeCount}`, 58, 68);

      // Floating comic popups
      ctx.textAlign = 'center';
      for (const p of floatingPopups) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 5;
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }
    } else if (gameType === 'slot') {
      const bg = ctx.createLinearGradient(0, 22, 0, 618);
      bg.addColorStop(0, '#0b1528');
      bg.addColorStop(1, '#172542');
      ctx.fillStyle = bg;
      ctx.fillRect(22, 22, 596, 596);

      // Top Naiwa mascot banner
      if (loadedImg) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(44, 40, 175, 175, 18);
        ctx.clip();
        drawCoverImage(ctx, loadedImg, 44, 40, 175, 175);
        ctx.restore();
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#5eead4';
      ctx.font = 'bold 18px Consolas, monospace';
      ctx.fillText('// #代码 · 圣诞运势编译器', 238, 78);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 28px "PingFang SC", sans-serif';
      ctx.fillText('2027 奶家人好运摇奖机', 238, 122);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '18px "PingFang SC", sans-serif';
      ctx.fillText('点击卡面任意位置摇出专属词条 👇', 238, 162);

      // 3 Golden Slot Reels
      reels.forEach((r, idx) => {
        const rx = 44 + idx * 188;
        const ry = 242;
        const rw = 176;
        const rh = 190;

        ctx.fillStyle = '#09101f';
        ctx.strokeStyle = slotCelebration > 0 ? '#fde047' : 'rgba(94, 234, 212, 0.45)';
        ctx.lineWidth = slotCelebration > 0 ? 3.5 : 2;
        ctx.beginPath();
        ctx.roundRect(rx, ry, rw, rh, 14);
        ctx.fill();
        ctx.stroke();

        const baseIdx = Math.floor(r.pos);
        const frac = r.pos - baseIdx;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(rx + 4, ry + 6, rw - 8, rh - 12, 10);
        ctx.clip();

        ctx.textAlign = 'center';
        for (let offset = -1; offset <= 1; offset++) {
          const item = r.items[((baseIdx + offset) % r.items.length + r.items.length) % r.items.length];
          const itemY = ry + rh * 0.54 + (offset - frac) * 58;
          ctx.fillStyle = offset === 0 ? '#fef08a' : 'rgba(148, 163, 184, 0.42)';
          ctx.font = offset === 0 ? 'bold 21px "PingFang SC", sans-serif' : '17px "PingFang SC", sans-serif';
          ctx.fillText(item, rx + rw * 0.5, itemY);
        }
        ctx.restore();
      });

      // Spin Trigger Button Graphic
      ctx.fillStyle = 'rgba(245, 158, 11, 0.24)';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(120, 456, 400, 52, 26);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 21px "PingFang SC", sans-serif';
      ctx.fillText('🎰 点击卡面编译新一年好运！', 320, 490);
    } else if (gameType === 'snowglobe') {
      drawCoverImage(ctx, loadedImg, 22, 22, 596, 596);

      // Interactive Snowflakes inside card
      ctx.fillStyle = 'rgba(255, 252, 235, 0.88)';
      for (const f of globeFlakes) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5 Clickable Golden Bells along top arch
      for (let b = 0; b < 5; b++) {
        const bx = 136 + b * 92;
        const by = 92 + Math.abs(b - 2) * 8;
        ctx.fillStyle = 'rgba(10, 20, 38, 0.72)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.font = '22px serif';
        ctx.fillText('🔔', bx, by + 2);
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText(BELL_LABELS[b], bx, by + 21);
      }

      for (const br of bellRipples) {
        ctx.strokeStyle = `rgba(254, 240, 138, ${Math.max(0, br.alpha)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(br.x, br.y, br.r, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      // Photo / Code Overlay Card
      drawCoverImage(ctx, loadedImg, 22, 22, 596, 596);

      if (card.mode === 'code_overlay') {
        ctx.fillStyle = 'rgba(10, 18, 34, 0.80)';
        ctx.strokeStyle = 'rgba(94, 234, 212, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(38, 38, 360, 112, 14);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.font = 'bold 17px Consolas, monospace';
        ctx.fillStyle = '#c084fc';
        ctx.fillText('const ', 56, 72);
        ctx.fillStyle = '#5eead4';
        ctx.fillText('xmas = ', 112, 72);
        ctx.fillStyle = '#fde047';
        ctx.fillText("sendTree('#奶家人');", 178, 72);
        ctx.fillStyle = '#86efac';
        ctx.fillText('✓ bugs: 0  |  joy: Infinity', 56, 104);
        ctx.fillStyle = '#93c5fd';
        ctx.font = '15px "PingFang SC", sans-serif';
        ctx.fillText('// 程序员式浪漫 · 圣诞快乐', 56, 132);
      }

      for (const s of photoSparkles) {
        ctx.fillStyle = `rgba(253, 224, 71, ${Math.max(0, s.alpha)})`;
        ctx.font = '26px serif';
        ctx.fillText('✦', s.x, s.y);
      }
    }

    // Clean Bottom Caption Bar
    const pillGrad = ctx.createLinearGradient(0, 534, 0, 618);
    pillGrad.addColorStop(0, 'rgba(8, 15, 30, 0)');
    pillGrad.addColorStop(0.4, 'rgba(8, 15, 30, 0.62)');
    pillGrad.addColorStop(1, 'rgba(8, 15, 30, 0.88)');
    ctx.fillStyle = pillGrad;
    ctx.fillRect(22, 534, 596, 84);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText((card.title || '圣诞奶蛙').slice(0, 17), 40, 594);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#fde047';
    ctx.font = '600 16px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(card.date || '#奶蛙 #奶家人', 598, 594);

    ctx.restore();
    tex.needsUpdate = true;
  }

  renderCanvas();

  return {
    texture: tex,
    gameType,
    actionLabel: card.actionLabel || '',
    handlePointerMove,
    handlePointerTap,
    triggerPrimaryAction,
    update,
    dispose: () => tex.dispose()
  };
}
