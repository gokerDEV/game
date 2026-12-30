/**
 * Deterministic 30fps Bidirectional GameWorld Engine.
 *
 * - Zero `setTimeout` array mutations (100% deterministic tick timers).
 * - Unified `PuppetRuntime` for Hero, Enemies, Bosses, and NPCs.
 * - Signature POKE combat (windup -> extend hitbox -> knockback + surprised face).
 * - Stompable obstacles (`eggs`) with chapter carryover -> extra enemies!
 * - Built-in Intro & Outro cutscene runner + Auto-Actor Cartoon Mode!
 */

import {
  type ImageLookup,
  renderPuppet,
  resolvePuppetPose,
} from "../puppet/rig";
import type {
  BeatCommand,
  CameraState,
  ChapterSpec,
  Difficulty,
  Facing,
  FloatingPop,
  GamePhase,
  InputState,
  ObstacleRuntime,
  ProjectileKind,
  ProjectileRuntime,
  PuppetRuntime,
  PuppetSpec,
  RealmTheme,
  WorldEvent,
} from "../types";
import { REALMS } from "./realms";
import { renderObstacle, renderStage } from "./stage";

export const FIXED_FPS = 30;
export const GRAVITY = 1.05;
export const JUMP_VELOCITY = -16.5;
export const MOVE_SPEED = 7.2;

export function createPuppetRuntime(params: {
  id: string;
  specId: string;
  role: PuppetRuntime["role"];
  x: number;
  y: number;
  facing: Facing;
  hp?: number;
  scale?: number;
  ammo?: number;
  propVisible?: boolean;
}): PuppetRuntime {
  const hp = params.hp ?? (params.role === "hero" ? 10 : 3);
  return {
    id: params.id,
    specId: params.specId,
    role: params.role,
    x: params.x,
    y: params.y,
    vx: 0,
    vy: 0,
    facing: params.facing,
    hp,
    maxHp: hp,
    scale: params.scale ?? 1,
    activity: "idle",
    emotion: "neutral",
    emote: "none",
    pokeTicks: 0,
    pokeDuration: 12,
    pokeCooldown: 0,
    stunTicks: 0,
    hurtTicks: 0,
    emotionTicks: 0,
    emoteTicks: 0,
    walkPhase: 0,
    idleTicks: 0,
    grounded: true,
    speech: null,
    propVisible: params.propVisible ?? false,
    ammo: params.ammo ?? 0,
    fireCooldown: 45,
    patrolOriginX: params.x,
    patrolRange: 120,
    dying: false,
    dyingTicks: 0,
    pokeHitLanded: false,
  };
}

export const DIFFICULTY_TIME_MULTIPLIER: Record<Difficulty, number> = {
  easy: 1.45,
  normal: 1.0,
  hard: 0.7,
};

export interface WorldOptions {
  chapter: ChapterSpec;
  roster: Record<string, PuppetSpec>;
  heroSpecId: string;
  enemySpecId: string;
  bossSpecId: string;
  width: number;
  height: number;
  difficulty?: Difficulty;
  carryoverEggs?: number;
  autoPlay?: boolean;
  onEvent?: (event: WorldEvent) => void;
}

export class GameWorld {
  readonly chapter: ChapterSpec;
  readonly realm: RealmTheme;
  readonly difficulty: Difficulty;
  roster: Record<string, PuppetSpec>;
  width: number;
  height: number;
  groundY: number;
  autoPlay: boolean;
  onEvent?: (event: WorldEvent) => void;

  phase: GamePhase = "intro";
  failReason: "time" | "hp" | null = null;
  tick = 0;
  phaseTicks = 0;
  playingTicks = 0;
  timeLimitSec: number;
  remainingTimeSec: number;
  boilFrame: 0 | 1 = 0;
  boilCounter = 0;

  hero: PuppetRuntime;
  enemies: PuppetRuntime[] = [];
  npcs: PuppetRuntime[] = [];
  obstacles: ObstacleRuntime[] = [];
  projectiles: ProjectileRuntime[] = [];
  pops: FloatingPop[] = [];

  camera: CameraState = {
    x: 0,
    y: 0,
    zoom: 1,
    shakeTicks: 0,
    shakeIntensity: 0,
  };

  /** Furthest forward distance reached along chapter direction (for checkpoint flag). */
  maxProgress = 0;
  /** Remaining unbroken obstacles at chapter clear (carries over into next chapter!). */
  unbrokenCarryover = 0;
  score = 0;

  private executedBeats = new Set<number>();
  private popSeq = 0;
  private projSeq = 0;

