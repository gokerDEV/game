import { describe, expect, test } from "bun:test";
import {
  ARM_FRAMES,
  HEAD_FRAMES,
  LEGS_FRAMES,
  buildPartGuideSvg,
  createBuiltinPuppets,
  createPuppetRuntime,
  detectStripFrameCount,
  resolvePuppetPose,
  validatePuppetSpec,
} from "../src";

describe("@goker/game puppet rig & validator", () => {
  const roster = createBuiltinPuppets();
  const king = roster.king_classic;

  test("resolves canonical 8-frame idle, walk, jump, poke, and mouth-flap poses", () => {
    const actor = createPuppetRuntime({
      id: "hero",
      specId: "king_classic",
      role: "hero",
      x: 200,
      y: 400,
      facing: 1,
    });

    // Idle
    const idlePose = resolvePuppetPose(actor, king);
    expect(idlePose.legsFrame).toBe(LEGS_FRAMES.idle);
    expect(idlePose.armFrame).toBe(ARM_FRAMES.idle);
    expect(idlePose.pokeActive).toBe(false);

    // Walking
    actor.activity = "walk";
    actor.walkPhase = 2.1;
    const walkPose = resolvePuppetPose(actor, king);
    expect(walkPose.legsFrame).toBe(LEGS_FRAMES.walkStart + 2);

    // Jumping
    actor.grounded = false;
    actor.activity = "jump";
    const jumpPose = resolvePuppetPose(actor, king);
    expect(jumpPose.legsFrame).toBe(LEGS_FRAMES.jump);

    // Poke active thrust window
    actor.grounded = true;
    actor.activity = "poke";
    actor.pokeDuration = 12;
    actor.pokeTicks = 6; // progress = 0.5 -> pokeExtend!
    const pokePose = resolvePuppetPose(actor, king);
    expect(pokePose.armFrame).toBe(ARM_FRAMES.pokeExtend);
    expect(pokePose.pokeActive).toBe(true);
    expect(pokePose.headFrame).toBe(HEAD_FRAMES.grin);

    // Talking mouth-flap rhythm
    actor.pokeTicks = 0;
    actor.activity = "idle";
    actor.speech = { text: "Hello realm!", remainingTicks: 10, totalTicks: 60 };
    const talkPose = resolvePuppetPose(actor, king);
    expect([HEAD_FRAMES.talkHalf, HEAD_FRAMES.talkWide]).toContain(
      talkPose.headFrame,
    );
  });

  test("1-frame head falls back cleanly with syntheticMouthOpen while talking", () => {
    const oneFrameKing = structuredClone(king);
    oneFrameKing.parts.head.frames = 1;
    const actor = createPuppetRuntime({
      id: "hero",
      specId: "king_classic",
      role: "hero",
      x: 200,
      y: 400,
      facing: 1,
    });
    actor.speech = { text: "Testing mouth!", remainingTicks: 10, totalTicks: 40 };
    const pose = resolvePuppetPose(actor, oneFrameKing);
    expect(pose.headFrame).toBe(0);
    expect(pose.syntheticMouthOpen).toBeGreaterThan(0);
  });

  test("detectStripFrameCount distinguishes 1-frame and 8-frame strips", () => {
    expect(detectStripFrameCount(80, 76, 80, 76)).toBe(1);
    expect(detectStripFrameCount(640, 76, 80, 76)).toBe(8);
    expect(detectStripFrameCount(600, 33, 75, 33)).toBe(8);
  });

  test("validatePuppetSpec accepts valid JSON & markdown-fenced AI JSON and rejects broken packs", () => {
    const fenced = "```json\n" + JSON.stringify(king) + "\n```";
    const ok = validatePuppetSpec(fenced);
    expect(ok.ok).toBe(true);
    expect(ok.value?.id).toBe("king_classic");

    const bad = validatePuppetSpec('{"id": "broken"}');
    expect(bad.ok).toBe(false);
    expect(bad.errors.length).toBeGreaterThan(0);
  });

  test("buildPartGuideSvg generates valid 8-cell alignment guide SVGs", () => {
    const svg = buildPartGuideSvg("arm");
    expect(svg).toContain("2:POKE!");
    expect(svg).toContain('width="736"');
  });
});
