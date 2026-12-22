import { PALETTE, PHYSICS } from './constants';
import type { DoorRuntime, PlatformRuntime, PlayerState, SimState, SpikeRuntime } from './types';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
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

function drawBackground(ctx: CanvasRenderingContext2D, sim: SimState, vw: number, vh: number): void {
  // Fast flat atmospheric bands (zero per-frame gradient allocation for 60fps on mobile)
  ctx.fillStyle = '#0f0d17';
  ctx.fillRect(0, 0, vw, vh * 0.36);
  ctx.fillStyle = '#14111f';
  ctx.fillRect(0, vh * 0.36, vw, vh * 0.32);
  ctx.fillStyle = '#191526';
  ctx.fillRect(0, vh * 0.68, vw, vh * 0.34);

  // Far parallax geometric monolith arches
  const farOffset = -(sim.cameraX * 0.16) % 240;
  ctx.fillStyle = '#1b1729';
  for (let x = farOffset - 240; x < vw + 240; x += 240) {
    ctx.fillRect(Math.round(x), 60, 44, vh);
    ctx.fillRect(Math.round(x) + 44, 60, 110, 28);
    // Subtle window cutout
    ctx.fillStyle = '#13101d';
    ctx.fillRect(Math.round(x) + 12, 110, 20, 44);
    ctx.fillStyle = '#1b1729';
  }

  // Mid parallax subtle stone pillars
  const midOffset = -(sim.cameraX * 0.34) % 340;
  ctx.fillStyle = '#201b30';
  for (let x = midOffset - 340; x < vw + 340; x += 340) {
    const rx = Math.round(x);
    ctx.fillRect(rx + 100, 110, 26, vh);
    ctx.fillRect(rx + 92, 110, 42, 12);
    ctx.fillRect(rx + 92, 260, 42, 10);
  }

  // Drifting ambient cavern dust motes (lightweight pixel squares)
  ctx.fillStyle = 'rgba(254, 243, 199, 0.14)';
  for (let i = 0; i < 12; i++) {
    const mx = ((i * 113 + sim.time * (8 + (i % 3) * 4) - sim.cameraX * 0.25) % (vw + 40) + (vw + 40)) % (vw + 40) - 20;
    const my = ((i * 73 + Math.sin(sim.time * 0.8 + i) * 16) % Math.max(80, vh - 80)) + 40;
    ctx.fillRect(Math.round(mx), Math.round(my), i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 3 : 2);
  }
}

