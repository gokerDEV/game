/**
 * 8 Realm Poke Tools / Weapons — progressive tools wielded by realm enemies
 * and dropped upon defeat so the hero upgrades along the road to the Sacred Scepter.
 */

import { svgToDataUrl } from "../puppet/svg-builder";
import type { WeaponSpec } from "../types";

const OUTLINE = "#fff8eb";

function buildWeaponSvg(body: string, w = 68, h = 28): string {
  return svgToDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`,
  );
}

export const REALM_WEAPONS: Record<string, WeaponSpec> = {
  oak_stick: {
    id: "oak_stick",
    name: "Oak Stick",
    realmId: "skyfall-meadow",
    bonusDamage: 1,
    bonusReach: 8,
    color: "#92400e",
    accent: "#d97706",
    frameWidth: 64,
    frameHeight: 24,
    pivot: { x: 10, y: 12 },
    src: buildWeaponSvg(
      `<polygon points="4,9 56,8 60,12 56,16 4,15" fill="#92400e" stroke="${OUTLINE}" stroke-width="3" stroke-linejoin="miter"/>
       <polygon points="36,9 44,4 46,9" fill="#65a30d" stroke="${OUTLINE}" stroke-width="2"/>`,
      64,
      24,
    ),
  },
  copper_pipe: {
    id: "copper_pipe",
    name: "Copper Pipe",
    realmId: "copper-canyon",
    bonusDamage: 1,
    bonusReach: 12,
    color: "#c26d47",
    accent: "#f59e0b",
    frameWidth: 66,
    frameHeight: 24,
    pivot: { x: 10, y: 12 },
    src: buildWeaponSvg(
      `<rect x="4" y="8" width="52" height="8" fill="#c26d47" stroke="${OUTLINE}" stroke-width="3"/>
       <rect x="48" y="5" width="12" height="14" fill="#ea580c" stroke="${OUTLINE}" stroke-width="2.5"/>`,
      66,
      24,
    ),
  },
  pine_branch: {
    id: "pine_branch",
    name: "Pine Branch",
    realmId: "foggy-pinewoods",
    bonusDamage: 1,
    bonusReach: 14,
    color: "#3f6212",
    accent: "#22c55e",
    frameWidth: 66,
    frameHeight: 26,
    pivot: { x: 10, y: 13 },
    src: buildWeaponSvg(
      `<polygon points="4,11 54,9 62,13 54,17 4,16" fill="#713f12" stroke="${OUTLINE}" stroke-width="3"/>
       <polygon points="42,9 52,2 56,10" fill="#16a34a" stroke="${OUTLINE}" stroke-width="2.5"/>
       <polygon points="46,16 56,24 60,15" fill="#15803d" stroke="${OUTLINE}" stroke-width="2.5"/>`,
      66,
      26,
    ),
  },
  stone_mace: {
    id: "stone_mace",
    name: "Stone Mace",
    realmId: "amber-ruins",
    bonusDamage: 2,
    bonusReach: 12,
    color: "#78716c",
    accent: "#f59e0b",
    frameWidth: 66,
    frameHeight: 28,
    pivot: { x: 10, y: 14 },
    src: buildWeaponSvg(
      `<rect x="4" y="11" width="40" height="6" fill="#78350f" stroke="${OUTLINE}" stroke-width="3"/>
       <polygon points="40,6 54,4 62,14 54,24 40,22" fill="#78716c" stroke="${OUTLINE}" stroke-width="3"/>
       <rect x="47" y="11" width="6" height="6" fill="#f59e0b"/>`,
      66,
      28,
    ),
  },
  iron_crowbar: {
    id: "iron_crowbar",
    name: "Iron Crowbar",
    realmId: "iron-bridge",
    bonusDamage: 2,
    bonusReach: 16,
    color: "#475569",
    accent: "#38bdf8",
    frameWidth: 68,
    frameHeight: 28,
    pivot: { x: 10, y: 14 },
    src: buildWeaponSvg(
      `<polygon points="4,12 52,12 62,4 65,9 56,18 4,18" fill="#475569" stroke="${OUTLINE}" stroke-width="3" stroke-linejoin="miter"/>
       <rect x="14" y="12" width="16" height="6" fill="#dc2626"/>`,
      68,
      28,
    ),
  },
  crimson_pike: {
    id: "crimson_pike",
    name: "Crimson Pike",
    realmId: "crimson-wastes",
    bonusDamage: 2,
    bonusReach: 20,
    color: "#b91c1c",
    accent: "#fbbf24",
    frameWidth: 72,
    frameHeight: 26,
    pivot: { x: 10, y: 13 },
    src: buildWeaponSvg(
      `<rect x="4" y="10" width="46" height="6" fill="#451a1a" stroke="${OUTLINE}" stroke-width="3"/>
       <polygon points="48,5 68,13 48,21" fill="#dc2626" stroke="${OUTLINE}" stroke-width="3"/>`,
      72,
      26,
    ),
  },
  obsidian_halberd: {
    id: "obsidian_halberd",
    name: "Obsidian Halberd",
    realmId: "obsidian-gate",
    bonusDamage: 3,
    bonusReach: 20,
    color: "#312e81",
    accent: "#a78bfa",
    frameWidth: 72,
    frameHeight: 30,
    pivot: { x: 10, y: 15 },
    src: buildWeaponSvg(
      `<rect x="4" y="12" width="48" height="6" fill="#1e1b4b" stroke="${OUTLINE}" stroke-width="3"/>
       <polygon points="44,4 68,15 44,26 50,15" fill="#4f46e5" stroke="${OUTLINE}" stroke-width="3"/>`,
      72,
      30,
    ),
  },
  sacred_scepter: {
    id: "sacred_scepter",
    name: "Sacred Scepter",
    realmId: "the-citadel",
    bonusDamage: 3,
    bonusReach: 24,
    color: "#fbbf24",
    accent: "#38bdf8",
    frameWidth: 72,
    frameHeight: 28,
    pivot: { x: 10, y: 14 },
    src: buildWeaponSvg(
      `<rect x="4" y="11" width="46" height="6" fill="#fbbf24" stroke="${OUTLINE}" stroke-width="3"/>
       <polygon points="48,14 58,4 68,14 58,24" fill="#38bdf8" stroke="${OUTLINE}" stroke-width="3"/>`,
      72,
      28,
    ),
  },
};

export const REALM_WEAPON_BY_REALM: Record<string, WeaponSpec> = Object.values(
  REALM_WEAPONS,
).reduce<Record<string, WeaponSpec>>((acc, w) => {
  acc[w.realmId] = w;
  return acc;
}, {});

export function getWeaponById(id?: string): WeaponSpec | undefined {
  if (!id) return undefined;
  return REALM_WEAPONS[id];
}

export function getRealmWeapon(realmId: string): WeaponSpec {
  return REALM_WEAPON_BY_REALM[realmId] ?? REALM_WEAPONS.oak_stick;
}