  constructor(opts: WorldOptions) {
    this.chapter = opts.chapter;
    this.realm = REALMS[opts.chapter.realmId] ?? REALMS["skyfall-meadow"];
    this.difficulty = opts.difficulty ?? "normal";
    this.roster = opts.roster;
    this.width = opts.width;
    this.height = opts.height;
    this.groundY = opts.height - 42;
    this.autoPlay = opts.autoPlay ?? false;
    this.onEvent = opts.onEvent;

    // Base realistic speedrun par time per realm (~35-48s on Normal), scaled by difficulty
    const baseSec = Math.max(28, Math.round(opts.chapter.journey / 62));
    this.timeLimitSec = Math.round(
      baseSec * DIFFICULTY_TIME_MULTIPLIER[this.difficulty],
    );
    this.remainingTimeSec = this.timeLimitSec;

    const dir = opts.chapter.direction;
    const startX = dir === 1 ? 140 : opts.chapter.journey - 140;

    this.hero = createPuppetRuntime({
      id: "hero",
      specId: opts.heroSpecId,
      role: "hero",
      x: startX,
      y: this.groundY,
      facing: dir,
      hp: 10,
      propVisible: opts.chapter.heroPropVisible ?? false,
    });

    // Spawn obstacles along chapter direction
    this.obstacles = opts.chapter.obstacles.map((o, idx) => {
      const worldX =
        dir === 1 ? o.location : Math.max(120, opts.chapter.journey - o.location);
      return {
        id: o.id ?? `obs-${idx}`,
        x: worldX,
        y: this.groundY - 46,
        w: 48,
        h: 46,
        kind: o.kind ?? "egg",
        frame: idx * 3,
        dying: false,
        dyingTicks: 0,
      };
    });

    // Spawn enemies + boss
    this.enemies = opts.chapter.enemies.map((e, idx) => {
      const worldX =
        dir === 1 ? e.location : Math.max(160, opts.chapter.journey - e.location);
      const isBoss = Boolean(e.isBoss);
      const specId = e.specId ?? (isBoss ? opts.bossSpecId : opts.enemySpecId);
      return createPuppetRuntime({
        id: e.id ?? `enemy-${idx}`,
        specId,
        role: isBoss ? "boss" : "enemy",
        x: worldX,
        y: this.groundY,
        facing: (dir * -1) as Facing,
        hp: e.hp ?? (isBoss ? 10 : 3),
        scale: e.scale ?? 1,
        ammo: e.ammo,
      });
    });

    // Classic Pokking carryover: unbroken eggs from previous chapter hatch near the finish!
    const extraCount = Math.min(4, opts.carryoverEggs ?? 0);
    for (let i = 0; i < extraCount; i++) {
      const loc = Math.max(200, opts.chapter.journey - 260 - i * 85);
      const worldX = dir === 1 ? loc : opts.chapter.journey - loc;
      this.enemies.push(
        createPuppetRuntime({
          id: `carryover-enemy-${i}`,
          specId: opts.enemySpecId,
          role: "enemy",
          x: worldX,
          y: this.groundY,
          facing: (dir * -1) as Facing,
          hp: 2,
          ammo: 1,
        }),
      );
    }

    // Optional goal NPC (e.g. Princess Nova at Realm VIII return!)
    if (opts.chapter.goalNpc) {
      const goalX = dir === 1 ? opts.chapter.journey - 40 : 60;
      this.npcs.push(
        createPuppetRuntime({
          id: opts.chapter.goalNpc.alias,
          specId: opts.chapter.goalNpc.specId,
          role: "npc",
          x: goalX,
          y: this.groundY,
          facing: opts.chapter.goalNpc.facing,
          hp: 99,
        }),
      );
    }

    // Start in intro cutscene if beats exist, otherwise jump right into playing
    if (opts.chapter.introBeats && opts.chapter.introBeats.length > 0) {
      this.phase = "intro";
      this.phaseTicks = 0;
    } else {
      this.phase = "playing";
    }

    this.snapCamera();
  }

  getSpec(specId: string): PuppetSpec {
    return (
      this.roster[specId] ??
      this.roster.king_classic ??
      Object.values(this.roster)[0]
    );
  }

  getProgress(): number {
    const dir = this.chapter.direction;
    const raw = dir === 1 ? this.hero.x : this.chapter.journey - this.hero.x;
    return Math.max(0, Math.min(this.chapter.journey, raw));
  }

  getProgressRatio(): number {
    return Math.min(1, this.getProgress() / Math.max(1, this.chapter.journey));
  }

  /**
   * Returns the retreat boundary progress (where the yellow flag stands).
   * Trails behind the hero's furthest forward progress so the player clearly sees
   * how far back they are allowed to walk.
   */
  getRetreatBoundaryProgress(): number {
    return Math.max(0, this.maxProgress - this.width * 0.45);
  }

