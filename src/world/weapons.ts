/**
 * 8 Realm Handle-Free Bauhaus Poke Tools + Iconic 5-Point Royal Crown SVG.
 *
 * Every weapon mounts cleanly right at the knuckles/front of the closed fist
 * (`pivot: { x: 2, y: 14 }`) with NO handle required inside the palm — matching
 * goker's exact geometric sword construction!
 */

import { stickerWrap, svgToDataUrl } from "../puppet/svg-builder";
import type { WeaponSpec } from "../types";

function buildWeaponSvg(body: string, w = 64, h = 28): string {
  return svgToDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${stickerWrap(body, "#fff8eb", 5.2, "round")}</svg>`,
  );
}

/**
 * Exact 5-point asymmetrical geometric gold Crown with crisp sticker outline matching goker's artwork.
 */
export const ROYAL_CROWN_RAW_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="76" height="44" viewBox="0 0 76 44">${stickerWrap('<polygon points="8,40 3,12 20,25 25,16 32,25 38,3 46,24 53,16 58,24 72,11 67,38" fill="#FBB040"/>', "#fff8eb", 5.0, "miter")}</svg>`;
export const ROYAL_CROWN_SVG = svgToDataUrl(ROYAL_CROWN_RAW_SVG);

export const REALM_WEAPONS: Record<string, WeaponSpec> = {
  oak_stick: {
    id: "oak_stick",
    name: "Oak Stick",
    realmId: "skyfall-meadow",
    bonusDamage: 1,
    bonusReach: 6,
    color: "#92400e",
    accent: "#65a30d",
    frameWidth: 56,
    frameHeight: 24,
    pivot: { x: 2, y: 12 },
    src: buildWeaponSvg(
      `<polygon points="2,9 50,8 54,12 50,16 2,15" fill="#92400e"/>
       <polygon points="30,8 39,2 42,8" fill="#65a30d"/>`,
      56,
      24,
    ),
  },
  copper_pipe: {
    id: "copper_pipe",
    name: "Copper Pipe",
    realmId: "copper-canyon",
    bonusDamage: 1,
    bonusReach: 10,
    color: "#c26d47",
    accent: "#ea580c",
    frameWidth: 58,
    frameHeight: 24,
    pivot: { x: 2, y: 12 },
    src: buildWeaponSvg(
      `<rect x="2" y="8" width="46" height="8" fill="#c26d47"/>
       <rect x="44" y="5" width="10" height="14" fill="#ea580c"/>`,
      58,
      24,
    ),
  },
  pine_branch: {
    id: "pine_branch",
    name: "Pine Branch",
    realmId: "foggy-pinewoods",
    bonusDamage: 1,
    bonusReach: 12,
    color: "#713f12",
    accent: "#16a34a",
    frameWidth: 60,
    frameHeight: 26,
    pivot: { x: 2, y: 13 },
    src: buildWeaponSvg(
      `<polygon points="2,10 50,9 58,13 50,17 2,16" fill="#713f12"/>
       <polygon points="36,9 46,2 50,9" fill="#16a34a"/>
       <polygon points="40,17 50,24 54,16" fill="#15803d"/>`,
      60,
      26,
    ),
  },
  stone_mace: {
    id: "stone_mace",
    name: "Stone Mace",
    realmId: "amber-ruins",
    bonusDamage: 2,
    bonusReach: 10,
    color: "#78716c",
    accent: "#f59e0b",
    frameWidth: 58,
    frameHeight: 28,
    pivot: { x: 2, y: 14 },
    src: buildWeaponSvg(
      `<rect x="2" y="11" width="32" height="6" fill="#78350f"/>
       <polygon points="32,6 47,3 56,14 47,25 32,22" fill="#78716c"/>
       <rect x="40" y="11" width="6" height="6" fill="#f59e0b"/>`,
      58,
      28,
    ),
  },
  iron_crowbar: {
    id: "iron_crowbar",
    name: "Iron Crowbar",
    realmId: "iron-bridge",
    bonusDamage: 2,
    bonusReach: 14,
    color: "#475569",
    accent: "#be1e2d",
    frameWidth: 62,
    frameHeight: 28,
    pivot: { x: 2, y: 14 },
    src: buildWeaponSvg(
      `<polygon points="2,11 46,11 56,3 60,8 50,17 2,17" fill="#475569"/>
       <rect x="8" y="11" width="14" height="6" fill="#be1e2d"/>`,
      62,
      28,
    ),
  },
  crimson_pike: {
    id: "crimson_pike",
    name: "Crimson Pike",
    realmId: "crimson-wastes",
    bonusDamage: 2,
    bonusReach: 16,
    color: "#be1e2d",
    accent: "#fbb040",
    frameWidth: 64,
    frameHeight: 26,
    pivot: { x: 2, y: 13 },
    src: buildWeaponSvg(
      `<rect x="2" y="10" width="38" height="6" fill="#451a1a"/>
       <rect x="38" y="6" width="4" height="14" fill="#fbb040"/>
       <polygon points="43,6 62,13 43,20" fill="#be1e2d"/>`,
      64,
      26,
    ),
  },
  obsidian_halberd: {
    id: "obsidian_halberd",
    name: "Obsidian Halberd",
    realmId: "obsidian-gate",
    bonusDamage: 3,
    bonusReach: 16,
    color: "#312e81",
    accent: "#a78bfa",
    frameWidth: 64,
    frameHeight: 28,
    pivot: { x: 2, y: 14 },
    src: buildWeaponSvg(
      `<rect x="2" y="11" width="38" height="6" fill="#1e1b4b"/>
       <polygon points="38,3 62,14 38,25 44,14" fill="#4f46e5"/>`,
      64,
      28,
    ),
  },
  sacred_scepter: {
    id: "sacred_scepter",
    name: "Royal Sword",
    realmId: "the-citadel",
    bonusDamage: 3,
    bonusReach: 18,
    color: "#5E7075",
    accent: "#FBB040",
    frameWidth: 62,
    frameHeight: 28,
    pivot: { x: 2, y: 14 },
    // Exact handle-free geometric Bauhaus sword from goker's king.svg!
    src: buildWeaponSvg(
      `<rect x="2" y="4" width="5" height="20" fill="#5E7075"/>
       <polygon points="9,10 51,10 60,13 9,13" fill="#5E7075"/>
       <polygon points="9,15 60,15 51,18 9,18" fill="#5E7075"/>`,
      62,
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
