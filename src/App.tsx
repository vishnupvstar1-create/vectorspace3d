import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from 'react';
import {
  Box,
  Layers,
  Sparkles,
  Sliders,
  Code2,
  X,
  Copy,
  Check,
  Cpu,
  Compass,
  Zap,
  Eye,
  ChevronRight,
  RotateCw,
  Palette,
  Menu,
  Smartphone,
  Sun,
  Download,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Hand,
  Moon,
  Sparkle,
} from 'lucide-react';

// ============================================================================
// 1. STRICT TYPESCRIPT INTERFACES & TYPES
// ============================================================================

/** 3D Cartesian coordinate or directional vector */
interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** 2D projected screen coordinate with depth & scale factor */
interface ProjectedPoint {
  x: number;
  y: number;
  z: number;
  scale: number;
}

/** A polygon face defined by vertex indices into a MeshData.vertices array */
interface Face {
  indices: number[];
}

/** Complete 3D mesh representation */
interface MeshData {
  vertices: Vec3[];
  faces: Face[];
  isParticleCloud?: boolean;
  edges?: [number, number][];
}

/** Available 3D geometric centerpieces */
type ShapeType =
  | 'torus-knot'
  | 'icosahedron'
  | 'particle-sphere'
  | 'cube-matrix'
  | 'double-helix';

/** Available studio/neon color themes */
type PaletteId = 'cyber-cyan' | 'sunset-amber' | 'emerald-pulse';

/** Light / Dark studio theme mode */
type ThemeMode = 'light' | 'dark';

/** Expanding 3D shockwave ring triggered on canvas click/tap */
interface ClickShockwave {
  origin: Vec3;
  rotX: number;
  rotY: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

/** 3D spark particle emitted on canvas click/tap */
interface BurstParticle3D {
  pos: Vec3;
  vel: Vec3;
  life: number;
  maxLife: number;
  size: number;
  useSecondary: boolean;
}

/** Theme palette configuration */
interface ColorPalette {
  id: PaletteId;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  lightPrimary: string;
  rgbPrimary: [number, number, number];
  rgbSecondary: [number, number, number];
  glowClassDark: string;
  glowClassLight: string;
  badgeClassDark: string;
  badgeClassLight: string;
  ringClass: string;
}

/** Real-time 3D perspective tilt state for interactive cards */
interface TiltState {
  rotateX: number;
  rotateY: number;
  glareX: number;
  glareY: number;
  isActive: boolean;
}

/** Normalized gyroscope orientation (-1 to 1) */
interface GyroData {
  x: number;
  y: number;
  isSimulated: boolean;
}

/** Exportable 3D studio configuration */
interface StudioConfigExport {
  theme: ThemeMode;
  shape: ShapeType;
  wireframe: boolean;
  speed: number;
  lightAngle: number;
  zoom: number;
  palette: PaletteId;
  gyroEnabled: boolean;
  exportedAt: string;
}

/** Feature showcase card definition */
interface FeatureCardData {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  metrics: { label: string; value: string }[];
  icon: React.ReactNode;
  tag: string;
}

/** Extended DeviceOrientationEvent for iOS 13+ permission API */
interface DeviceOrientationEventiOS extends DeviceOrientationEvent {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

// ============================================================================
// 2. COLOR PALETTES & CONFIGURATION
// ============================================================================

const PALETTES: Record<PaletteId, ColorPalette> = {
  'cyber-cyan': {
    id: 'cyber-cyan',
    name: 'Cyber Cyan',
    primary: '#06b6d4',
    secondary: '#6366f1',
    accent: '#22d3ee',
    lightPrimary: '#0284c7',
    rgbPrimary: [6, 182, 212],
    rgbSecondary: [99, 102, 241],
    glowClassDark: 'from-cyan-500/20 via-indigo-500/10 to-transparent',
    glowClassLight: 'from-sky-400/15 via-indigo-300/10 to-transparent',
    badgeClassDark: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    badgeClassLight: 'bg-sky-500/10 text-sky-700 border-sky-500/25',
    ringClass: 'ring-cyan-500/50',
  },
  'sunset-amber': {
    id: 'sunset-amber',
    name: 'Sunset Amber',
    primary: '#f59e0b',
    secondary: '#ec4899',
    accent: '#fbbf24',
    lightPrimary: '#d97706',
    rgbPrimary: [245, 158, 11],
    rgbSecondary: [236, 72, 153],
    glowClassDark: 'from-amber-500/20 via-pink-500/10 to-transparent',
    glowClassLight: 'from-amber-400/15 via-rose-300/10 to-transparent',
    badgeClassDark: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    badgeClassLight: 'bg-amber-500/10 text-amber-800 border-amber-500/25',
    ringClass: 'ring-amber-500/50',
  },
  'emerald-pulse': {
    id: 'emerald-pulse',
    name: 'Emerald Pulse',
    primary: '#10b981',
    secondary: '#14b8a6',
    accent: '#34d399',
    lightPrimary: '#059669',
    rgbPrimary: [16, 185, 129],
    rgbSecondary: [20, 184, 166],
    glowClassDark: 'from-emerald-500/20 via-teal-500/10 to-transparent',
    glowClassLight: 'from-emerald-400/15 via-teal-300/10 to-transparent',
    badgeClassDark: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    badgeClassLight: 'bg-emerald-500/10 text-emerald-800 border-emerald-500/25',
    ringClass: 'ring-emerald-500/50',
  },
};

const SHAPE_OPTIONS: { id: ShapeType; label: string }[] = [
  { id: 'torus-knot', label: 'Torus Knot' },
  { id: 'icosahedron', label: 'Icosahedron' },
  { id: 'particle-sphere', label: 'Particle Sphere' },
  { id: 'cube-matrix', label: 'Cube Matrix' },
  { id: 'double-helix', label: 'Double Helix' },
];

// ============================================================================
// 3. 3D VECTOR MATH & PROCEDURAL GEOMETRY GENERATORS
// ============================================================================

const vecSub = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.x - b.x,
  y: a.y - b.y,
  z: a.z - b.z,
});

const vecCross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});

const vecDot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;

const vecNormalize = (v: Vec3): Vec3 => {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
};

/** Rotate a 3D point around X, Y, and Z axes */
const rotateVec3 = (v: Vec3, rx: number, ry: number, rz: number): Vec3 => {
  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y1 = v.y * cosX - v.z * sinX;
  const z1 = v.y * sinX + v.z * cosX;

  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x2 = v.x * cosY + z1 * sinY;
  const z2 = -v.x * sinY + z1 * cosY;

  const cosZ = Math.cos(rz);
  const sinZ = Math.sin(rz);
  const x3 = x2 * cosZ - y1 * sinZ;
  const y3 = x2 * sinZ + y1 * cosZ;

  return { x: x3, y: y3, z: z2 };
};

