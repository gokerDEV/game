/**
 * 8 Atmospheric Realms + Complete Bidirectional Campaigns:
 * - Campaign v1 ("The Stolen Sacred Scepter"): 8 Realms Left -> Right (dir: +1)
 * - Campaign v2 ("The Return Home"): 8 Realms Right -> Left (dir: -1)
 */

import type { CampaignSpec, ChapterSpec, ProjectileKind, RealmTheme } from "../types";
import { getRealmWeapon } from "./weapons";

export const REALMS: Record<string, RealmTheme> = {
  "skyfall-meadow": {
    id: "skyfall-meadow",
    name: "Skyfall Meadow",
    skyTop: "#7ed3ec",
    skyBottom: "#c5eef9",
    rayColor: "rgba(255, 255, 255, 0.24)",
    sunColor: "#e6f8fd",
    mountainFar: "#9ca3af",
    mountainNear: "#71717a",
    treeColor: "#2d7a4f",
    groundColor: "#52525b",
    groundCrackColor: "#27272a",
    accentColor: "#f59e0b",
  },
  "copper-canyon": {
    id: "copper-canyon",
    name: "Copper Canyon",
    skyTop: "#f59e6c",
    skyBottom: "#fde1c3",
    rayColor: "rgba(255, 248, 225, 0.26)",
    sunColor: "#fff4d6",
    mountainFar: "#c26d47",
    mountainNear: "#92402b",
    treeColor: "#657c3b",
    groundColor: "#78350f",
    groundCrackColor: "#451a03",
    accentColor: "#fbbf24",
  },
  "foggy-pinewoods": {
    id: "foggy-pinewoods",
    name: "Foggy Pinewoods",
    skyTop: "#94b8b0",
    skyBottom: "#d8ece6",
    rayColor: "rgba(255, 255, 255, 0.22)",
    sunColor: "#f0faf7",
    mountainFar: "#5f7d75",
    mountainNear: "#3d5a52",
    treeColor: "#14532d",
    groundColor: "#3f4e45",
    groundCrackColor: "#1e2923",
    accentColor: "#34d399",
  },
  "amber-ruins": {
    id: "amber-ruins",
    name: "Amber Ruins",
    skyTop: "#eab354",
    skyBottom: "#fef3c7",
    rayColor: "rgba(255, 251, 235, 0.28)",
    sunColor: "#fffbeb",
    mountainFar: "#b48a4e",
    mountainNear: "#856230",
    treeColor: "#7c7a38",
    groundColor: "#6b5435",
    groundCrackColor: "#3b2c19",
    accentColor: "#f97316",
  },
  "iron-bridge": {
    id: "iron-bridge",
    name: "Iron Bridge",
    skyTop: "#64748b",
    skyBottom: "#cbd5e1",
    rayColor: "rgba(241, 245, 249, 0.2)",
    sunColor: "#e2e8f0",
    mountainFar: "#475569",
    mountainNear: "#334155",
    treeColor: "#2f4f4f",
    groundColor: "#334155",
    groundCrackColor: "#0f172a",
    accentColor: "#38bdf8",
  },
  "crimson-wastes": {
    id: "crimson-wastes",
    name: "Crimson Wastes",
    skyTop: "#b94a48",
    skyBottom: "#f5b7a5",
    rayColor: "rgba(255, 235, 225, 0.22)",
    sunColor: "#ffe4d6",
    mountainFar: "#7f2d2c",
    mountainNear: "#5c1d1c",
    treeColor: "#4a2511",
    groundColor: "#451a1a",
    groundCrackColor: "#210a0a",
    accentColor: "#f43f5e",
  },
  "obsidian-gate": {
    id: "obsidian-gate",
    name: "Obsidian Gate",
    skyTop: "#312e59",
    skyBottom: "#7c6fa6",
    rayColor: "rgba(224, 215, 255, 0.18)",
    sunColor: "#ddd6fe",
    mountainFar: "#272343",
    mountainNear: "#181529",
    treeColor: "#1f2937",
    groundColor: "#27272a",
    groundCrackColor: "#09090b",
    accentColor: "#a78bfa",
  },
  "the-citadel": {
    id: "the-citadel",
    name: "The Citadel",
    skyTop: "#1f1d2e",
    skyBottom: "#6b2d3e",
    rayColor: "rgba(253, 224, 71, 0.15)",
    sunColor: "#fef08a",
    mountainFar: "#291b25",
    mountainNear: "#160e14",
    treeColor: "#27272a",
    groundColor: "#1c1917",
    groundCrackColor: "#09090b",
    accentColor: "#fbbf24",
  },
};