  /**
   * Resizes the viewport cleanly (e.g. entering/exiting fullscreen) while keeping
   * all grounded entities anchored to the new ground line.
   */
  resize(width: number, height: number): void {
    const oldGroundY = this.groundY;
    this.width = Math.max(320, Math.round(width));
    this.height = Math.max(240, Math.round(height));
    this.groundY = this.height - 42;
    const dy = this.groundY - oldGroundY;
    if (dy !== 0) {
      this.hero.y += dy;
      for (const e of this.enemies) e.y += dy;
      for (const n of this.npcs) n.y += dy;
      for (const o of this.obstacles) o.y += dy;
      for (const p of this.projectiles) p.y += dy;
      for (const pop of this.pops) pop.y += dy;
    }
    this.snapCamera();
  }

  /**
   * Advances simulation by 1 deterministic tick (1/30s).
   */
  step(rawInput: InputState): void {
    this.tick++;
    this.phaseTicks++;

    if (this.phase === "intro") {
      this.stepCutscene(this.chapter.introBeats ?? [], "playing");
    } else if (this.phase === "outro") {
      this.stepCutscene(this.chapter.outroBeats ?? [], "chapter_complete");
    } else if (this.phase === "playing") {
      const input = this.autoPlay ? this.computeAutoActorInput() : rawInput;
      this.stepPlaying(input);
    }

    this.stepActorTimers(this.hero);
    for (const e of this.enemies) this.stepActorTimers(e);
    for (const n of this.npcs) this.stepActorTimers(n);
    this.stepPops();
    this.updateCamera();
  }

  private emit(ev: WorldEvent): void {
    this.onEvent?.(ev);
  }

  private spawnPop(x: number, y: number, text: string, color = "#fbbf24"): void {
    this.pops.push({
      id: `pop-${++this.popSeq}`,
      x,
      y,
      vy: -1.6,
      text,
      color,
      remainingTicks: 24,
      totalTicks: 24,
    });
  }

  private stepPops(): void {
    for (const p of this.pops) {
      p.y += p.vy;
      p.remainingTicks--;
    }
    this.pops = this.pops.filter((p) => p.remainingTicks > 0);
  }

  private stepActorTimers(actor: PuppetRuntime): void {
    actor.idleTicks++;
    if (actor.pokeTicks > 0) actor.pokeTicks--;
    if (actor.pokeCooldown > 0) actor.pokeCooldown--;
    if (actor.stunTicks > 0) actor.stunTicks--;
    if (actor.hurtTicks > 0) actor.hurtTicks--;
    if (actor.emotionTicks > 0) {
      actor.emotionTicks--;
      if (actor.emotionTicks === 0) actor.emotion = "neutral";
    }
    if (actor.emoteTicks > 0) {
      actor.emoteTicks--;
      if (actor.emoteTicks === 0) actor.emote = "none";
    }
    if (actor.speech) {
      if (!actor.speech.awaitingAudio) {
        actor.speech.remainingTicks--;
      } else {
        // Safety fallback cap if audio hangs
        actor.speech.remainingTicks--;
      }
      if (actor.speech.remainingTicks <= 0) actor.speech = null;
    }
  }

  private stepCutscene(beats: BeatCommand[], nextPhase: GamePhase): void {
    const elapsedSec = this.phaseTicks / FIXED_FPS;
    let latestEndSec = 0.6;

    beats.forEach((b, idx) => {
      const endSec = b.atSec + (b.durationSec ?? 0.8);
      if (endSec > latestEndSec) latestEndSec = endSec;

      if (!this.executedBeats.has(idx) && elapsedSec >= b.atSec) {
        this.executedBeats.add(idx);
        this.applyBeat(b);
      }
    });

    // Apply gravity during sky-drop entries
    this.applyVerticalPhysics(this.hero);
    for (const npc of this.npcs) this.applyVerticalPhysics(npc);

    const anySpeechActive =
      this.hero.speech !== null || this.npcs.some((n) => n.speech !== null);

    if (
      elapsedSec >= latestEndSec + 0.25 &&
      this.hero.grounded &&
      !anySpeechActive
    ) {
      this.executedBeats.clear();
      this.phase = nextPhase;
      this.phaseTicks = 0;
      if (nextPhase === "chapter_complete") {
        this.emit({ type: "chapter_clear" });
      }
    }
  }

  private findCutsceneActor(alias: string): PuppetRuntime | undefined {
    if (alias === "hero" || alias === "king") return this.hero;
    return (
      this.npcs.find((n) => n.id === alias) ??
      this.enemies.find((e) => e.id === alias)
    );
  }