/** Generates a procedural (p=2, q=3) Torus Knot tubular mesh */
const createTorusKnot = (
  tubularSegments = 92,
  radialSegments = 10,
  radius = 1.32,
  tubeRadius = 0.33
): MeshData => {
  const vertices: Vec3[] = [];
  const faces: Face[] = [];
  const p = 2;
  const q = 3;

  const getPoint = (t: number): Vec3 => {
    const r = radius * (0.65 + 0.35 * Math.cos(q * t));
    return {
      x: r * Math.cos(p * t),
      y: r * Math.sin(p * t),
      z: radius * 0.45 * Math.sin(q * t),
    };
  };

  for (let i = 0; i < tubularSegments; i++) {
    const t = (i / tubularSegments) * Math.PI * 2;
    const nextT = ((i + 1) / tubularSegments) * Math.PI * 2;
    const p0 = getPoint(t);
    const p1 = getPoint(nextT);

    const tangent = vecNormalize(vecSub(p1, p0));
    const up: Vec3 =
      Math.abs(tangent.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
    const normal = vecNormalize(vecCross(tangent, up));
    const binormal = vecNormalize(vecCross(tangent, normal));

    for (let j = 0; j < radialSegments; j++) {
      const phi = (j / radialSegments) * Math.PI * 2;
      const cosPhi = Math.cos(phi);
      const sinPhi = Math.sin(phi);
      vertices.push({
        x: p0.x + tubeRadius * (cosPhi * normal.x + sinPhi * binormal.x),
        y: p0.y + tubeRadius * (cosPhi * normal.y + sinPhi * binormal.y),
        z: p0.z + tubeRadius * (cosPhi * normal.z + sinPhi * binormal.z),
      });
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    const nextI = (i + 1) % tubularSegments;
    for (let j = 0; j < radialSegments; j++) {
      const nextJ = (j + 1) % radialSegments;
      const a = i * radialSegments + j;
      const b = nextI * radialSegments + j;
      const c = nextI * radialSegments + nextJ;
      const d = i * radialSegments + nextJ;
      faces.push({ indices: [a, b, c, d] });
    }
  }

  return { vertices, faces };
};

/** Generates a subdivided Icosahedron (geodesic sphere) */
const createIcosahedron = (radius = 1.92): MeshData => {
  const t = (1 + Math.sqrt(5)) / 2;
  const rawVerts: Vec3[] = [
    { x: -1, y: t, z: 0 },
    { x: 1, y: t, z: 0 },
    { x: -1, y: -t, z: 0 },
    { x: 1, y: -t, z: 0 },
    { x: 0, y: -1, z: t },
    { x: 0, y: 1, z: t },
    { x: 0, y: -1, z: -t },
    { x: 0, y: 1, z: -t },
    { x: t, y: 0, z: -1 },
    { x: t, y: 0, z: 1 },
    { x: -t, y: 0, z: -1 },
    { x: -t, y: 0, z: 1 },
  ].map((v) => {
    const n = vecNormalize(v);
    return { x: n.x * radius, y: n.y * radius, z: n.z * radius };
  });

  const rawFaces: [number, number, number][] = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];

  const vertices: Vec3[] = [...rawVerts];
  const midpointCache = new Map<string, number>();

  const getMidpoint = (i1: number, i2: number): number => {
    const key = i1 < i2 ? `${i1}_${i2}` : `${i2}_${i1}`;
    const cached = midpointCache.get(key);
    if (cached !== undefined) return cached;

    const v1 = vertices[i1];
    const v2 = vertices[i2];
    const mid = vecNormalize({
      x: (v1.x + v2.x) / 2,
      y: (v1.y + v2.y) / 2,
      z: (v1.z + v2.z) / 2,
    });
    const idx = vertices.length;
    vertices.push({ x: mid.x * radius, y: mid.y * radius, z: mid.z * radius });
    midpointCache.set(key, idx);
    return idx;
  };

  const faces: Face[] = [];
  for (const [a, b, c] of rawFaces) {
    const ab = getMidpoint(a, b);
    const bc = getMidpoint(b, c);
    const ca = getMidpoint(c, a);
    faces.push({ indices: [a, ab, ca] });
    faces.push({ indices: [b, bc, ab] });
    faces.push({ indices: [c, ca, bc] });
    faces.push({ indices: [ab, bc, ca] });
  }

  return { vertices, faces };
};

/** Generates a Fibonacci-distributed 3D Particle Sphere */
const createParticleSphere = (count = 260, radius = 2.0): MeshData => {
  const vertices: Vec3[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = goldenAngle * i;
    vertices.push({
      x: Math.cos(theta) * r * radius,
      y: y * radius,
      z: Math.sin(theta) * r * radius,
    });
  }

  return { vertices, faces: [], isParticleCloud: true };
};

/** Generates a 3x3x3 Cube Matrix lattice */
const createCubeMatrix = (): MeshData => {
  const vertices: Vec3[] = [];
  const faces: Face[] = [];
  const spacing = 1.02;
  const half = 0.25;

  const cubeOffsets: [number, number, number][] = [
    [-half, -half, -half],
    [half, -half, -half],
    [half, half, -half],
    [-half, half, -half],
    [-half, -half, half],
    [half, -half, half],
    [half, half, half],
    [-half, half, half],
  ];

  const cubeFaces: [number, number, number, number][] = [
    [0, 3, 2, 1],
    [4, 5, 6, 7],
    [0, 1, 5, 4],
    [2, 3, 7, 6],
    [0, 4, 7, 3],
    [1, 2, 6, 5],
  ];

  for (let gx = -1; gx <= 1; gx++) {
    for (let gy = -1; gy <= 1; gy++) {
      for (let gz = -1; gz <= 1; gz++) {
        if (gx === 0 && gy === 0 && gz === 0) continue;
        const baseIdx = vertices.length;
        for (const [ox, oy, oz] of cubeOffsets) {
          vertices.push({
            x: gx * spacing + ox,
            y: gy * spacing + oy,
            z: gz * spacing + oz,
          });
        }
        for (const f of cubeFaces) {
          faces.push({
            indices: [
              baseIdx + f[0],
              baseIdx + f[1],
              baseIdx + f[2],
              baseIdx + f[3],
            ],
          });
        }
      }
    }
  }

  return { vertices, faces };
};

/** Generates a DNA-inspired 3D Double Helix with base-pair rungs */
const createDoubleHelix = (steps = 44, radius = 1.05, height = 3.8): MeshData => {
  const vertices: Vec3[] = [];
  const edges: [number, number][] = [];

  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const angle = t * Math.PI * 4.5;
    const y = (t - 0.5) * height;

    // Strand A
    const idxA = vertices.length;
    vertices.push({
      x: Math.cos(angle) * radius,
      y,
      z: Math.sin(angle) * radius,
    });

    // Strand B (180 deg offset)
    const idxB = vertices.length;
    vertices.push({
      x: Math.cos(angle + Math.PI) * radius,
      y,
      z: Math.sin(angle + Math.PI) * radius,
    });

    // Connect backbone strands
    if (i > 0) {
      edges.push([idxA - 2, idxA]);
      edges.push([idxB - 2, idxB]);
    }

    // Connect base-pair rungs every 2nd step
    if (i % 2 === 0) {
      edges.push([idxA, idxB]);
    }
  }

  return { vertices, faces: [], edges, isParticleCloud: true };
};

// ============================================================================
// 4. CUSTOM HOOKS: DEVICE CAPABILITY & GYROSCOPE SENSOR
// ============================================================================

/** Detects whether the primary input supports true hover (desktop) vs touch */
function useHasHover(): boolean {
  const [hasHover, setHasHover] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  });

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const handler = (e: MediaQueryListEvent) => setHasHover(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return hasHover;
}

/**
 * Manages DeviceOrientationEvent with iOS 13+ requestPermission support
 * and graceful simulated gyro fallback on desktop browsers.
 */
function useGyroscope(enabled: boolean): {
  gyro: GyroData;
  requestGyroPermission: () => Promise<boolean>;
} {
  const [gyro, setGyro] = useState<GyroData>({ x: 0, y: 0, isSimulated: false });
  const receivedRealEventRef = useRef(false);

  const requestGyroPermission = useCallback(async (): Promise<boolean> => {
    try {
      const DevOrient = window.DeviceOrientationEvent as unknown as
        | DeviceOrientationEventiOS
        | undefined;
      if (DevOrient && typeof DevOrient.requestPermission === 'function') {
        const res = await DevOrient.requestPermission();
        return res === 'granted';
      }
      return true;
    } catch {
      return true; // Fall back to simulated mode gracefully
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      setGyro({ x: 0, y: 0, isSimulated: false });
      receivedRealEventRef.current = false;
      return;
    }

    let simRaf = 0;
    let simTime = 0;

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null && e.beta === null) return;
      receivedRealEventRef.current = true;
      // gamma: left-right tilt (-90..90), beta: front-back tilt (-180..180)
      const normX = Math.max(-1, Math.min(1, (e.gamma ?? 0) / 35));
      const normY = Math.max(-1, Math.min(1, ((e.beta ?? 45) - 45) / 35));
      setGyro({ x: normX, y: normY, isSimulated: false });
    };

    window.addEventListener('deviceorientation', handleOrientation);

    // If no real sensor fires within 450ms (e.g., desktop browser), run smooth simulated gyro
    const fallbackTimer = window.setTimeout(() => {
      if (!receivedRealEventRef.current) {
        const loop = () => {
          simTime += 0.022;
          setGyro({
            x: Math.sin(simTime) * 0.78,
            y: Math.cos(simTime * 0.7) * 0.62,
            isSimulated: true,
          });
          simRaf = window.requestAnimationFrame(loop);
        };
        simRaf = window.requestAnimationFrame(loop);
      }
    }, 450);

    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
      window.clearTimeout(fallbackTimer);
      window.cancelAnimationFrame(simRaf);
    };
  }, [enabled]);

  return { gyro, requestGyroPermission };
}

// ============================================================================
// 5. INTERACTIVE 3D HERO CANVAS COMPONENT (MOUSE + TOUCH + PINCH + GYRO)
// ============================================================================

interface HeroCanvas3DProps {
  theme: ThemeMode;
  shape: ShapeType;
  wireframe: boolean;
  speed: number;
  lightAngle: number;
  zoom: number;
  onZoomChange: (nextZoom: number) => void;
  palette: ColorPalette;
  gyro: GyroData;
  gyroEnabled: boolean;
}

