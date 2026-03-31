/**
 * Perspective Transform Engine
 * 
 * This is the core technology that makes MockFrame work.
 * It takes a rectangular screenshot and warps it onto 4 arbitrary corner points
 * (the screen area in a real device photo).
 * 
 * Uses triangle-based subdivision with affine transforms per triangle.
 * More divisions = smoother result but slower rendering.
 */

export interface Point {
  x: number;
  y: number;
}

export interface ScreenCorners {
  topLeft: Point;
  topRight: Point;
  bottomRight: Point;
  bottomLeft: Point;
}

/**
 * Bilinear interpolation between 4 corner points
 */
function bilerp(tl: Point, tr: Point, br: Point, bl: Point, u: number, v: number): Point {
  const top = { x: tl.x + (tr.x - tl.x) * u, y: tl.y + (tr.y - tl.y) * u };
  const bot = { x: bl.x + (br.x - bl.x) * u, y: bl.y + (br.y - bl.y) * u };
  return { x: top.x + (bot.x - top.x) * v, y: top.y + (bot.y - top.y) * v };
}

/**
 * Draw a textured triangle using affine transform
 */
function drawTexturedTriangle(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  // Source triangle (in image coordinates)
  sx0: number, sy0: number,
  sx1: number, sy1: number,
  sx2: number, sy2: number,
  // Destination triangle (in canvas coordinates)
  dx0: number, dy0: number,
  dx1: number, dy1: number,
  dx2: number, dy2: number,
) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(dx0, dy0);
  ctx.lineTo(dx1, dy1);
  ctx.lineTo(dx2, dy2);
  ctx.closePath();
  ctx.clip();

  // Solve affine transform: dest = M * source
  const denom = sx0 * (sy1 - sy2) + sx1 * (sy2 - sy0) + sx2 * (sy0 - sy1);
  if (Math.abs(denom) < 0.001) {
    ctx.restore();
    return;
  }

  const a = (dx0 * (sy1 - sy2) + dx1 * (sy2 - sy0) + dx2 * (sy0 - sy1)) / denom;
  const b = (dy0 * (sy1 - sy2) + dy1 * (sy2 - sy0) + dy2 * (sy0 - sy1)) / denom;
  const c = (dx0 * (sx2 - sx1) + dx1 * (sx0 - sx2) + dx2 * (sx1 - sx0)) / denom;
  const d = (dy0 * (sx2 - sx1) + dy1 * (sx0 - sx2) + dy2 * (sx1 - sx0)) / denom;
  const e = (dx0 * (sx1 * sy2 - sx2 * sy1) + dx1 * (sx2 * sy0 - sx0 * sy2) + dx2 * (sx0 * sy1 - sx1 * sy0)) / denom;
  const f = (dy0 * (sx1 * sy2 - sx2 * sy1) + dy1 * (sx2 * sy0 - sx0 * sy2) + dy2 * (sx0 * sy1 - sx1 * sy0)) / denom;

  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

/**
 * Main perspective transform function
 * 
 * Warps the source image onto the quadrilateral defined by 4 corners.
 * Uses subdivision for smooth perspective mapping.
 * 
 * @param ctx - Canvas rendering context
 * @param img - Source image to warp
 * @param corners - [topLeft, topRight, bottomRight, bottomLeft] in pixel coords
 * @param divisions - Quality level (10-30, higher = smoother but slower)
 */
export function perspectiveTransform(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  corners: [Point, Point, Point, Point],
  divisions: number = 20,
) {
  const [tl, tr, br, bl] = corners;
  const srcW = img.width || (img as HTMLCanvasElement).width;
  const srcH = img.height || (img as HTMLCanvasElement).height;

  for (let row = 0; row < divisions; row++) {
    for (let col = 0; col < divisions; col++) {
      const u0 = col / divisions;
      const v0 = row / divisions;
      const u1 = (col + 1) / divisions;
      const v1 = (row + 1) / divisions;

      // Destination points (in the photo)
      const p00 = bilerp(tl, tr, br, bl, u0, v0);
      const p10 = bilerp(tl, tr, br, bl, u1, v0);
      const p11 = bilerp(tl, tr, br, bl, u1, v1);
      const p01 = bilerp(tl, tr, br, bl, u0, v1);

      // Source rectangle in the screenshot
      const sx0 = u0 * srcW, sy0 = v0 * srcH;
      const sx1 = u1 * srcW, sy1 = v1 * srcH;

      // Two triangles per quad
      drawTexturedTriangle(ctx, img,
        sx0, sy0 * (srcH / srcH), sx1, sy0, sx1, sy1,
        p00.x, p00.y, p10.x, p10.y, p11.x, p11.y,
      );
      drawTexturedTriangle(ctx, img,
        sx0, sy0, sx1, sy1, sx0, sy1,
        p00.x, p00.y, p11.x, p11.y, p01.x, p01.y,
      );
    }
  }
}

/**
 * Composite a screenshot onto a device photo
 * 
 * This is the main function you call to create a mockup.
 * 
 * @param ctx - Canvas context
 * @param canvasW - Output width
 * @param canvasH - Output height
 * @param templateImg - The real device photo
 * @param screenshot - User's screenshot (null if none)
 * @param cornerPcts - Screen corners as percentages [0-1] of image dimensions
 * @param options - Additional options (reflection, brightness)
 */