function drawTorches(ctx: CanvasRenderingContext2D, sim: SimState): void {
  const torches = sim.level.torches;
  if (!torches) return;
  for (const t of torches) {
    const flicker = Math.sin(sim.time * 13 + t.x) * 2 + Math.cos(sim.time * 23 + t.y) * 1.2;
    // Crisp stepped pixel-art amber glow (way faster than radial gradients & authentic!)
    ctx.fillStyle = 'rgba(245, 158, 11, 0.055)';
    ctx.beginPath();
    ctx.arc(t.x, t.y - 6, 68 + flicker * 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(251, 191, 36, 0.10)';
    ctx.beginPath();
    ctx.arc(t.x, t.y - 6, 36 + flicker, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(254, 243, 199, 0.12)';
    ctx.beginPath();
    ctx.arc(t.x, t.y - 6, 18 + flicker * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // Wall bracket & wooden handle
    ctx.fillStyle = '#474263';
    ctx.fillRect(t.x - 6, t.y + 4, 12, 4);
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(t.x - 3, t.y - 2, 6, 16);

    // Pixel flame
    ctx.fillStyle = PALETTE.torchFlame;
    ctx.fillRect(t.x - 5, t.y - 11 - flicker * 0.5, 10, 10 + flicker * 0.5);
    ctx.fillStyle = PALETTE.torchCore;
    ctx.fillRect(t.x - 3, t.y - 8 - flicker * 0.4, 6, 6);
  }
}

function drawSigns(ctx: CanvasRenderingContext2D, sim: SimState): void {
  const signs = sim.level.signs;
  if (!signs) return;
  ctx.font = 'bold 10px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  for (const s of signs) {
    // Post
    ctx.fillStyle = '#3b334f';
    ctx.fillRect(s.x - 2, s.y - 34, 4, 34);
    // Board
    ctx.fillStyle = '#2b2540';
    ctx.fillRect(s.x - 22, s.y - 52, 44, 22);
    ctx.strokeStyle = '#565078';
    ctx.lineWidth = 2;
    ctx.strokeRect(s.x - 22, s.y - 52, 44, 22);
    // Text
    ctx.fillStyle = '#fef3c7';
    ctx.fillText(s.text, s.x, s.y - 37);
  }
}

function drawMovingTrack(ctx: CanvasRenderingContext2D, plat: PlatformRuntime): void {
  if (plat.kind !== 'moving') return;
  const sx = plat.x + plat.w * 0.5;
  const sy = plat.y + plat.h * 0.5;
  const ex = sx + (plat.dx ?? 0);
  const ey = sy + (plat.dy ?? 0);
  ctx.save();
  ctx.strokeStyle = 'rgba(154, 150, 186, 0.28)';
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.setLineDash([]);
  // Anchor rivets
  ctx.fillStyle = '#565078';
  ctx.fillRect(sx - 4, sy - 4, 8, 8);
  ctx.fillRect(ex - 4, ey - 4, 8, 8);
  ctx.restore();
}

function drawPlatform(ctx: CanvasRenderingContext2D, plat: PlatformRuntime, time: number): void {
  if (!plat.visible) return;

  drawMovingTrack(ctx, plat);

  let ox = 0;
  let oy = 0;
  if (plat.kind === 'collapse' && plat.shakeTimer > 0) {
    ox = (Math.random() - 0.5) * 6;
    oy = (Math.random() - 0.5) * 4;
  }

  const x = Math.round(plat.curX + ox);
  const y = Math.round(plat.curY + oy);
  const w = Math.round(plat.w);
  const h = Math.round(plat.h);

  ctx.save();
  ctx.globalAlpha = plat.alpha;

  if (plat.kind === 'moving' || plat.kind === 'wall') {
    // Riveted iron plate styling
    ctx.fillStyle = PALETTE.ironBody;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = PALETTE.ironHighlight;
    ctx.fillRect(x, y, w, 5);
    ctx.fillStyle = '#242236';
    ctx.fillRect(x, y + h - 4, w, 4);
    ctx.strokeStyle = '#1b1829';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    // Corner rivets
    ctx.fillStyle = PALETTE.ironRivet;
    ctx.fillRect(x + 5, y + 7, 3, 3);
    ctx.fillRect(x + w - 8, y + 7, 3, 3);
    if (h > 26) {
      ctx.fillRect(x + 5, y + h - 10, 3, 3);
      ctx.fillRect(x + w - 8, y + h - 10, 3, 3);
    }
    ctx.restore();
    return;
  }

  // Subtle shimmer tell for fake safe platforms
  const isShimmering = plat.kind === 'fake' && plat.tell === 'shimmer';
  const shimmerPulse = isShimmering ? Math.sin(time * 5.2) * 0.5 + 0.5 : 0;

  // Base pixel stone block
  ctx.fillStyle = plat.kind === 'falling' ? '#3d334c' : isShimmering ? '#3d3659' : PALETTE.stoneBody;
  ctx.fillRect(x, y, w, h);

  // Subtle drop shadow under block bottom
  ctx.fillStyle = PALETTE.stoneBottom;
  ctx.fillRect(x, y + Math.min(h, Math.max(4, h - 6)), w, 6);

  // Crisp top highlight bevel
  ctx.fillStyle = plat.kind === 'falling' ? '#615075' : isShimmering ? '#62598a' : PALETTE.stoneTop;
  ctx.fillRect(x, y, w, 6);

  // Brick mortar texture (minimalist clean grid)
  ctx.fillStyle = PALETTE.stoneMortar;
  const rowH = 26;
  for (let ry = y + 26; ry < y + h - 6; ry += rowH) {
    ctx.fillRect(x, ry, w, 2);
    const stagger = Math.floor((ry - y) / rowH) % 2 === 0 ? 0 : 20;
    for (let rx = x + stagger + 36; rx < x + w - 8; rx += 42) {
      ctx.fillRect(rx, ry - rowH + 2, 2, rowH - 2);
    }
  }

  // Clean dark outer pixel edge (soften side edges for flush floor traps so they look sneaky!)
  if (plat.kind === 'vanish' || plat.kind === 'invisible_hole') {
    ctx.strokeStyle = 'rgba(24, 20, 36, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + 1);
    ctx.lineTo(x + w, y + 1);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#181424';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }

  // Fair subtle visual tells for traps!
  if (plat.tell === 'crack' || plat.kind === 'collapse') {
    ctx.strokeStyle = plat.kind === 'falling' ? '#c2410c' : '#d97706';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.3, y + 2);
    ctx.lineTo(x + w * 0.36, y + Math.min(h * 0.5, 14));
    ctx.lineTo(x + w * 0.28, y + Math.min(h - 4, 24));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + w * 0.72, y + 2);
    ctx.lineTo(x + w * 0.66, y + Math.min(h * 0.45, 12));
    ctx.stroke();
  }

  if (plat.tell === 'seam' && plat.kind === 'vanish') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(x + 2, y + 1, 2, 5);
    ctx.fillRect(x + w - 4, y + 1, 2, 5);
  }

  if (plat.tell === 'pebble' && plat.kind === 'invisible_hole') {
    // Tiny subtle bouncing pebbles hint at an invisible pit
    ctx.fillStyle = 'rgba(254, 243, 199, 0.22)';
    const bob = Math.sin(time * 4 + x) > 0.6 ? -1 : 0;
    ctx.fillRect(x + 12, y - 2 + bob, 3, 2);
    ctx.fillRect(x + w * 0.5, y - 2 - bob, 3, 2);
    ctx.fillRect(x + w - 18, y - 2 + bob, 2, 2);
  }

  if (isShimmering && shimmerPulse > 0.55) {
    ctx.fillStyle = 'rgba(254, 243, 199, 0.14)';
    ctx.fillRect(x + 8, y + 1, w - 16, 3);
  }

  ctx.restore();
}

