/**
 * Strict .pok.json Character Pack Validator & Normalizer.
 * Gives clear, actionable diagnostics for both humans and AI chats.
 */

import type { PartModuleSpec, Point2D, PuppetSpec } from "../types";

export interface ValidationResult<T> {
  ok: boolean;
  value?: T;
  errors: string[];
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function parsePoint(v: unknown, label: string, errors: string[]): Point2D {
  if (!isObject(v)) {
    errors.push(`${label} must be an object { x, y }`);
    return { x: 0, y: 0 };
  }
  const x = Number(v.x);
  const y = Number(v.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    errors.push(`${label}.x and ${label}.y must be finite numbers`);
    return { x: 0, y: 0 };
  }
  return { x, y };
}

function parsePart(
  v: unknown,
  slot: string,
  errors: string[],
): PartModuleSpec | null {
  if (!isObject(v)) {
    errors.push(`parts.${slot} must be an object`);
    return null;
  }
  const src = typeof v.src === "string" ? v.src.trim() : "";
  if (
    !src ||
    !(
      src.startsWith("data:image/") ||
      src.startsWith("/") ||
      src.startsWith("https://") ||
      src.startsWith("http://")
    )
  ) {
    errors.push(
      `parts.${slot}.src must be a data:image/... URI, relative path (/...), or http(s) URL`,
    );
  }
  const frames = Math.max(1, Math.round(Number(v.frames ?? 1)));
  const frameWidth = Number(v.frameWidth);
  const frameHeight = Number(v.frameHeight);
  if (!Number.isFinite(frameWidth) || frameWidth < 8 || frameWidth > 1024) {
    errors.push(`parts.${slot}.frameWidth must be between 8 and 1024`);
  }
  if (!Number.isFinite(frameHeight) || frameHeight < 8 || frameHeight > 1024) {
    errors.push(`parts.${slot}.frameHeight must be between 8 and 1024`);
  }
  const pivot = parsePoint(v.pivot, `parts.${slot}.pivot`, errors);
  const offset =
    v.offset !== undefined
      ? parsePoint(v.offset, `parts.${slot}.offset`, errors)
      : undefined;
  const scale =
    v.scale !== undefined
      ? Math.max(0.2, Math.min(4, Number(v.scale)))
      : undefined;

  return {
    src,
    frames,
    frameWidth,
    frameHeight,
    pivot,
    ...(offset ? { offset } : {}),
    ...(scale && Number.isFinite(scale) ? { scale } : {}),
  };
}

/**
 * Validates raw JSON string or parsed object against the Pokking PuppetSpec v1 contract.
 */
export function validatePuppetSpec(
  input: string | unknown,
): ValidationResult<PuppetSpec> {
  const errors: string[] = [];
  let raw: unknown = input;

  if (typeof input === "string") {
    const trimmed = input
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "");
    try {
      raw = JSON.parse(trimmed);
    } catch (err) {
      return {
        ok: false,
        errors: [
          `Invalid JSON: ${err instanceof Error ? err.message : String(err)}`,
        ],
      };
    }
  }

  if (!isObject(raw)) {
    return { ok: false, errors: ["Root value must be a JSON object"] };
  }

  const id =
    typeof raw.id === "string" && raw.id.trim()
      ? raw.id.trim().replace(/[^a-zA-Z0-9_-]/g, "_")
      : "custom_puppet";
  const name =
    typeof raw.name === "string" && raw.name.trim()
      ? raw.name.trim().slice(0, 64)
      : "Custom Character";

  if (!isObject(raw.parts)) {
    return { ok: false, errors: ["Missing required `parts` object"] };
  }

  const head = parsePart(raw.parts.head, "head", errors);
  const torso = parsePart(raw.parts.torso, "torso", errors);
  const legs = parsePart(raw.parts.legs, "legs", errors);
  const arm = parsePart(raw.parts.arm, "arm", errors);
  const prop =
    raw.parts.prop !== undefined
      ? (parsePart(raw.parts.prop, "prop", errors) ?? undefined)
      : undefined;

  const socketsObj = isObject(raw.sockets) ? raw.sockets : {};
  const sockets = {
    neck: socketsObj.neck
      ? parsePoint(socketsObj.neck, "sockets.neck", errors)
      : { x: 40, y: 8 },
    shoulder: socketsObj.shoulder
      ? parsePoint(socketsObj.shoulder, "sockets.shoulder", errors)
      : { x: 52, y: 20 },
    hip: socketsObj.hip
      ? parsePoint(socketsObj.hip, "sockets.hip", errors)
      : { x: 38, y: 46 },
    hand: socketsObj.hand
      ? parsePoint(socketsObj.hand, "sockets.hand", errors)
      : { x: 64, y: 24 },
  };

  const colliderObj = isObject(raw.collider) ? raw.collider : {};
  const collider = {
    width: Math.max(24, Math.min(240, Number(colliderObj.width ?? 72))),
    height: Math.max(40, Math.min(320, Number(colliderObj.height ?? 122))),
  };

  if (errors.length > 0 || !head || !torso || !legs || !arm) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: [],
    value: {
      schemaVersion: 1,
      id,
      name,
      author: typeof raw.author === "string" ? raw.author.slice(0, 64) : undefined,
      description:
        typeof raw.description === "string"
          ? raw.description.slice(0, 200)
          : undefined,
      scale: Math.max(0.4, Math.min(2.5, Number(raw.scale ?? 1))),
      collider,
      pokeReach: Math.max(20, Math.min(140, Number(raw.pokeReach ?? 56))),
      sockets,
      parts: { head, torso, legs, arm, ...(prop ? { prop } : {}) },
    },
  };
}
