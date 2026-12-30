/**
 * Modular 4-part + prop Puppet Rig Renderer.
 *
 * Canonical Z-Order (back to front):
 *   1. legs   (grounded at y = 0)
 *   2. prop   (equipped weapon or prop at far-arm hand anchor — BEHIND torso)
 *   3. arm    (far/left poking arm mounted to shoulder socket — BEHIND torso!)
 *   4. torso  (near/right arm tucked in pocket sits cleanly in front of shoulder seam)
 *   5. head   (mounted to neck socket in front of collar)
 */

import type {
  PartModuleSpec,
  PuppetEmotion,
  PuppetRuntime,
  PuppetSpec,
  WeaponSpec,
} from "../types";
import { getWeaponById } from "../world/weapons";

export const PUPPET_LAYER_ORDER = [
  "legs",
  "prop",
  "arm",
  "torso",
  "head",
] as const;

export const HEAD_FRAMES: Record<PuppetEmotion, number> = {
  neutral: 0,
  blink: 1,
  talkHalf: 2,
  talkWide: 3,
  grin: 4,
  surprised: 5,
  angry: 6,
  dizzy: 7,
};

export const TORSO_FRAMES = {
  idle: 0,
  walkStart: 1,
  walkCount: 6,
  hurt: 7,
} as const;

export const LEGS_FRAMES = {
  idle: 0,
  walkStart: 1,
  walkCount: 6,
  jump: 7,
} as const;

export const ARM_FRAMES = {
  idle: 0,
  pokeWindup: 1,
  pokeExtend: 2,
  pokeRecoil: 3,
  point: 4,
  wave: 5,
  hurt: 6,
  cheer: 7,
} as const;

export interface ResolvedPuppetPose {
  headFrame: number;
  torsoFrame: number;
  legsFrame: number;
  armFrame: number;
  /** Subtle procedural transforms (also animate 1-frame static parts gracefully!). */
  torsoBobY: number;
  torsoTiltRad: number;
  headBobY: number;
  headTiltRad: number;
  armThrustX: number;
  armLiftY: number;
  /** Downward compression in logical pixels when crouching/ducking. */
  crouchOffsetY: number;
  /** True when talking and head is a 1-frame image (draws crisp minimal cartoon mouth). */
  syntheticMouthOpen: 0 | 1 | 2;
  /** True during the active poke hitbox window. */
  pokeActive: boolean;
}

/**
 * Pure deterministic frame & procedural micro-motion resolver.
 * Zero DOM dependencies — fully testable in Bun/Node.
 */