export function compositeScreenshot(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  templateImg: HTMLImageElement,
  screenshot: HTMLImageElement | null,
  cornerPcts: [Point, Point, Point, Point],
  options: {
    reflectionOpacity?: number;
    divisions?: number;
    screenBrightness?: number;
  } = {},
) {
  const {
    reflectionOpacity = 0.05,
    divisions = 20,
    screenBrightness = 1.0,
  } = options;

  // 1. Draw template photo (cover fit to canvas)
  const ir = templateImg.width / templateImg.height;
  const cr = canvasW / canvasH;
  let dw: number, dh: number, dx: number, dy: number;

  if (ir > cr) {
    dh = canvasH;
    dw = canvasH * ir;
    dx = (canvasW - dw) / 2;
    dy = 0;
  } else {
    dw = canvasW;
    dh = canvasW / ir;
    dx = 0;
    dy = (canvasH - dh) / 2;
  }

  ctx.drawImage(templateImg, dx, dy, dw, dh);

  // 2. If screenshot exists, warp it onto screen area
  if (screenshot) {
    // Convert percentage corners to pixel coordinates
    const pixelCorners: [Point, Point, Point, Point] = cornerPcts.map(c => ({
      x: dx + c.x * dw,
      y: dy + c.y * dh,
    })) as [Point, Point, Point, Point];

    // Calculate center of the quad
    const cx = (pixelCorners[0].x + pixelCorners[1].x + pixelCorners[2].x + pixelCorners[3].x) / 4;
    const cy = (pixelCorners[0].y + pixelCorners[1].y + pixelCorners[2].y + pixelCorners[3].y) / 4;

    // Expand corners outward by a few pixels to cover any color bleed
    // from JPEG compression or anti-aliasing in the template photo
    const BLEED_MARGIN = 4; // pixels of extra coverage
    const expandedCorners = pixelCorners.map(p => {
      const vx = p.x - cx;
      const vy = p.y - cy;
      const len = Math.sqrt(vx * vx + vy * vy);
      if (len === 0) return p;
      return {
        x: p.x + (vx / len) * BLEED_MARGIN,
        y: p.y + (vy / len) * BLEED_MARGIN,
      };
    });

    // Fill an EXPANDED black region to hide any template screen color (green, grey, etc.)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(expandedCorners[0].x, expandedCorners[0].y);
    ctx.lineTo(expandedCorners[1].x, expandedCorners[1].y);
    ctx.lineTo(expandedCorners[2].x, expandedCorners[2].y);
    ctx.lineTo(expandedCorners[3].x, expandedCorners[3].y);
    ctx.closePath();
    ctx.fillStyle = "#000";
    ctx.fill();
    ctx.restore();

    perspectiveTransform(ctx, screenshot, pixelCorners, divisions);

    // 3. Screen reflection overlay
    if (reflectionOpacity > 0) {
      const [tl, tr, br, bl] = pixelCorners;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(tl.x, tl.y);
      ctx.lineTo(tr.x, tr.y);
      ctx.lineTo(br.x, br.y);
      ctx.lineTo(bl.x, bl.y);
      ctx.closePath();
      ctx.clip();

      const screenW = tr.x - tl.x;
      const screenH = bl.y - tl.y;

      // Diagonal glare
      const gl = ctx.createLinearGradient(
        tl.x, tl.y,
        tl.x + screenW * 0.65, tl.y + screenH * 0.8,
      );
      gl.addColorStop(0, `rgba(255,255,255,${reflectionOpacity})`);
      gl.addColorStop(0.2, "rgba(255,255,255,0)");
      gl.addColorStop(0.65, "rgba(255,255,255,0)");
      gl.addColorStop(0.85, `rgba(255,255,255,${reflectionOpacity * 0.5})`);
      gl.addColorStop(1, `rgba(255,255,255,${reflectionOpacity * 0.7})`);
      ctx.fillStyle = gl;
      ctx.fill();

      // Edge darkening (IPS glow simulation)
      const edgeV = ctx.createRadialGradient(
        (tl.x + br.x) / 2, (tl.y + br.y) / 2, screenW * 0.25,
        (tl.x + br.x) / 2, (tl.y + br.y) / 2, screenW * 0.55,
      );
      edgeV.addColorStop(0, "transparent");
      edgeV.addColorStop(1, "rgba(0,0,0,0.03)");
      ctx.fillStyle = edgeV;
      ctx.fill();

      ctx.restore();
    }

    // 4. Screen brightness adjustment
    if (screenBrightness !== 1.0) {
      const [tl, tr, br, bl] = pixelCorners.map(c => ({
        x: dx + c.x * dw,
        y: dy + c.y * dh,
      }));
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(tl.x, tl.y);
      ctx.lineTo(tr.x, tr.y);
      ctx.lineTo(br.x, br.y);
      ctx.lineTo(bl.x, bl.y);
      ctx.closePath();
      ctx.clip();
      if (screenBrightness < 1) {
        ctx.fillStyle = `rgba(0,0,0,${1 - screenBrightness})`;
      } else {
        ctx.fillStyle = `rgba(255,255,255,${screenBrightness - 1})`;
      }
      ctx.fill();
      ctx.restore();
    }
  }
}
