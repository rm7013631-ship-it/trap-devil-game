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
  // STRICT PURE WHITE #FFFFFF background across every level and screen
  ctx.fillStyle = PALETTE.bgPure;
  ctx.fillRect(0, 0, vw, vh);

  // Ultra-subtle light-grey geometric parallax silhouettes for depth while staying pure white
  const farOffset = -(sim.cameraX * 0.14) % 280;
  ctx.fillStyle = PALETTE.bgParallaxFar;
  for (let x = farOffset - 280; x < vw + 280; x += 280) {
    const rx = Math.round(x);
    ctx.fillRect(rx, 80, 48, vh);
    ctx.fillRect(rx + 48, 80, 120, 22);
  }

  const midOffset = -(sim.cameraX * 0.28) % 380;
  ctx.fillStyle = PALETTE.bgParallaxMid;
  for (let x = midOffset - 380; x < vw + 380; x += 380) {
    const rx = Math.round(x);
    ctx.fillRect(rx + 120, 150, 20, vh);
    ctx.fillRect(rx + 112, 150, 36, 10);
  }

  // Minimal floating subtle dust specs
  ctx.fillStyle = PALETTE.bgMote;
  for (let i = 0; i < 10; i++) {
    const mx = ((i * 127 + sim.time * (6 + (i % 3) * 3) - sim.cameraX * 0.22) % (vw + 40) + (vw + 40)) % (vw + 40) - 20;
    const my = ((i * 71 + Math.sin(sim.time * 0.7 + i) * 14) % Math.max(80, vh - 80)) + 40;
    ctx.fillRect(Math.round(mx), Math.round(my), 3, 3);
  }
}

function drawSigns(ctx: CanvasRenderingContext2D, sim: SimState): void {
  const signs = sim.level.signs;
  if (!signs) return;
  ctx.font = 'bold 10px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  for (const s of signs) {
    // Post
    ctx.fillStyle = '#B8B8B8';
    ctx.fillRect(s.x - 2, s.y - 34, 4, 34);
    // Clean white signboard with crisp border
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(s.x - 26, s.y - 54, 52, 22);
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 2;
    ctx.strokeRect(s.x - 26, s.y - 54, 52, 22);
    // Dark ink label
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(s.text, s.x, s.y - 39);
  }
}