export function resolvePuppetPose(
  actor: PuppetRuntime,
  spec: PuppetSpec,
): ResolvedPuppetPose {
  const isCrouching = actor.activity === "crouch" && actor.grounded;
  const isWalking = actor.activity === "walk" && actor.grounded;
  const isJumping = !actor.grounded || actor.activity === "jump";
  const isPoking = actor.pokeTicks > 0;
  const isHurt = actor.hurtTicks > 0 || actor.stunTicks > 0;
  const isTalking = actor.speech !== null && actor.speech.remainingTicks > 0;

  // --- LEGS ---
  let legsFrame: number = LEGS_FRAMES.idle;
  if (isJumping || isCrouching) {
    legsFrame = LEGS_FRAMES.jump;
  } else if (isWalking) {
    legsFrame =
      LEGS_FRAMES.walkStart +
      (Math.floor(actor.walkPhase) % LEGS_FRAMES.walkCount);
  }

  // --- TORSO ---
  let torsoFrame: number = TORSO_FRAMES.idle;
  if (isHurt) {
    torsoFrame = TORSO_FRAMES.hurt;
  } else if (isWalking) {
    torsoFrame =
      TORSO_FRAMES.walkStart +
      (Math.floor(actor.walkPhase) % TORSO_FRAMES.walkCount);
  }

  // --- ARM + POKE THRUST ---
  let armFrame: number = ARM_FRAMES.idle;
  let armThrustX = 0;
  let armLiftY = 0;
  let pokeActive = false;

  if (isPoking) {
    const elapsed = actor.pokeDuration - actor.pokeTicks;
    const progress = elapsed / Math.max(1, actor.pokeDuration);
    if (progress < 0.25) {
      armFrame = ARM_FRAMES.pokeWindup;
      armThrustX = -6;
    } else if (progress < 0.72) {
      armFrame = ARM_FRAMES.pokeExtend;
      armThrustX = 18;
      pokeActive = true;
    } else {
      armFrame = ARM_FRAMES.pokeRecoil;
      armThrustX = 5;
    }
  } else if (isHurt) {
    armFrame = ARM_FRAMES.hurt;
    armThrustX = -5;
    armLiftY = -4;
  } else if (isCrouching) {
    armFrame = ARM_FRAMES.idle;
    armThrustX = -4;
    armLiftY = 4;
  } else if (actor.emote === "point") {
    armFrame = ARM_FRAMES.point;
    armThrustX = 6;
  } else if (actor.emote === "wave") {
    armFrame = ARM_FRAMES.wave;
    armLiftY = Math.sin(actor.idleTicks * 0.45) * 4 - 4;
  } else if (actor.emote === "cheer") {
    armFrame = ARM_FRAMES.cheer;
    armLiftY = -8 + Math.sin(actor.idleTicks * 0.35) * 3;
  } else if (isWalking) {
    armThrustX = Math.sin(actor.walkPhase * 1.05) * 4;
  }

  // --- HEAD + MINIMAL MOUTH FLAP ---
  let emotion: PuppetEmotion = actor.emotion;
  let syntheticMouthOpen: 0 | 1 | 2 = 0;

  if (isHurt && actor.emotionTicks === 0) {
    emotion = actor.stunTicks > 0 ? "dizzy" : "surprised";
  } else if (isTalking) {
    // Crisp 6 Hz syllable rhythm @ 30fps (changes every 4-5 ticks)
    const phase = Math.floor(actor.speech!.remainingTicks / 4) % 4;
    if (phase === 1) {
      emotion = "talkHalf";
      syntheticMouthOpen = 1;
    } else if (phase === 2) {
      emotion = "talkWide";
      syntheticMouthOpen = 2;
    } else if (phase === 3) {
      emotion = "talkHalf";
      syntheticMouthOpen = 1;
    } else {
      emotion = "neutral";
      syntheticMouthOpen = 0;
    }
  } else if (isPoking && actor.emotionTicks === 0) {
    emotion = "grin";
  } else if (actor.emotionTicks === 0) {
    // Periodic natural blink every ~4s (120 ticks)
    const blinkWindow = actor.idleTicks % 120;
    emotion = blinkWindow >= 115 ? "blink" : "neutral";
  }

  const headFrame = clampFrame(HEAD_FRAMES[emotion], spec.parts.head.frames);

  // --- PROCEDURAL MICRO-MOTION (gives 1-frame parts life!) ---
  const crouchOffsetY = isCrouching ? 18 : 0;

  const torsoBobY = isCrouching
    ? 0
    : isWalking
      ? Math.abs(Math.sin(actor.walkPhase * 1.05)) * -3.5
      : isJumping
        ? -3
        : Math.sin(actor.idleTicks * 0.08) * 1.1;

  const torsoTiltRad = isHurt
    ? -0.14
    : isCrouching
      ? 0.14
      : isPoking && pokeActive
        ? 0.09
        : isWalking
          ? Math.sin(actor.walkPhase * 1.05) * 0.035
          : 0;

  const headBobY = isCrouching
    ? 4
    : isTalking
      ? -syntheticMouthOpen * 0.9
      : torsoBobY * 0.35;

  const headTiltRad = isHurt
    ? -0.16
    : isCrouching
      ? -0.06
      : isTalking
        ? Math.sin(actor.idleTicks * 0.35) * 0.04
        : isPoking && pokeActive
          ? 0.06
          : 0;

  return {
    headFrame,
    torsoFrame: clampFrame(torsoFrame, spec.parts.torso.frames),
    legsFrame: clampFrame(legsFrame, spec.parts.legs.frames),
    armFrame: clampFrame(armFrame, spec.parts.arm.frames),
    torsoBobY,
    torsoTiltRad,
    headBobY,
    headTiltRad,
    armThrustX,
    armLiftY,
    crouchOffsetY,
    syntheticMouthOpen: spec.parts.head.frames <= 1 ? syntheticMouthOpen : 0,
    pokeActive,
  };
}

function clampFrame(desired: number, totalFrames: number): number {
  const safeTotal = Math.max(1, Math.floor(totalFrames));
  if (safeTotal === 1) return 0;
  return Math.max(0, Math.min(safeTotal - 1, desired));
}