export const REALM_ORDER = [
  "skyfall-meadow",
  "copper-canyon",
  "foggy-pinewoods",
  "amber-ruins",
  "iron-bridge",
  "crimson-wastes",
  "obsidian-gate",
  "the-citadel",
] as const;

function buildV1Chapters(): ChapterSpec[] {
  const configs: Array<{
    realmId: string;
    title: string;
    journey: number;
    introLine: string;
    outroLine: string;
    eggs: number[];
    enemies: Array<{ loc: number; ammo: number; hp?: number; isBoss?: boolean }>;
  }> = [
    {
      realmId: "skyfall-meadow",
      title: "Realm I: Skyfall Meadow",
      journey: 2200,
      introLine: "Wait... my Royal Crown is gone! Eight realms east it is.",
      outroLine: "One realm poked. Seven to go.",
      eggs: [380, 760, 1280, 1620],
      enemies: [
        { loc: 980, ammo: 1, hp: 3 },
        { loc: 1820, ammo: 2, hp: 3 },
      ],
    },
    {
      realmId: "copper-canyon",
      title: "Realm II: Copper Canyon",
      journey: 2400,
      introLine: "Hot dust and fresh footprints. Keep marching east!",
      outroLine: "Canyon cleared. I can almost see that golden crown.",
      eggs: [360, 820, 1180, 1680, 1940],
      enemies: [
        { loc: 960, ammo: 2, hp: 3 },
        { loc: 1480, ammo: 2, hp: 4 },
        { loc: 2050, ammo: 2, hp: 4 },
      ],
    },
    {
      realmId: "foggy-pinewoods",
      title: "Realm III: Foggy Pinewoods",
      journey: 2500,
      introLine: "Who leaves blue eggs in a pine forest?",
      outroLine: "Out of the mist. Onward!",
      eggs: [420, 860, 1140, 1520, 1880],
      enemies: [
        { loc: 980, ammo: 2, hp: 4 },
        { loc: 1680, ammo: 3, hp: 4 },
        { loc: 2150, ammo: 2, hp: 4 },
      ],
    },
    {
      realmId: "amber-ruins",
      title: "Realm IV: Amber Ruins",
      journey: 2600,
      introLine: "Ancient stones, brand-new troublemakers.",
      outroLine: "Halfway across the eight realms!",
      eggs: [350, 720, 1120, 1460, 1960, 2120],
      enemies: [
        { loc: 920, ammo: 2, hp: 4 },
        { loc: 1640, ammo: 3, hp: 4 },
        { loc: 2260, ammo: 3, hp: 5 },
      ],
    },
    {
      realmId: "iron-bridge",
      title: "Realm V: Iron Bridge",
      journey: 2600,
      introLine: "No turning back across the Iron Bridge.",
      outroLine: "Bridge crossed. My poking finger is warmed up.",
      eggs: [440, 880, 1280, 1740, 2060],
      enemies: [
        { loc: 1020, ammo: 3, hp: 4 },
        { loc: 1560, ammo: 3, hp: 5 },
        { loc: 2240, ammo: 3, hp: 5 },
      ],
    },
    {
      realmId: "crimson-wastes",
      title: "Realm VI: Crimson Wastes",
      journey: 2700,
      introLine: "Red sky ahead. We are getting close.",
      outroLine: "Two realms left!",
      eggs: [380, 780, 1180, 1580, 1960, 2240],
      enemies: [
        { loc: 960, ammo: 3, hp: 5 },
        { loc: 1720, ammo: 3, hp: 5 },
        { loc: 2350, ammo: 4, hp: 5 },
      ],
    },
    {
      realmId: "obsidian-gate",
      title: "Realm VII: Obsidian Gate",
      journey: 2800,
      introLine: "The Citadel gates. Let us knock politely.",
      outroLine: "Gate open. Time for the Warden.",
      eggs: [400, 820, 1220, 1640, 2020, 2320],
      enemies: [
        { loc: 980, ammo: 3, hp: 5 },
        { loc: 1480, ammo: 3, hp: 5 },
        { loc: 2140, ammo: 4, hp: 5 },
        { loc: 2480, ammo: 4, hp: 5 },
      ],
    },
    {
      realmId: "the-citadel",
      title: "Realm VIII: The Citadel",
      journey: 2400,
      introLine: "Hand over my Royal Crown, Warden!",
      outroLine: "The Crown is back on my head! Now... back home.",
      eggs: [520, 1080, 1540],
      enemies: [
        { loc: 1280, ammo: 3, hp: 5 },
        { loc: 2040, ammo: 6, hp: 10, isBoss: true },
      ],
    },
  ];

  const projTypes: ProjectileKind[] = ["stone", "egg", "arrow"];

  return configs.map((c, idx) => {
    const realmWeapon = getRealmWeapon(c.realmId);
    const bonusEggIdx = Math.min(c.eggs.length - 1, Math.max(0, (idx + 1) % c.eggs.length));
    return {
      id: `v1-ch-${idx + 1}`,
      index: idx,
      title: c.title,
      realmId: c.realmId,
      direction: 1,
      journey: c.journey,
      timeLimitSec: 90,
      heroPropVisible: false,
      obstacles: c.eggs.map((loc, i) => ({
        id: `v1-${idx}-egg-${i}`,
        location: loc,
        kind: "egg",
        hiddenBonus: i === bonusEggIdx ? "attempt" : undefined,
      })),
      enemies: c.enemies.map((e, i) => ({
        id: `v1-${idx}-enemy-${i}`,
        location: e.loc,
        ammo: e.ammo,
        hp: e.hp,
        isBoss: e.isBoss,
        projectileKind: projTypes[(idx + i) % projTypes.length],
        // First enemy (or boss in final realm) carries the realm's poke tool and drops it!
        weaponId:
          (idx === 7 && e.isBoss) || (idx < 7 && i === 0)
            ? realmWeapon.id
            : undefined,
      })),
      introBeats:
        idx === 0
          ? [
              { atSec: 0, actor: "hero", action: "enter", entryMode: "sky" },
              {
                atSec: 0.9,
                actor: "hero",
                action: "say",
                text: c.introLine,
                durationSec: 2.3,
              },
              {
                atSec: 3.3,
                actor: "hero",
                action: "emote",
                emote: "point",
                durationSec: 0.7,
              },
            ]
          : [
              {
                atSec: 0.1,
                actor: "hero",
                action: "say",
                text: c.introLine,
                durationSec: 1.8,
              },
            ],
      outroBeats: [
        ...(idx === 7
          ? [
              {
                atSec: 0.1,
                actor: "hero",
                action: "equip" as const,
                visible: true,
              },
            ]
          : []),
        {
          atSec: 0.2,
          actor: "hero",
          action: "emote",
          emote: "cheer",
          durationSec: 1.6,
        },
        {
          atSec: 0.3,
          actor: "hero",
          action: "say",
          text: c.outroLine,
          durationSec: 2.0,
        },
      ],
    };
  });
}

