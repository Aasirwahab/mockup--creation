"use client";

import { useRef, useEffect } from "react";
import { compositeScreenshot } from "@/app/lib/perspective";
import type { MockupTemplate } from "@/app/lib/templates";

interface TemplateCardProps {
  template: MockupTemplate;
  isSelected: boolean;
  screenshot: HTMLImageElement | null;
  templateImg: HTMLImageElement | null;
  customCorners?: MockupTemplate["corners"];
  onClick: () => void;
}

export default function TemplateCard({
  template,
  isSelected,
  screenshot,
  templateImg,
  customCorners,
  onClick,
}: TemplateCardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current || !templateImg) return;
    const c = canvasRef.current;
    const ctx = c.getContext("2d")!;
    const corners = customCorners || template.corners;
    compositeScreenshot(ctx, c.width, c.height, templateImg, screenshot, corners, {
      divisions: 12, // Lower quality for thumbnails (faster)
    });
  }, [templateImg, screenshot, template.corners, customCorners]);

  return (
    <div
      onClick={onClick}
      className="template-card"
      data-selected={isSelected}
    >
      <div className="template-preview">
        {templateImg ? (
          <canvas
            ref={canvasRef}
            width={640}
            height={400}
            className="template-canvas"
          />
        ) : (
          <div className="template-loading">Loading...</div>
        )}
        {isSelected && (
          <div className="template-check">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
        )}
        {template.isPremium && (
          <div className="template-badge">PRO</div>
        )}
      </div>
      <div className="template-meta">
        <span className="template-label">{template.label}</span>
        <span className="template-category">{template.category}</span>
      </div>
    </div>
  );
}
