/**
 * Browser Sprite Strip Loader, Auto Frame-Count Detector (1 or 8),
 * and 1-Click Corner Flood-Fill Background Remover (white/chroma -> alpha).
 */

export class SpriteAssetCache {
  private readonly cache = new Map<string, HTMLImageElement>();
  private readonly pending = new Map<string, Promise<HTMLImageElement>>();

  get(src: string): HTMLImageElement | undefined {
    const img = this.cache.get(src);
    if (img && img.complete && img.naturalWidth > 0) return img;
    if (!this.pending.has(src) && typeof Image !== "undefined") {
      void this.load(src);
    }
    return undefined;
  }

  load(src: string): Promise<HTMLImageElement> {
    const existing = this.cache.get(src);
    if (existing && existing.complete && existing.naturalWidth > 0) {
      return Promise.resolve(existing);
    }
    const inflight = this.pending.get(src);
    if (inflight) return inflight;

    const promise = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        this.cache.set(src, img);
        this.pending.delete(src);
        resolve(img);
      };
      img.onerror = (err) => {
        this.pending.delete(src);
        reject(err);
      };
      img.src = src;
    });

    this.pending.set(src, promise);
    return promise;
  }

  async preloadAll(urls: string[]): Promise<void> {
    const unique = [...new Set(urls.filter(Boolean))];
    await Promise.allSettled(unique.map((u) => this.load(u)));
  }
}

/**
 * Infers whether an uploaded horizontal sprite strip has 1 or 8 frames
 * based on its aspect ratio relative to a canonical single-frame aspect ratio.
 */
export function detectStripFrameCount(
  imageWidth: number,
  imageHeight: number,
  expectedFrameWidth: number,
  expectedFrameHeight: number,
): 1 | 8 {
  if (imageWidth <= 0 || imageHeight <= 0) return 1;
  const imgAspect = imageWidth / imageHeight;
  const singleAspect = expectedFrameWidth / Math.max(1, expectedFrameHeight);
  const ratio = imgAspect / singleAspect;
  // If strip is >= 3.8x wider than a single cell, treat it as an 8-frame strip
  return ratio >= 3.8 ? 8 : 1;
}

/**
 * Removes solid outer backgrounds (e.g. pure white from Midjourney / Nano Banana / DALL-E)
 * using 4-corner BFS flood fill so interior white details (like jacket buttons or eyes!) stay intact.
 */
export async function removeSolidBackgroundToDataUrl(
  src: string,
  tolerance = 38,
): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = src;
  });

  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  ctx.drawImage(img, 0, 0);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Sample corner pixel (0,0) as key background color
  const bgR = data[0];
  const bgG = data[1];
  const bgB = data[2];
  const bgA = data[3];

  // Already transparent at corner — return untouched
  if (bgA < 16) {
    return { dataUrl: canvas.toDataURL("image/png"), width: w, height: h };
  }

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isBgMatch = (idx: number): boolean => {
    const off = idx * 4;
    if (data[off + 3] < 16) return true;
    const dr = Math.abs(data[off] - bgR);
    const dg = Math.abs(data[off + 1] - bgG);
    const db = Math.abs(data[off + 2] - bgB);
    return dr <= tolerance && dg <= tolerance && db <= tolerance;
  };

  const enqueue = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    if (!isBgMatch(idx)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  // Seed along all 4 outer edges so separated horizontal frames get keyed cleanly too!
  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    enqueue(x + 1, y);
    enqueue(x - 1, y);
    enqueue(x, y + 1);
    enqueue(x, y - 1);
  }

  ctx.putImageData(imgData, 0, 0);
  return { dataUrl: canvas.toDataURL("image/png"), width: w, height: h };
}
