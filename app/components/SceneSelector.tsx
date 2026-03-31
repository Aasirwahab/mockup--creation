"use client";

import { SCENES, thumbnailUrl, type MockupScene } from "@/app/lib/scenes";

interface Props {
  selectedId: string;
  onSelect: (scene: MockupScene) => void;
}

export default function SceneSelector({ selectedId, onSelect }: Props) {
  return (
    <div className="sidebar-section">
      <div className="section-header">
        <h3>SCENE</h3>
      </div>
      
      <div className="scene-grid">
        {SCENES.map((scene) => (
          <button
            key={scene.id}
            className={`scene-btn ${selectedId === scene.id ? "active" : ""}`}
            onClick={() => onSelect(scene)}
            title={scene.description || scene.name}
          >
            <div className="scene-thumb">
              {scene.baseImage ? (
                <img 
                  src={thumbnailUrl(scene.baseImage)} 
                  alt={scene.name} 
                  className="scene-thumb-img"
                  loading="lazy"
                />
              ) : (
                <div className="scene-thumb-custom">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  <span>Custom</span>
                </div>
              )}
            </div>
            <span className="scene-name">{scene.name}</span>
            <span className="scene-category">{scene.category}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
