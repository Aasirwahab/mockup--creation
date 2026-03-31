export interface Point {
  x: number;
  y: number;
}

export interface MockupScene {
  id: string;
  name: string;
  description?: string;
  category: "laptop" | "phone" | "desktop" | "tablet";

  // The base photographic image URL
  baseImage: string;

  // The transparent foreground overlay for reflections, bezels, and masking fingers
  foregroundImage?: string; 

  // Corner coordinates relative to the baseImage width/height (0.0 to 1.0)
  // [topLeft, topRight, bottomRight, bottomLeft]
  corners: [Point, Point, Point, Point];

  // Thumbnail URL (optional, defaults to baseImage)
  thumbnail?: string;
}

/**
 * Route external image URLs through our own server proxy
 * to avoid canvas tainting during export.
 * Is idempotent: if already proxied, returns as is.
 */
export function proxyUrl(url: string): string {
  if (!url) return "";
  if (url.startsWith("/api/proxy-image")) return url;
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return `/api/proxy-image?url=${encodeURIComponent(url)}`;
  }
  return url;
}

/**
 * Get a small thumbnail URL for the scene grid.
 */
export function thumbnailUrl(url: string): string {
  if (!url) return "";
  
  // If already proxied, extract the inner URL first
  let targetUrl = url;
  if (url.startsWith("/api/proxy-image")) {
    const params = new URLSearchParams(url.split("?")[1]);
    targetUrl = params.get("url") || url;
  }

  if (targetUrl.includes("unsplash.com")) {
    const small = targetUrl.replace(/w=\d+/, "w=200").replace(/q=\d+/, "q=60");
    return proxyUrl(small);
  }
  
  return proxyUrl(targetUrl);
}

// Raw external URLs (before proxying)
const UNSPLASH = {
  macbookMinimal: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1920&q=85&auto=format",
  darkDesk:       "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=1920&q=85&auto=format",
  macbookCoffee:  "https://images.unsplash.com/photo-1484788984921-03950022c9ef?w=1920&q=85&auto=format",
  desktopSetup:   "https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=1920&q=85&auto=format",
  imacStudio:     "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=1920&q=85&auto=format",
  dualMonitor:    "https://images.unsplash.com/photo-1547082299-de196ea013d6?w=1920&q=85&auto=format",
};

export const SCENES: MockupScene[] = [
  // ──────────── LAPTOPS ────────────
  {
    id: "macbook-minimal",
    name: "MacBook Minimal",
    description: "Clean MacBook on a minimal white desk with natural light",
    category: "laptop",
    baseImage: UNSPLASH.macbookMinimal,
    corners: [
      { x: 0.245, y: 0.095 },
      { x: 0.755, y: 0.095 },
      { x: 0.755, y: 0.665 },
      { x: 0.245, y: 0.665 }
    ]
  },
  {
    id: "laptop-dark-desk",
    name: "Dark Workspace",
    description: "Laptop on a dark desk with ambient lighting",
    category: "laptop",
    baseImage: UNSPLASH.darkDesk,
    corners: [
      { x: 0.218, y: 0.062 },
      { x: 0.782, y: 0.062 },
      { x: 0.782, y: 0.680 },
      { x: 0.218, y: 0.680 }
    ]
  },
  {
    id: "macbook-coffee",
    name: "Coffee Setup",
    description: "MacBook with coffee in a cozy setting",
    category: "laptop",
    baseImage: UNSPLASH.macbookCoffee,
    corners: [
      { x: 0.198, y: 0.070 },
      { x: 0.802, y: 0.070 },
      { x: 0.802, y: 0.690 },
      { x: 0.198, y: 0.690 }
    ]
  },

  // ──────────── DESKTOP SETUPS ────────────
  {
    id: "desktop-ultrawide",
    name: "Desktop Setup",
    description: "Clean desktop monitor setup with keyboard and mouse",
    category: "desktop",
    baseImage: UNSPLASH.desktopSetup,
    corners: [
      { x: 0.155, y: 0.045 },
      { x: 0.845, y: 0.045 },
      { x: 0.845, y: 0.720 },
      { x: 0.155, y: 0.720 }
    ]
  },
  {
    id: "imac-studio",
    name: "iMac Studio",
    description: "iMac on a creative studio desk",
    category: "desktop",
    baseImage: UNSPLASH.imacStudio,
    corners: [
      { x: 0.155, y: 0.035 },
      { x: 0.845, y: 0.035 },
      { x: 0.845, y: 0.700 },
      { x: 0.155, y: 0.700 }
    ]
  },
  {
    id: "dual-monitor",
    name: "Dual Monitor",
    description: "Professional dual monitor desk setup",
    category: "desktop",
    baseImage: UNSPLASH.dualMonitor,
    corners: [
      { x: 0.28, y: 0.08 },
      { x: 0.72, y: 0.08 },
      { x: 0.72, y: 0.68 },
      { x: 0.28, y: 0.68 }
    ]
  },

  // ──────────── CUSTOM ────────────
  {
    id: "luxury-desktop-1",
    name: "Penthouse Horizon",
    description: "Penthouse office view with a curved ultrawide monitor",
    category: "desktop",
    baseImage: "/mockups/luxury_desktop_1.png",
    corners: [
      { x: 0.270, y: 0.225 },
      { x: 0.825, y: 0.225 },
      { x: 0.825, y: 0.555 },
      { x: 0.270, y: 0.555 }
    ]
  },
  {
    id: "luxury-desktop-2",
    name: "Classic Library",
    description: "Classic library setting with dark wood and a high-end display",
    category: "desktop",
    baseImage: "/mockups/luxury_desktop_2.png",
    corners: [
      { x: 0.295, y: 0.370 },
      { x: 0.660, y: 0.370 },
      { x: 0.660, y: 0.600 },
      { x: 0.295, y: 0.600 }
    ]
  },
  {
    id: "luxury-desktop-3",
    name: "Zen Studio",
    description: "Minimalist Zen workspace with natural materials",
    category: "desktop",
    baseImage: "/mockups/luxury_desktop_3.png",
    corners: [
      { x: 0.310, y: 0.270 },
      { x: 0.720, y: 0.270 },
      { x: 0.720, y: 0.530 },
      { x: 0.310, y: 0.530 }
    ]
  },
  {
    id: "luxury-desktop-4",
    name: "Tech Night",
    description: "Ultra-modern tech setup with ambient lighting",
    category: "desktop",
    baseImage: "/mockups/luxury_desktop_4.png",
    corners: [
      { x: 0.175, y: 0.270 },
      { x: 0.720, y: 0.270 },
      { x: 0.720, y: 0.520 },
      { x: 0.175, y: 0.520 }
    ]
  },
  {
    id: "luxury-desktop-5",
    name: "Studio Golden Hour",
    description: "Golden hour creative studio for design professionals",
    category: "desktop",
    baseImage: "/mockups/luxury_desktop_5.png",
    corners: [
      { x: 0.295, y: 0.175 },
      { x: 0.710, y: 0.175 },
      { x: 0.710, y: 0.485 },
      { x: 0.295, y: 0.485 }
    ]
  },
  {
    id: "custom",
    name: "Custom Photo",
    description: "Upload your own photo and use Auto-Detect or manual calibration",
    category: "laptop",
    baseImage: "",
    corners: [
      { x: 0.25, y: 0.25 },
      { x: 0.75, y: 0.25 },
      { x: 0.75, y: 0.75 },
      { x: 0.25, y: 0.75 }
    ]
  }
];

export function getSceneById(id: string): MockupScene | undefined {
  return SCENES.find((scene) => scene.id === id);
}
