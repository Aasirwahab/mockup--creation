/**
 * Smart Screen Auto-Detection Engine
 * 
 * Scans a device photo for the screen region and returns the 4 corner
 * coordinates as percentages of image dimensions.
 * 
 * Detection strategy (tries each in order):
 * 1. Green screen detection (for green-screen template photos)
 * 2. Dark screen detection using contiguous region analysis
 * 3. Edge-contrast based rectangular detection
 * 4. Returns null if no screen region found
 */

import type { Point } from "./perspective";
import { proxyUrl } from "./scenes";

interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

/**
 * Check if a pixel is "green screen" green.
 */
function isGreenScreen(pixel: RGBA): boolean {
  return (
    pixel.g > 80 &&
    pixel.g > pixel.r * 1.5 &&
    pixel.g > pixel.b * 1.5 &&
    pixel.a > 128
  );
}

/**
 * Check if a pixel is a dark/black screen pixel.
 * Very dark pixels with all channels below a threshold.
 */
function isDarkScreen(pixel: RGBA): boolean {
  return (
    pixel.r < 35 &&
    pixel.g < 35 &&
    pixel.b < 35 &&
    pixel.a > 128
  );
}

/**
 * Find the 4 corner points of a region defined by a set of pixels.
 * Uses directional projection extremes:
 * - Top-left:     minimize (x + y)
 * - Top-right:    maximize (x - y)
 * - Bottom-right: maximize (x + y)
 * - Bottom-left:  minimize (x - y)
 */
function findQuadCorners(
  pixels: Point[],
  w: number,
  h: number
): [Point, Point, Point, Point] {
  let topLeft = pixels[0];
  let topRight = pixels[0];
  let bottomRight = pixels[0];
  let bottomLeft = pixels[0];

  let minSum = Infinity;
  let maxSum = -Infinity;
  let maxDiff = -Infinity;
  let minDiff = Infinity;

  for (const p of pixels) {
    const sum = p.x + p.y;
    const diff = p.x - p.y;

    if (sum < minSum) { minSum = sum; topLeft = p; }
    if (sum > maxSum) { maxSum = sum; bottomRight = p; }
    if (diff > maxDiff) { maxDiff = diff; topRight = p; }
    if (diff < minDiff) { minDiff = diff; bottomLeft = p; }
  }

  return [
    { x: topLeft.x / w, y: topLeft.y / h },
    { x: topRight.x / w, y: topRight.y / h },
    { x: bottomRight.x / w, y: bottomRight.y / h },
    { x: bottomLeft.x / w, y: bottomLeft.y / h },
  ];
}

/**
 * Find the bounding box of a set of pixels and return corners.
 */
function findBoundingBoxCorners(
  pixels: Point[],
  w: number,
  h: number
): [Point, Point, Point, Point] {
  let minX = w, maxX = 0, minY = h, maxY = 0;
  for (const p of pixels) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return [
    { x: minX / w, y: minY / h },
    { x: maxX / w, y: minY / h },
    { x: maxX / w, y: maxY / h },
    { x: minX / w, y: maxY / h },
  ];
}

/**
 * Find the largest contiguous dark region using flood-fill BFS.
 * This is much more reliable than just collecting all dark pixels,
 * because it distinguishes the screen from scattered dark objects.
 */
function findLargestDarkRegion(
  data: Uint8ClampedArray,
  w: number,
  h: number
): Point[] {
  const visited = new Uint8Array(w * h);
  let largestRegion: Point[] = [];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (visited[idx]) continue;

      const i = idx * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2];

      if (r < 35 && g < 35 && b < 35) {
        // BFS flood fill from this pixel
        const region: Point[] = [];
        const queue: Point[] = [{ x, y }];
        visited[idx] = 1;

        while (queue.length > 0) {
          const p = queue.shift()!;
          region.push(p);

          // Check 4 neighbors
          const neighbors = [
            { x: p.x - 1, y: p.y },
            { x: p.x + 1, y: p.y },
            { x: p.x, y: p.y - 1 },
            { x: p.x, y: p.y + 1 },
          ];

          for (const n of neighbors) {
            if (n.x < 0 || n.x >= w || n.y < 0 || n.y >= h) continue;
            const ni = n.y * w + n.x;
            if (visited[ni]) continue;
            visited[ni] = 1;

            const pi = ni * 4;
            const nr = data[pi], ng = data[pi + 1], nb = data[pi + 2];
            if (nr < 35 && ng < 35 && nb < 35) {
              queue.push(n);
            }
          }
        }

        if (region.length > largestRegion.length) {
          largestRegion = region;
        }
      } else {
        visited[idx] = 1;
      }
    }
  }

  return largestRegion;
}

/**
 * Main detection function. Scans an image for the screen region.
 */
export function detectScreen(
  img: HTMLImageElement
): [Point, Point, Point, Point] | null {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 600 / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // Strategy 1: Green screen detection (most reliable)
  const greenPixels: Point[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const pixel: RGBA = { r: data[i], g: data[i + 1], b: data[i + 2], a: data[i + 3] };
      if (isGreenScreen(pixel)) {
        greenPixels.push({ x, y });
      }
    }
  }

  if (greenPixels.length >= 100) {
    console.log(`Screen detect: found GREEN screen (${greenPixels.length} pixels)`);
    return findBoundingBoxCorners(greenPixels, w, h);
  }

  // Strategy 2: Find the largest contiguous dark region
  // This avoids picking up scattered dark objects (shadows, furniture, etc.)
  const largestDarkRegion = findLargestDarkRegion(data, w, h);

  if (largestDarkRegion.length > 0) {
    // The region should cover at least 3% of the image to be a screen
    const minCoverage = w * h * 0.03;
    if (largestDarkRegion.length >= minCoverage) {
      const corners = findBoundingBoxCorners(largestDarkRegion, w, h);

      const screenW = Math.abs(corners[1].x - corners[0].x);
      const screenH = Math.abs(corners[2].y - corners[1].y);

      // Screen should have reasonable dimensions
      if (screenW > 0.12 && screenH > 0.08 && screenW < 0.92 && screenH < 0.92) {
        // Check aspect ratio — screens are typically wider than tall (16:9, 21:9, etc.)
        const aspect = screenW / screenH;
        if (aspect > 0.8 && aspect < 4.0) {
          console.log(`Screen detect: found DARK screen region (${largestDarkRegion.length} pixels, aspect=${aspect.toFixed(2)})`);
          return corners;
        }
      }
    }
  }

  console.warn("Screen detect: no screen region found");
  return null;
}

/**
 * Load an image and detect the screen corners.
 * Returns null if detection fails.
 */
export async function autoDetectScreenCorners(
  imageUrl: string
): Promise<[Point, Point, Point, Point] | null> {
  const proxiedUrl = proxyUrl(imageUrl);
  return new Promise((resolve) => {
    const img = new Image();
    // Only set crossOrigin for truly external URLs
    const isExternal = proxiedUrl.startsWith("http://") || proxiedUrl.startsWith("https://");
    if (isExternal) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => {
      const result = detectScreen(img);
      resolve(result);
    };
    img.onerror = (err) => {
      console.error("autoDetectScreenCorners: failed to load image", proxiedUrl, err);
      resolve(null);
    };
    img.src = proxiedUrl;
  });
}