function drawPart(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement | undefined,
  part: PartModuleSpec,
  frameIndex: number,
  mountX: number,
  mountY: number,
  extraX = 0,
  extraY = 0,
  rotationRad = 0,
): void {
  if (!img) return;
  const naturalW = "naturalWidth" in img ? img.naturalWidth : img.width;
  const naturalH = "naturalHeight" in img ? img.naturalHeight : img.height;
  if (!naturalW || !naturalH) return;

  const frames = Math.max(1, Math.floor(part.frames));
  const safeFrame = clampFrame(frameIndex, frames);
  const srcW = naturalW / frames;
  const srcH = naturalH;
  const sx = safeFrame * srcW;

  const scale = part.scale ?? 1;
  const dw = part.frameWidth * scale;
  const dh = part.frameHeight * scale;
  const ox = (part.offset?.x ?? 0) + extraX;
  const oy = (part.offset?.y ?? 0) + extraY;

  ctx.save();
  ctx.translate(mountX + ox, mountY + oy);
  if (rotationRad !== 0) {
    ctx.rotate(rotationRad);
  }
  ctx.drawImage(
    img,
    sx,
    0,
    srcW,
    srcH,
    -part.pivot.x * scale,
    -part.pivot.y * scale,
    dw,
    dh,
  );
  ctx.restore();
}

export type ImageLookup = (
  src: string,
) => HTMLImageElement | HTMLCanvasElement | undefined;

function weaponToPartModule(weapon: WeaponSpec): PartModuleSpec {
  return {
    src: weapon.src,
    frames: 1,
    frameWidth: weapon.frameWidth,
    frameHeight: weapon.frameHeight,
    pivot: weapon.pivot,
  };
}

/**
 * Renders a complete modular 4-part + prop Puppet at its feet-center `(actor.x, actor.y)`.
 * Exact Z-order: legs -> prop/weapon -> arm (behind torso!) -> torso -> head.
 */
