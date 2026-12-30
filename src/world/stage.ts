/**
 * Stage Renderer: 2-frame boiling-line sunburst sky, geometric parallax mountains,
 * cracked cartoon ground, and start/checkpoint/finish flags.
 */

import type { ImageLookup } from "../puppet/rig";
import type { Facing, RealmTheme } from "../types";

export interface StageRenderParams {
  width: number;
  height: number;
  groundY: number;
  cameraX: number;
  journey: number;
  direction: Facing;
  boilFrame: 0 | 1;
  checkpointProgress: number;
  realm: RealmTheme;
  getImage?: ImageLookup;
}

export function renderStage(
  ctx: CanvasRenderingContext2D,
  p: StageRenderParams,
): void {
  const { width, height, groundY, cameraX, realm, boilFrame } = p;

  // 1. Sky gradient + classic Pokking 2-frame boiling sunburst rays
  const grad = ctx.createLinearGradient(0, 0, 0, groundY);
  grad.addColorStop(0, realm.skyTop);
  grad.addColorStop(1, realm.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const sunX = width * 0.5;
  const sunY = groundY + 18;
  const rayCount = 12;
  const angleOffset = boilFrame === 0 ? 0 : Math.PI / (rayCount * 2.5);
  const maxR = Math.hypot(width, height) * 1.1;

  ctx.save();
  ctx.fillStyle = realm.rayColor;
  for (let i = 0; i < rayCount; i++) {
    const a0 = -Math.PI + (i * Math.PI) / rayCount + angleOffset;
    const a1 = a0 + Math.PI / (rayCount * 2);
    ctx.beginPath();
    ctx.moveTo(sunX, sunY);
    ctx.arc(sunX, sunY, maxR, a0, a1);
    ctx.closePath();
    ctx.fill();
  }

  // Soft horizon sun disc
  ctx.fillStyle = realm.sunColor;
  ctx.beginPath();
  ctx.arc(sunX, sunY, Math.min(width, height) * 0.24, Math.PI, 0);
  ctx.fill();
  ctx.restore();

  // 2. Parallax geometric alpine mountains (far + near layers)
  drawMountainLayer(ctx, width, groundY, cameraX * 0.22, 168, realm.mountainFar, 420);
  drawMountainLayer(ctx, width, groundY, cameraX * 0.48, 108, realm.mountainNear, 310);

  // Tiny geometric pines along foothills
  drawPineFoothills(ctx, width, groundY, cameraX * 0.65, realm.treeColor);

  // 3. Ground bar with crisp geometric cracks
  const groundH = Math.max(36, height - groundY);
  ctx.fillStyle = realm.groundColor;
  ctx.fillRect(0, groundY, width, groundH);

  ctx.fillStyle = realm.accentColor;
  ctx.fillRect(0, groundY, width, 4);

  // Scrolling ground cracks
  const tileW = 48;
  const offset = -((cameraX % tileW) + tileW) % tileW;
  ctx.strokeStyle = realm.groundCrackColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = offset - tileW; x < width + tileW; x += tileW) {
    ctx.moveTo(x + 14, groundY + 4);
    ctx.lineTo(x + 22, groundY + 15);
    ctx.lineTo(x + 17, groundY + 26);
    ctx.lineTo(x + 27, groundY + groundH);
  }
  ctx.stroke();

  // 4. Flags (Start, Checkpoint, Finish) in world coordinates
  const startWorldX = p.direction === 1 ? 0 : p.journey;
  const finishWorldX = p.direction === 1 ? p.journey : 0;

  drawFlag(ctx, startWorldX - cameraX, groundY, width, "#dc2626", "START");
  if (p.checkpointProgress > 8) {
    const cpWorldX =
      p.direction === 1
        ? p.checkpointProgress
        : p.journey - p.checkpointProgress;
    drawFlag(ctx, cpWorldX - cameraX, groundY, width, "#f59e0b", "");
  }
  drawFlag(ctx, finishWorldX - cameraX, groundY, width, "#fffdf7", "GOAL");
}

function drawMountainLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  groundY: number,
  scrollX: number,
  peakH: number,
  color: string,
  span: number,
): void {
  const startTile = Math.floor(scrollX / span) - 1;
  const endTile = Math.ceil((scrollX + width) / span) + 1;

  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = "rgba(17, 17, 19, 0.25)";
  ctx.lineWidth = 1.5;

  for (let t = startTile; t <= endTile; t++) {
    const bx = t * span - scrollX;
    const hVar = ((Math.abs(t * 73) % 35) / 100) * peakH;
    const h = peakH - hVar;
    ctx.beginPath();
    ctx.moveTo(bx - 20, groundY);
    ctx.lineTo(bx + span * 0.24, groundY - h * 0.52);
    ctx.lineTo(bx + span * 0.48, groundY - h);
    ctx.lineTo(bx + span * 0.76, groundY - h * 0.44);
    ctx.lineTo(bx + span + 20, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Faceted shadow ridge (Bauhaus geometric look)
    ctx.fillStyle = "rgba(0, 0, 0, 0.11)";
    ctx.beginPath();
    ctx.moveTo(bx + span * 0.48, groundY - h);
    ctx.lineTo(bx + span * 0.58, groundY - h * 0.48);
    ctx.lineTo(bx + span * 0.76, groundY - h * 0.44);
    ctx.lineTo(bx + span + 20, groundY);
    ctx.lineTo(bx + span * 0.46, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = color;
  }
  ctx.restore();
}

function drawPineFoothills(
  ctx: CanvasRenderingContext2D,
  width: number,
  groundY: number,
  scrollX: number,
  treeColor: string,
): void {
  const span = 220;
  const startTile = Math.floor(scrollX / span) - 1;
  const endTile = Math.ceil((scrollX + width) / span) + 1;
  ctx.save();
  ctx.fillStyle = treeColor;
  for (let t = startTile; t <= endTile; t++) {
    const base = t * span - scrollX + 40;
    for (let k = 0; k < 3; k++) {
      const tx = base + k * 14;
      const th = 22 + ((Math.abs(t + k) * 7) % 14);
      ctx.beginPath();
      ctx.moveTo(tx, groundY - th);
      ctx.lineTo(tx - 8, groundY);
      ctx.lineTo(tx + 8, groundY);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawFlag(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  groundY: number,
  stageWidth: number,
  flagColor: string,
  label: string,
): void {
  if (screenX < -100 || screenX > stageWidth + 100) return;
  ctx.save();
  // Pole
  ctx.fillStyle = "#18181b";
  ctx.fillRect(screenX - 2, groundY - 76, 4, 76);
  // Base
  ctx.fillRect(screenX - 8, groundY - 6, 16, 6);
  // Triangular pennant
  ctx.fillStyle = flagColor;
  ctx.strokeStyle = "#18181b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(screenX + 2, groundY - 74);
  ctx.lineTo(screenX + 42, groundY - 60);
  ctx.lineTo(screenX + 2, groundY - 46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (label) {
    ctx.font = '700 10px "Paper Mono", ui-monospace, monospace';
    ctx.fillStyle = "#18181b";
    ctx.textAlign = "center";
    ctx.fillText(label, screenX, groundY - 82);
  }
  ctx.restore();
}

/**
 * Renders a classic geometric blue-in-orange-nest obstacle (Egg / Crate / Spike).
 * Eggs hiding an extra attempt show a subtle golden shimmer along the crack.
 */
export function renderObstacle(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  groundY: number,
  w: number,
  h: number,
  frame: number,
  dying: boolean,
  hiddenBonus?: "attempt",
): void {
  const dprScale = ctx.getTransform().a || 1;
  const logicalW = (ctx.canvas.width || 1200) / dprScale;
  if (screenX < -80 || screenX > logicalW + 80) return;
  ctx.save();
  if (dying) {
    // Crushed egg shell flat on ground
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.moveTo(screenX, groundY);
    ctx.lineTo(screenX + 8, groundY - 12);
    ctx.lineTo(screenX + w * 0.5, groundY - 6);
    ctx.lineTo(screenX + w - 8, groundY - 12);
    ctx.lineTo(screenX + w, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = hiddenBonus === "attempt" ? "#fbbf24" : "#0ea5e9";
    ctx.fillRect(screenX + 12, groundY - 7, w - 24, 5);
    ctx.restore();
    return;
  }

  const wobble = Math.sin(frame * 0.35) * 2.5;
  const cx = screenX + w / 2;
  const topY = groundY - h;

  // Blue egg (golden aura ring if hiding +1 attempt)
  if (hiddenBonus === "attempt") {
    ctx.fillStyle = "rgba(251, 191, 36, 0.25)";
    ctx.beginPath();
    ctx.ellipse(
      cx + wobble * 0.5,
      topY + h * 0.45,
      w * 0.45 + Math.sin(frame * 0.25) * 2,
      h * 0.5,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  ctx.fillStyle = hiddenBonus === "attempt" ? "#0284c7" : "#00a2e8";
  ctx.strokeStyle = hiddenBonus === "attempt" ? "#fbbf24" : "#18181b";
  ctx.lineWidth = hiddenBonus === "attempt" ? 2.5 : 2;
  ctx.beginPath();
  ctx.ellipse(cx + wobble * 0.5, topY + h * 0.45, w * 0.34, h * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crack line
  ctx.strokeStyle = hiddenBonus === "attempt" ? "#fef08a" : "#18181b";
  ctx.beginPath();
  ctx.moveTo(cx + wobble * 0.5, topY + 6);
  ctx.lineTo(cx - 3 + wobble * 0.5, topY + 14);
  ctx.lineTo(cx + 2 + wobble * 0.5, topY + 20);
  ctx.stroke();

  // Orange spiky nest
  ctx.strokeStyle = "#18181b";
  ctx.lineWidth = 2;
  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.moveTo(screenX + 2, groundY);
  ctx.lineTo(screenX + 7, groundY - 16);
  ctx.lineTo(screenX + 16, groundY - 10);
  ctx.lineTo(cx, groundY - 15);
  ctx.lineTo(screenX + w - 16, groundY - 10);
  ctx.lineTo(screenX + w - 7, groundY - 16);
  ctx.lineTo(screenX + w - 2, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * Renders a glowing dropped realm poke tool waiting to be picked up by the hero.
 */
export function renderWeaponPickup(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  y: number,
  bobTick: number,
  name: string,
  bonusDamage: number,
  color: string,
  img?: HTMLImageElement | HTMLCanvasElement,
): void {
  const bobY = Math.sin(bobTick * 0.16) * 5;
  ctx.save();
  ctx.translate(screenX, y + bobY);

  // Soft warm glow halo
  ctx.fillStyle = "rgba(251, 191, 36, 0.24)";
  ctx.beginPath();
  ctx.arc(0, 0, 26 + Math.sin(bobTick * 0.2) * 3, 0, Math.PI * 2);
  ctx.fill();

  if (img) {
    ctx.drawImage(img, -30, -13, 60, 26);
  } else {
    ctx.fillStyle = color;
    ctx.strokeStyle = "#fff8eb";
    ctx.lineWidth = 2.5;
    ctx.fillRect(-22, -5, 44, 10);
    ctx.strokeRect(-22, -5, 44, 10);
  }

  ctx.font = '700 10px "Paper Mono", ui-monospace, monospace';
  ctx.textAlign = "center";
  ctx.fillStyle = "#18181b";
  ctx.fillRect(-44, -34, 88, 16);
  ctx.fillStyle = "#fff8eb";
  ctx.fillText(`${name} +${bonusDamage}`, 0, -22);
  ctx.restore();
}

/**
 * Renders the gleaming 5-point Royal Crown pickup dropped by the Citadel Boss!
 */
export function renderCrownPickup(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  y: number,
  bobTick: number,
): void {
  const bobY = Math.sin(bobTick * 0.14) * 6;
  ctx.save();
  ctx.translate(screenX, y + bobY);

  // Golden radiant beacon
  ctx.fillStyle = "rgba(251, 176, 64, 0.28)";
  ctx.beginPath();
  ctx.arc(0, -4, 34 + Math.sin(bobTick * 0.18) * 4, 0, Math.PI * 2);
  ctx.fill();

  // Exact 5-point asymmetrical gold Crown silhouette with outer #fff8eb sticker border
  const traceCrown = () => {
    ctx.beginPath();
    ctx.moveTo(-26, 10);
    ctx.lineTo(-31, -15);
    ctx.lineTo(-15, -3);
    ctx.lineTo(-10, -11);
    ctx.lineTo(-3, -3);
    ctx.lineTo(2, -24);
    ctx.lineTo(10, -4);
    ctx.lineTo(16, -11);
    ctx.lineTo(20, -4);
    ctx.lineTo(31, -16);
    ctx.lineTo(27, 8);
    ctx.closePath();
  };
  ctx.strokeStyle = "#fff8eb";
  ctx.lineWidth = 5;
  ctx.lineJoin = "miter";
  traceCrown();
  ctx.stroke();
  ctx.fillStyle = "#FBB040";
  traceCrown();
  ctx.fill();

  ctx.font = '700 10px "Paper Mono", ui-monospace, monospace';
  ctx.textAlign = "center";
  ctx.fillStyle = "#18181b";
  ctx.fillRect(-46, -42, 92, 16);
  ctx.fillStyle = "#FBB040";
  ctx.fillText("ROYAL CROWN", 0, -30);
  ctx.restore();
}
