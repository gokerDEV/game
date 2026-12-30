/**
 * Geometric Paper-Cutout 8-Frame SVG Strip Builder & Built-in Presets.
 *
 * Matches Pokking's signature Bauhaus geometric polygon aesthetic with cream
 * sticker outlines. Produces crisp, zero-external-dependency data URI strips
 * and provides ready-to-copy AI prompts so anyone can generate a playable
 * character from ChatGPT, Gemini, or Claude in seconds.
 */

import type { PartSlot, PuppetSpec } from "../types";

export function svgToDataUrl(svg: string): string {
  const compact = svg.replace(/\s+/g, " ").trim();
  return `data:image/svg+xml;utf8,${encodeURIComponent(compact)}`;
}

interface CutoutPalette {
  skin: string;
  hair: string;
  hairAccent?: string;
  jacket: string;
  jacketShadow: string;
  pants: string;
  boot: string;
  glove: string;
  propMain: string;
  propAccent: string;
  outline: string;
  eye: string;
  style?: "king" | "raider" | "boss" | "princess" | "pigeon";
}

/**
 * Generates an 8-frame horizontal head strip (8 x 80x76 = 640x76):
 * 0: neutral, 1: blink, 2: talkHalf, 3: talkWide, 4: grin, 5: surprised, 6: angry, 7: dizzy
 */
