"use client";

import { useRef, useEffect, useState } from "react";
import { renderSceneMockup, type SceneRenderConfig } from "@/app/lib/mockup-renderer";
import type { Point } from "@/app/lib/perspective";

interface Props {
  screenshot: HTMLImageElement | null;
  config: SceneRenderConfig;
  width?: number;
  height?: number;
  isEditingCorners?: boolean;
  customCorners?: [Point, Point, Point, Point] | null;
  onCornersChange?: (corners: [Point, Point, Point, Point]) => void;
}

export default function MockupPreview({ 
  screenshot, 
  config, 
  width = 1600, 
  height = 1000,
  isEditingCorners = false,
  customCorners,
  onCornersChange
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Track dragging state
  const [activeCorner, setActiveCorner] = useState<number | null>(null);

  // We need to keep track of the current base image layout 
  // to scale the percentages to canvas pixels for the handles
  const [handlePositions, setHandlePositions] = useState<[Point, Point, Point, Point] | null>(null);
  const [layoutStats, setLayoutStats] = useState<{dx: number, dy: number, dw: number, dh: number} | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d")!;
    
    let isCancelled = false;

    renderSceneMockup(ctx, canvasRef.current.width, canvasRef.current.height, screenshot, config).then(stats => {
      if (isCancelled || !stats) return;
      
      const currentCorners = config.scene.corners;
      const { dx, dy, dw, dh } = stats;
      setLayoutStats({ dx, dy, dw, dh });
      
      const points = currentCorners.map(c => ({
        x: dx + c.x * dw,
        y: dy + c.y * dh
      })) as [Point, Point, Point, Point];
      
      setHandlePositions(points);
    }).catch(err => {
      console.error("Failed to render preview:", err);
    });

    return () => { isCancelled = true; };
  }, [screenshot, config]);

  const handlePointerDown = (index: number, e: React.PointerEvent) => {
    e.preventDefault();
    setActiveCorner(index);
    (e.target as Element).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (activeCorner === null || !canvasRef.current || !layoutStats || !onCornersChange) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = width / rect.width;
    const scaleY = height / rect.height;
    
    const sx = (e.clientX - rect.left) * scaleX;
    const sy = (e.clientY - rect.top) * scaleY;

    const { dx, dy, dw, dh } = layoutStats;

    const px = Math.max(0, Math.min(1, (sx - dx) / dw));
    const py = Math.max(0, Math.min(1, (sy - dy) / dh));

    const newCorners = [...config.scene.corners] as [Point, Point, Point, Point];
    newCorners[activeCorner] = { x: px, y: py };
    
    onCornersChange(newCorners);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (activeCorner !== null) {
      (e.target as Element).releasePointerCapture(e.pointerId);
      setActiveCorner(null);
    }
  };

  return (
    <div 
      className="preview-area" 
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <canvas 
        ref={canvasRef} 
        width={width} 
        height={height} 
        className="preview-canvas"
        data-editing={isEditingCorners}
      />
      
      {/* SVG Overlay for Handles */}
      {isEditingCorners && handlePositions && (
        <svg 
          className="preview-handles-svg"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="xMidYMid meet"
        >
          {/* Draw lines between points */}
          <polygon
            points={handlePositions.map(p => `${p.x},${p.y}`).join(" ")}
            fill="rgba(139, 92, 246, 0.1)"
            stroke="var(--accent)"
            strokeWidth="3"
            strokeDasharray="8 4"
          />

          {/* Draw interactive handles */}
          {handlePositions.map((pos, i) => (
            <circle
              key={i}
              cx={pos.x}
              cy={pos.y}
              r={12}
              fill={activeCorner === i ? "#fff" : "var(--accent)"}
              stroke="#fff"
              strokeWidth="4"
              className="preview-handle"
              onPointerDown={(e) => handlePointerDown(i, e)}
            />
          ))}
        </svg>
      )}
    </div>
  );
}
