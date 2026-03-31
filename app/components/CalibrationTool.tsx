"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import type { MockupTemplate } from "@/app/lib/templates";

interface CalibrationToolProps {
  templateImg: HTMLImageElement;
  corners: MockupTemplate["corners"];
  onChange: (corners: MockupTemplate["corners"]) => void;
}

export default function CalibrationTool({ templateImg, corners, onChange }: CalibrationToolProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [localCorners, setLocalCorners] = useState(corners);
  const [dragging, setDragging] = useState<{
    idx: number; dw: number; dh: number; dx: number; dy: number;
  } | null>(null);

  useEffect(() => { setLocalCorners(corners); }, [corners]);

  const getLayout = useCallback(() => {
    if (!canvasRef.current) return null;
    const W = canvasRef.current.width, H = canvasRef.current.height;
    const ir = templateImg.width / templateImg.height;
    const cr = W / H;
    let dw: number, dh: number, dx: number, dy: number;
    if (ir > cr) { dh = H; dw = H * ir; dx = (W - dw) / 2; dy = 0; }
    else { dw = W; dh = W / ir; dx = 0; dy = (H - dh) / 2; }
    return { dw, dh, dx, dy, W, H };
  }, [templateImg]);

  const draw = useCallback(() => {
    if (!canvasRef.current) return;
    const layout = getLayout();
    if (!layout) return;
    const { dw, dh, dx, dy, W, H } = layout;
    const ctx = canvasRef.current.getContext("2d")!;
    ctx.clearRect(0, 0, W, H);

    // Template image
    ctx.drawImage(templateImg, dx, dy, dw, dh);

    // Dim overlay
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(0, 0, W, H);

    // Screen area (clear/bright)
    const pts = localCorners.map(c => ({ x: dx + c.x * dw, y: dy + c.y * dh }));
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    pts.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(templateImg, dx, dy, dw, dh);
    ctx.restore();

    // Screen border
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    pts.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.closePath();
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Corner handles
    const labels = ["TL", "TR", "BR", "BL"];
    pts.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
      ctx.fillStyle = "#2563eb";
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 9px system-ui";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(labels[i], p.x, p.y);
    });
  }, [templateImg, localCorners, getLayout]);

  useEffect(() => { draw(); }, [draw]);

  const getCanvasPos = (e: React.MouseEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvasRef.current!.width / rect.width),
      y: (e.clientY - rect.top) * (canvasRef.current!.height / rect.height),
    };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const pos = getCanvasPos(e);
    const layout = getLayout();
    if (!layout) return;
    const { dw, dh, dx, dy } = layout;

    const pts = localCorners.map(c => ({ x: dx + c.x * dw, y: dy + c.y * dh }));
    for (let i = 0; i < 4; i++) {
      if (Math.hypot(pos.x - pts[i].x, pos.y - pts[i].y) < 20) {
        setDragging({ idx: i, dw, dh, dx, dy });
        return;
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;
    const pos = getCanvasPos(e);
    const { idx, dw, dh, dx, dy } = dragging;
    const newCorners = [...localCorners] as MockupTemplate["corners"];
    newCorners[idx] = {
      x: Math.max(0, Math.min(1, (pos.x - dx) / dw)),
      y: Math.max(0, Math.min(1, (pos.y - dy) / dh)),
    };
    setLocalCorners(newCorners);
  };

  const handleMouseUp = () => {
    if (dragging) onChange(localCorners);
    setDragging(null);
  };

  return (
    <div className="calibration-tool">
      <div className="calibration-header">
        <h3>Screen Corner Calibration</h3>
        <p>Drag corners TL, TR, BR, BL to align with the device screen edges.</p>
      </div>
      <canvas
        ref={canvasRef}
        width={900}
        height={560}
        className="calibration-canvas"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
      <code className="calibration-output">
        {`corners: [${localCorners.map(c => `{x:${c.x.toFixed(3)},y:${c.y.toFixed(3)}}`).join(", ")}]`}
      </code>
    </div>
  );
}