function buildHeadStrip(p: CutoutPalette): string {
  const fw = 80;
  const fh = 76;
  const frames: string[] = [];

  for (let i = 0; i < 8; i++) {
    const x0 = i * fw;
    let faceFeatures = "";

    // Eye & brow per frame
    if (i === 1) {
      // Blink
      faceFeatures += `<line x1="48" y1="33" x2="62" y2="33" stroke="${p.eye}" stroke-width="3" stroke-linecap="round"/>`;
    } else if (i === 5) {
      // Surprised
      faceFeatures += `<circle cx="55" cy="31" r="5" fill="#fff" stroke="${p.eye}" stroke-width="2.5"/><circle cx="56" cy="31" r="2" fill="${p.eye}"/>`;
      faceFeatures += `<line x1="47" y1="22" x2="61" y2="20" stroke="${p.eye}" stroke-width="2.5"/>`;
    } else if (i === 6) {
      // Angry
      faceFeatures += `<polygon points="48,26 64,31 48,33" fill="${p.eye}"/>`;
    } else if (i === 7) {
      // Dizzy X eye
      faceFeatures += `<path d="M49 27 L60 36 M60 27 L49 36" stroke="${p.eye}" stroke-width="2.8" stroke-linecap="round"/>`;
    } else {
      // Neutral / talk / grin (iconic angular Pokking brow!)
      faceFeatures += `<line x1="47" y1="32" x2="62" y2="29" stroke="${p.eye}" stroke-width="3.2" stroke-linecap="square"/>`;
      faceFeatures += `<circle cx="56" cy="35" r="2.2" fill="${p.eye}"/>`;
    }

    // Mouth per frame
    if (i === 2) {
      faceFeatures += `<polygon points="50,49 66,48 64,55 52,55" fill="${p.eye}"/>`;
    } else if (i === 3) {
      faceFeatures += `<polygon points="49,47 67,46 65,59 51,58" fill="${p.eye}"/><polygon points="53,54 62,54 61,58 54,58" fill="#ef4444"/>`;
    } else if (i === 4) {
      faceFeatures += `<polygon points="49,48 67,45 64,53 51,52" fill="#fff" stroke="${p.eye}" stroke-width="2"/>`;
    } else if (i === 5) {
      faceFeatures += `<ellipse cx="58" cy="53" rx="4.5" ry="6" fill="${p.eye}"/>`;
    } else if (i === 6) {
      faceFeatures += `<polyline points="48,54 55,49 62,53 67,50" fill="none" stroke="${p.eye}" stroke-width="2.8"/>`;
    } else if (i === 7) {
      faceFeatures += `<path d="M49 53 Q54 48 58 53 T66 52" fill="none" stroke="${p.eye}" stroke-width="2.6"/>`;
    }

    let headShape = "";
    if (p.style === "pigeon") {
      headShape = `
        <polygon points="18,52 24,20 56,16 68,36 62,64 26,64" fill="${p.skin}" stroke="${p.outline}" stroke-width="4" stroke-linejoin="miter"/>
        <polygon points="24,20 54,14 62,24 22,28" fill="${p.hair}" stroke="${p.outline}" stroke-width="3"/>
        <polygon points="62,34 78,40 62,47" fill="${p.hairAccent ?? "#f59e0b"}" stroke="${p.outline}" stroke-width="3"/>
        <rect x="44" y="25" width="22" height="9" fill="#06b6d4" stroke="${p.eye}" stroke-width="2"/>
      `;
    } else if (p.style === "raider") {
      headShape = `
        <polygon points="14,50 24,14 64,14 70,38 64,66 26,64" fill="${p.skin}" stroke="${p.outline}" stroke-width="4"/>
        <polygon points="10,48 22,8 68,12 60,28 32,28 24,52" fill="${p.hair}" stroke="${p.outline}" stroke-width="4"/>
        <polygon points="44,26 69,28 67,38 44,36" fill="${p.hairAccent ?? "#ef4444"}"/>
      `;
    } else if (p.style === "boss") {
      headShape = `
        <polygon points="14,54 22,22 66,22 72,44 64,68 24,68" fill="${p.skin}" stroke="${p.outline}" stroke-width="4"/>
        <polygon points="12,30 18,4 32,18 46,2 58,18 70,6 68,30" fill="${p.hair}" stroke="${p.outline}" stroke-width="4"/>
      `;
    } else if (p.style === "princess") {
      headShape = `
        <polygon points="10,64 18,16 58,14 68,34 62,64 26,64" fill="${p.hair}" stroke="${p.outline}" stroke-width="4"/>
        <polygon points="28,24 64,24 68,46 60,64 30,62" fill="${p.skin}" stroke="${p.outline}" stroke-width="3.5"/>
        <polygon points="24,20 34,6 44,16 54,6 62,20" fill="${p.hairAccent ?? "#fbbf24"}" stroke="${p.outline}" stroke-width="3"/>
      `;
    } else {
      // Classic Pokking geometric gold pompadour + angular jaw
      headShape = `
        <polygon points="26,24 66,24 70,42 66,46 66,68 20,52" fill="${p.skin}" stroke="${p.outline}" stroke-width="4" stroke-linejoin="miter"/>
        <polygon points="6,10 34,10 26,34 14,52 6,42" fill="${p.hair}" stroke="${p.outline}" stroke-width="4"/>
        <polygon points="36,10 74,8 66,24 28,24" fill="${p.hair}" stroke="${p.outline}" stroke-width="4"/>
      `;
    }

    const tilt = i === 7 ? ` transform="rotate(-10 40 40)"` : "";
    frames.push(
      `<g transform="translate(${x0},0)"><g${tilt}>${headShape}${faceFeatures}</g></g>`,
    );
  }

  return svgToDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${fw * 8}" height="${fh}" viewBox="0 0 ${fw * 8} ${fh}">${frames.join("")}</svg>`,
  );
}

/**
 * Generates an 8-frame horizontal torso strip (8 x 78x56 = 624x56):
 * 0: idle, 1-6: walk sway, 7: hurt lean
 */
