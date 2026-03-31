/**
 * Smart Screen Auto-Detection Engine
 * 
 * Scans a device photo for the screen region and returns the 4 corner
 * coordinates as percentages of image dimensions.
 * 
 * Detection strategy (tries each in order):
 * 1. Green screen detection (for green-screen template photos)
 * 2. Dark screen detection (for photos with black/off screens)
 * 3. Returns null if no screen region found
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
    pixel.r < 40 &&
    pixel.g < 40 &&
    pixel.b < 40 &&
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
 * Filter out noise from detected pixels using density-based filtering.
 * Removes isolated pixels that are far from the main cluster.
 */
function filterNoise(pixels: Point[], w: number, h: number): Point[] {
  if (pixels.length < 200) return pixels;

  // Divide into grid cells and keep only cells with enough pixels
  const cellSize = Math.max(w, h) / 30;
  const cellCounts = new Map<string, number>();
  
  for (const p of pixels) {
    const key = `${Math.floor(p.x / cellSize)},${Math.floor(p.y / cellSize)}`;
    cellCounts.set(key, (cellCounts.get(key) || 0) + 1);
  }

  // Find the median count to determine threshold
  const counts = Array.from(cellCounts.values()).sort((a, b) => a - b);
  const threshold = Math.max(3, counts[Math.floor(counts.length * 0.3)]);

  return pixels.filter(p => {
    const key = `${Math.floor(p.x / cellSize)},${Math.floor(p.y / cellSize)}`;
    return (cellCounts.get(key) || 0) >= threshold;
  });
}

/**
 * Main detection function. Scans an image for the screen region.
 */
export function detectScreen(
  img: HTMLImageElement
): [Point, Point, Point, Point] | null {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 800 / img.width);
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // Collect green and dark pixels in a single pass
  const greenPixels: Point[] = [];
  const darkPixels: Point[] = [];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const pixel: RGBA = {
        r: data[i],
        g: data[i + 1],
        b: data[i + 2],
        a: data[i + 3],
      };
      if (isGreenScreen(pixel)) {
        greenPixels.push({ x, y });
      }
      if (isDarkScreen(pixel)) {
        darkPixels.push({ x, y });
      }
    }
  }

  // Strategy 1: Green screen detection (best results)
  if (greenPixels.length >= 100) {
    const filtered = filterNoise(greenPixels, w, h);
    if (filtered.length >= 50) {
      console.log(`Screen detect: found GREEN screen (${filtered.length} pixels)`);
      return findQuadCorners(filtered, w, h);
    }
  }

  // Strategy 2: Dark screen detection
  // Dark pixels are common everywhere, so we need to be smarter.
  // The screen should be a large contiguous dark region.
  if (darkPixels.length >= 500) {
    const filtered = filterNoise(darkPixels, w, h);
    
    // The dark region should cover a significant portion of the image
    // (at least 5% of total pixels) to be considered a screen
    const minCoverage = w * h * 0.05;
    if (filtered.length >= minCoverage) {
      // Verify it looks like a rectangular screen region
      // by checking the aspect ratio of the bounding box
      const corners = findQuadCorners(filtered, w, h);
      
      const screenW = Math.abs(corners[1].x - corners[0].x);
      const screenH = Math.abs(corners[2].y - corners[1].y);
      
      // Screen should have reasonable dimensions (not too thin, not filling entire image)
      if (screenW > 0.15 && screenH > 0.15 && screenW < 0.95 && screenH < 0.95) {
        console.log(`Screen detect: found DARK screen (${filtered.length} pixels)`);
        return corners;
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
