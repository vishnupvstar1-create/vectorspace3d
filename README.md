# VectorSpace 3D

An interactive 60fps 3D graphics playground built from scratch with **React**, **TypeScript**, and **HTML5 Canvas**—with zero external 3D libraries.

![VectorSpace 3D Preview](./public/preview.gif)
*(Replace with a screenshot or GIF of your live app)*

## Live Demo

**[View Live on Vercel](https://vectorspace-3d.vercel.app)** *(update with your deployed URL)*

---

## Features

- **Custom 3D Projection Engine:** Real-time 3D rotation matrices, perspective projection, painter's algorithm depth sorting, and directional lighting rendered at 60fps on HTML5 Canvas.
- **5 Procedural 3D Geometries:** Switch between **Torus Knot**, **Icosahedron**, **Particle Sphere**, **Cube Matrix**, and **Double Helix**.
- **Interactive 3D Click & Tap Effects:** Clicking or tapping the canvas triggers perspective-projected 3D shockwave rings, glowing 3D particle bursts, and a spring-physics scale/spin pulse.
- **Mobile & Touch-First Controls:**
  - Drag to orbit with inertia damping and two-finger **pinch-to-zoom**.
  - **Gyroscope Tilt** using `DeviceOrientationEvent` (with iOS 13+ permission handling and a desktop simulation fallback).
  - Adaptive **3D Perspective Tilt Cards** supporting mouse hover on desktop and tap-to-pop, touch-drag tilt, and scroll-driven perspective on touchscreens.
- **Studio Controls & Themes:** Toggle between **Light Mode** (default) and **Dark Mode** across both UI and Canvas, switch **Wireframe / Solid Shaded** modes, adjust rotation speed and light direction, change colour palettes, and export configurations as JSON.
- **TypeScript + 3D Inspector:** Built-in modal to inspect and copy the core TypeScript interfaces and 3D math snippets.

---

## Tech Stack

- **Framework:** React + TypeScript
- **Build Tool:** Vite
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Rendering:** Native HTML5 Canvas API (2D context with custom 3D math)

---

## Getting Started

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/vectorspace-3d.git
   cd vectorspace-3d
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run the development server**
   ```bash
   npm run dev
   ```

4. **Test on mobile (same Wi-Fi)**
   ```bash
   npm run dev -- --host
   ```
   Open the Network URL printed in your terminal on your phone. *(Note: Real mobile gyroscope access requires HTTPS, which works automatically once deployed on Vercel.)*

5. **Build for production**
   ```bash
   npm run build
   ```

---

## Project Structure

```text
vectorspace-3d/
├── public/
│   └── favicon.svg       # VectorSpace 3D favicon
├── src/
│   ├── App.tsx           # 3D engine, controls, tilt cards, and TS inspector
│   ├── main.tsx          # React entry point
│   └── index.css         # Tailwind CSS configuration
├── index.html
├── package.json
└── tsconfig.json
```

---

## License

MIT License — feel free to use and adapt for learning or personal projects.