function buildTorsoStrip(p: CutoutPalette): string {
  const fw = 78;
  const fh = 56;
  const frames: string[] = [];
  const sways = [0, -1.5, -2.5, -1, 1.5, 2.5, 1, -6];

  for (let i = 0; i < 8; i++) {
    const x0 = i * fw;
    const s = sways[i];
    frames.push(`
      <g transform="translate(${x0},0)">
        <g transform="translate(${s},0)">
          <polygon points="10,28 22,6 32,12 22,30 28,44 16,48" fill="${p.jacketShadow}" stroke="${p.outline}" stroke-width="4"/>
          <polygon points="24,10 66,22 66,50 26,50 20,30" fill="${p.jacket}" stroke="${p.outline}" stroke-width="4"/>
          <polygon points="68,18 76,12 76,50 68,50" fill="${p.jacket}" stroke="${p.outline}" stroke-width="3"/>
          <circle cx="57" cy="30" r="2.3" fill="${p.outline}"/>
          <circle cx="57" cy="37" r="2.3" fill="${p.outline}"/>
          <circle cx="57" cy="44" r="2.3" fill="${p.outline}"/>
        </g>
      </g>
    `);
  }
  return svgToDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${fw * 8}" height="${fh}" viewBox="0 0 ${fw * 8} ${fh}">${frames.join("")}</svg>`,
  );
}

/**
 * Generates an 8-frame horizontal legs strip (8 x 76x36 = 608x36):
 * 0: idle, 1-6: 6-frame geometric stride cycle, 7: jump tuck
 */
function buildLegsStrip(p: CutoutPalette): string {
  const fw = 76;
  const fh = 36;
  // [leftFootX, leftFootY, rightFootX, rightFootY]
  const poses: Array<[number, number, number, number]> = [
    [12, 30, 56, 30], // 0 idle
    [6, 30, 62, 27], // 1 walk
    [16, 26, 52, 30], // 2 walk
    [28, 30, 42, 25], // 3 walk
    [54, 30, 12, 27], // 4 walk
    [62, 28, 8, 30], // 5 walk
    [40, 26, 24, 30], // 6 walk
    [14, 21, 58, 19], // 7 jump tuck
  ];

  const frames = poses.map(([lx, ly, rx, ry], i) => {
    const x0 = i * fw;
    return `
      <g transform="translate(${x0},0)">
        <polygon points="18,4 58,4 54,18 ${rx},${ry - 4} ${rx - 10},${ry - 4} 38,16 ${lx + 10},${ly - 4} ${lx},${ly - 4}" fill="${p.pants}" stroke="${p.outline}" stroke-width="4" stroke-linejoin="miter"/>
        <polygon points="${lx - 4},${ly - 5} ${lx + 14},${ly - 5} ${lx + 16},${ly + 2} ${lx - 4},${ly + 2}" fill="${p.boot}" stroke="${p.outline}" stroke-width="3"/>
        <polygon points="${rx - 6},${ry - 5} ${rx + 12},${ry - 5} ${rx + 14},${ry + 2} ${rx - 6},${ry + 2}" fill="${p.boot}" stroke="${p.outline}" stroke-width="3"/>
      </g>
    `;
  });

  return svgToDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${fw * 8}" height="${fh}" viewBox="0 0 ${fw * 8} ${fh}">${frames.join("")}</svg>`,
  );
}

/**
 * Generates an 8-frame horizontal POKE arm strip (8 x 92x52 = 736x52):
 * 0: idle, 1: poke windup, 2: POKE FULL EXTEND (pointing finger!),
 * 3: poke recoil, 4: point, 5: wave, 6: hurt, 7: cheer
 */