  private applyBeat(beat: BeatCommand): void {
    if (beat.action === "camera") {
      if (beat.shake) {
        this.camera.shakeTicks = Math.round(beat.shake * FIXED_FPS);
        this.camera.shakeIntensity = 6;
      }
      if (beat.zoom) {
        this.camera.zoom = beat.zoom;
      }
      return;
    }
    const actor = this.findCutsceneActor(beat.actor);
    if (!actor) return;

    switch (beat.action) {
      case "enter": {
        if (beat.entryMode === "sky") {
          actor.y = this.groundY - 260;
          actor.vy = 2;
          actor.grounded = false;
          actor.activity = "jump";
        }
        break;
      }
      case "say": {
        const ticks = Math.max(18, Math.round((beat.durationSec ?? 1.8) * FIXED_FPS));
        actor.speech = {
          text: beat.text ?? "...",
          remainingTicks: beat.audioUrl ? Math.max(ticks, FIXED_FPS * 12) : ticks,
          totalTicks: ticks,
          audioUrl: beat.audioUrl,
          awaitingAudio: Boolean(beat.audioUrl),
        };
        this.emit({
          type: "talk",
          actorId: actor.id,
          audioUrl: beat.audioUrl,
          onAudioLoadedDurationSec: (durSec) => {
            if (actor.speech && actor.speech.audioUrl === beat.audioUrl) {
              const syncedTicks = Math.max(15, Math.ceil(durSec * FIXED_FPS) + 4);
              actor.speech.remainingTicks = syncedTicks;
              actor.speech.totalTicks = syncedTicks;
            }
          },
          onAudioEnded: () => {
            if (actor.speech && actor.speech.audioUrl === beat.audioUrl) {
              actor.speech.remainingTicks = 2;
              actor.speech.awaitingAudio = false;
            }
          },
        });
        break;
      }
      case "emote": {
        actor.emote = beat.emote ?? "cheer";
        actor.emoteTicks = Math.round((beat.durationSec ?? 1.2) * FIXED_FPS);
        break;
      }
      case "react": {
        actor.emotion = beat.emotion ?? "surprised";
        actor.emotionTicks = Math.round((beat.durationSec ?? 1.0) * FIXED_FPS);
        break;
      }
      case "poke": {
        this.triggerPoke(actor);
        break;
      }
      case "jump": {
        if (actor.grounded) {
          actor.vy = JUMP_VELOCITY * 0.85;
          actor.grounded = false;
          this.emit({ type: "jump", actorId: actor.id });
        }
        break;
      }
      case "turn": {
        if (beat.direction) actor.facing = beat.direction;
        break;
      }
      case "equip": {
        actor.propVisible = beat.visible ?? true;
        break;
      }
      default:
        break;
    }
  }

  /**
   * Built-in Auto-Actor controller for Cartoon / Watch Mode!
   * Walks forward, leaps over approaching eggs, pokes enemies in reach, and clears chapters.
   */
  private computeAutoActorInput(): InputState {
    const dir = this.chapter.direction;
    const input: InputState = {
      left: dir === -1,
      right: dir === 1,
      jump: false,
      poke: false,
    };

    // Jump if an unbroken obstacle is 30..120px ahead
    for (const obs of this.obstacles) {
      if (obs.dying) continue;
      const ahead = (obs.x + obs.w / 2 - this.hero.x) * dir;
      if (ahead > 28 && ahead < 115 && this.hero.grounded) {
        input.jump = true;
        break;
      }
    }

    // Jump over incoming projectiles
    for (const proj of this.projectiles) {
      const ahead = (proj.x - this.hero.x) * dir;
      if (ahead > 20 && ahead < 95 && this.hero.grounded) {
        input.jump = true;
        break;
      }
    }

    // Poke any enemy within poke reach
    const heroSpec = this.getSpec(this.hero.specId);
    const reach = (heroSpec.pokeReach ?? 56) + 42;
    for (const enemy of this.enemies) {
      if (enemy.dying) continue;
      const ahead = (enemy.x - this.hero.x) * dir;
      if (ahead > 10 && ahead < reach) {
        input.poke = true;
        if (ahead < 72) {
          input.left = false;
          input.right = false;
        }
        break;
      }
    }

    return input;
  }

  private triggerPoke(actor: PuppetRuntime): boolean {
    if (actor.pokeCooldown > 0 || actor.stunTicks > 0 || actor.dying) {
      return false;
    }
    actor.pokeTicks = actor.pokeDuration;
    actor.pokeCooldown = actor.pokeDuration + 3;
    actor.pokeHitLanded = false;
    actor.activity = "poke";
    this.emit({ type: "poke", actorId: actor.id });
    return true;
  }