function buildV2Chapters(): ChapterSpec[] {
  const reversed = [...REALM_ORDER].reverse();
  const names: Record<string, string> = {
    "the-citadel": "Return I: Citadel Exit",
    "obsidian-gate": "Return II: Broken Gate",
    "crimson-wastes": "Return III: Ash Wastes",
    "iron-bridge": "Return IV: Ambush Bridge",
    "amber-ruins": "Return V: Sunset Ruins",
    "foggy-pinewoods": "Return VI: Dark Pinewoods",
    "copper-canyon": "Return VII: Canyon Rush",
    "skyfall-meadow": "Return VIII: Homeland Rescue",
  };

  const projTypes: ProjectileKind[] = ["arrow", "stone", "egg"];

  return reversed.map((realmId, idx) => {
    const isFirst = idx === 0;
    const isLast = idx === 7;
    const journey = isLast ? 2400 : 2300 + idx * 50;
    const realmWeapon = getRealmWeapon(realmId);
    return {
      id: `v2-ch-${idx + 1}`,
      index: idx,
      title: names[realmId] ?? `Return ${idx + 1}`,
      realmId,
      direction: -1, // MARCH RIGHT -> LEFT!
      journey,
      timeLimitSec: 90,
      heroPropVisible: false,
      heroCrownVisible: true, // Hero wears the reclaimed Royal Crown on their head!
      goalNpc: isLast
        ? {
            alias: "princess",
            specId: "princess_nova",
            facing: 1,
          }
        : undefined,
      obstacles: [420, 920, 1420, 1860].map((loc, i) => ({
        id: `v2-${idx}-egg-${i}`,
        location: loc,
        kind: "egg",
        hiddenBonus: i === 2 ? "attempt" : undefined,
      })),
      enemies: isLast
        ? [
            {
              id: `v2-${idx}-e0`,
              location: 1120,
              ammo: 3,
              hp: 5,
              projectileKind: "stone",
              weaponId: realmWeapon.id,
            },
            {
              id: `v2-${idx}-boss`,
              location: 1960,
              ammo: 6,
              hp: 10,
              isBoss: true,
              projectileKind: "egg",
              weaponId: "sacred_scepter",
            },
          ]
        : [
            {
              id: `v2-${idx}-e0`,
              location: 860,
              ammo: 2,
              hp: 4,
              projectileKind: projTypes[idx % projTypes.length],
              weaponId: realmWeapon.id,
            },
            {
              id: `v2-${idx}-e1`,
              location: 1620,
              ammo: 3,
              hp: 4,
              projectileKind: projTypes[(idx + 1) % projTypes.length],
            },
            {
              id: `v2-${idx}-e2`,
              location: 2040,
              ammo: 3,
              hp: 5,
              projectileKind: projTypes[(idx + 2) % projTypes.length],
            },
          ],
      introBeats: [
        {
          atSec: 0.1,
          actor: "hero",
          action: "say",
          text: isFirst
            ? "My homeland was raided and the Princess is gone! Eight realms west, now!"
            : isLast
              ? "Home at last! Hold on, Princess!"
              : "No stopping. Westward!",
          durationSec: isFirst ? 2.4 : 1.7,
        },
      ],
      outroBeats: isLast
        ? [
            {
              atSec: 0.2,
              actor: "princess",
              action: "say",
              text: "You actually poked your way across sixteen realms!",
              durationSec: 2.2,
            },
            {
              atSec: 2.4,
              actor: "hero",
              action: "emote",
              emote: "cheer",
              durationSec: 1.8,
            },
            {
              atSec: 2.5,
              actor: "hero",
              action: "say",
              text: "All in a day's work.",
              durationSec: 1.8,
            },
          ]
        : [
            {
              atSec: 0.2,
              actor: "hero",
              action: "emote",
              emote: "cheer",
              durationSec: 1.3,
            },
            {
              atSec: 0.3,
              actor: "hero",
              action: "say",
              text: `${7 - idx} realms left to home.`,
              durationSec: 1.5,
            },
          ],
    };
  });
}

export const CAMPAIGN_V1_SCEPTER: CampaignSpec = {
  id: "v1-stolen-crown",
  title: "v1: The Stolen Crown",
  subtitle: "8 Realms East | Drop from the sky, poke across 8 realms, reclaim the Royal Crown.",
  direction: 1,
  defaultHeroId: "king_classic",
  defaultEnemyId: "shadow_raider",
  defaultBossId: "citadel_boss",
  chapters: buildV1Chapters(),
};

export const CAMPAIGN_V2_RETURN: CampaignSpec = {
  id: "v2-return-home",
  title: "v2: The Return Home",
  subtitle: "8 Realms West | Wear the Royal Crown back in reverse to rescue Princess Nova.",
  direction: -1,
  defaultHeroId: "king_classic",
  defaultEnemyId: "shadow_raider",
  defaultBossId: "citadel_boss",
  chapters: buildV2Chapters(),
};

export const BUILTIN_CAMPAIGNS: CampaignSpec[] = [
  CAMPAIGN_V1_SCEPTER,
  CAMPAIGN_V2_RETURN,
];