function buildPokeArmStrip(p: CutoutPalette): string {
  const fw = 92;
  const fh = 52;
  // [elbowX, elbowY, handX, handY, fingerExt, angleDeg]
  const poses: Array<[number, number, number, number, number, number]> = [
    [22, 32, 46, 30, 8, 8], // 0 idle
    [14, 30, 32, 26, 10, -8], // 1 windup
    [40, 26, 66, 24, 22, 0], // 2 POKE FULL EXTEND!
    [28, 28, 52, 28, 12, 4], // 3 recoil
    [34, 24, 62, 20, 18, -6], // 4 point
    [28, 18, 50, 10, 12, -32], // 5 wave
    [16, 22, 34, 16, 8, -22], // 6 hurt
    [26, 14, 48, 8, 14, -40], // 7 cheer
  ];

  const frames = poses.map(([ex, ey, hx, hy, finger, _deg], i) => {
    const x0 = i * fw;
    const pokeSpark =
      i === 2
        ? `<path d="M${hx + finger + 3} ${hy - 7} L${hx + finger + 8} ${hy - 12} M${hx + finger + 4} ${hy} L${hx + finger + 10} ${hy} M${hx + finger + 3} ${hy + 7} L${hx + finger + 8} ${hy + 12}" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round"/>`
        : "";
    return `
      <g transform="translate(${x0},0)">
        <polygon points="8,24 ${ex},${ey - 6} ${hx},${hy - 6} ${hx},${hy + 6} ${ex},${ey + 7} 8,34" fill="${p.jacketShadow}" stroke="${p.outline}" stroke-width="4" stroke-linejoin="miter"/>
        <polygon points="${hx - 2},${hy - 8} ${hx + 11},${hy - 8} ${hx + 11},${hy + 8} ${hx - 2},${hy + 8}" fill="${p.glove}" stroke="${p.outline}" stroke-width="3.5"/>
        <polygon points="${hx + 7},${hy - 6} ${hx + finger},${hy - 4} ${hx + finger},${hy + 2} ${hx + 7},${hy + 2}" fill="${p.glove}" stroke="${p.outline}" stroke-width="3"/>
        ${pokeSpark}
      </g>
    `;
  });

  return svgToDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${fw * 8}" height="${fh}" viewBox="0 0 ${fw * 8} ${fh}">${frames.join("")}</svg>`,
  );
}

/**
 * Generates a 1-frame Sacred Scepter / Prop SVG (64x24).
 */