export function renderPuppet(
  ctx: CanvasRenderingContext2D,
  actor: PuppetRuntime,
  spec: PuppetSpec,
  getImage: ImageLookup,
  options?: { showSockets?: boolean; onDrawLayer?: (layer: string) => void },
): ResolvedPuppetPose {
  const pose = resolvePuppetPose(actor, spec);
  const scale = (spec.scale ?? 1) * actor.scale;
  const isCrouching = pose.crouchOffsetY > 0;

  ctx.save();
  // Ground shadow under feet (slightly wider when crouching)
  ctx.fillStyle = "rgba(18, 18, 22, 0.18)";
  ctx.beginPath();
  ctx.ellipse(
    actor.x,
    actor.y + 1,
    (isCrouching ? 38 : 32) * scale,
    6 * scale,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // Blink opacity when stunned, hurt, or dying
  if (
    (actor.stunTicks > 0 || actor.dying || actor.hurtTicks > 0) &&
    Math.floor((actor.idleTicks + actor.dyingTicks) / 3) % 2 === 0
  ) {
    ctx.globalAlpha = actor.dying ? 0.35 : 0.6;
  }

  // Transform to puppet feet-center origin & horizontal facing flip
  ctx.translate(actor.x, actor.y);
  ctx.scale(actor.facing * scale, scale);

  const { parts, sockets } = spec;

  // Compute torso root position so legs touch y = 0 cleanly
  const legsBottomFromHip =
    (parts.legs.frameHeight - parts.legs.pivot.y) * (parts.legs.scale ?? 1);
  const torsoTopY = -(legsBottomFromHip + sockets.hip.y);
  const torsoOriginX = -parts.torso.frameWidth / 2;

  const hipX = torsoOriginX + sockets.hip.x;
  const hipY = torsoTopY + sockets.hip.y;

  // 1. LEGS (grounded at y = 0; vertically squashed cleanly during crouch)
  options?.onDrawLayer?.("legs");
  ctx.save();
  if (isCrouching) {
    ctx.scale(1.1, 0.72);
  }
  drawPart(
    ctx,
    getImage(parts.legs.src),
    parts.legs,
    pose.legsFrame,
    hipX / (isCrouching ? 1.1 : 1),
    hipY / (isCrouching ? 0.72 : 1),
    0,
    0,
    0,
  );
  ctx.restore();

  // Upper body group (pivots gently around hip for bob, tilt, and crouch!)
  ctx.save();
  ctx.translate(hipX, hipY + pose.torsoBobY + pose.crouchOffsetY);
  if (pose.torsoTiltRad !== 0) {
    ctx.rotate(pose.torsoTiltRad);
  }

  const relTorsoX = -sockets.hip.x + parts.torso.pivot.x;
  const relTorsoY = -sockets.hip.y + parts.torso.pivot.y;
  const relShoulderX = sockets.shoulder.x - sockets.hip.x;
  const relShoulderY = sockets.shoulder.y - sockets.hip.y;

  // 2. PROP / EQUIPPED WEAPON (mounted to far-arm hand anchor — BEHIND torso!)
  const equippedWeapon = getWeaponById(actor.weaponId);
  const activeProp: PartModuleSpec | undefined = equippedWeapon
    ? weaponToPartModule(equippedWeapon)
    : actor.propVisible
      ? parts.prop
      : undefined;

  if (activeProp) {
    options?.onDrawLayer?.("prop");
    const armScale = parts.arm.scale ?? 1;
    const handX =
      relShoulderX +
      pose.armThrustX +
      (sockets.hand.x - parts.arm.pivot.x) * armScale +
      (parts.arm.offset?.x ?? 0);
    const handY =
      relShoulderY +
      pose.armLiftY +
      (sockets.hand.y - parts.arm.pivot.y) * armScale +
      (parts.arm.offset?.y ?? 0);
    drawPart(
      ctx,
      getImage(activeProp.src),
      activeProp,
      pose.armFrame,
      handX,
      handY,
    );
  }

  // 3. ARM mounted to far/left shoulder socket — DRAWN BEHIND TORSO!
  // Keeps the foreground pocketed right arm clean with zero double-right-arm glitch.
  options?.onDrawLayer?.("arm");
  drawPart(
    ctx,
    getImage(parts.arm.src),
    parts.arm,
    pose.armFrame,
    relShoulderX,
    relShoulderY,
    pose.armThrustX,
    pose.armLiftY,
  );

  // 4. TORSO (sits in front of far arm's shoulder seam!)
  options?.onDrawLayer?.("torso");
  drawPart(
    ctx,
    getImage(parts.torso.src),
    parts.torso,
    pose.torsoFrame,
    relTorsoX,
    relTorsoY,
  );

  // 5. HEAD mounted to neck socket (frontmost anatomical layer)
  options?.onDrawLayer?.("head");
  const relNeckX = sockets.neck.x - sockets.hip.x;
  const relNeckY = sockets.neck.y - sockets.hip.y + pose.headBobY;
  drawPart(
    ctx,
    getImage(parts.head.src),
    parts.head,
    pose.headFrame,
    relNeckX,
    relNeckY,
    0,
    0,
    pose.headTiltRad,
  );

  // 5b. ROYAL CROWN (worn cleanly on top of head — persists across all weapon pickups!)
  if (actor.crownVisible) {
    const hs = parts.head.scale ?? 1;
    const crownX = relNeckX + (parts.head.frameWidth / 2 - parts.head.pivot.x) * hs;
    const crownY = relNeckY - parts.head.pivot.y * hs + 8 * hs;
    ctx.save();
    ctx.translate(relNeckX, relNeckY);
    if (pose.headTiltRad !== 0) ctx.rotate(pose.headTiltRad);
    ctx.translate(crownX - relNeckX, crownY - relNeckY);
    ctx.fillStyle = "#fbbf24";
    ctx.strokeStyle = "#fff8eb";
    ctx.lineWidth = 3;
    ctx.lineJoin = "miter";
    ctx.beginPath();
    ctx.moveTo(-20 * hs, 8 * hs);
    ctx.lineTo(-22 * hs, -14 * hs);
    ctx.lineTo(-8 * hs, -2 * hs);
    ctx.lineTo(0, -18 * hs);
    ctx.lineTo(8 * hs, -2 * hs);
    ctx.lineTo(22 * hs, -14 * hs);
    ctx.lineTo(20 * hs, 8 * hs);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Jewel accents
    ctx.fillStyle = "#ea433e";
    ctx.fillRect(-3 * hs, -1 * hs, 6 * hs, 5 * hs);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(-14 * hs, 0, 4 * hs, 4 * hs);
    ctx.fillRect(10 * hs, 0, 4 * hs, 4 * hs);
    ctx.restore();
  }

  // Minimal cartoon mouth overlay for 1-frame static heads
  if (pose.syntheticMouthOpen > 0) {
    const hs = parts.head.scale ?? 1;
    const mouthX =
      relNeckX + (parts.head.frameWidth - parts.head.pivot.x) * hs - 14 * hs;
    const mouthY = relNeckY - 14 * hs;
    ctx.save();
    ctx.fillStyle = "#18181b";
    ctx.strokeStyle = "#fff8eb";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(
      mouthX,
      mouthY,
      5.5 * hs,
      (pose.syntheticMouthOpen === 2 ? 6.5 : 3.2) * hs,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Optional Character Lab debug socket overlay
  if (options?.showSockets) {
    const armScale = parts.arm.scale ?? 1;
    const handX =
      relShoulderX +
      pose.armThrustX +
      (sockets.hand.x - parts.arm.pivot.x) * armScale;
    const handY =
      relShoulderY +
      pose.armLiftY +
      (sockets.hand.y - parts.arm.pivot.y) * armScale;
    const pts: Array<[number, number, string]> = [
      [0, 0, "#ef4444"], // hip
      [relNeckX, relNeckY, "#3b82f6"], // neck
      [relShoulderX, relShoulderY, "#10b981"], // shoulder
      [handX, handY, "#f59e0b"], // hand
    ];
    for (const [px, py, col] of pts) {
      ctx.fillStyle = col;
      ctx.strokeStyle = "#fff8eb";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore(); // end upper body
  ctx.restore(); // end puppet

  // Render comic speech bubble above puppet in unflipped screen coordinates
  if (actor.speech && actor.speech.remainingTicks > 0) {
    const bubbleY =
      actor.y - (spec.collider.height - pose.crouchOffsetY) * scale - 22;
    renderSpeechBubble(ctx, actor.x, bubbleY, actor.speech.text, actor.facing);
  }

  return pose;
}

/**
 * Clean flat-editorial comic speech bubble with word wrap & canvas-edge clamping.
 */
export function renderSpeechBubble(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  text: string,
  facing: 1 | -1,
): void {
  ctx.save();
  ctx.font = '600 15px "Outfit", system-ui, -apple-system, sans-serif';
  const maxLineWidth = 220;
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width > maxLineWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);

  const lineHeight = 20;
  const padX = 14;
  const padY = 10;
  const contentW = Math.max(
    44,
    ...lines.map((l) => ctx.measureText(l).width),
  );
  const boxW = contentW + padX * 2;
  const boxH = lines.length * lineHeight + padY * 2;

  const dprScale = ctx.getTransform().a || 1;
  const canvasW = (ctx.canvas.width || 960) / dprScale;
  let bx = anchorX - boxW / 2 + facing * 14;
  bx = Math.max(16, Math.min(canvasW - boxW - 16, bx));
  const by = Math.max(16, anchorY - boxH - 12);

  // Subtle drop shadow
  ctx.fillStyle = "rgba(17, 17, 19, 0.16)";
  roundRectPath(ctx, bx + 3, by + 3, boxW, boxH, 12);
  ctx.fill();

  // Bubble body (warm cream, zero cold white)
  ctx.fillStyle = "#fff8eb";
  ctx.strokeStyle = "#18181b";
  ctx.lineWidth = 2.5;
  roundRectPath(ctx, bx, by, boxW, boxH, 12);
  ctx.fill();
  ctx.stroke();

  // Pointer tail
  const tailX = Math.max(bx + 18, Math.min(bx + boxW - 18, anchorX));
  ctx.fillStyle = "#fff8eb";
  ctx.beginPath();
  ctx.moveTo(tailX - 7, by + boxH - 1);
  ctx.lineTo(tailX + facing * 4, by + boxH + 11);
  ctx.lineTo(tailX + 7, by + boxH - 1);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(tailX - 7, by + boxH);
  ctx.lineTo(tailX + facing * 4, by + boxH + 11);
  ctx.lineTo(tailX + 7, by + boxH);
  ctx.stroke();

  // Text lines
  ctx.fillStyle = "#18181b";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  lines.forEach((line, idx) => {
    ctx.fillText(line, bx + padX, by + padY + idx * lineHeight);
  });
  ctx.restore();
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