function drawMovingTrack(ctx: CanvasRenderingContext2D, plat: PlatformRuntime): void {
  if (plat.kind !== 'moving') return;
  const sx = plat.x + plat.w * 0.5;
  const sy = plat.y + plat.h * 0.5;
  const ex = sx + (plat.dx ?? 0);
  const ey = sy + (plat.dy ?? 0);
  ctx.save();
  ctx.strokeStyle = '#D4D4D4';
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#777777';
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

  if (plat.kind === 'wall' && !plat.triggered && (plat.dy ?? 0) < 0) {
    // Subtle flush trap-seam tell on the floor surface before the wall shoots upward
    ctx.fillStyle = PALETTE.ironHighlight;
    ctx.fillRect(x, y, w, 4);
    ctx.fillStyle = PALETTE.ironRivet;
    ctx.fillRect(x + 4, y + 1, 2, 2);
    ctx.fillRect(x + w - 6, y + 1, 2, 2);
    ctx.restore();
    return;
  }

  // Subtle ambient contact shadow underneath floating/raised platforms on pure white background
  ctx.fillStyle = PALETTE.platformShadow;
  ctx.fillRect(x + 4, y + 6, w, h);

  if (plat.kind === 'moving' || plat.kind === 'wall') {
    ctx.fillStyle = PALETTE.ironBody;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = PALETTE.ironHighlight;
    ctx.fillRect(x, y, w, 4);
    ctx.fillStyle = '#181818';
    ctx.fillRect(x, y + h - 3, w, 3);
    ctx.fillStyle = PALETTE.ironRivet;
    ctx.fillRect(x + 5, y + 7, 3, 3);
    ctx.fillRect(x + w - 8, y + 7, 3, 3);
    if (h > 28) {
      ctx.fillRect(x + 5, y + h - 10, 3, 3);
      ctx.fillRect(x + w - 8, y + h - 10, 3, 3);
    }
    ctx.restore();
    return;
  }

  const isShimmering = plat.kind === 'fake' && plat.tell === 'shimmer';
  const shimmerPulse = isShimmering ? Math.sin(time * 5.2) * 0.5 + 0.5 : 0;

  // Crisp #222222 geometric platform body
  ctx.fillStyle = isShimmering ? PALETTE.platformFake : PALETTE.platformBody;
  ctx.fillRect(x, y, w, h);

  // Subtle top bevel for crisp edge clarity
  ctx.fillStyle = PALETTE.platformTop;
  ctx.fillRect(x, y, w, 4);

  // Subtle geometric grid texture inside thick blocks
  ctx.fillStyle = PALETTE.platformMortar;
  const rowH = 28;
  for (let ry = y + 28; ry < y + h - 4; ry += rowH) {
    ctx.fillRect(x, ry, w, 2);
    const stagger = Math.floor((ry - y) / rowH) % 2 === 0 ? 0 : 20;
    for (let rx = x + stagger + 38; rx < x + w - 8; rx += 44) {
      ctx.fillRect(rx, ry - rowH + 2, 2, rowH - 2);
    }
  }

  // Fair subtle trap tells
  if (plat.tell === 'crack' || plat.kind === 'collapse') {
    ctx.strokeStyle = PALETTE.platformCrack;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.3, y + 1);
    ctx.lineTo(x + w * 0.36, y + Math.min(h * 0.55, 14));
    ctx.lineTo(x + w * 0.28, y + Math.min(h - 3, 24));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + w * 0.72, y + 1);
    ctx.lineTo(x + w * 0.66, y + Math.min(h * 0.45, 12));
    ctx.stroke();
  }

  if (plat.tell === 'seam' && plat.kind === 'vanish') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fillRect(x + 2, y, 2, 4);
    ctx.fillRect(x + w - 4, y, 2, 4);
  }

  if (plat.tell === 'pebble' && plat.kind === 'invisible_hole') {
    ctx.fillStyle = 'rgba(34, 34, 34, 0.35)';
    const bob = Math.sin(time * 4 + x) > 0.6 ? -1 : 0;
    ctx.fillRect(x + 12, y - 2 + bob, 3, 2);
    ctx.fillRect(x + w * 0.5, y - 2 - bob, 3, 2);
    ctx.fillRect(x + w - 18, y - 2 + bob, 2, 2);
  }

  if (isShimmering && shimmerPulse > 0.55) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.fillRect(x + 8, y, w - 16, 3);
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
  ctx.beginPath();
  ctx.rect(sp.curX - 2, sp.curY - 4, sp.w + 4, sp.h + 4);
  ctx.clip();

  for (let i = 0; i < count; i++) {
    const tx = sp.curX + i * actualToothW;
    const tipX = tx + actualToothW * 0.5;
    const tipY = baseBottom - activeH;

    // Crimson shaded triangle
    ctx.fillStyle = PALETTE.spikeDark;
    ctx.beginPath();
    ctx.moveTo(tx + 1, baseBottom);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(tx + actualToothW - 1, baseBottom);
    ctx.closePath();
    ctx.fill();

    // Vivid #FF3333 spike face
    ctx.fillStyle = PALETTE.spikeFill;
    ctx.beginPath();
    ctx.moveTo(tx + 2, baseBottom);
    ctx.lineTo(tipX, tipY + 1);
    ctx.lineTo(tipX + actualToothW * 0.28, baseBottom);
    ctx.closePath();
    ctx.fill();

    // Crisp tip highlight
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
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;

  ctx.save();

  // Clean subtle ring halo on white background
  ctx.fillStyle = isRevealedFake ? PALETTE.doorFakeGlow : PALETTE.doorGlow;
  ctx.beginPath();
  ctx.arc(cx, cy, 44, 0, Math.PI * 2);
  ctx.fill();

  // Door outer shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
  drawRoundedRect(ctx, x - 1, y - 1, w + 8, h + 4, 18);
  ctx.fill();

  // Archway frame
  ctx.fillStyle = isRevealedFake ? PALETTE.doorFakeFrame : PALETTE.doorFrame;
  drawRoundedRect(ctx, x - 4, y - 4, w + 8, h + 4, 18);
  ctx.fill();

  // Main #20B86A Exit Door face
  ctx.fillStyle = isRevealedFake ? PALETTE.doorFakeInner : PALETTE.doorInner;
  drawRoundedRect(ctx, x + 2, y + 3, w - 4, h - 3, 14);
  ctx.fill();

  // Inner depth panel
  ctx.fillStyle = isRevealedFake ? PALETTE.doorFakeDeep : PALETTE.doorDeep;
  drawRoundedRect(ctx, x + 7, y + 9, w - 14, h - 9, 10);
  ctx.fill();

  if (isRevealedFake) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x + 12, y + 20, 4, 4);
    ctx.fillRect(x + 24, y + 20, 4, 4);
    ctx.fillRect(x + 12, y + 34, 16, 4);
    ctx.fillStyle = PALETTE.doorFakeInner;
    ctx.fillRect(x + 16, y + 34, 3, 4);
    ctx.fillRect(x + 22, y + 34, 3, 4);
  } else {
    // Handle & floating pointer chevron
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x + w - 13, y + h * 0.56, 4, 6);
    ctx.fillStyle = '#A7F3D0';
    ctx.fillRect(x + w * 0.5 - 3, y + 14, 6, 4);

    const ay = y - 16 + bob;
    ctx.fillStyle = PALETTE.doorInner;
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

  // Cheerful trailing scarf accent
  for (let i = p.scarfTrail.length - 1; i >= 0; i--) {
    const seg = p.scarfTrail[i];
    const sz = Math.max(4, 8 - i);
    ctx.fillStyle = i % 2 === 0 ? PALETTE.playerScarf : '#F7C65E';
    ctx.fillRect(Math.round(seg.x - sz * 0.5), Math.round(seg.y - sz * 0.5), sz, sz - 1);
  }

  const cx = p.x + p.w * 0.5;
  const footY = p.y + p.h;
  const walkBob =
    p.onGround && Math.abs(p.vx) > 8
      ? Math.abs(Math.sin(p.walkDist * 0.16)) * 2.5
      : Math.sin(time * 3.8) * 0.8;

  ctx.save();
  ctx.translate(cx, footY - walkBob);
  ctx.scale(p.scaleX * p.facing, p.scaleY);

  // Subtle floor shadow under player
  if (p.onGround) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.fillRect(-11, -1 + walkBob, 22, 3);
  }

  // Boots
  const stride = p.onGround && Math.abs(p.vx) > 8 ? Math.sin(p.walkDist * 0.16) * 4 : 0;
  ctx.fillStyle = '#171717';
  ctx.fillRect(-9 + stride, -6, 7, 6);
  ctx.fillRect(2 - stride, -6, 7, 6);

  // Bright Blue original cartoon character body (#2563EB)
  ctx.fillStyle = PALETTE.playerShade;
  drawRoundedRect(ctx, -12, -26, 24, 21, 6);
  ctx.fill();

  ctx.fillStyle = PALETTE.playerBody;
  drawRoundedRect(ctx, -11, -25, 22, 18, 5);
  ctx.fill();

  // Crisp highlight visor strip
  ctx.fillStyle = PALETTE.playerHighlight;
  ctx.fillRect(-8, -24, 16, 3);

  // Face plate
  ctx.fillStyle = PALETTE.playerFace;
  drawRoundedRect(ctx, -8, -21, 17, 11, 3);
  ctx.fill();

  // Cute rounded blue ears/horns
  ctx.fillStyle = PALETTE.playerShade;
  ctx.fillRect(-9, -30, 5, 6);
  ctx.fillRect(4, -30, 5, 6);
  ctx.fillStyle = PALETTE.playerHighlight;
  ctx.fillRect(-8, -31, 3, 3);
  ctx.fillRect(5, -31, 3, 3);

  // Warm gold scarf collar
  ctx.fillStyle = PALETTE.playerScarf;
  ctx.fillRect(-10, -10, 20, 4);

  // Expressive blinking eyes
  const isBlinking = p.blinkTimer < 0;
  ctx.fillStyle = PALETTE.playerEye;
  if (isBlinking) {
    ctx.fillRect(-2, -16, 4, 2);
    ctx.fillRect(4, -16, 4, 2);
  } else {
    ctx.fillRect(-2, -18, 3, 5);
    ctx.fillRect(4, -18, 3, 5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-1, -17, 1, 1);
    ctx.fillRect(5, -17, 1, 1);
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

  const isPortrait = canvasHeight > canvasWidth * 1.1;
  const scale = isPortrait
    ? canvasWidth / 460
    : Math.max(canvasWidth / viewW, canvasHeight / viewH) * 0.94;

  const logicalW = canvasWidth / scale;
  const logicalH = canvasHeight / scale;

  ctx.save();
  ctx.scale(scale, scale);

  const shakeMag = sim.shakeTrauma * sim.shakeTrauma * 14;
  const shakeX = shakeMag > 0.2 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
  const shakeY = shakeMag > 0.2 ? (Math.random() - 0.5) * 2 * shakeMag : 0;

  drawBackground(ctx, sim, logicalW, logicalH);

  // Frame player clearly with forward look-ahead on narrow portrait phones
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

  drawSigns(ctx, sim);

  for (const door of sim.doors) {
    drawDoor(ctx, door, sim.time);
  }

  for (const sp of sim.spikes) {
    drawSpike(ctx, sp);
  }

  for (const plat of sim.platforms) {
    drawPlatform(ctx, plat, sim.time);
  }

  drawPlayer(ctx, sim.player, sim.time);
  drawParticles(ctx, sim);

  // Crisp in-world troll callout text on white background
  if (sim.toastText && sim.toastTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, sim.toastTimer * 3);
    ctx.font = 'bold 12px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    const tx = Math.round(sim.player.x + sim.player.w * 0.5);
    const ty = Math.round(Math.max(48, sim.player.y - 24));
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FFFFFF';
    ctx.strokeText(sim.toastText, tx, ty);
    ctx.fillStyle = PALETTE.spikeFill;
    ctx.fillText(sim.toastText, tx, ty);
    ctx.restore();
  }

  ctx.restore();

  // Subtle death flash (crimson tint over pure white)
  if (sim.flashTimer > 0) {
    ctx.fillStyle = `rgba(255, 51, 51, ${Math.min(0.18, sim.flashTimer * 2.2)})`;
    ctx.fillRect(0, 0, logicalW, logicalH);
  }

  ctx.restore();
}
