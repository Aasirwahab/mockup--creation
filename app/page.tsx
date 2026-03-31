"use client";

import { useState, useCallback, useMemo } from "react";
import { useFileUpload } from "@/app/lib/hooks";
import { SCENES, type MockupScene, getSceneById } from "@/app/lib/scenes";
import type { SceneRenderConfig, Point } from "@/app/lib/mockup-renderer";
import { autoDetectScreenCorners } from "@/app/lib/screen-detect";
import MockupPreview from "@/app/components/MockupPreview";
import UploadZone from "@/app/components/UploadZone";
import SceneSelector from "@/app/components/SceneSelector";

export default function Home() {
  const { image: screenshot, fileName, dimensions, handleFile } = useFileUpload();
  // We can reuse useFileUpload for the custom background photo!
  const { image: customBgImage, handleFile: handleCustomBgFile } = useFileUpload();

  // State
  const [scene, setScene] = useState<MockupScene>(SCENES[0]);
  const [exporting, setExporting] = useState(false);
  const [isEditingCorners, setIsEditingCorners] = useState(false);
  const [customCorners, setCustomCorners] = useState<[Point, Point, Point, Point] | null>(null);
  const [detecting, setDetecting] = useState(false);

  // Auto-detect the screen region and set corners
  const handleAutoDetect = useCallback(async () => {
    // For built-in scenes: just apply the predefined, calibrated corners
    if (scene.id !== 'custom') {
      const builtInScene = getSceneById(scene.id);
      if (builtInScene) {
        setCustomCorners([...builtInScene.corners]);
        setIsEditingCorners(true); // Show handles so user can fine-tune
        return;
      }
    }

    // For custom scenes: run pixel-scanning detection
    const baseImage = customBgImage ? customBgImage.src : scene.baseImage;
    if (!baseImage) return;

    setDetecting(true);
    try {
      const corners = await autoDetectScreenCorners(baseImage);
      if (corners) {
        setCustomCorners(corners);
        setIsEditingCorners(true);
      } else {
        alert('Could not detect a screen region in this image. Use "Manual Adjust" to drag the corners yourself.');
      }
    } catch (err) {
      console.error('Auto-detect failed:', err);
    } finally {
      setDetecting(false);
    }
  }, [scene, customBgImage]);

  // When scene changes, disable edit mode and clear custom corners
  const handleSceneChange = useCallback((newScene: MockupScene) => {
    setScene(newScene);
    setCustomCorners(null);
    setIsEditingCorners(false);
  }, []);

  // Derived config
  const config: SceneRenderConfig = useMemo(() => {
    // If we're on the custom scene AND uploaded a custom BG image, use it!
    let sceneBaseImage = scene.baseImage;
    if (scene.id === 'custom' && customBgImage) {
      sceneBaseImage = customBgImage.src;
    }
    
    return {
      scene: {
        ...scene,
        baseImage: sceneBaseImage,
        corners: customCorners || scene.corners
      }
    };
  }, [scene, customBgImage, customCorners]);

  // Export
  const handleExport = useCallback(() => {
    if (!screenshot) return;
    setExporting(true);
    
    requestAnimationFrame(async () => {
      try {
        const { renderSceneMockup } = await import("@/app/lib/mockup-renderer");
        const canvas = document.createElement("canvas");
        
        const expW = 3200;
        const expH = 2000;
        canvas.width = expW;
        canvas.height = expH;
        
        const ctx = canvas.getContext("2d")!;
        await renderSceneMockup(ctx, expW, expH, screenshot, config);
        
        // Use toBlob for better reliability with cross-origin images
        canvas.toBlob((blob) => {
          if (!blob) {
            console.error("Export: toBlob returned null");
            setExporting(false);
            return;
          }
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.download = `mockframe-${scene.id}-${expW}x${expH}.png`;
          link.href = url;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          // Clean up after a short delay
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          setExporting(false);
        }, "image/png");
      } catch (err) {
        console.error("Export failed:", err);
        // Fallback: try toDataURL
        try {
          const { renderSceneMockup } = await import("@/app/lib/mockup-renderer");
          const canvas = document.createElement("canvas");
          canvas.width = 1600;
          canvas.height = 1000;
          const ctx = canvas.getContext("2d")!;
          await renderSceneMockup(ctx, 1600, 1000, screenshot, config);
          const link = document.createElement("a");
          link.download = `mockframe-${scene.id}.png`;
          link.href = canvas.toDataURL("image/png");
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        } catch (fallbackErr) {
          console.error("Fallback export also failed:", fallbackErr);
          alert("Export failed. This may be due to cross-origin image restrictions. Try using a Custom Photo instead.");
        }
        setExporting(false);
      }
    });
  }, [screenshot, config, scene]);

  return (
    <>
      <nav className="nav">
        <div className="nav-brand">
          <div className="nav-icon">M</div>
          <span className="nav-title">MockFrame</span>
          <span className="nav-badge">Studio</span>
        </div>
        <button
          className="btn-export"
          disabled={!screenshot || exporting}
          onClick={handleExport}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          {exporting ? "Exporting..." : "Export HD Render"}
        </button>
      </nav>

      <div className="workspace">
        {/* Sidebar */}
        <aside className="sidebar">
          <UploadZone
            image={screenshot}
            fileName={fileName}
            dimensions={dimensions}
            onFile={handleFile}
          />

          <SceneSelector
            selectedId={scene.id}
            onSelect={handleSceneChange}
          />

          {scene.id === 'custom' && (
            <div className="panel-section">
              <div className="panel-label">Background Photo</div>
              <UploadZone
                image={customBgImage}
                fileName=""
                dimensions={null}
                onFile={handleCustomBgFile}
              />
            </div>
          )}

          <div className="panel-section calibrator-section">
             <div className="panel-label">Screen Fitting</div>
             <button 
                className="btn-calibrator btn-auto-detect"
                disabled={detecting}
                onClick={handleAutoDetect}
             >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                {detecting ? "Scanning..." : scene.id !== 'custom' ? "⊕ Fit to Screen" : "Auto-Detect Screen"}
             </button>
             <button 
                className={`btn-calibrator btn-manual-adjust ${isEditingCorners ? "active" : ""}`}
                onClick={() => setIsEditingCorners(!isEditingCorners)}
             >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 3v18M3 12h18M7.5 7.5l9 9M16.5 7.5l-9 9" />
                </svg>
                {isEditingCorners ? "Done Editing" : "Manual Adjust"}
             </button>
             {isEditingCorners && (
               <p className="calibrator-hint">
                 Drag the 4 corner handles to fit your screenshot exactly.
               </p>
             )}
          </div>

          <div className="engine-info-panel">
            <h4 className="engine-info-title">Professional Render Engine</h4>
            <p className="engine-info-text">
              This engine uses true 4-point perspective matrix triangulation. The screenshot is rendered mathematically into the physical 3D space of the photograph.
            </p>
          </div>
        </aside>

        {/* Preview */}
        <main className="preview-main">
          {/* We pass the custom corners and edit mode directly to the preview */}
          <MockupPreview 
            screenshot={screenshot} 
            config={config} 
            width={1600} 
            height={1000} 
            isEditingCorners={isEditingCorners}
            customCorners={customCorners}
            onCornersChange={setCustomCorners}
          />
        </main>
      </div>
    </>
  );
}
