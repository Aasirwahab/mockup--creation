# MockFrame Studio

Professional device mockup generator using **real photography templates** with **perspective transform compositing** — the same technique used by [mockuuups.studio](https://mockuuups.studio).

## How It Works

1. **Real photos** of devices (MacBooks, iMacs) in real environments
2. Each photo has **4 screen corner coordinates** defined
3. User uploads a screenshot → it gets **perspective-warped** onto those corners
4. Result = photorealistic mockup (your screenshot in a real photo)

## Quick Start

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Open http://localhost:3000
```

## Project Structure

```
mockframe-studio/
├── app/
│   ├── components/
│   │   ├── CalibrationTool.tsx  # Drag-to-calibrate screen corners
│   │   ├── PreviewCanvas.tsx    # Main preview renderer
│   │   ├── TemplateCard.tsx     # Template thumbnail with live composite
│   │   └── UploadZone.tsx       # Drag-and-drop file upload
│   ├── lib/
│   │   ├── perspective.ts       # ⭐ Core perspective transform engine
│   │   ├── templates.ts         # Template definitions (photos + corners)
│   │   ├── hooks.ts             # Image loading hooks
│   │   └── supabase.ts          # Supabase client + schema
│   ├── globals.css              # All styles
│   ├── layout.tsx               # Root layout
│   └── page.tsx                 # Main page
├── public/
│   └── mockups/                 # Put your own mockup photos here
├── .env.example                 # Environment variables template
├── next.config.js               # Image domains config
├── package.json
└── tsconfig.json
```

## Adding New Templates

### Step 1: Get a device photo
- **Free sources:** [mockupworld.co](https://mockupworld.co), [ls.graphics](https://ls.graphics), [Anthony Boyd Graphics](https://www.anthonyboyd.graphics)
- **Or shoot your own** — photograph a real laptop/phone on a real desk
- The screen should ideally show a solid color (makes calibration easier)

### Step 2: Host the photo
- Put in `/public/mockups/` for development
- Use Cloudinary or Supabase Storage for production

### Step 3: Calibrate screen corners
1. Add the template with approximate corners to `app/lib/templates.ts`
2. Run the app and click **⚙ Calibrate** in the nav
3. Drag the 4 corner handles (TL, TR, BR, BL) to match the screen edges
4. Copy the output coordinates back into your template definition

### Step 4: Add to templates array

```typescript
{
  id: "my-new-template",
  label: "My Template",
  description: "MacBook on marble desk",
  category: "laptop",
  photo: "/mockups/my-photo.jpg",  // or Cloudinary URL
  corners: [
    { x: 0.285, y: 0.168 },  // top-left of screen
    { x: 0.715, y: 0.168 },  // top-right
    { x: 0.715, y: 0.665 },  // bottom-right
    { x: 0.285, y: 0.665 },  // bottom-left
  ],
}
```

## Production Deployment

### Tech Stack
- **Next.js 15** (App Router) + **React 19**
- **Supabase** for template storage + user data
- **Cloudinary** for image hosting (CDN + auto-optimization)
- **Vercel** for deployment
- **Canvas API** for client-side compositing (no server processing)

### Supabase Setup
1. Create a new Supabase project
2. Run the SQL schema from `app/lib/supabase.ts`
3. Create a storage bucket called `mockup-templates`
4. Add your environment variables to `.env.local`

### Deploy to Vercel
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variables in Vercel dashboard
```

### Monetization Ideas
- **Free tier:** 3 templates, watermarked exports
- **Pro ($9/mo):** All templates, HD exports, no watermark
- **API access ($29/mo):** Programmatic mockup generation
- **Custom templates ($5 each):** Users upload their own device photos

## Core Technology: Perspective Transform

The `app/lib/perspective.ts` file contains the perspective transform engine. It works by:

1. **Dividing** the source image into a grid of small quadrilaterals
2. **Bilinear interpolation** maps each quad's corners from source → destination
3. **Affine transform** per triangle (2 triangles per quad) for accurate warping
4. **Higher divisions** = smoother result (20 for preview, 25 for export)

This runs entirely on the client using Canvas API — no server processing needed.

## License

MIT — Free to use for personal and commercial projects.
Template photos from Unsplash (free for commercial use).
