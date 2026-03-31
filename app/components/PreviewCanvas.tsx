"use client";

import { useRef, useEffect } from "react";
import { compositeScreenshot } from "@/app/lib/perspective";
import type { MockupTemplate } from "@/app/lib/templates";

interface PreviewCanvasProps {
  templateImg: HTMLImageElement | null;
  screenshot: HTMLImageElement | null;
  corners: MockupTemplate["corners"];
  width?: number;
  height?: number;
}

export default function PreviewCanvas({
  templateImg,
  screenshot,
  corners,
  width = 1600,
  height = 1000,
}: PreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const c = canvasRef.current;
    const ctx = c.getContext("2d")!;

    if (templateImg) {
      compositeScreenshot(ctx, c.width, c.height, templateImg, screenshot, corners, {
        divisions: 20,
        reflectionOpacity: 0.05,
      });
    } else {
      // Loading / empty state
      ctx.fillStyle = "#f0f0ed";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = "#bbb";
      ctx.font = "500 18px system-ui";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        "Loading template...",
        c.width / 2,
        c.height / 2,
      );
    }
  }, [templateImg, screenshot, corners]);

  return (
    <div className="preview-wrapper">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="preview-canvas"
      />
    </div>
  );
}