function drawSpike(ctx: CanvasRenderingContext2D, sp: SpikeRuntime): void {
  if (!sp.revealed && sp.popProgress <= 0.02) return;

  const toothW = 12;
  const count = Math.max(1, Math.round(sp.w / toothW));
  const actualToothW = sp.w / count;
  const activeH = sp.h * sp.popProgress;
  const baseBottom = sp.curY + sp.h;

  ctx.save();
  // Clip to slot above floor so hidden spikes emerge cleanly from ground!
  ctx.beginPath();
  ctx.rect(sp.curX - 2, sp.curY - 4, sp.w + 4, sp.h + 4);
  ctx.clip();

  for (let i = 0; i < count; i++) {
    const tx = sp.curX + i * actualToothW;
    const tipX = tx + actualToothW * 0.5;
    const tipY = baseBottom - activeH;

    // Dark crimson outline / shadow side
    ctx.fillStyle = PALETTE.spikeDark;
    ctx.beginPath();
    ctx.moveTo(tx + 1, baseBottom);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(tx + actualToothW - 1, baseBottom);
    ctx.closePath();
    ctx.fill();

    // Bright crimson-coral body
    ctx.fillStyle = PALETTE.spikeFill;
    ctx.beginPath();
    ctx.moveTo(tx + 2, baseBottom);
    ctx.lineTo(tipX, tipY + 1);
    ctx.lineTo(tipX + actualToothW * 0.28, baseBottom);
    ctx.closePath();
    ctx.fill();

    // Sharp glowing tip highlight
    ctx.fillStyle = PALETTE.spikeTip;
    ctx.fillRect(Math.round(tipX - 1), Math.round(tipY + 1), 2, 5);
  }

  ctx.restore();
}

