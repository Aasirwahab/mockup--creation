"use client";

import { useState, useEffect, useCallback } from "react";

/**
 * Hook to load an image from URL
 */
export function useImageLoader(url: string | null) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!url) {
      setImage(null);
      return;
    }

    setLoading(true);
    setError(null);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      setImage(img);
      setLoading(false);
    };
    img.onerror = () => {
      setError(`Failed to load image: ${url}`);
      setLoading(false);
    };
    img.src = url;

    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [url]);

  return { image, loading, error };
}

/**
 * Hook to handle file upload and convert to HTMLImageElement
 */
export function useFileUpload() {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState("");
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  const handleFile = useCallback((file: File | null) => {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        setImage(img);
        setFileName(file.name);
        setDimensions({ width: img.width, height: img.height });
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  }, []);

  const clear = useCallback(() => {
    setImage(null);
    setFileName("");
    setDimensions({ width: 0, height: 0 });
  }, []);

  return { image, fileName, dimensions, handleFile, clear };
}

/**
 * Load multiple template images in parallel
 */
export function useTemplateImages(urls: string[]) {
  const [images, setImages] = useState<Record<number, HTMLImageElement>>({});
  const [loadingCount, setLoadingCount] = useState(0);

  useEffect(() => {
    setLoadingCount(urls.length);

    urls.forEach((url, i) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        setImages((prev) => ({ ...prev, [i]: img }));
        setLoadingCount((prev) => prev - 1);
      };
      img.onerror = () => {
        setLoadingCount((prev) => prev - 1);
      };
      img.src = url;
    });
  }, [urls.join(",")]);

  return { images, loading: loadingCount > 0, loadedCount: Object.keys(images).length };
}