function buildScepterProp(p: CutoutPalette): string {
  return svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" width="64" height="28" viewBox="0 0 64 28">
      <rect x="4" y="11" width="42" height="6" fill="${p.propMain}" stroke="${p.outline}" stroke-width="3"/>
      <polygon points="44,14 54,4 62,14 54,24" fill="${p.propAccent}" stroke="${p.outline}" stroke-width="3"/>
    </svg>
  `);
}

export function createGeometricPuppetSpec(
  id: string,
  name: string,
  description: string,
  palette: CutoutPalette,
  options?: {
    scale?: number;
    useClassicImages?: { head?: string; torso?: string; legs?: string };
  },
): PuppetSpec {
  const classic = options?.useClassicImages;
  return {
    schemaVersion: 1,
    id,
    name,
    author: "goker",
    description,
    scale: options?.scale ?? 1,
    collider: { width: 72, height: 122 },
    pokeReach: 56,
    sockets: {
      neck: { x: 40, y: 8 },
      shoulder: { x: 52, y: 20 },
      hip: { x: 38, y: 46 },
      hand: { x: 64, y: 24 },
    },
    parts: {
      head: classic?.head
        ? {
            src: classic.head,
            frames: 1,
            frameWidth: 76,
            frameHeight: 67,
            pivot: { x: 36, y: 58 },
          }
        : {
            src: buildHeadStrip(palette),
            frames: 8,
            frameWidth: 80,
            frameHeight: 76,
            pivot: { x: 40, y: 66 },
          },
      torso: classic?.torso
        ? {
            src: classic.torso,
            frames: 1,
            frameWidth: 76,
            frameHeight: 52,
            pivot: { x: 38, y: 26 },
          }
        : {
            src: buildTorsoStrip(palette),
            frames: 8,
            frameWidth: 78,
            frameHeight: 56,
            pivot: { x: 39, y: 28 },
          },
      legs: classic?.legs
        ? {
            src: classic.legs,
            frames: 8,
            frameWidth: 75,
            frameHeight: 33,
            pivot: { x: 37, y: 6 },
          }
        : {
            src: buildLegsStrip(palette),
            frames: 8,
            frameWidth: 76,
            frameHeight: 36,
            pivot: { x: 38, y: 6 },
          },
      arm: {
        src: buildPokeArmStrip(palette),
        frames: 8,
        frameWidth: 92,
        frameHeight: 52,
        pivot: { x: 14, y: 28 },
      },
      prop: {
        src: buildScepterProp(palette),
        frames: 1,
        frameWidth: 64,
        frameHeight: 28,
        pivot: { x: 10, y: 14 },
      },
    },
  };
}

/**
 * Built-in ready-to-play & mix-and-match character roster.
 */
export function createBuiltinPuppets(options?: {
  classicImageBase?: string;
}): Record<string, PuppetSpec> {
  const base = options?.classicImageBase;

  const kingClassic = createGeometricPuppetSpec(
    "king_classic",
    "Classic Pokking",
    "The original geometric cutout King with an 8-frame expressive head and signature Poke arm.",
    {
      skin: "#f6c6a5",
      hair: "#f2a73b",
      jacket: "#0b6ea8",
      jacketShadow: "#00a2e8",
      pants: "#a91d22",
      boot: "#18181b",
      glove: "#f28c38",
      propMain: "#fbbf24",
      propAccent: "#38bdf8",
      outline: "#fff8eb",
      eye: "#27272a",
      style: "king",
    },
    base
      ? {
          useClassicImages: {
            torso: `${base}/torso.png`,
            legs: `${base}/legs.png`,
          },
        }
      : undefined,
  );

  const shadowRaider = createGeometricPuppetSpec(
    "shadow_raider",
    "Shadow Raider",
    "Rival realm patrol puppet built on the exact same 4-part modular rig.",
    {
      skin: "#cbd5e1",
      hair: "#1e1b4b",
      hairAccent: "#ef4444",
      jacket: "#312e81",
      jacketShadow: "#4338ca",
      pants: "#18181b",
      boot: "#dc2626",
      glove: "#ef4444",
      propMain: "#64748b",
      propAccent: "#ef4444",
      outline: "#fff8eb",
      eye: "#0f172a",
      style: "raider",
    },
  );

  const citadelBoss = createGeometricPuppetSpec(
    "citadel_boss",
    "Citadel Warden",
    "Heavy crowned realm boss (1.35x scale) guarding the stolen Sacred Scepter.",
    {
      skin: "#d6d3d1",
      hair: "#f59e0b",
      jacket: "#7f1d1d",
      jacketShadow: "#b91c1c",
      pants: "#292524",
      boot: "#0c0a09",
      glove: "#f59e0b",
      propMain: "#f59e0b",
      propAccent: "#ef4444",
      outline: "#fff8eb",
      eye: "#1c1917",
      style: "boss",
    },
    { scale: 1.32 },
  );

  const princessNova = createGeometricPuppetSpec(
    "princess_nova",
    "Princess Nova",
    "Playable heroine and Campaign v2 rescue target.",
    {
      skin: "#fbd3b6",
      hair: "#7c2d12",
      hairAccent: "#fbbf24",
      jacket: "#047857",
      jacketShadow: "#10b981",
      pants: "#065f46",
      boot: "#1c1917",
      glove: "#fbbf24",
      propMain: "#fbbf24",
      propAccent: "#34d399",
      outline: "#fff8eb",
      eye: "#18181b",
      style: "princess",
    },
  );

  const cyberPigeon = createGeometricPuppetSpec(
    "cyber_pigeon",
    "Cyber Pigeon",
    "Proof that any wild AI-generated character slots right into Pokking in seconds.",
    {
      skin: "#94a3b8",
      hair: "#334155",
      hairAccent: "#f59e0b",
      jacket: "#0f766e",
      jacketShadow: "#14b8a6",
      pants: "#f59e0b",
      boot: "#ea580c",
      glove: "#06b6d4",
      propMain: "#22d3ee",
      propAccent: "#f43f5e",
      outline: "#fff8eb",
      eye: "#0f172a",
      style: "pigeon",
    },
  );

  return {
    king_classic: kingClassic,
    shadow_raider: shadowRaider,
    citadel_boss: citadelBoss,
    princess_nova: princessNova,
    cyber_pigeon: cyberPigeon,
  };
}

/**
 * Canonical frame labels for every anatomical part module.
 */
export const PART_FRAME_LABELS: Record<PartSlot, string[]> = {
  head: [
    "0:idle",
    "1:blink",
    "2:talk1",
    "3:talk2",
    "4:grin",
    "5:shock",
    "6:angry",
    "7:dizzy",
  ],
  torso: [
    "0:idle",
    "1:walk1",
    "2:walk2",
    "3:walk3",
    "4:walk4",
    "5:walk5",
    "6:walk6",
    "7:hurt",
  ],
  legs: [
    "0:idle",
    "1:walk1",
    "2:walk2",
    "3:walk3",
    "4:walk4",
    "5:walk5",
    "6:walk6",
    "7:jump",
  ],
  arm: [
    "0:idle",
    "1:windup",
    "2:POKE!",
    "3:recoil",
    "4:point",
    "5:wave",
    "6:hurt",
    "7:cheer",
  ],
  prop: ["0:prop"],
};

/**
 * Downloadable 8-cell guide SVG for artists & AI image generators.
 */
export function buildPartGuideSvg(slot: PartSlot): string {
  const dims: Record<PartSlot, { w: number; h: number }> = {
    head: { w: 80, h: 76 },
    torso: { w: 78, h: 56 },
    legs: { w: 76, h: 36 },
    arm: { w: 92, h: 52 },
    prop: { w: 64, h: 28 },
  };

  const info = dims[slot];
  const labels = PART_FRAME_LABELS[slot];
  const count = labels.length;
  const cells = labels
    .map((label, idx) => {
      const x = idx * info.w;
      return `
        <rect x="${x + 1}" y="1" width="${info.w - 2}" height="${info.h - 2}" fill="${idx % 2 === 0 ? "#fafafa" : "#f4f4f5"}" stroke="#a1a1aa" stroke-dasharray="3 3"/>
        <text x="${x + info.w / 2}" y="${info.h - 6}" text-anchor="middle" font-family="monospace" font-size="9" fill="#52525b">${label}</text>
      `;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${info.w * count}" height="${info.h}" viewBox="0 0 ${info.w * count} ${info.h}">${cells}</svg>`;
}