const HeroCanvas3D: React.FC<HeroCanvas3DProps> = ({
  theme,
  shape,
  wireframe,
  speed,
  lightAngle,
  zoom,
  onZoomChange,
  palette,
  gyro,
  gyroEnabled,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const stateRef = useRef({
    rotX: 0.4,
    rotY: 0.2,
    targetOffsetX: 0,
    targetOffsetY: 0,
    currentOffsetX: 0,
    currentOffsetY: 0,
    isDragging: false,
    pointerDownX: 0,
    pointerDownY: 0,
    lastPointerX: 0,
    lastPointerY: 0,
    velX: 0,
    velY: 0,
    time: 0,
    pinchStartDist: 0,
    pinchStartZoom: 1,
    // Spring-physics 3D scale pulse on click/tap
    pulseScale: 1,
    pulseVel: 0,
    // Active 3D click shockwaves & particle bursts
    shockwaves: [] as ClickShockwave[],
    burstParticles: [] as BurstParticle3D[],
  });

  const meshes = useMemo<Record<ShapeType, MeshData>>(
    () => ({
      'torus-knot': createTorusKnot(),
      icosahedron: createIcosahedron(),
      'particle-sphere': createParticleSphere(),
      'cube-matrix': createCubeMatrix(),
      'double-helix': createDoubleHelix(),
    }),
    []
  );

  const propsRef = useRef({
    theme,
    shape,
    wireframe,
    speed,
    lightAngle,
    zoom,
    palette,
    gyro,
    gyroEnabled,
  });
  useEffect(() => {
    propsRef.current = {
      theme,
      shape,
      wireframe,
      speed,
      lightAngle,
      zoom,
      palette,
      gyro,
      gyroEnabled,
    };
  }, [theme, shape, wireframe, speed, lightAngle, zoom, palette, gyro, gyroEnabled]);

  /** Spawns a 3D shockwave ring, 3D particle burst, and geometry spring pulse at screen (clientX, clientY) */
  const trigger3DClickBurst = useCallback((clientX: number, clientY: number) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const s = stateRef.current;
    const { zoom: curZoom } = propsRef.current;

    const width = rect.width;
    const height = rect.height;
    const cx = width * 0.5 + s.currentOffsetX * 26;
    const cy = height * 0.5 + s.currentOffsetY * 22;
    const minDim = Math.min(width, height);
    const fov = minDim * 0.9 * curZoom;
    const cameraDist = 5.4;

    // Unproject screen point onto z = 0.5 plane in 3D space
    const zPlane = 0.5;
    const scaleAtPlane = fov / (cameraDist - zPlane);
    const origin: Vec3 = {
      x: (clientX - rect.left - cx) / scaleAtPlane,
      y: -(clientY - rect.top - cy) / scaleAtPlane,
      z: zPlane,
    };

    // 1. Expanding 3D shockwave ring
    s.shockwaves.push({
      origin,
      rotX: (Math.random() - 0.5) * 0.9,
      rotY: (Math.random() - 0.5) * 0.9,
      radius: 0.12,
      maxRadius: 2.35,
      alpha: 0.95,
    });

    // 2. 3D burst of glowing sparks
    const particleCount = 26;
    for (let i = 0; i < particleCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speedMag = 0.045 + Math.random() * 0.085;
      s.burstParticles.push({
        pos: { ...origin },
        vel: {
          x: Math.sin(phi) * Math.cos(theta) * speedMag,
          y: Math.sin(phi) * Math.sin(theta) * speedMag,
          z: Math.cos(phi) * speedMag,
        },
        life: 1,
        maxLife: 0.75 + Math.random() * 0.45,
        size: 2.2 + Math.random() * 2.6,
        useSecondary: i % 3 === 0,
      });
    }

    // 3. Tactile spring-physics 3D scale pulse & spin impulse on active geometry
    s.pulseVel += 0.075;
    s.velY += (Math.random() > 0.5 ? 1 : -1) * 0.032;
    s.velX += (Math.random() - 0.5) * 0.022;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let width = container.clientWidth;
    let height = container.clientHeight;

    const resize = () => {
      if (!container || !canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = container.clientWidth;
      height = container.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const render = () => {
      const s = stateRef.current;
      const {
        theme: curTheme,
        shape: curShape,
        wireframe: isWire,
        speed: curSpeed,
        lightAngle: curLightAngle,
        zoom: curZoom,
        palette: curPal,
        gyro: curGyro,
        gyroEnabled: isGyroOn,
      } = propsRef.current;

      const isLight = curTheme === 'light';
      s.time += 0.016 * Math.max(curSpeed, 0.25);

      // Update spring-physics scale pulse (Hooke's law + damping)
      const springForce = (1 - s.pulseScale) * 0.16;
      s.pulseVel = (s.pulseVel + springForce) * 0.82;
      s.pulseScale += s.pulseVel;

      if (!s.isDragging) {
        s.rotY += 0.0075 * curSpeed + s.velY;
        s.rotX += 0.0035 * curSpeed + s.velX;
        s.velX *= 0.94;
        s.velY *= 0.94;
      }

      // Blend gyro orientation or mouse parallax smoothly
      const desiredX = isGyroOn ? curGyro.x : s.targetOffsetX;
      const desiredY = isGyroOn ? curGyro.y : s.targetOffsetY;
      s.currentOffsetX += (desiredX - s.currentOffsetX) * 0.08;
      s.currentOffsetY += (desiredY - s.currentOffsetY) * 0.08;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5 + s.currentOffsetX * 26;
      const cy = height * 0.5 + s.currentOffsetY * 22;
      const minDim = Math.min(width, height);
      const fov = minDim * 0.9 * curZoom;
      const cameraDist = 5.4;

      const [r1, g1, b1] = curPal.rgbPrimary;
      const [r2, g2, b2] = curPal.rgbSecondary;

      const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, minDim * 0.56);
      bgGrad.addColorStop(0, `rgba(${r1}, ${g1}, ${b1}, ${isLight ? 0.14 : 0.19})`);
      bgGrad.addColorStop(0.5, `rgba(${r2}, ${g2}, ${b2}, ${isLight ? 0.06 : 0.07})`);
      bgGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Compute dynamic directional light from slider angle
      const rad = (curLightAngle * Math.PI) / 180;
      const lightDir = vecNormalize({
        x: Math.cos(rad) * 0.85,
        y: -0.65,
        z: Math.sin(rad) * 0.85 - 0.35,
      });

      const mesh = meshes[curShape];
      const rx = s.rotX + s.currentOffsetY * 0.45;
      const ry = s.rotY + s.currentOffsetX * 0.45;
      const rz = Math.sin(s.time * 0.35) * 0.14;

      const transformed: Vec3[] = new Array(mesh.vertices.length);
      const projected: ProjectedPoint[] = new Array(mesh.vertices.length);

      for (let i = 0; i < mesh.vertices.length; i++) {
        let v = mesh.vertices[i];

        if (curShape === 'particle-sphere') {
          const pulse = 1 + Math.sin(s.time * 2.2 + v.y * 2.5 + v.x * 1.8) * 0.06;
          v = { x: v.x * pulse, y: v.y * pulse, z: v.z * pulse };
        }

        // Apply click-triggered spring scale pulse
        if (Math.abs(s.pulseScale - 1) > 0.0005) {
          v = {
            x: v.x * s.pulseScale,
            y: v.y * s.pulseScale,
            z: v.z * s.pulseScale,
          };
        }

        const rv = rotateVec3(v, rx, ry, rz);
        transformed[i] = rv;

        const zDepth = cameraDist - rv.z;
        const scale = fov / Math.max(zDepth, 0.1);
        projected[i] = {
          x: cx + rv.x * scale,
          y: cy - rv.y * scale,
          z: rv.z,
          scale,
        };
      }

      if (mesh.isParticleCloud) {
        // Explicit edges (Double Helix)
        if (mesh.edges && mesh.edges.length > 0) {
          ctx.lineWidth = isWire ? 1.15 : 2.1;
          for (let i = 0; i < mesh.edges.length; i++) {
            const [a, b] = mesh.edges[i];
            const p1 = projected[a];
            const p2 = projected[b];
            const avgZ = (p1.z + p2.z) * 0.5;
            const depthNorm = Math.max(0, Math.min(1, (avgZ + 2.2) / 4.4));
            const isRung = Math.abs(a - b) === 1;
            const mixR = Math.round(isRung ? r2 : r1);
            const mixG = Math.round(isRung ? g2 : g1);
            const mixB = Math.round(isRung ? b2 : b1);

            ctx.strokeStyle = `rgba(${mixR}, ${mixG}, ${mixB}, ${(0.22 + depthNorm * 0.72).toFixed(2)})`;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        } else if (isWire) {
          // Constellation links for particle sphere in wireframe mode
          ctx.lineWidth = 0.75;
          for (let i = 0; i < projected.length; i += 2) {
            const p1 = projected[i];
            for (let j = i + 1; j < Math.min(i + 14, projected.length); j++) {
              const p2 = projected[j];
              const dx = p1.x - p2.x;
              const dy = p1.y - p2.y;
              const distSq = dx * dx + dy * dy;
              if (distSq < 3400) {
                const alpha = (1 - distSq / 3400) * 0.35;
                ctx.strokeStyle = `rgba(${r1}, ${g1}, ${b1}, ${alpha.toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
                ctx.stroke();
              }
            }
          }
        }

        // Depth-sort particles back-to-front
        const sortedIndices = projected
          .map((p, idx) => ({ idx, z: p.z }))
          .sort((a, b) => a.z - b.z);

        for (const { idx } of sortedIndices) {
          const p = projected[idx];
          const depthNorm = Math.max(0, Math.min(1, (p.z + 2.3) / 4.6));
          const dotSize = Math.max(
            1.4,
            (p.scale / 140) * (curShape === 'double-helix' ? 4.2 : isWire ? 2.2 : 3.2)
          );
          const mixR = Math.round(r2 + (r1 - r2) * depthNorm);
          const mixG = Math.round(g2 + (g1 - g2) * depthNorm);
          const mixB = Math.round(b2 + (b1 - b2) * depthNorm);

          ctx.fillStyle = `rgba(${mixR}, ${mixG}, ${mixB}, ${(0.28 + depthNorm * 0.72).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, dotSize, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Painter's algorithm with diffuse lighting
        const renderFaces: {
          indices: number[];
          avgZ: number;
          light: number;
        }[] = [];

        for (let i = 0; i < mesh.faces.length; i++) {
          const indices = mesh.faces[i].indices;
          const v0 = transformed[indices[0]];
          const v1 = transformed[indices[1]];
          const v2 = transformed[indices[2]];

          const edge1 = vecSub(v1, v0);
          const edge2 = vecSub(v2, v0);
          const normal = vecNormalize(vecCross(edge1, edge2));

          if (!isWire && normal.z < -0.15) continue;

          let sumZ = 0;
          for (let k = 0; k < indices.length; k++) {
            sumZ += transformed[indices[k]].z;
          }
          const avgZ = sumZ / indices.length;

          const diffuse = Math.max(0, vecDot(normal, lightDir));
          const light = 0.22 + diffuse * 0.82;
          renderFaces.push({ indices, avgZ, light });
        }

        renderFaces.sort((a, b) => a.avgZ - b.avgZ);

        for (let i = 0; i < renderFaces.length; i++) {
          const { indices, avgZ, light } = renderFaces[i];
          const depthFactor = Math.max(0, Math.min(1, (avgZ + 2.5) / 5));

          ctx.beginPath();
          const p0 = projected[indices[0]];
          ctx.moveTo(p0.x, p0.y);
          for (let k = 1; k < indices.length; k++) {
            const pk = projected[indices[k]];
            ctx.lineTo(pk.x, pk.y);
          }
          ctx.closePath();

          if (isWire) {
            ctx.strokeStyle = `rgba(${r1}, ${g1}, ${b1}, ${(
              (isLight ? 0.32 : 0.18) +
              depthFactor * (isLight ? 0.62 : 0.65)
            ).toFixed(2)})`;
            ctx.lineWidth = isLight ? 1.2 : 1.05;
            ctx.stroke();
          } else {
            const lightBoost = isLight ? Math.min(1.18, light + 0.16) : light;
            const mixR = Math.min(
              255,
              Math.round((r2 * (1 - depthFactor) + r1 * depthFactor) * lightBoost)
            );
            const mixG = Math.min(
              255,
              Math.round((g2 * (1 - depthFactor) + g1 * depthFactor) * lightBoost)
            );
            const mixB = Math.min(
              255,
              Math.round((b2 * (1 - depthFactor) + b1 * depthFactor) * lightBoost)
            );

            ctx.fillStyle = `rgba(${mixR}, ${mixG}, ${mixB}, ${isLight ? 0.92 : 0.88})`;
            ctx.fill();

            ctx.strokeStyle = isLight
              ? `rgba(255, 255, 255, ${(0.28 + light * 0.32).toFixed(2)})`
              : `rgba(${r1}, ${g1}, ${b1}, ${(0.15 + light * 0.35).toFixed(2)})`;
            ctx.lineWidth = isLight ? 0.75 : 0.65;
            ctx.stroke();
          }
        }
      }

      // ======================================================================
      // RENDER 3D CLICK SHOCKWAVE RINGS (PERSPECTIVE PROJECTED)
      // ======================================================================
      for (let i = s.shockwaves.length - 1; i >= 0; i--) {
        const sw = s.shockwaves[i];
        sw.radius += (sw.maxRadius - sw.radius) * 0.11 + 0.025;
        sw.alpha *= 0.92;

        if (sw.alpha < 0.02 || sw.radius >= sw.maxRadius) {
          s.shockwaves.splice(i, 1);
          continue;
        }

        const segments = 40;
        ctx.beginPath();
        for (let k = 0; k <= segments; k++) {
          const angle = (k / segments) * Math.PI * 2;
          const localPt: Vec3 = {
            x: Math.cos(angle) * sw.radius,
            y: Math.sin(angle) * sw.radius,
            z: 0,
          };
          const rotated = rotateVec3(localPt, sw.rotX, sw.rotY, 0);
          const worldPt: Vec3 = {
            x: sw.origin.x + rotated.x,
            y: sw.origin.y + rotated.y,
            z: sw.origin.z + rotated.z,
          };
          const zDepth = cameraDist - worldPt.z;
          const sc = fov / Math.max(zDepth, 0.2);
          const px = cx + worldPt.x * sc;
          const py = cy - worldPt.y * sc;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = `rgba(${r1}, ${g1}, ${b1}, ${sw.alpha.toFixed(3)})`;
        ctx.lineWidth = 2.4 * sw.alpha + 0.6;
        ctx.stroke();
      }

      // ======================================================================
      // RENDER 3D CLICK BURST PARTICLES (WITH 3D VELOCITY & DRAG)
      // ======================================================================
      for (let i = s.burstParticles.length - 1; i >= 0; i--) {
        const p = s.burstParticles[i];
        p.pos.x += p.vel.x;
        p.pos.y += p.vel.y;
        p.pos.z += p.vel.z;
        p.vel.x *= 0.94;
        p.vel.y *= 0.94;
        p.vel.z *= 0.94;
        p.life -= 0.022 / p.maxLife;

        if (p.life <= 0) {
          s.burstParticles.splice(i, 1);
          continue;
        }

        const zDepth = cameraDist - p.pos.z;
        if (zDepth <= 0.2) continue;
        const sc = fov / zDepth;
        const px = cx + p.pos.x * sc;
        const py = cy - p.pos.y * sc;
        const radius = Math.max(1.2, (p.size * sc) / 170) * p.life;

        const pr = p.useSecondary ? r2 : r1;
        const pg = p.useSecondary ? g2 : g1;
        const pb = p.useSecondary ? b2 : b1;

        ctx.fillStyle = `rgba(${pr}, ${pg}, ${pb}, ${Math.min(1, p.life * 1.1).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      animationFrameId = window.requestAnimationFrame(render);
    };

    animationFrameId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
    };
  }, [meshes]);

  // Desktop mouse handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    stateRef.current.isDragging = true;
    stateRef.current.pointerDownX = e.clientX;
    stateRef.current.pointerDownY = e.clientY;
    stateRef.current.lastPointerX = e.clientX;
    stateRef.current.lastPointerY = e.clientY;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    stateRef.current.targetOffsetX = nx;
    stateRef.current.targetOffsetY = ny;

    if (stateRef.current.isDragging) {
      const dx = e.clientX - stateRef.current.lastPointerX;
      const dy = e.clientY - stateRef.current.lastPointerY;
      stateRef.current.rotY += dx * 0.008;
      stateRef.current.rotX += dy * 0.008;
      stateRef.current.velY = dx * 0.0015;
      stateRef.current.velX = dy * 0.0015;
      stateRef.current.lastPointerX = e.clientX;
      stateRef.current.lastPointerY = e.clientY;
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLDivElement>) => {
    if (stateRef.current.isDragging) {
      const dist = Math.hypot(
        e.clientX - stateRef.current.pointerDownX,
        e.clientY - stateRef.current.pointerDownY
      );
      if (dist < 8) {
        trigger3DClickBurst(e.clientX, e.clientY);
      }
    }
    stateRef.current.isDragging = false;
  };

  const handleMouseLeave = () => {
    stateRef.current.isDragging = false;
  };

  // Mobile touch handlers: 1-finger orbit + tap burst + 2-finger pinch-to-zoom
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1) {
      stateRef.current.isDragging = true;
      stateRef.current.pointerDownX = e.touches[0].clientX;
      stateRef.current.pointerDownY = e.touches[0].clientY;
      stateRef.current.lastPointerX = e.touches[0].clientX;
      stateRef.current.lastPointerY = e.touches[0].clientY;
    } else if (e.touches.length === 2) {
      stateRef.current.isDragging = false;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      stateRef.current.pinchStartDist = Math.hypot(dx, dy);
      stateRef.current.pinchStartZoom = propsRef.current.zoom;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1 && stateRef.current.isDragging) {
      const dx = e.touches[0].clientX - stateRef.current.lastPointerX;
      const dy = e.touches[0].clientY - stateRef.current.lastPointerY;
      stateRef.current.rotY += dx * 0.009;
      stateRef.current.rotX += dy * 0.009;
      stateRef.current.velY = dx * 0.0018;
      stateRef.current.velX = dy * 0.0018;
      stateRef.current.lastPointerX = e.touches[0].clientX;
      stateRef.current.lastPointerY = e.touches[0].clientY;
    } else if (e.touches.length === 2 && stateRef.current.pinchStartDist > 0) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const scaleRatio = dist / stateRef.current.pinchStartDist;
      const nextZoom = Math.max(
        0.55,
        Math.min(1.85, stateRef.current.pinchStartZoom * scaleRatio)
      );
      onZoomChange(nextZoom);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (stateRef.current.isDragging && e.changedTouches.length === 1) {
      const t = e.changedTouches[0];
      const dist = Math.hypot(
        t.clientX - stateRef.current.pointerDownX,
        t.clientY - stateRef.current.pointerDownY
      );
      if (dist < 8) {
        trigger3DClickBurst(t.clientX, t.clientY);
      }
    }
    stateRef.current.isDragging = false;
    stateRef.current.pinchStartDist = 0;
  };

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-none select-none"
      aria-label="Interactive 3D Canvas — click or tap for 3D burst, drag to orbit, pinch to zoom"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
};

// ============================================================================
// 6. UNIFIED DESKTOP + MOBILE 3D PERSPECTIVE TILT CARD
// ============================================================================

interface TiltCardProps {
  theme: ThemeMode;
  card: FeatureCardData;
  palette: ColorPalette;
  hasHover: boolean;
  gyro: GyroData;
  gyroEnabled: boolean;
}

const TiltCard: React.FC<TiltCardProps> = ({
  theme,
  card,
  palette,
  hasHover,
  gyro,
  gyroEnabled,
}) => {
  const isLight = theme === 'light';
  const cardRef = useRef<HTMLDivElement | null>(null);

  // Desktop hover / mobile touch-drag state
  const [pointerTilt, setPointerTilt] = useState<TiltState>({
    rotateX: 0,
    rotateY: 0,
    glareX: 50,
    glareY: 50,
    isActive: false,
  });

  // Mobile Tap-to-Focus 3D Pop state
  const [isPopped, setIsPopped] = useState<boolean>(false);

  // Click/Tap 3D Ripple & Z-axis pop impulse
  const [ripple, setRipple] = useState<{ x: number; y: number; key: number } | null>(
    null
  );
  const [clickPulse, setClickPulse] = useState<boolean>(false);

  // Mobile Scroll-Driven 3D Perspective state
  const [scrollTiltX, setScrollTiltX] = useState<number>(0);

  useEffect(() => {
    if (hasHover) {
      setScrollTiltX(0);
      return;
    }

    let rafId = 0;
    const updateScrollTilt = () => {
      if (!cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const viewportCenter = window.innerHeight * 0.5;
      const cardCenter = rect.top + rect.height * 0.5;
      const normalized = Math.max(
        -1,
        Math.min(1, (cardCenter - viewportCenter) / (window.innerHeight * 0.6))
      );
      setScrollTiltX(normalized * 8);
    };

    const onScroll = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(updateScrollTilt);
    };

    updateScrollTilt();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.cancelAnimationFrame(rafId);
    };
  }, [hasHover]);

  const applyCoords = useCallback((clientX: number, clientY: number) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const px = Math.max(0, Math.min(1, x / rect.width));
    const py = Math.max(0, Math.min(1, y / rect.height));
    setPointerTilt({
      rotateX: (0.5 - py) * 20,
      rotateY: (px - 0.5) * 20,
      glareX: px * 100,
      glareY: py * 100,
      isActive: true,
    });
  }, []);

  const triggerCardRipple = useCallback((clientX: number, clientY: number) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setRipple({
      x: clientX - rect.left,
      y: clientY - rect.top,
      key: Date.now(),
    });
    setClickPulse(true);
    window.setTimeout(() => setClickPulse(false), 260);
  }, []);

  const resetPointer = useCallback(() => {
    setPointerTilt({
      rotateX: 0,
      rotateY: 0,
      glareX: 50,
      glareY: 50,
      isActive: false,
    });
  }, []);

  // Desktop mouse handlers
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!hasHover) return;
    applyCoords(e.clientX, e.clientY);
  };

  const handleMouseLeave = () => {
    if (!hasHover) return;
    resetPointer();
  };

  // Mobile touch-drag tilt + tap-to-pop
  const touchMovedRef = useRef(false);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchMovedRef.current = false;
    if (e.touches.length === 1) {
      applyCoords(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    touchMovedRef.current = true;
    if (e.touches.length === 1) {
      applyCoords(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    resetPointer();
    if (!touchMovedRef.current && e.changedTouches.length === 1) {
      const t = e.changedTouches[0];
      triggerCardRipple(t.clientX, t.clientY);
      setIsPopped((prev) => !prev);
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!hasHover) return; // Handled by touchEnd on touchscreens
    triggerCardRipple(e.clientX, e.clientY);
  };

  // Combine active tilt sources cleanly
  const isElevated = pointerTilt.isActive || isPopped || gyroEnabled || clickPulse;

  const finalRotateX = pointerTilt.isActive
    ? pointerTilt.rotateX
    : gyroEnabled
    ? -gyro.y * 12
    : isPopped
    ? 6
    : scrollTiltX;

  const finalRotateY = pointerTilt.isActive
    ? pointerTilt.rotateY
    : gyroEnabled
    ? gyro.x * 12
    : isPopped
    ? -5
    : 0;

  const glareX = pointerTilt.isActive
    ? pointerTilt.glareX
    : gyroEnabled
    ? 50 + gyro.x * 35
    : 50;

  const glareY = pointerTilt.isActive
    ? pointerTilt.glareY
    : gyroEnabled
    ? 50 + gyro.y * 35
    : 40;

  return (
    <div
      ref={cardRef}
      className="relative group select-none cursor-pointer"
      style={{ perspective: '1100px' }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className={`relative h-full rounded-2xl border backdrop-blur-xl p-6 sm:p-7 transition-transform duration-200 ease-out overflow-hidden ${
          isLight
            ? isPopped
              ? 'border-slate-300 bg-white/95 shadow-2xl shadow-slate-900/10'
              : 'border-slate-200/90 bg-white/80 shadow-xl shadow-slate-900/5'
            : isPopped
            ? 'border-white/35 bg-slate-900/80 shadow-2xl'
            : 'border-white/10 bg-slate-900/65 shadow-2xl'
        }`}
        style={{
          transform: `rotateX(${finalRotateX.toFixed(2)}deg) rotateY(${finalRotateY.toFixed(2)}deg) translateZ(${
            clickPulse ? '14px' : '0px'
          }) scale3d(${
            clickPulse
              ? '1.04, 1.04, 1.04'
              : isElevated
              ? '1.025, 1.025, 1.025'
              : '1, 1, 1'
          })`,
          transformStyle: 'preserve-3d',
          boxShadow: isPopped
            ? `0 22px 45px -12px rgba(${palette.rgbPrimary.join(',')}, ${
                isLight ? 0.22 : 0.35
              })`
            : undefined,
        }}
      >
        {/* Dynamic Glare Sheen */}
        <div
          className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
          style={{
            opacity: isElevated ? (isLight ? 0.65 : 0.55) : 0,
            background: isLight
              ? `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(${palette.rgbPrimary.join(
                  ','
                )}, 0.14), transparent 60%)`
              : `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.22), transparent 60%)`,
          }}
        />

        {/* Click / Tap 3D Ripple Ring */}
        {ripple && (
          <span
            key={ripple.key}
            className="pointer-events-none absolute rounded-full animate-ping"
            style={{
              left: ripple.x - 24,
              top: ripple.y - 24,
              width: 48,
              height: 48,
              border: `2px solid ${palette.primary}`,
              animationDuration: '480ms',
              animationIterationCount: 1,
            }}
          />
        )}

        {/* Floating Z-Axis Header */}
        <div
          className="flex items-center justify-between mb-6"
          style={{ transform: `translateZ(${isElevated ? 34 : 20}px)` }}
        >
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center border shadow-sm ${
              isLight
                ? 'border-slate-200 bg-slate-50'
                : 'border-white/15 bg-white/5 shadow-lg'
            }`}
            style={{ color: isLight ? palette.lightPrimary : palette.accent }}
          >
            {card.icon}
          </div>
          <div className="flex items-center gap-2">
            {isPopped && !hasHover && (
              <span
                className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  isLight ? 'bg-slate-900 text-white' : 'bg-white/15 text-white'
                }`}
              >
                3D Active
              </span>
            )}
            <span
              className={`text-xs font-semibold tracking-wider uppercase px-3 py-1 rounded-full border ${
                isLight ? palette.badgeClassLight : palette.badgeClassDark
              }`}
            >
              {card.tag}
            </span>
          </div>
        </div>

        {/* Floating Z-Axis Content */}
        <div style={{ transform: `translateZ(${isElevated ? 26 : 14}px)` }}>
          <p
            className={`text-xs font-medium uppercase tracking-widest mb-1 ${
              isLight ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            {card.subtitle}
          </p>
          <h3
            className={`text-xl font-bold mb-3 ${
              isLight ? 'text-slate-900' : 'text-white'
            }`}
          >
            {card.title}
          </h3>
          <p
            className={`text-sm leading-relaxed mb-6 ${
              isLight ? 'text-slate-600' : 'text-slate-300/90'
            }`}
          >
            {card.description}
          </p>
        </div>

        {/* Floating Z-Axis Metrics Bar */}
        <div
          className={`grid grid-cols-2 gap-3 pt-4 border-t ${
            isLight ? 'border-slate-200/80' : 'border-white/10'
          }`}
          style={{ transform: `translateZ(${isElevated ? 20 : 10}px)` }}
        >
          {card.metrics.map((m) => (
            <div
              key={m.label}
              className={`rounded-lg p-2.5 border ${
                isLight
                  ? 'bg-slate-50/90 border-slate-200/70'
                  : 'bg-white/[0.03] border-white/5'
              }`}
            >
              <div
                className={`text-xs ${
                  isLight ? 'text-slate-500' : 'text-slate-400'
                }`}
              >
                {m.label}
              </div>
              <div
                className={`text-sm font-semibold mt-0.5 ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}
              >
                {m.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 7. TYPESCRIPT ARCHITECTURE INSPECTOR MODAL
// ============================================================================

interface InspectorModalProps {
  theme: ThemeMode;
  isOpen: boolean;
  onClose: () => void;
  palette: ColorPalette;
}

const TS_SNIPPETS: Record<
  'click-burst' | 'unified-tilt' | 'gyroscope',
  { title: string; code: string }
> = {
  'click-burst': {
    title: 'ThemeMode & 3D Click Shockwave / Particle Burst Types',
    code: `type ThemeMode = 'light' | 'dark';

interface ClickShockwave {
  origin: Vec3;
  rotX: number;
  rotY: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

interface BurstParticle3D {
  pos: Vec3;
  vel: Vec3;
  life: number;
  maxLife: number;
  size: number;
  useSecondary: boolean;
}`,
  },
  'unified-tilt': {
    title: 'Unified Desktop + Mobile 3D Tilt Logic',
    code: `// Detect hover capability vs touchscreen
const hasHover = window.matchMedia(
  '(hover: hover) and (pointer: fine)'
).matches;

// Combine Pointer, Gyroscope, Tap-to-Pop, and Scroll Tilt
const finalRotateX = pointerTilt.isActive
  ? pointerTilt.rotateX
  : gyroEnabled
  ? -gyro.y * 12
  : isPopped
  ? 6
  : scrollTiltX; // Scroll-driven 3D perspective on mobile

const finalRotateY = pointerTilt.isActive
  ? pointerTilt.rotateY
  : gyroEnabled
  ? gyro.x * 12
  : isPopped
  ? -5
  : 0;`,
  },
  gyroscope: {
    title: 'iOS 13+ DeviceOrientation + Desktop Fallback',
    code: `interface DeviceOrientationEventiOS extends DeviceOrientationEvent {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

const requestGyroPermission = async (): Promise<boolean> => {
  const DevOrient = window.DeviceOrientationEvent as unknown as
    | DeviceOrientationEventiOS
    | undefined;
  if (DevOrient?.requestPermission) {
    return (await DevOrient.requestPermission()) === 'granted';
  }
  return true; // Non-iOS or desktop simulated fallback
};`,
  },
};

const InspectorModal: React.FC<InspectorModalProps> = ({
  theme,
  isOpen,
  onClose,
  palette,
}) => {
  const isLight = theme === 'light';
  const [activeTab, setActiveTab] = useState<
    'click-burst' | 'unified-tilt' | 'gyroscope'
  >('click-burst');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const currentSnippet = TS_SNIPPETS[activeTab];

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(currentSnippet.code).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md ${
        isLight ? 'bg-slate-900/40' : 'bg-slate-950/80'
      }`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="TypeScript + 3D Architecture Inspector"
    >
      <div
        className={`w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden ${
          isLight
            ? 'border-slate-200 bg-white'
            : 'border-white/15 bg-slate-900/95'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`flex items-center justify-between px-5 sm:px-6 py-4 border-b ${
            isLight ? 'border-slate-200' : 'border-white/10'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Code2
              className="w-5 h-5"
              style={{ color: isLight ? palette.lightPrimary : palette.accent }}
            />
            <h3
              className={`text-sm sm:text-base font-semibold ${
                isLight ? 'text-slate-900' : 'text-white'
              }`}
            >
              TypeScript + 3D Architecture
            </h3>
          </div>
          <button
            onClick={onClose}
            className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg transition-colors ${
              isLight
                ? 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                : 'text-slate-400 hover:text-white hover:bg-white/10'
            }`}
            aria-label="Close inspector"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div
          className={`flex items-center gap-1 sm:gap-2 px-4 sm:px-6 pt-3 border-b overflow-x-auto ${
            isLight
              ? 'border-slate-200 bg-slate-50'
              : 'border-white/10 bg-slate-950/40'
          }`}
        >
          {(
            [
              { id: 'click-burst', label: 'ClickBurst3D.ts' },
              { id: 'unified-tilt', label: 'UnifiedTilt.tsx' },
              { id: 'gyroscope', label: 'useGyroscope.ts' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2.5 text-xs font-mono font-medium rounded-t-lg border-b-2 whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? isLight
                    ? 'text-slate-900 bg-white'
                    : 'text-white bg-white/5'
                  : isLight
                  ? 'text-slate-500 border-transparent hover:text-slate-800'
                  : 'text-slate-400 border-transparent hover:text-slate-200'
              }`}
              style={
                activeTab === tab.id ? { borderColor: palette.primary } : undefined
              }
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span
              className={`text-xs font-medium ${
                isLight ? 'text-slate-500' : 'text-slate-400'
              }`}
            >
              {currentSnippet.title}
            </span>
            <button
              onClick={handleCopy}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors shrink-0 ${
                isLight
                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200'
                  : 'bg-white/5 hover:bg-white/10 text-slate-200 border-white/10'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </>
              )}
            </button>
          </div>
          <pre
            className={`p-4 rounded-xl border text-xs sm:text-sm font-mono overflow-x-auto leading-relaxed ${
              isLight
                ? 'bg-slate-900 text-cyan-100 border-slate-800'
                : 'bg-slate-950 text-cyan-100/90 border-white/10'
            }`}
          >
            <code>{currentSnippet.code}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};

interface FloatingScrollButtonProps {
  isDark: boolean;
  targetId?: string;
}

const FloatingScrollButton: React.FC<FloatingScrollButtonProps> = ({
  isDark,
  targetId = 'features-section',
}) => {
  const [isScrolledDown, setIsScrolledDown] = React.useState(false);

  React.useEffect(() => {
    const handleScroll = () => {
      // Switch to Up arrow once scrolled past 220px
      setIsScrolledDown(window.scrollY > 220);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll(); // Check initial position

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleClick = () => {
    if (isScrolledDown) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: window.innerHeight * 0.9, behavior: 'smooth' });
      }
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={isScrolledDown ? 'Scroll back to top' : 'Scroll down to content'}
      className={`md:hidden fixed bottom-6 right-5 z-50 flex h-12 w-12 items-center justify-center rounded-full border shadow-lg backdrop-blur-md transition-all duration-300 active:scale-90 ${
        isDark
          ? 'border-cyan-400/40 bg-slate-900/85 text-cyan-300 shadow-cyan-500/20 hover:bg-slate-800'
          : 'border-slate-300/80 bg-white/90 text-slate-800 shadow-slate-400/30 hover:bg-white'
      }`}
    >
      {/* Inline SVG chevron that smoothly rotates 180° when scrolled down */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`h-5 w-5 transition-transform duration-300 ${
          isScrolledDown ? 'rotate-180' : 'rotate-0'
        }`}
      >
        <path d="M12 5v14" />
        <path d="m19 12-7 7-7-7" />
      </svg>
    </button>
  );
};

// ============================================================================
// 8. MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  const hasHover = useHasHover();

  // Default to crisp studio Light Mode
  const [theme, setTheme] = useState<ThemeMode>('light');
  const isLight = theme === 'light';

  const [shape, setShape] = useState<ShapeType>('torus-knot');
  const [wireframe, setWireframe] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1.0);
  const [lightAngle, setLightAngle] = useState<number>(35);
  const [zoom, setZoom] = useState<number>(1.0);
  const [paletteId, setPaletteId] = useState<PaletteId>('cyber-cyan');
  const [gyroEnabled, setGyroEnabled] = useState<boolean>(false);

  // Default controls panel collapsed on small mobile screens so canvas breathes
  const [controlsOpen, setControlsOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true
  );
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const { gyro, requestGyroPermission } = useGyroscope(gyroEnabled);
  const palette = PALETTES[paletteId];

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const handleToggleGyro = async () => {
    if (gyroEnabled) {
      setGyroEnabled(false);
      showToast('Gyro Tilt disabled');
      return;
    }
    const granted = await requestGyroPermission();
    if (granted) {
      setGyroEnabled(true);
      showToast(
        hasHover
          ? 'Gyro Tilt active (desktop demo simulation)'
          : 'Gyro Tilt active — tilt your device!'
      );
    } else {
      showToast('Motion sensor permission denied');
    }
  };

  const handleExportConfig = () => {
    const config: StudioConfigExport = {
      theme,
      shape,
      wireframe,
      speed,
      lightAngle,
      zoom: Number(zoom.toFixed(2)),
      palette: paletteId,
      gyroEnabled,
      exportedAt: new Date().toISOString(),
    };
    const json = JSON.stringify(config, null, 2);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(json).catch(() => {});
    }
    showToast('3D Studio JSON config copied to clipboard');
  };

  const featureCards: FeatureCardData[] = useMemo(
    () => [
      {
        id: 'shaders',
        title: 'Procedural 3D Geometry',
        subtitle: 'Vector Projection Engine',
        description:
          'Real-time 60fps 3D transformations, painter’s depth sorting, dynamic light direction, and 5 procedural shapes computed in strict TypeScript.',
        metrics: [
          { label: 'Frame Target', value: '60 FPS' },
          { label: 'Touch Controls', value: 'Orbit + Pinch' },
        ],
        icon: <Cpu className="w-6 h-6" />,
        tag: 'Engine',
      },
      {
        id: 'spatial-ui',
        title: 'Touch-First 3D Cards',
        subtitle: 'Hover + Touch + Scroll',
        description:
          'Automatically adapts to your device: hover-tracking on desktop, and tap-to-pop, touch-drag tilt, plus scroll-driven perspective on mobile.',
        metrics: [
          { label: 'Perspective', value: '1100px' },
          { label: 'Mobile Modes', value: 'Tap / Drag / Scroll' },
        ],
        icon: <Layers className="w-6 h-6" />,
        tag: 'Adaptive UI',
      },
      {
        id: 'gyro',
        title: 'Gyroscope & Inertia',
        subtitle: 'Motion Sensor Ready',
        description:
          'Supports DeviceOrientationEvent with iOS 13+ permission handling and a built-in desktop simulation so you can test tilt physics anywhere.',
        metrics: [
          { label: 'Sensor API', value: 'Gyro + Sim' },
          { label: 'Damping', value: '0.94 Inertia' },
        ],
        icon: <Compass className="w-6 h-6" />,
        tag: 'Sensors',
      },
    ],
    []
  );

  const scrollToShowcase = () => {
    const el = document.getElementById('showcase');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const badgeClass = isLight ? palette.badgeClassLight : palette.badgeClassDark;
  const activeAccent = isLight ? palette.lightPrimary : palette.accent;

  return (
    <div
      className={`min-h-screen font-sans overflow-x-hidden transition-colors duration-500 ${
        isLight
          ? 'bg-gradient-to-b from-[#f6f8fc] to-[#e9eef7] text-slate-900 selection:bg-sky-500/20 selection:text-slate-900'
          : 'bg-slate-950 text-slate-100 selection:bg-cyan-500/30 selection:text-white'
      }`}
    >
      {/* Subtle architectural dot/grid texture in Light Mode */}
      {isLight && (
        <div
          className="pointer-events-none fixed inset-0 opacity-45"
          style={{
            backgroundImage:
              'radial-gradient(rgba(15, 23, 42, 0.08) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        />
      )}

      {/* Ambient top gradient */}
      <div
        className={`pointer-events-none fixed inset-0 bg-gradient-to-b ${
          isLight ? palette.glowClassLight : palette.glowClassDark
        } transition-colors duration-700`}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-medium shadow-2xl backdrop-blur-xl flex items-center gap-2 max-w-[90vw] ${
            isLight
              ? 'bg-white/95 border-slate-200 text-slate-900'
              : 'bg-slate-900/95 border-white/20 text-white'
          }`}
        >
          <Check className="w-4 h-4 shrink-0" style={{ color: activeAccent }} />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}

      {/* ====================================================================
          STICKY RESPONSIVE GLASSMORPHIC NAVBAR (44px+ Touch Targets)
         ==================================================================== */}
      <header
        className={`fixed top-0 inset-x-0 z-40 border-b backdrop-blur-xl transition-colors duration-300 ${
          isLight
            ? 'border-slate-200/80 bg-white/75'
            : 'border-white/10 bg-slate-950/75'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center border shrink-0 ${
                isLight
                  ? 'border-slate-200 bg-white shadow-sm'
                  : 'border-white/20 bg-white/5'
              }`}
              style={{ color: activeAccent }}
            >
              <Box className="w-4 h-4" />
            </div>
            <span
              className={`font-bold tracking-tight text-base truncate ${
                isLight ? 'text-slate-900' : 'text-white'
              }`}
            >
              VECTORSPACE
              <span
                className={`font-light ${
                  isLight ? 'text-slate-500' : 'text-slate-400'
                }`}
              >
                .3D
              </span>
            </span>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-2.5 text-sm font-medium">
            <a
              href="#hero"
              className={`px-3 py-2 rounded-lg transition-colors ${
                isLight
                  ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              3D Stage
            </a>
            <a
              href="#showcase"
              className={`px-3 py-2 rounded-lg transition-colors ${
                isLight
                  ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              3D Cards
            </a>

            {/* Light / Dark Mode Toggle */}
            <button
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-all ${
                isLight
                  ? 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800 shadow-sm'
                  : 'bg-white/5 hover:bg-white/10 border-white/15 text-slate-200'
              }`}
              aria-label="Toggle Light and Dark Mode"
            >
              {isLight ? (
                <>
                  <Moon className="w-4 h-4 text-slate-700" />
                  Dark
                </>
              ) : (
                <>
                  <Sun className="w-4 h-4 text-amber-300" />
                  Light
                </>
              )}
            </button>

            <button
              onClick={handleToggleGyro}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-all ${
                gyroEnabled
                  ? isLight
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white/15 text-white border-white/30'
                  : isLight
                  ? 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700 shadow-sm'
                  : 'bg-white/5 hover:bg-white/10 border-white/15 text-slate-200'
              }`}
            >
              <Smartphone
                className="w-4 h-4"
                style={{ color: gyroEnabled ? palette.accent : undefined }}
              />
              {gyroEnabled
                ? gyro.isSimulated
                  ? 'Gyro Sim ON'
                  : 'Gyro ON'
                : 'Gyro Tilt'}
            </button>

            <button
              onClick={() => setInspectorOpen(true)}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-all ${
                isLight
                  ? 'bg-white hover:bg-slate-50 border-slate-200 text-slate-900 shadow-sm'
                  : 'bg-white/5 hover:bg-white/10 border-white/15 text-white'
              }`}
            >
              <Code2 className="w-4 h-4" style={{ color: activeAccent }} />
              TS Inspector
            </button>
          </nav>

          {/* Mobile Quick Actions */}
          <div className="flex md:hidden items-center gap-1.5">
            <button
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border transition-all ${
                isLight
                  ? 'bg-white border-slate-200 text-slate-800 shadow-sm'
                  : 'bg-white/5 border-white/15 text-amber-300'
              }`}
              aria-label="Toggle Light and Dark Mode"
            >
              {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <button
              onClick={handleToggleGyro}
              className={`min-h-[44px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                gyroEnabled
                  ? isLight
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white/15 text-white border-white/30'
                  : isLight
                  ? 'bg-white text-slate-800 border-slate-200 shadow-sm'
                  : 'bg-white/5 text-slate-200 border-white/15'
              }`}
              aria-label="Toggle Gyro Tilt"
            >
              <Smartphone
                className="w-4 h-4"
                style={{ color: gyroEnabled ? palette.accent : undefined }}
              />
              Gyro
            </button>
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg ${
                isLight
                  ? 'text-slate-700 hover:bg-slate-200/60'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Dropdown */}
        {mobileMenuOpen && (
          <div
            className={`md:hidden border-t px-4 py-3 space-y-2 ${
              isLight
                ? 'border-slate-200 bg-white/95'
                : 'border-white/10 bg-slate-950/95'
            }`}
          >
            <a
              href="#hero"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-3 rounded-lg text-sm font-medium ${
                isLight
                  ? 'text-slate-800 hover:bg-slate-100'
                  : 'text-slate-200 hover:bg-white/5'
              }`}
            >
              3D Stage
            </a>
            <a
              href="#showcase"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-3 rounded-lg text-sm font-medium ${
                isLight
                  ? 'text-slate-800 hover:bg-slate-100'
                  : 'text-slate-200 hover:bg-white/5'
              }`}
            >
              3D Tilt Cards
            </a>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                setInspectorOpen(true);
              }}
              className={`w-full text-left px-3 py-3 rounded-lg text-sm font-medium border flex items-center gap-2 ${
                isLight
                  ? 'text-slate-900 bg-slate-50 border-slate-200'
                  : 'text-white bg-white/5 border-white/10'
              }`}
            >
              <Code2 className="w-4 h-4" style={{ color: activeAccent }} />
              Open TS Inspector
            </button>
          </div>
        )}
      </header>

      {/* ====================================================================
          FULL-BLEED INTERACTIVE 3D HERO SECTION
         ==================================================================== */}
      <section
        id="hero"
        className="relative min-h-screen w-full flex flex-col justify-between pt-20 pb-6 px-4 sm:px-6 lg:px-8 overflow-hidden"
      >
        <HeroCanvas3D
          theme={theme}
          shape={shape}
          wireframe={wireframe}
          speed={speed}
          lightAngle={lightAngle}
          zoom={zoom}
          onZoomChange={setZoom}
          palette={palette}
          gyro={gyro}
          gyroEnabled={gyroEnabled}
        />

        {/* Click / Tap 3D Burst Discovery Hint Badge */}
        <div className="relative z-10 max-w-7xl mx-auto w-full flex justify-end pointer-events-none">
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border backdrop-blur-md shadow-sm ${
              isLight
                ? 'bg-white/80 border-slate-200/90 text-slate-700'
                : 'bg-slate-900/70 border-white/15 text-slate-200'
            }`}
          >
            <Sparkle className="w-3.5 h-3.5" style={{ color: activeAccent }} />
            Click / Tap Canvas for 3D Burst
          </div>
        </div>

        {/* Hero Foreground Copy */}
        <div className="relative z-10 max-w-7xl mx-auto w-full flex-1 flex flex-col justify-center pointer-events-none">
          <div className="max-w-xl">
            <div
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border mb-4 backdrop-blur-md ${badgeClass}`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {hasHover
                ? 'Light & Dark 3D Studio Engine'
                : 'Touch & Gyro 3D Engine'}
            </div>
            <h1
              className={`text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] mb-4 ${
                isLight ? 'text-slate-900' : 'text-white drop-shadow-lg'
              }`}
            >
              Spatial Web,{' '}
              <span
                className="bg-clip-text text-transparent"
                style={{
                  backgroundImage: `linear-gradient(135deg, ${
                    isLight ? palette.lightPrimary : palette.accent
                  }, ${palette.secondary})`,
                }}
              >
                Built for Touch.
              </span>
            </h1>
            <p
              className={`text-sm sm:text-lg leading-relaxed mb-6 max-w-lg ${
                isLight ? 'text-slate-600' : 'text-slate-300/90'
              }`}
            >
              {hasHover
                ? 'Click anywhere on the canvas for a 3D shockwave burst, drag to orbit, or switch between Light and Dark studio themes.'
                : 'Tap anywhere for a 3D shockwave burst, drag to orbit, pinch to zoom, or enable Gyro Tilt for motion-driven 3D.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pointer-events-auto">
              <button
                onClick={scrollToShowcase}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm text-white transition-transform active:scale-95 shadow-lg"
                style={{
                  backgroundColor: isLight ? palette.lightPrimary : palette.primary,
                }}
              >
                Explore 3D Cards
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => setInspectorOpen(true)}
                className={`min-h-[44px] inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm border backdrop-blur-md transition-colors ${
                  isLight
                    ? 'text-slate-800 bg-white/80 hover:bg-white border-slate-200 shadow-sm'
                    : 'text-white bg-white/10 hover:bg-white/15 border-white/15'
                }`}
              >
                <Code2 className="w-4 h-4" />
                Inspect TS
              </button>
            </div>
          </div>
        </div>

        {/* ====================================================================
            BOTTOM BAR: ZOOM CONTROLS + COLLAPSIBLE 3D STUDIO PANEL
           ==================================================================== */}
        <div className="relative z-20 max-w-7xl mx-auto w-full flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-3 mt-6">
          {/* Quick Zoom Controls */}
          <div
            className={`inline-flex items-center self-start gap-1 p-1 rounded-xl border backdrop-blur-xl ${
              isLight
                ? 'border-slate-200/90 bg-white/80 shadow-lg shadow-slate-900/5'
                : 'border-white/15 bg-slate-900/75'
            }`}
          >
            <button
              onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.15).toFixed(2))))}
              className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg transition-colors ${
                isLight
                  ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
              aria-label="Zoom out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoom(1.0)}
              className={`px-2.5 min-h-[40px] text-xs font-mono rounded-lg transition-colors ${
                isLight
                  ? 'text-slate-800 hover:bg-slate-100'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
              aria-label="Reset zoom"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              onClick={() => setZoom((z) => Math.min(1.85, Number((z + 0.15).toFixed(2))))}
              className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg transition-colors ${
                isLight
                  ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
              aria-label="Zoom in"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          {/* Collapsible 3D Studio Control Panel */}
          <div
            className={`w-full sm:w-96 rounded-2xl border backdrop-blur-xl overflow-hidden ${
              isLight
                ? 'border-slate-200/90 bg-white/85 shadow-xl shadow-slate-900/5'
                : 'border-white/15 bg-slate-900/80 shadow-2xl'
            }`}
          >
            <button
              onClick={() => setControlsOpen((v) => !v)}
              className={`w-full min-h-[48px] flex items-center justify-between px-4 py-3 border-b transition-colors ${
                isLight
                  ? 'border-slate-200/80 hover:bg-slate-50'
                  : 'border-white/10 hover:bg-white/5'
              }`}
            >
              <div
                className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wider ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}
              >
                <Sliders className="w-4 h-4" style={{ color: activeAccent }} />
                3D Studio Controls
              </div>
              <span
                className={`text-xs ${
                  isLight ? 'text-slate-500' : 'text-slate-400'
                }`}
              >
                {controlsOpen ? 'Hide' : 'Expand'}
              </span>
            </button>

            {controlsOpen && (
              <div className="p-4 space-y-4 max-h-[60vh] overflow-y-auto">
                {/* Shape Selector */}
                <div>
                  <label
                    className={`block text-[11px] font-semibold uppercase tracking-wider mb-2 ${
                      isLight ? 'text-slate-500' : 'text-slate-400'
                    }`}
                  >
                    Geometry (5 Shapes)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {SHAPE_OPTIONS.map((opt) => {
                      const active = shape === opt.id;
                      return (
                        <button
                          key={opt.id}
                          onClick={() => setShape(opt.id)}
                          className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium border transition-all text-left ${
                            active
                              ? isLight
                                ? `bg-slate-900 text-white border-slate-900 ring-1 ${palette.ringClass}`
                                : `bg-white/15 text-white border-white/30 ring-1 ${palette.ringClass}`
                              : isLight
                              ? 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                              : 'bg-white/[0.03] text-slate-300 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Speed & Light Direction Sliders */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      className={`flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider mb-1.5 ${
                        isLight ? 'text-slate-500' : 'text-slate-400'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        <RotateCw className="w-3 h-3" /> Speed
                      </span>
                      <span
                        className={`font-mono ${
                          isLight ? 'text-slate-900' : 'text-white'
                        }`}
                      >
                        {speed.toFixed(1)}x
                      </span>
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="3"
                      step="0.1"
                      value={speed}
                      onChange={(e) => setSpeed(parseFloat(e.target.value))}
                      className="w-full accent-sky-500 cursor-pointer"
                    />
                  </div>

                  <div>
                    <label
                      className={`flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider mb-1.5 ${
                        isLight ? 'text-slate-500' : 'text-slate-400'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        <Sun className="w-3 h-3" /> Light
                      </span>
                      <span
                        className={`font-mono ${
                          isLight ? 'text-slate-900' : 'text-white'
                        }`}
                      >
                        {lightAngle}°
                      </span>
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="360"
                      step="5"
                      value={lightAngle}
                      onChange={(e) => setLightAngle(parseInt(e.target.value, 10))}
                      className="w-full accent-sky-500 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Wireframe & Export Config Row */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setWireframe((w) => !w)}
                    className={`min-h-[42px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-all ${
                      wireframe
                        ? isLight
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white/15 text-white border-white/30'
                        : isLight
                        ? 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        : 'bg-white/[0.03] text-slate-300 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <Eye
                      className="w-3.5 h-3.5"
                      style={{ color: wireframe ? palette.accent : activeAccent }}
                    />
                    {wireframe ? 'Wireframe' : 'Solid Shaded'}
                  </button>

                  <button
                    onClick={handleExportConfig}
                    className={`min-h-[42px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-all ${
                      isLight
                        ? 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        : 'border-white/10 bg-white/[0.03] text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <Download
                      className="w-3.5 h-3.5"
                      style={{ color: activeAccent }}
                    />
                    Export JSON
                  </button>
                </div>

                {/* Palette Switcher */}
                <div>
                  <label
                    className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider mb-2 ${
                      isLight ? 'text-slate-500' : 'text-slate-400'
                    }`}
                  >
                    <Palette className="w-3 h-3" /> Studio Palette
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(Object.values(PALETTES) as ColorPalette[]).map((p) => {
                      const active = paletteId === p.id;
                      return (
                        <button
                          key={p.id}
                          onClick={() => setPaletteId(p.id)}
                          className={`min-h-[40px] flex items-center gap-2 px-2.5 py-2 rounded-lg text-[11px] font-medium border transition-all ${
                            active
                              ? isLight
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white/15 text-white border-white/30'
                              : isLight
                              ? 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                              : 'bg-white/[0.03] text-slate-300 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${p.primary}, ${p.secondary})`,
                            }}
                          />
                          <span className="truncate">{p.name.split(' ')[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ====================================================================
          ADAPTIVE 3D PERSPECTIVE TILT CARDS SHOWCASE
         ==================================================================== */}
      <section
        id="features-section"
        className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div className="max-w-2xl">
            <div
              className={`inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest mb-3 ${
                isLight ? 'text-slate-500' : 'text-slate-400'
              }`}
            >
              <Zap className="w-4 h-4" style={{ color: activeAccent }} />
              Adaptive Spatial Components
            </div>
            <h2
              className={`text-3xl sm:text-4xl font-bold tracking-tight mb-3 ${
                isLight ? 'text-slate-900' : 'text-white'
              }`}
            >
              3D Perspective Tilt Cards
            </h2>
            <p
              className={`text-sm sm:text-base leading-relaxed ${
                isLight ? 'text-slate-600' : 'text-slate-400'
              }`}
            >
              Engineered to feel just as responsive on touchscreens as on desktop—combining
              click/tap 3D ripples, mouse hover, tap-to-pop, finger-drag tilt, scroll-driven
              perspective, and gyroscope orientation.
            </p>
          </div>

          {/* Adaptive Interaction Hint Pill */}
          <div
            className={`inline-flex items-center gap-2 self-start sm:self-end px-3.5 py-2 rounded-full text-xs font-medium border shrink-0 ${badgeClass}`}
          >
            <Hand className="w-3.5 h-3.5" />
            {hasHover
              ? 'Hover or click cards • Try Gyro Tilt'
              : 'Tap, drag, or use Gyro Tilt'}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {featureCards.map((card) => (
            <TiltCard
              key={card.id}
              theme={theme}
              card={card}
              palette={palette}
              hasHover={hasHover}
              gyro={gyro}
              gyroEnabled={gyroEnabled}
            />
          ))}
        </div>
      </section>

      {/* ====================================================================
          FOOTER
         ==================================================================== */}
      <footer
        className={`relative z-10 border-t py-8 px-4 sm:px-6 lg:px-8 ${
          isLight ? 'border-slate-200/80' : 'border-white/10'
        }`}
      >
        <div
          className={`max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs ${
            isLight ? 'text-slate-500' : 'text-slate-500'
          }`}
        >
          <div>
            VectorSpace.3D — Built with React, strict TypeScript, Light/Dark Mode & 3D Click Engine.
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                setShape('torus-knot');
                setWireframe(false);
                setSpeed(1.0);
                setLightAngle(35);
                setZoom(1.0);
                showToast('3D Studio reset to defaults');
              }}
              className={`inline-flex items-center gap-1.5 transition-colors ${
                isLight
                  ? 'text-slate-600 hover:text-slate-900'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Studio
            </button>
            <button
              onClick={() => setInspectorOpen(true)}
              className={`inline-flex items-center gap-1.5 transition-colors ${
                isLight
                  ? 'text-slate-800 hover:text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" style={{ color: activeAccent }} />
              TS Inspector
            </button>
          </div>
        </div>
      </footer>

      {/* TypeScript + 3D Inspector Modal */}
      <InspectorModal
        theme={theme}
        isOpen={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        palette={palette}
      />
      <FloatingScrollButton isDark={theme === 'dark'} targetId="features-section" />
    </div>
  );
}