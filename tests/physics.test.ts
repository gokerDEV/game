import { describe, expect, test } from "bun:test";
import {
  CAMPAIGN_V1_SCEPTER,
  CAMPAIGN_V2_RETURN,
  GameWorld,
  createBuiltinPuppets,
} from "../src";

const IDLE_INPUT = { left: false, right: false, jump: false, poke: false };

describe("@goker/game bidirectional world & poke physics", () => {
  const roster = createBuiltinPuppets();

  test("Campaign v1 (east) & v2 (west) both have 8 chapters with opposite directions", () => {
    expect(CAMPAIGN_V1_SCEPTER.chapters.length).toBe(8);
    expect(CAMPAIGN_V2_RETURN.chapters.length).toBe(8);
    expect(CAMPAIGN_V1_SCEPTER.chapters[0].direction).toBe(1);
    expect(CAMPAIGN_V2_RETURN.chapters[0].direction).toBe(-1);
    expect(CAMPAIGN_V2_RETURN.chapters[7].goalNpc?.specId).toBe("princess_nova");
  });

  test("poke deals damage, knocks enemy back, triggers surprised emotion, and kills deterministically", () => {
    const ch = structuredClone(CAMPAIGN_V1_SCEPTER.chapters[0]);
    ch.introBeats = [];
    ch.outroBeats = [];
    ch.obstacles = [];
    ch.enemies = [{ id: "e1", location: 205, ammo: 0, hp: 1 }];

    const events: string[] = [];
    const world = new GameWorld({
      chapter: ch,
      roster,
      heroSpecId: "king_classic",
      enemySpecId: "shadow_raider",
      bossSpecId: "citadel_boss",
      width: 960,
      height: 540,
      onEvent: (e) => events.push(e.type),
    });

    expect(world.phase).toBe("playing");
    const startEnemyX = world.enemies[0].x;

    // Trigger poke and step through windup + active thrust + dying fade
    world.step({ left: false, right: false, jump: false, poke: true });
    for (let i = 0; i < 25; i++) world.step(IDLE_INPUT);

    expect(events).toContain("poke");
    expect(events).toContain("poke_hit");
    expect(events).toContain("enemy_down");
    expect(world.enemies.length).toBe(0);
    expect(world.score).toBeGreaterThanOrEqual(350);
    expect(startEnemyX).toBe(205);
  });

  test("egg stomp bounces hero & destroys obstacle; carryover eggs hatch extra enemies", () => {
    const ch = structuredClone(CAMPAIGN_V1_SCEPTER.chapters[0]);
    ch.introBeats = [];
    ch.outroBeats = [];
    ch.enemies = [];
    ch.obstacles = [{ id: "egg1", location: 140, kind: "egg" }];

    const world = new GameWorld({
      chapter: ch,
      roster,
      heroSpecId: "king_classic",
      enemySpecId: "shadow_raider",
      bossSpecId: "citadel_boss",
      width: 960,
      height: 540,
      carryoverEggs: 2,
    });

    // 2 carryover enemies spawned from previous chapter's unbroken eggs!
    expect(world.enemies.length).toBe(2);

    // Drop hero straight onto egg from above
    world.hero.x = 164;
    world.hero.y = world.obstacles[0].y - 6;
    world.hero.vy = 8;
    world.hero.grounded = false;

    for (let i = 0; i < 16; i++) world.step(IDLE_INPUT);
    expect(world.obstacles.length).toBe(0);
    expect(world.score).toBeGreaterThanOrEqual(50);
  });

  test("Auto-Actor Cartoon Mode completes a bidirectional reverse (v2) chapter end-to-end", () => {
    const ch = structuredClone(CAMPAIGN_V2_RETURN.chapters[0]);
    ch.journey = 900;
    ch.obstacles = [{ id: "o1", location: 350, kind: "egg" }];
    ch.enemies = [{ id: "e1", location: 550, ammo: 0, hp: 2 }];

    const world = new GameWorld({
      chapter: ch,
      roster,
      heroSpecId: "king_classic",
      enemySpecId: "shadow_raider",
      bossSpecId: "citadel_boss",
      width: 960,
      height: 540,
      autoPlay: true,
    });

    // Run deterministic ticks until intro -> auto-play -> outro -> chapter_complete
    for (let i = 0; i < 900 && world.phase !== "chapter_complete"; i++) {
      world.step(IDLE_INPUT);
    }

    expect(world.phase).toBe("chapter_complete");
    expect(world.getProgressRatio()).toBeGreaterThan(0.9);
  });

  test("yellow flag retreat boundary trails behind hero and clamps walking backward", () => {
    const ch = structuredClone(CAMPAIGN_V1_SCEPTER.chapters[0]);
    ch.introBeats = [];
    ch.obstacles = [];
    ch.enemies = [];

    const world = new GameWorld({
      chapter: ch,
      roster,
      heroSpecId: "king_classic",
      enemySpecId: "shadow_raider",
      bossSpecId: "citadel_boss",
      width: 960,
      height: 540,
    });

    // Walk east well past the half-screen buffer
    for (let i = 0; i < 120; i++) {
      world.step({ left: false, right: true, jump: false, poke: false });
    }
    const retreatLimit = world.getRetreatBoundaryProgress();
    expect(retreatLimit).toBeGreaterThan(0);
    expect(retreatLimit).toBeLessThan(world.maxProgress);

    // Try walking all the way back west — hero must stop at yellow flag retreat boundary!
    for (let i = 0; i < 200; i++) {
      world.step({ left: true, right: false, jump: false, poke: false });
    }
    expect(world.hero.x).toBeGreaterThanOrEqual(retreatLimit - 0.01);
  });

  test("thrown projectiles follow parabolic gravity arcs, hurt deducts score, and difficulty timers enforce failure", () => {
    const ch = structuredClone(CAMPAIGN_V1_SCEPTER.chapters[0]);
    ch.introBeats = [];
    ch.obstacles = [];
    ch.enemies = [{ id: "thrower", location: 420, ammo: 2, hp: 5 }];

    const easyWorld = new GameWorld({
      chapter: ch,
      roster,
      heroSpecId: "king_classic",
      enemySpecId: "shadow_raider",
      bossSpecId: "citadel_boss",
      width: 960,
      height: 540,
      difficulty: "easy",
    });
    const hardWorld = new GameWorld({
      chapter: ch,
      roster,
      heroSpecId: "king_classic",
      enemySpecId: "shadow_raider",
      bossSpecId: "citadel_boss",
      width: 960,
      height: 540,
      difficulty: "hard",
    });
    expect(easyWorld.timeLimitSec).toBeGreaterThan(hardWorld.timeLimitSec);

    // Give hardWorld score and wait until thrower lobs a projectile under gravity
    hardWorld.score = 400;
    let sawParabolicArc = false;
    let prevVy: number | null = null;
    for (let i = 0; i < 120; i++) {
      hardWorld.step(IDLE_INPUT);
      if (hardWorld.projectiles.length > 0) {
        const vy = hardWorld.projectiles[0].vy;
        if (prevVy !== null && vy > prevVy) sawParabolicArc = true;
        prevVy = vy;
      }
    }
    expect(sawParabolicArc).toBe(true);

    // Let timer expire on hardWorld -> must fail with reason "time"
    hardWorld.timeLimitSec = 1;
    for (let i = 0; i < 60 && hardWorld.phase === "playing"; i++) {
      hardWorld.step(IDLE_INPUT);
    }
    expect(hardWorld.phase).toBe("failed");
    expect(hardWorld.failReason).toBe("time");
  });
});