/**
 * Copy-paste prompt for ANY text AI chat (ChatGPT / Gemini / Claude)
 * to output an instant playable .pok.json character pack.
 */
export const AI_CHARACTER_PROMPT_JSON = `Create a playable Pokking character as a single valid JSON object (schemaVersion: 1).
Art style: bold flat-shaded Bauhaus geometric paper-cutout polygons with thick #fff8eb cream sticker outlines, facing RIGHT.
Return ONLY valid JSON (no markdown commentary outside the JSON block).

Schema:
{
  "schemaVersion": 1,
  "id": "my_character",
  "name": "My Character Name",
  "description": "One-line character pitch",
  "scale": 1,
  "collider": { "width": 72, "height": 122 },
  "pokeReach": 56,
  "sockets": {
    "neck": { "x": 40, "y": 8 },
    "shoulder": { "x": 52, "y": 20 },
    "hip": { "x": 38, "y": 46 },
    "hand": { "x": 64, "y": 24 }
  },
  "parts": {
    "head":  { "src": "data:image/svg+xml;utf8,...", "frames": 1, "frameWidth": 80, "frameHeight": 76, "pivot": { "x": 40, "y": 66 } },
    "torso": { "src": "data:image/svg+xml;utf8,...", "frames": 1, "frameWidth": 78, "frameHeight": 56, "pivot": { "x": 39, "y": 28 } },
    "legs":  { "src": "data:image/svg+xml;utf8,...", "frames": 8, "frameWidth": 76, "frameHeight": 36, "pivot": { "x": 38, "y": 6 } },
    "arm":   { "src": "data:image/svg+xml;utf8,...", "frames": 8, "frameWidth": 92, "frameHeight": 52, "pivot": { "x": 14, "y": 28 } }
  }
}

Frame rules:
- Use frames: 1 (single frame) OR frames: 8 (horizontal strip width = frameWidth * 8).
- legs (8 frames): 0=idle, 1..6=walk cycle, 7=jump.
- arm (8 frames): 0=idle, 1=poke windup, 2=poke extend (pointing finger right!), 3=recoil, 4=point, 5=wave, 6=hurt, 7=cheer.
- head (1 or 8 frames): 0=idle, 1=blink, 2=mouth half-open, 3=mouth wide, 4=grin, 5=surprised, 6=angry, 7=dizzy.
- URL-encode # as %23 inside data:image/svg+xml;utf8,... strings.

Character concept I want you to design: [DESCRIBE YOUR CHARACTER HERE]`;