function drawDoor(ctx: CanvasRenderingContext2D, door: DoorRuntime, time: number): void {
  const x = Math.round(door.curX);
  const y = Math.round(door.curY);
  const w = door.w;
  const h = door.h;
  const isRevealedFake = door.fake && door.revealFake;
  const bob = Math.sin(time * 3.5) * 2;

  ctx.save();

  // Warm invitation glow halo around exit door (fast layered pixel circles)
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  ctx.fillStyle = isRevealedFake ? 'rgba(255, 59, 92, 0.09)' : 'rgba(16, 185, 129, 0.09)';
  ctx.beginPath();
  ctx.arc(cx, cy, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isRevealedFake ? 'rgba(255, 59, 92, 0.14)' : 'rgba(52, 211, 153, 0.13)';
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.fill();

  // Stone outer archway frame
  ctx.fillStyle = isRevealedFake ? PALETTE.doorFakeFrame : PALETTE.doorFrame;
  drawRoundedRect(ctx, x - 4, y - 4, w + 8, h + 4, 18);
  ctx.fill();

  // Inner doorway core
  ctx.fillStyle = isRevealedFake ? PALETTE.doorFakeInner : PALETTE.doorInner;
  drawRoundedRect(ctx, x + 2, y + 3, w - 4, h - 3, 14);
  ctx.fill();

  // Inner darker depth portal
  ctx.fillStyle = isRevealedFake ? '#4c0519' : '#065f46';
  drawRoundedRect(ctx, x + 7, y + 9, w - 14, h - 9, 10);
  ctx.fill();

  if (isRevealedFake) {
    // Cheeky X eyes + jagged smirk when fake door springs!
    ctx.fillStyle = '#fecdd3';
    ctx.fillRect(x + 12, y + 20, 4, 4);
    ctx.fillRect(x + 24, y + 20, 4, 4);
    ctx.fillRect(x + 12, y + 34, 16, 4);
    ctx.fillStyle = '#be123c';
    ctx.fillRect(x + 16, y + 34, 3, 4);
    ctx.fillRect(x + 22, y + 34, 3, 4);
  } else {
    // Bright keyhole lantern & subtle downward chevron cue above real-looking doors
    ctx.fillStyle = PALETTE.doorGlow;
    ctx.fillRect(x + w - 13, y + h * 0.56, 4, 6);
    ctx.fillStyle = '#ecfdf5';
    ctx.fillRect(x + w * 0.5 - 3, y + 14, 6, 4);

    // Floating crisp exit arrow indicator above door
    const ay = y - 18 + bob;
    ctx.fillStyle = PALETTE.doorGlow;
    ctx.beginPath();
    ctx.moveTo(cx - 6, ay);
    ctx.lineTo(cx + 6, ay);
    ctx.lineTo(cx, ay + 7);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawPlayer(ctx: CanvasRenderingContext2D, p: PlayerState, time: number): void {
  if (p.dead) return;

  // Flowing pixel scarf tail behind Pip
  for (let i = p.scarfTrail.length - 1; i >= 0; i--) {
    const seg = p.scarfTrail[i];
    const sz = Math.max(4, 8 - i);
    ctx.fillStyle = i % 2 === 0 ? PALETTE.impScarf : '#fb923c';
    ctx.fillRect(Math.round(seg.x - sz * 0.5), Math.round(seg.y - sz * 0.5), sz, sz - 1);
  }

  const cx = p.x + p.w * 0.5;
  const footY = p.y + p.h;
  const walkBob = p.onGround && Math.abs(p.vx) > 8 ? Math.abs(Math.sin(p.walkDist * 0.16)) * 2.5 : Math.sin(time * 3.8) * 0.8;

  ctx.save();
  ctx.translate(cx, footY - walkBob);
  ctx.scale(p.scaleX * p.facing, p.scaleY);

  // Subtle grounded contact shadow
  if (p.onGround) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.fillRect(-11, -2 + walkBob, 22, 4);
  }

  // Cute dark boots with stride offset
  const stride = p.onGround && Math.abs(p.vx) > 8 ? Math.sin(p.walkDist * 0.16) * 4 : 0;
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(-9 + stride, -6, 7, 6);
  ctx.fillRect(2 - stride, -6, 7, 6);

  // Main body cloak (warm golden amber)
  ctx.fillStyle = PALETTE.impShade;
  drawRoundedRect(ctx, -12, -26, 24, 21, 6);
  ctx.fill();

  ctx.fillStyle = PALETTE.impBody;
  drawRoundedRect(ctx, -11, -25, 22, 18, 5);
  ctx.fill();

  // Cream-ivory hood face plate (ultra readable!)
  ctx.fillStyle = PALETTE.impCream;
  drawRoundedRect(ctx, -8, -22, 17, 11, 3);
  ctx.fill();

  // Tiny adorable golden imp ear-horns on top
  ctx.fillStyle = PALETTE.impBody;
  ctx.fillRect(-9, -30, 5, 6);
  ctx.fillRect(4, -30, 5, 6);
  ctx.fillStyle = PALETTE.impCream;
  ctx.fillRect(-8, -31, 3, 3);
  ctx.fillRect(5, -31, 3, 3);

  // Scarf collar accent
  ctx.fillStyle = PALETTE.impScarf;
  ctx.fillRect(-10, -11, 20, 4);

  // Expressive blinking pixel eyes facing forward
  const isBlinking = p.blinkTimer < 0;
  ctx.fillStyle = PALETTE.impEye;
  if (isBlinking) {
    ctx.fillRect(-2, -16, 4, 2);
    ctx.fillRect(4, -16, 4, 2);
  } else {
    ctx.fillRect(-2, -19, 3, 5);
    ctx.fillRect(4, -19, 3, 5);
    // Tiny eye glint
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1, -18, 1, 1);
    ctx.fillRect(5, -18, 1, 1);
  }

  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, sim: SimState): void {
  const pool = sim.particles;
  for (let i = 0; i < pool.length; i++) {
    const pt = pool[i];
    if (!pt.active) continue;
    const t = pt.life / pt.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.fillStyle = pt.color;
    const sz = Math.max(2, pt.size * (1 - t * 0.4));
    ctx.fillRect(Math.round(pt.x - sz * 0.5), Math.round(pt.y - sz * 0.5), Math.round(sz), Math.round(sz));
    ctx.restore();
  }
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  sim: SimState,
  canvasWidth: number,
  canvasHeight: number
): void {
  const viewW = PHYSICS.VIEW_WORLD_W;
  const viewH = PHYSICS.VIEW_WORLD_H;

  // Responsive uniform scale that keeps the action framed clearly on both 16:9 desktop & portrait mobile
  const isPortrait = canvasHeight > canvasWidth * 1.1;
  const scale = isPortrait
    ? canvasWidth / 460
    : Math.max(canvasWidth / viewW, canvasHeight / viewH) * 0.94;

  const logicalW = canvasWidth / scale;
  const logicalH = canvasHeight / scale;

  ctx.save();
  ctx.scale(scale, scale);

  // Camera shake (trauma squared for tactile falloff)
  const shakeMag = sim.shakeTrauma * sim.shakeTrauma * 14;
  const shakeX = shakeMag > 0.2 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
  const shakeY = shakeMag > 0.2 ? (Math.random() - 0.5) * 2 * shakeMag : 0;

  // Background
  drawBackground(ctx, sim, logicalW, logicalH);

  // Keep player centered cleanly with forward look-ahead on narrow portrait screens
  let camX = sim.cameraX;
  if (logicalW < viewW) {
    const desired = sim.player.x + sim.player.w * 0.5 - logicalW * 0.28;
    const maxCamX = Math.max(0, sim.level.worldWidth - logicalW);
    camX = Math.max(0, Math.min(maxCamX, desired));
  }

  const offsetX = isPortrait
    ? -camX + shakeX
    : -sim.cameraX + (logicalW - viewW) * 0.5 + shakeX;
  const offsetY = isPortrait
    ? -sim.cameraY + (logicalH - viewH) * 0.52 + shakeY
    : -sim.cameraY + (logicalH - viewH) * 0.5 + shakeY;

  ctx.save();
  ctx.translate(Math.round(offsetX), Math.round(offsetY));

  drawTorches(ctx, sim);
  drawSigns(ctx, sim);

  // Draw doors behind player
  for (const door of sim.doors) {
    drawDoor(ctx, door, sim.time);
  }

  // Draw spikes
  for (const sp of sim.spikes) {
    drawSpike(ctx, sp);
  }

  // Draw platforms
  for (const plat of sim.platforms) {
    drawPlatform(ctx, plat, sim.time);
  }

  // Draw hero
  drawPlayer(ctx, sim.player, sim.time);

  // Draw pooled particles
  drawParticles(ctx, sim);

  // Playful in-world troll callout text above player
  if (sim.toastText && sim.toastTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, sim.toastTimer * 3);
    ctx.font = 'bold 13px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    const tx = Math.round(sim.player.x + sim.player.w * 0.5);
    const ty = Math.round(Math.max(48, sim.player.y - 24));
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#13111c';
    ctx.strokeText(sim.toastText, tx, ty);
    ctx.fillStyle = '#fde68a';
    ctx.fillText(sim.toastText, tx, ty);
    ctx.restore();
  }

  ctx.restore();

  // Subtle death impact flash
  if (sim.flashTimer > 0) {
    ctx.fillStyle = `rgba(255, 59, 92, ${Math.min(0.28, sim.flashTimer * 2.8)})`;
    ctx.fillRect(0, 0, logicalW, logicalH);
  }

  ctx.restore();
}
