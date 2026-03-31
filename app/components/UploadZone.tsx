"use client";

import { useRef, useState, useCallback } from "react";

interface Props {
  image: HTMLImageElement | null;
  fileName: string;
  dimensions: { width: number; height: number } | null;
  onFile: (file: File) => void;
}

export default function UploadZone({ image, fileName, dimensions, onFile }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file?.type.startsWith("image/")) onFile(file);
  }, [onFile]);

  return (
    <div
      onDragOver={e => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onClick={() => fileRef.current?.click()}
      className="upload-zone"
      data-active={!!image}
      data-dragover={dragOver}
    >
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        aria-label="Upload screenshot"
        onChange={e => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
        }}
        className="sr-only"
      />

      {image ? (
        <div className="upload-row">
          <img src={image.src} alt="Screenshot" className="upload-thumb" />
          <div className="upload-meta">
            <span className="upload-name">✓ {fileName}</span>
            <span className="upload-dims">{dimensions ? `${dimensions.width}×${dimensions.height} — ` : ''}click to replace</span>
          </div>
        </div>
      ) : (
        <div className="upload-empty">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <span>Drop screenshot or click to browse</span>
        </div>
      )}
    </div>
  );
}