/**
 * Copy-paste prompt for Image AI generators (Nano Banana / Midjourney / DALL-E)
 * to generate a clean 8-frame horizontal PNG strip for one part.
 */
export const AI_CHARACTER_PROMPT_IMAGE = `Use the attached Pokking Reference Sheet + Guide image as your exact spatial template.
Redraw the sprite strip in flat-shaded Bauhaus geometric paper-cutout style with crisp cream (#FFF8EB) sticker outlines, facing RIGHT, on a PURE SOLID #FFFFFF WHITE background.
Keep EVERY frame centered in its exact same horizontal slot (equal spacing left to right, NO drop shadows, NO grid lines, NO text labels in the final output image):
- HEAD (8 frames): 0:idle, 1:blink, 2:talk half-open mouth, 3:talk wide mouth, 4:mischievous poke grin, 5:surprised, 6:angry, 7:dizzy.
- LEGS (8 frames): 0:idle, 1..6:walking stride cycle, 7:jump tuck.
- ARM (8 frames): 0:idle, 1:poke windup, 2:pointing finger poking straight right, 3:recoil, 4:pointing, 5:waving, 6:hurt, 7:cheering.
- TORSO (8 frames): 0:idle, 1..6:walk sway, 7:hurt recoil.

Character concept to draw: [DESCRIBE YOUR CHARACTER HERE]`;

/**
 * Copy-paste prompt for ANY AI chat to write a playable/recordable POKSCRIPT cartoon.
 */
export const AI_STORY_SCRIPT_PROMPT = `Write a short 10-to-20 second Pokking 2D cartoon skit using POKSCRIPT v1.
Output ONLY the plain POKSCRIPT text block.

Syntax:
title: Scene Title
aspect: 9:16   (or 16:9)
realm: skyfall-meadow   (options: skyfall-meadow, copper-canyon, foggy-pinewoods, amber-ruins, iron-bridge, crimson-wastes, obsidian-gate, the-citadel)

cast:
  hero: king_classic @ x:200 face:right
  rival: shadow_raider @ x:520 face:left

Timed beats (seconds + actor + command):
  0.0s hero enter sky          (enter: sky | left | right)
  0.8s hero say "Hello!" 1.8s  (speech bubble + automatic mouth animation)
  2.7s hero walk right 1.2s    (walk: left | right + duration)
  4.0s hero poke               (signature forward poke!)
  4.1s rival react surprised 1.0s  (react: neutral|grin|surprised|angry|dizzy)
  4.2s rival jump
  4.5s rival say "HEY!" 1.5s
  6.0s hero emote cheer 1.2s   (emote: point|wave|hurt|cheer)
  6.0s camera shake 0.4s       (camera: shake <dur> | zoom <factor>)

Skit idea: [DESCRIBE YOUR COMEDY SKIT OR STORY HERE]`;
