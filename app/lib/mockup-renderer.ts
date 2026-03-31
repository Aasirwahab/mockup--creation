import { compositeScreenshot } from "./perspective";
import { type MockupScene, proxyUrl } from "./scenes";

// Re-export Point so consumers can import it from here
export type { Point } from "./perspective";

export interface SceneRenderConfig {
  scene: MockupScene;
  reflectionOpacity?: number; 
}

export interface LayoutStats {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

const imageCache = new Map<string, HTMLImageElement>();

/**
 * Helper to load an image asynchronously and cache it.
 * Only applies crossOrigin for external URLs.
 */
export async function loadImage(url: string): Promise<HTMLImageElement> {
  const proxiedUrl = proxyUrl(url);
  if (imageCache.has(proxiedUrl)) {
    return imageCache.get(proxiedUrl)!;
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    // Only set crossOrigin for truly external URLs
    // Our proxy URLs (/api/proxy-image) are same-origin, so they don't need it
    const isExternal = proxiedUrl.startsWith("http://") || proxiedUrl.startsWith("https://");
    if (isExternal) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => {
      imageCache.set(proxiedUrl, img);
      resolve(img);
    };
    img.onerror = reject;
    img.src = proxiedUrl;
  });
}

/**
 * Compute the cover-fit layout for an image onto a canvas.
 * Returns the drawn region { dx, dy, dw, dh }.
 */
function computeCoverFit(imgW: number, imgH: number, canvasW: number, canvasH: number): LayoutStats {
  const ir = imgW / imgH;
  const cr = canvasW / canvasH;

  if (ir > cr) {
    const dh = canvasH;
    const dw = canvasH * ir;
    return { dx: (canvasW - dw) / 2, dy: 0, dw, dh };
  } else {
    const dw = canvasW;
    const dh = canvasW / ir;
    return { dx: 0, dy: (canvasH - dh) / 2, dw, dh };
  }
}

/**
 * Main function to render a scene to a given Canvas context.
 * This is used for BOTH the live preview and the final high-res export.
 * 
 * Returns layout stats so the UI can position interactive overlays.
 */
export async function renderSceneMockup(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  screenshot: HTMLImageElement | null,
  config: SceneRenderConfig
): Promise<LayoutStats | null> {
  const { scene, reflectionOpacity = 0.05 } = config;

  // Clear canvas
  ctx.clearRect(0, 0, canvasW, canvasH);
  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, canvasW, canvasH);

  // If there's no base image URL, we can't render
  if (!scene.baseImage) {
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = "500 20px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Upload a background photo to get started", canvasW / 2, canvasH / 2);
    return null;
  }

  try {
    // 1. Load Background Image
    const bgImg = await loadImage(scene.baseImage);
    const layout = computeCoverFit(bgImg.width, bgImg.height, canvasW, canvasH);

    // Call our core compositing engine that does the perspective triangulation!
    compositeScreenshot(
      ctx,
      canvasW,
      canvasH,
      bgImg,
      screenshot,
      scene.corners,
      { reflectionOpacity }
    );

    // 2. Load and Draw Foreground Image (Masks/Fingers) if present
    if (scene.foregroundImage) {
      const fgImg = await loadImage(scene.foregroundImage);
      const fgLayout = computeCoverFit(fgImg.width, fgImg.height, canvasW, canvasH);
      ctx.drawImage(fgImg, fgLayout.dx, fgLayout.dy, fgLayout.dw, fgLayout.dh);
    }
    
    // 3. Draw fallback if no screenshot
    if (!screenshot) {
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.font = "500 24px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Upload a design to see it in " + scene.name, canvasW / 2, canvasH / 2);
    }

    return layout;

  } catch (err) {
    console.error("Failed to render scene:", err);
    ctx.fillStyle = "red";
    ctx.font = "500 18px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Failed to load scene assets.", canvasW / 2, canvasH / 2);
    return null;
  }
}