  private applyHeroHurt(label: string, stunTicks: number): void {
    const hero = this.hero;
    hero.stunTicks = stunTicks;
    hero.hurtTicks = 16;
    hero.hp = Math.max(0, hero.hp - 1);
    hero.emotion = stunTicks >= 30 ? "dizzy" : "surprised";
    hero.emotionTicks = stunTicks;
    this.score = Math.max(0, this.score - 150);
    this.camera.shakeTicks = 8;
    this.camera.shakeIntensity = 5;
    this.spawnPop(hero.x, hero.y - 125, `${label} -150`, "#ef4444");
    this.emit({ type: "hurt", actorId: hero.id });

    if (hero.hp <= 0) {
      this.failReason = "hp";
      this.phase = "failed";
      this.phaseTicks = 0;
      this.emit({ type: "chapter_fail" });
    }
  }

  private stepPlaying(input: InputState): void {
    const hero = this.hero;
    const heroSpec = this.getSpec(hero.specId);

    // 0. Real countdown timer (speed matters; running out of time fails the realm!)
    this.playingTicks++;
    this.remainingTimeSec = Math.max(
      0,
      this.timeLimitSec - this.playingTicks / FIXED_FPS,
    );
    if (this.remainingTimeSec <= 0 && !this.autoPlay) {
      this.failReason = "time";
      this.phase = "failed";
      this.phaseTicks = 0;
      hero.activity = "stunned";
      hero.emotion = "dizzy";
      hero.emotionTicks = 90;
      this.emit({ type: "chapter_fail" });
      return;
    }

    // 1. Hero horizontal movement + boiling sky flip
    let moveDir = 0;
    if (hero.stunTicks === 0 && !hero.dying) {
      if (input.right && !input.left) moveDir = 1;
      else if (input.left && !input.right) moveDir = -1;
    }

    if (moveDir !== 0) {
      hero.facing = moveDir as Facing;
      hero.x += moveDir * MOVE_SPEED;
      hero.walkPhase += 0.42;
      if (hero.grounded && hero.pokeTicks === 0) hero.activity = "walk";

      // Boiling-line sky animation while moving
      this.boilCounter = (this.boilCounter + 1) % 4;
      if (this.boilCounter === 0) {
        this.boilFrame = this.boilFrame === 0 ? 1 : 0;
      }
    } else if (hero.grounded && hero.pokeTicks === 0) {
      hero.activity = hero.stunTicks > 0 ? "stunned" : "idle";
    }

    // Clamp to chapter world bounds (respecting yellow-flag retreat boundary)
    const dir = this.chapter.direction;
    const progress = this.getProgress();
    if (progress > this.maxProgress) this.maxProgress = progress;
    const minBackProgress = this.getRetreatBoundaryProgress();

    if (dir === 1) {
      hero.x = Math.max(
        Math.max(40, minBackProgress),
        Math.min(this.chapter.journey, hero.x),
      );
    } else {
      const maxRight = this.chapter.journey - minBackProgress;
      hero.x = Math.max(0, Math.min(Math.min(this.chapter.journey - 40, maxRight), hero.x));
    }

    // 2. Hero jump
    if (input.jump && hero.grounded && hero.stunTicks === 0) {
      hero.vy = JUMP_VELOCITY;
      hero.grounded = false;
      hero.activity = "jump";
      this.emit({ type: "jump", actorId: hero.id });
    }

    // 3. Hero POKE
    if (input.poke) {
      this.triggerPoke(hero);
    }

    // 4. Vertical physics
    this.applyVerticalPhysics(hero);

    // 5. Active POKE hitbox resolution
    const heroPose = resolvePuppetPose(hero, heroSpec);
    if (heroPose.pokeActive && !hero.pokeHitLanded) {
      const reach = (heroSpec.pokeReach ?? 56) * hero.scale;
      const halfW = (heroSpec.collider.width * hero.scale) / 2;
      const pokeMinX =
        hero.facing === 1 ? hero.x + halfW - 10 : hero.x - halfW - reach;
      const pokeMaxX =
        hero.facing === 1 ? hero.x + halfW + reach : hero.x - halfW + 10;

      for (const enemy of this.enemies) {
        if (enemy.dying) continue;
        const eSpec = this.getSpec(enemy.specId);
        const eHalfW = (eSpec.collider.width * (eSpec.scale ?? 1) * enemy.scale) / 2;
        const overlapsX = enemy.x + eHalfW >= pokeMinX && enemy.x - eHalfW <= pokeMaxX;
        const overlapsY = Math.abs(enemy.y - hero.y) < 95;

        if (overlapsX && overlapsY) {
          hero.pokeHitLanded = true;
          enemy.hp = Math.max(0, enemy.hp - 1);
          enemy.hurtTicks = 12;
          enemy.emotion = "surprised";
          enemy.emotionTicks = 22;
          // Comedic knockback + tiny hop!
          enemy.x += hero.facing * (enemy.role === "boss" ? 36 : 64);
          enemy.vy = -5.5;
          enemy.grounded = false;
          this.score += 100;
          this.camera.shakeTicks = 6;
          this.camera.shakeIntensity = 4;
          this.spawnPop(enemy.x, enemy.y - 115, "POKE!", "#fbbf24");
          this.emit({ type: "poke_hit", actorId: enemy.id });

          if (enemy.hp <= 0) {
            enemy.dying = true;
            enemy.dyingTicks = 14;
            enemy.emotion = "dizzy";
            enemy.emotionTicks = 20;
            this.score += enemy.role === "boss" ? 1000 : 250;
            this.spawnPop(
              enemy.x,
              enemy.y - 135,
              enemy.role === "boss" ? "KO!" : "POKED!",
              "#ef4444",
            );
            this.emit({ type: "enemy_down", actorId: enemy.id });
          }
          break;
        }
      }

      // Bonus: poke can also deflect incoming enemy projectiles!
      for (const proj of this.projectiles) {
        if (proj.x >= pokeMinX && proj.x <= pokeMaxX && Math.abs(proj.y - (hero.y - 68)) < 48) {
          proj.remainingRange = 0;
          this.spawnPop(proj.x, proj.y - 12, "PING!", "#38bdf8");
          this.emit({ type: "poke_hit" });
        }
      }
    }

    // 6. Obstacles (Eggs) — stomp from top bounces, front collision stuns!
    const hHalfW = (heroSpec.collider.width * hero.scale) / 2;
    const hHeight = heroSpec.collider.height * hero.scale;
    for (const obs of this.obstacles) {
      if (obs.dying) {
        obs.dyingTicks--;
        continue;
      }
      obs.frame++;
      const overlapX =
        hero.x + hHalfW - 8 > obs.x && hero.x - hHalfW + 8 < obs.x + obs.w;
      const overlapY = hero.y > obs.y && hero.y - hHeight < obs.y + obs.h;

      if (overlapX && overlapY) {
        const stomping = hero.vy > 0 && hero.y - hero.vy <= obs.y + 18;
        if (stomping) {
          hero.vy = -13.5;
          hero.grounded = false;
          obs.dying = true;
          obs.dyingTicks = 12;
          this.score += 50;
          this.spawnPop(obs.x + obs.w / 2, obs.y - 10, "CRACK!", "#38bdf8");
          this.emit({ type: "stomp" });
        } else if (hero.stunTicks === 0) {
          obs.dying = true;
          obs.dyingTicks = 12;
          this.applyHeroHurt("OUCH!", 34);
          if (this.phase === "failed") return;
        }
      }
    }
    this.obstacles = this.obstacles.filter((o) => !o.dying || o.dyingTicks > 0);

    // 7. Enemies AI + collisions
    for (const enemy of this.enemies) {
      if (enemy.dying) {
        enemy.dyingTicks--;
        continue;
      }
      this.applyVerticalPhysics(enemy);
      const distToHero = hero.x - enemy.x;
      const absDist = Math.abs(distToHero);

      // Face toward hero when near
      if (absDist < this.width * 0.75) {
        enemy.facing = distToHero >= 0 ? 1 : -1;
      }

      // Walk slowly toward hero when on screen & not hurt
      if (absDist < this.width * 0.7 && absDist > 76 && enemy.hurtTicks === 0) {
        const spd = enemy.role === "boss" ? 1.8 : 2.1;
        enemy.x += enemy.facing * spd;
        enemy.walkPhase += 0.25;
        enemy.activity = "walk";
      } else {
        enemy.activity = "idle";
      }

      // Throw parabolic projectile (stone, arrow, or lobbed egg — real gravity arc!)
      if (enemy.fireCooldown > 0) enemy.fireCooldown--;
      if (
        absDist < this.width * 0.65 &&
        absDist > 110 &&
        enemy.ammo > 0 &&
        enemy.fireCooldown === 0 &&
        enemy.hurtTicks === 0
      ) {
        enemy.ammo--;
        enemy.fireCooldown = enemy.role === "boss" ? 50 : 75;
        enemy.pokeTicks = 10;
        const kinds: ProjectileKind[] = ["stone", "arrow", "egg"];
        const kind = kinds[(this.chapter.index + this.projSeq) % kinds.length];
        const vx = enemy.facing * (kind === "arrow" ? 9.5 : 6.8);
        const vy = kind === "arrow" ? -5.8 : -10.4;
        const gravity = kind === "arrow" ? 0.24 : 0.48;
        this.projectiles.push({
          id: `proj-${++this.projSeq}`,
          ownerId: enemy.id,
          kind,
          x: enemy.x + enemy.facing * 42,
          y: enemy.y - 82,
          vx,
          vy,
          gravity,
          w: kind === "arrow" ? 20 : 14,
          h: kind === "arrow" ? 6 : 14,
          remainingRange: 720,
          color:
            kind === "egg"
              ? "#00a2e8"
              : kind === "arrow"
                ? "#f59e0b"
                : "#71717a",
          rotation: Math.atan2(vy, vx),
        });
        this.emit({ type: "shoot", actorId: enemy.id });
      }

      // Body collision with hero
      const eSpec = this.getSpec(enemy.specId);
      const eHalfW = (eSpec.collider.width * (eSpec.scale ?? 1) * enemy.scale) / 2;
      const collideX = Math.abs(hero.x - enemy.x) < hHalfW + eHalfW - 18;
      const collideY = Math.abs(hero.y - enemy.y) < 88;
      if (collideX && collideY && hero.stunTicks === 0 && enemy.hurtTicks === 0) {
        hero.vy = -8;
        hero.grounded = false;
        hero.x -= enemy.facing * -24;
        enemy.x += (hero.x < enemy.x ? 1 : -1) * 70;
        this.applyHeroHurt("BONK!", 32);
        if (this.phase === "failed") return;
      }
    }
    this.enemies = this.enemies.filter((e) => !e.dying || e.dyingTicks > 0);

    // 8. Parabolic Gravity Projectiles (stones, arrows, lobbed eggs)
    for (const proj of this.projectiles) {
      proj.x += proj.vx;
      proj.y += proj.vy;
      proj.vy += proj.gravity;
      proj.rotation = Math.atan2(proj.vy, proj.vx);
      proj.remainingRange -= Math.abs(proj.vx);

      // Hit ground -> remove cleanly
      if (proj.y >= this.groundY - 4) {
        proj.remainingRange = 0;
        continue;
      }

      const hitHero =
        Math.abs(proj.x - hero.x) < hHalfW - 4 &&
        proj.y >= hero.y - hHeight &&
        proj.y <= hero.y - 8;
      if (hitHero) {
        proj.remainingRange = 0;
        if (hero.stunTicks === 0) {
          this.applyHeroHurt("HIT!", 28);
          if (this.phase === "failed") return;
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.remainingRange > 0);

    // 9. Check chapter finish (reached goal flag AND boss defeated if boss exists)
    const aliveBoss = this.enemies.some((e) => e.role === "boss" && !e.dying);
    const reachedGoal = this.getProgress() >= this.chapter.journey - 48;

    if (reachedGoal && !aliveBoss) {
      this.unbrokenCarryover = this.obstacles.filter((o) => !o.dying).length;
      // Time-based speed bonus rewards fast clears!
      const timeBonus = Math.round(this.remainingTimeSec * 40);
      this.score += timeBonus;
      if (timeBonus > 0) {
        this.spawnPop(hero.x, hero.y - 140, `TIME +${timeBonus}`, "#34d399");
      }
      this.hero.activity = "idle";
      if (this.chapter.outroBeats && this.chapter.outroBeats.length > 0) {
        this.phase = "outro";
        this.phaseTicks = 0;
        this.executedBeats.clear();
      } else {
        this.phase = "chapter_complete";
        this.emit({ type: "chapter_clear" });
      }
    }
  }

  private applyVerticalPhysics(actor: PuppetRuntime): void {
    if (!actor.grounded || actor.vy < 0) {
      actor.y += actor.vy;
      actor.vy += GRAVITY;
      if (actor.y >= this.groundY) {
        actor.y = this.groundY;
        actor.vy = 0;
        actor.grounded = true;
        if (actor.activity === "jump") actor.activity = "idle";
      }
    }
  }

  private snapCamera(): void {
    const target = this.hero.x - this.width * (this.chapter.direction === 1 ? 0.36 : 0.64);
    this.camera.x = Math.max(
      -80,
      Math.min(this.chapter.journey - this.width + 120, target),
    );
  }

  private updateCamera(): void {
    const lead = this.chapter.direction === 1 ? 0.36 : 0.64;
    const desired = this.hero.x - this.width * lead;
    const clamped = Math.max(
      -80,
      Math.min(Math.max(0, this.chapter.journey - this.width + 120), desired),
    );
    this.camera.x += (clamped - this.camera.x) * 0.16;
    if (this.camera.shakeTicks > 0) this.camera.shakeTicks--;
  }

  /**
   * Renders the entire world frame onto a 2D canvas context.
   */
  render(ctx: CanvasRenderingContext2D, getImage: ImageLookup): void {
    const shakeX =
      this.camera.shakeTicks > 0
        ? (Math.sin(this.tick * 2.7) * this.camera.shakeIntensity)
        : 0;
    const shakeY =
      this.camera.shakeTicks > 0
        ? (Math.cos(this.tick * 3.3) * this.camera.shakeIntensity * 0.6)
        : 0;

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Stage background, mountains, ground & flags
    renderStage(ctx, {
      width: this.width,
      height: this.height,
      groundY: this.groundY,
      cameraX: this.camera.x,
      journey: this.chapter.journey,
      direction: this.chapter.direction,
      boilFrame: this.boilFrame,
      checkpointProgress: this.getRetreatBoundaryProgress(),
      realm: this.realm,
      getImage,
    });

    // 2. Obstacles (eggs)
    for (const obs of this.obstacles) {
      renderObstacle(
        ctx,
        obs.x - this.camera.x,
        this.groundY,
        obs.w,
        obs.h,
        obs.frame,
        obs.dying,
      );
    }

    // 3. Goal NPCs
    for (const npc of this.npcs) {
      const screenActor: PuppetRuntime = { ...npc, x: npc.x - this.camera.x };
      renderPuppet(ctx, screenActor, this.getSpec(npc.specId), getImage);
    }

    // 4. Enemies (with tiny HP bar above boss/damaged enemy)
    for (const enemy of this.enemies) {
      const sx = enemy.x - this.camera.x;
      if (sx < -140 || sx > this.width + 140) continue;
      const spec = this.getSpec(enemy.specId);
      renderPuppet(ctx, { ...enemy, x: sx }, spec, getImage);
      if (enemy.hp < enemy.maxHp || enemy.role === "boss") {
        const bw = enemy.role === "boss" ? 72 : 44;
        const barY = enemy.y - spec.collider.height * (spec.scale ?? 1) * enemy.scale - 14;
        ctx.fillStyle = "rgba(24,24,27,0.75)";
        ctx.fillRect(sx - bw / 2, barY, bw, 6);
        ctx.fillStyle = enemy.role === "boss" ? "#f59e0b" : "#ef4444";
        ctx.fillRect(
          sx - bw / 2 + 1,
          barY + 1,
          ((bw - 2) * enemy.hp) / Math.max(1, enemy.maxHp),
          4,
        );
      }
    }

    // 5. Thrown Parabolic Projectiles (geometric stones, arrows, eggs)
    for (const proj of this.projectiles) {
      const sx = proj.x - this.camera.x;
      ctx.save();
      ctx.translate(sx, proj.y);
      ctx.rotate(proj.rotation);
      ctx.strokeStyle = "#18181b";
      ctx.lineWidth = 2;
      if (proj.kind === "arrow") {
        // Shaft + triangular arrowhead + fletching
        ctx.fillStyle = "#fff8eb";
        ctx.fillRect(-12, -2, 20, 4);
        ctx.fillStyle = proj.color;
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(4, -5);
        ctx.lineTo(4, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (proj.kind === "egg") {
        ctx.fillStyle = proj.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, 7, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // Angular geometric thrown stone
        ctx.fillStyle = proj.color;
        ctx.beginPath();
        ctx.moveTo(-7, -3);
        ctx.lineTo(-1, -8);
        ctx.lineTo(7, -4);
        ctx.lineTo(6, 5);
        ctx.lineTo(-4, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6. Hero Puppet
    renderPuppet(
      ctx,
      { ...this.hero, x: this.hero.x - this.camera.x },
      this.getSpec(this.hero.specId),
      getImage,
    );

    // 7. Comic floating pops ("POKE!", "CRACK!", "KO!")
    for (const pop of this.pops) {
      const alpha = Math.min(1, pop.remainingTicks / 10);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 18px "Outfit", system-ui, sans-serif';
      ctx.textAlign = "center";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#18181b";
      ctx.strokeText(pop.text, pop.x - this.camera.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x - this.camera.x, pop.y);
      ctx.restore();
    }

    // 8. Subtle cutscene letterbox bars during Intro / Outro beats!
    if (this.phase === "intro" || this.phase === "outro") {
      ctx.fillStyle = "#111113";
      ctx.fillRect(0, 0, this.width, 28);
      ctx.fillRect(0, this.height - 28, this.width, 28);
    }

    ctx.restore();
  }
}
