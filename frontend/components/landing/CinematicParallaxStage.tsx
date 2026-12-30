"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Pause, Play } from "lucide-react";

interface MeasuredSlot {
  centerX: number;
  centerY: number;
  width: number;
  height: number;
  visible: boolean;
}

const BASE_BOTTLE_W = 228;
const BASE_BOTTLE_H = 342;
const BASE_SPLASH_W = 410;
const BASE_SPLASH_H = 274;
const BASE_ICE_W = 148;
const BASE_ICE_H = 106;
const BASE_LIME_W = 122;
const BASE_LIME_H = 90;
const NAVBAR_HEIGHT = 64;

/**
 * Eight independent translucent water droplets orbiting with distinct speeds,
 * parallax depths, and float phases around the bottle.
 */
const INDEPENDENT_DROPLETS = [
  { ox: -132, oy: -82, size: 14, speed: 0.9, depth: 1.55, phase: 0.4 },
  { ox: 118, oy: -112, size: 11, speed: 1.2, depth: 1.85, phase: 1.6 },
  { ox: 152, oy: -22, size: 16, speed: 0.78, depth: 1.35, phase: 2.5 },
  { ox: -158, oy: 18, size: 10, speed: 1.35, depth: 1.95, phase: 3.3 },
  { ox: 104, oy: 94, size: 13, speed: 1.05, depth: 1.45, phase: 4.1 },
  { ox: -96, oy: 116, size: 12, speed: 0.88, depth: 1.65, phase: 5.0 },
  { ox: 42, oy: -146, size: 9, speed: 1.45, depth: 2.1, phase: 0.9 },
  { ox: -48, oy: -132, size: 10, speed: 1.15, depth: 1.7, phase: 2.1 },
];

function measureSlot(name: string): MeasuredSlot {
  if (typeof window === "undefined") {
    return { centerX: 0, centerY: 0, width: 0, height: 0, visible: false };
  }
  const el = document.querySelector<HTMLElement>(
    `[data-parallax-slot="${name}"]`
  );
  if (!el) {
    return { centerX: 0, centerY: 0, width: 0, height: 0, visible: false };
  }
  const rect = el.getBoundingClientRect();
  if (rect.width < 80 || rect.height < 80) {
    return { centerX: 0, centerY: 0, width: 0, height: 0, visible: false };
  }
  return {
    centerX: rect.left + rect.width / 2,
    centerY: rect.top + rect.height / 2,
    width: rect.width,
    height: rect.height,
    visible: true,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function clamp01(v: number): number {
  return clamp(v, 0, 1);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

function computeContentOverlap(
  cx: number,
  cy: number,
  halfW: number,
  halfH: number
): number {
  const zones = document.querySelectorAll<HTMLElement>("[data-content-zone]");
  const left = cx - halfW;
  const right = cx + halfW;
  const top = cy - halfH;
  const bottom = cy + halfH;
  const area = Math.max(1, halfW * 2 * (halfH * 2));
  let maxRatio = 0;

  zones.forEach((zone) => {
    const r = zone.getBoundingClientRect();
    if (r.bottom < NAVBAR_HEIGHT || r.top > window.innerHeight) return;
    const ox = Math.max(0, Math.min(right, r.right) - Math.max(left, r.left));
    const oy = Math.max(0, Math.min(bottom, r.bottom) - Math.max(top, r.top));
    if (ox > 0 && oy > 0) {
      maxRatio = Math.max(maxRatio, (ox * oy) / area);
    }
  });

  return maxRatio;
}

interface ParallaxContextValue {
  mounted: boolean;
  isDesktop: boolean;
  isPaused: boolean;
  reducedMotion: boolean;
}

const ParallaxContext = createContext<ParallaxContextValue>({
  mounted: false,
  isDesktop: true,
  isPaused: false,
  reducedMotion: false,
});

/**
 * Multi-layer GSAP ScrollTrigger cinematic stage:
 * - Separate Bottle, Pure Flowing Liquid Splash (animated SVG displacement filter + ripples),
 *   Ice Cubes, Lime Slice, and 8 Independent Floating Droplets with distinct physics/timelines.
 * - True per-card ScrollTrigger (`trigger: card`, `scrub`) so every card row moves strictly
 *   as it enters the viewport and freezes/reverses cleanly with scroll.
 * - Navbar-safe persistent layer (`top-16 bottom-0`) + live bounding-box collision guard.
 */
export function CinematicParallaxProvider({
  children,
  layoutVersion = 0,
}: {
  children: ReactNode;
  layoutVersion?: number;
}) {
  const bottleWrapRef = useRef<HTMLDivElement>(null);
  const splashWrapRef = useRef<HTMLDivElement>(null);
  const iceWrapRef = useRef<HTMLDivElement>(null);
  const limeWrapRef = useRef<HTMLDivElement>(null);
  const rippleWrapRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const dropletRefs = useRef<Array<HTMLDivElement | null>>([]);

  // SVG liquid displacement shader nodes
  const turbulenceRef = useRef<SVGFETurbulenceElement>(null);
  const displacementRef = useRef<SVGFEDisplacementMapElement>(null);

  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerSmoothRef = useRef({ x: 0, y: 0 });
  const pausedRef = useRef(false);

  const [mounted, setMounted] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    setMounted(true);

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktopQuery = window.matchMedia("(min-width: 1024px)");

    setReducedMotion(motionQuery.matches);
    setIsPaused(motionQuery.matches);
    setIsDesktop(desktopQuery.matches);

    const onMotion = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
      setIsPaused(e.matches);
    };
    const onDesktop = (e: MediaQueryListEvent) => setIsDesktop(e.matches);

    motionQuery.addEventListener("change", onMotion);
    desktopQuery.addEventListener("change", onDesktop);

    return () => {
      motionQuery.removeEventListener("change", onMotion);
      desktopQuery.removeEventListener("change", onDesktop);
    };
  }, []);

  // Gentle cursor parallax on non-touch desktop
  useEffect(() => {
    if (!mounted || !isDesktop || isPaused || reducedMotion) {
      pointerTargetRef.current = { x: 0, y: 0 };
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const nx = (event.clientX / window.innerWidth) * 2 - 1;
      const ny = (event.clientY / window.innerHeight) * 2 - 1;
      pointerTargetRef.current.x = clamp(nx, -1, 1);
      pointerTargetRef.current.y = clamp(ny, -1, 1);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", handlePointerMove);
  }, [mounted, isDesktop, isPaused, reducedMotion]);

  // Master GSAP matchMedia: Individual Per-Card ScrollTriggers + Independent Liquid/Bottle Timelines
  useEffect(() => {
    if (!mounted) return;

    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    /**
     * Attaches an INDIVIDUAL ScrollTrigger (`trigger: card`, `scrub: 0.85`) to every
     * card element so Row 1 moves when Row 1 enters, Row 2 waits until Row 2 enters, etc.
     * Stops instantly when scroll stops; reverses cleanly on upward scroll.
     */
    const attachIndividualCardTriggers = (desktopMode: boolean) => {
      const cards = gsap.utils.toArray<HTMLElement>("[data-card-individual]");

      cards.forEach((card) => {
        const group = card.dataset.cardGroup || "default";
        const col = Number(card.dataset.cardCol || "0");

        let fromX = 0;
        let fromY = desktopMode ? 32 : 22;

        if (desktopMode) {
          if (group === "category") {
            // Bottle sits LEFT -> Category cards glide individually from right/diagonal into place
            fromX = col === 0 ? 34 : 58;
            fromY = col === 0 ? 24 : 36;
          } else if (group === "location") {
            // Bottle sits RIGHT -> Location cards glide individually from left/diagonal into place
            fromX = col === 0 ? -48 : -22;
            fromY = col === 0 ? 26 : 38;
          } else if (group === "stat") {
            fromX = (col - 1) * 22;
            fromY = 26;
          } else if (group === "showcase") {
            fromX = -26;
            fromY = 20 + col * 8;
          }
        } else {
          fromX = col % 2 === 0 ? -12 : 12;
          fromY = 22;
        }

        // Slight start/end offset between columns in the same row
        const colSlot = col % 3;
        const startOffset = 95 - colSlot * 3;
        const endOffset = 65 - colSlot * 4;

        gsap.fromTo(
          card,
          {
            x: fromX,
            y: fromY,
            scale: 0.94,
            opacity: 0.22,
          },
          {
            x: 0,
            y: 0,
            scale: 1,
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: card,
              start: `top ${startOffset}%`,
              end: `top ${endOffset}%`,
              scrub: 0.85,
              invalidateOnRefresh: true,
            },
          }
        );
      });
    };

    // =========================================================================
    // DESKTOP (>= 1024px) & MOTION ENABLED
    // =========================================================================
    mm.add(
      "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
      () => {
        attachIndividualCardTriggers(true);

        const bottleEl = bottleWrapRef.current;
        const splashEl = splashWrapRef.current;
        const iceEl = iceWrapRef.current;
        const limeEl = limeWrapRef.current;
        const rippleEl = rippleWrapRef.current;
        const glowEl = glowRef.current;

        if (!bottleEl || !splashEl || !iceEl || !limeEl) return;

        let slots = {
          hero: measureSlot("hero"),
          categories: measureSlot("categories"),
          locations: measureSlot("locations"),
          map: measureSlot("map"),
        };

        const refreshSlots = () => {
          slots = {
            hero: measureSlot("hero"),
            categories: measureSlot("categories"),
            locations: measureSlot("locations"),
            map: measureSlot("map"),
          };
        };

        // Independent target channels for Bottle, Pure Liquid Splash, Ice Cubes, and Lime Slice
        const desired = {
          bx: 0,
          by: 0,
          bScale: 1,
          bRot: 11,
          bOpacity: 1,

          sx: 0,
          sy: 0,
          sScale: 1,
          sScaleX: 1,
          sScaleY: 1,
          sRot: -4,
          sOpacity: 0.96,

          ix: 0,
          iy: 0,
          iScale: 1,
          iRot: -8,
          iOpacity: 0.96,

          lx: 0,
          ly: 0,
          lScale: 1,
          lRot: 8,
          lOpacity: 0.96,

          gx: 0,
          gy: 0,
          gOpacity: 0.6,
        };

        const current = { ...desired };
        let initialized = false;
        let lastScrollY = window.scrollY;
        let scrollVelocity = 0;
        let animTime = 0;
        let smoothDispScale = 6;

        const evaluateTargets = () => {
          const vw = window.innerWidth || 1440;
          const vh = window.innerHeight || 900;
          const stageH = vh - NAVBAR_HEIGHT;
          const midY = stageH * 0.5;

          const sHero = slots.hero;
          const sCat = slots.categories;
          const sLoc = slots.locations;
          const sMap = slots.map;

          const categoriesEl = document.querySelector<HTMLElement>(
            "#categories-section"
          );
          const locationsEl = document.querySelector<HTMLElement>(
            "#locations-section"
          );
          const mapEl = document.querySelector<HTMLElement>("#map-section");
          const benefitsEl =
            document.querySelector<HTMLElement>("#benefits-section");

          // --- TIMELINE A: BOTTLE ---
          let targetX = sHero.visible ? sHero.centerX : vw * 0.74;
          let targetY = midY + 4;
          let slotW = sHero.visible ? sHero.width : vw * 0.38;
          let bottleScale = vw >= 1280 ? 0.96 : 0.84;
          let bottleRot = 12;
          let bottleOpacity = 1;

          // --- TIMELINE B: LIQUID WATER SPLASH + ICE + LIME (Independent progress & motion!) ---
          let splashOffX = -16;
          let splashOffY = 54;
          let splashRot = -3;
          let splashScaleMul = 0.96;
          let splashStretchX = 1.0;
          let splashStretchY = 1.0;
          let splashOpacity = 0.94;

          let iceOffX = -114;
          let iceOffY = 112;
          let iceRot = -7;

          let limeOffX = 112;
          let limeOffY = 104;
          let limeRot = 9;

          // Stage 2: Categories (Bottle glides LEFT; Liquid swirls earlier & wider)
          if (categoriesEl) {
            const catTop = categoriesEl.getBoundingClientRect().top;
            const pBottleCat = smoothstep((vh * 0.92 - catTop) / (vh * 0.62));
            const pWaterCat = smoothstep((vh * 0.98 - catTop) / (vh * 0.52));

            const catX = sCat.visible ? sCat.centerX : vw * 0.24;
            const catW = sCat.visible ? sCat.width : vw * 0.32;

            targetX = lerp(targetX, catX, pBottleCat);
            slotW = lerp(slotW, catW, pBottleCat);
            targetY = lerp(targetY, midY + 8, pBottleCat);
            bottleScale = lerp(
              bottleScale,
              vw >= 1280 ? 0.9 : 0.78,
              pBottleCat
            );
            bottleRot = lerp(bottleRot, -10, pBottleCat);

            // Liquid expands slightly mid-swing then wraps opposite curve around bottle
            const swingWave = Math.sin(pWaterCat * Math.PI);
            splashOffX = lerp(splashOffX, 18, pWaterCat);
            splashOffY = lerp(splashOffY, 44, pWaterCat) - swingWave * 16;
            splashRot = lerp(splashRot, 14, pWaterCat);
            splashScaleMul = lerp(splashScaleMul, 0.9, pWaterCat);
            splashStretchX = 1 + swingWave * 0.06;
            splashStretchY = 1 - swingWave * 0.04;

            // Ice & Lime tumble independently
            iceOffX = lerp(iceOffX, -88, pWaterCat);
            iceOffY = lerp(iceOffY, 102, pWaterCat) + swingWave * 14;
            iceRot = lerp(iceRot, 18, pWaterCat);

            limeOffX = lerp(limeOffX, 102, pWaterCat);
            limeOffY = lerp(limeOffY, 82, pWaterCat) - swingWave * 18;
            limeRot = lerp(limeRot, -16, pWaterCat);
          }

          // Stage 3: Verified Locations (Bottle glides RIGHT; Location Cards shift LEFT individually)
          if (locationsEl) {
            const locRect = locationsEl.getBoundingClientRect();
            const pBottleLoc = smoothstep(
              (vh * 0.94 - locRect.top) / (vh * 0.6)
            );
            const pWaterLoc = smoothstep(
              (vh * 0.99 - locRect.top) / (vh * 0.52)
            );

            const locX = sLoc.visible ? sLoc.centerX : vw * 0.78;
            const locW = sLoc.visible ? sLoc.width : vw * 0.28;

            targetX = lerp(targetX, locX, pBottleLoc);
            slotW = lerp(slotW, locW, pBottleLoc);
            targetY = lerp(targetY, midY + 6, pBottleLoc);
            bottleScale = lerp(
              bottleScale,
              vw >= 1280 ? 0.84 : 0.74,
              pBottleLoc
            );
            bottleRot = lerp(bottleRot, 9, pBottleLoc);

            const locTravel = clamp01(
              (vh * 0.26 - locRect.top) / Math.max(1, locRect.height - vh * 0.4)
            );
            bottleRot += locTravel * 5;
            targetY += Math.sin(locTravel * Math.PI) * 14;

            const swingWave = Math.sin(pWaterLoc * Math.PI);
            splashOffX = lerp(splashOffX, -20, pWaterLoc);
            splashOffY =
              lerp(splashOffY, 48, pWaterLoc) - locTravel * 22 - swingWave * 12;
            splashRot = lerp(splashRot, -12 - locTravel * 10, pWaterLoc);
            splashScaleMul = lerp(splashScaleMul, 0.82, pWaterLoc);
            splashStretchX = 1 + swingWave * 0.05;
            splashStretchY = 1 - swingWave * 0.03;
            splashOpacity = lerp(splashOpacity, 0.84, pWaterLoc);

            iceOffX = lerp(iceOffX, -98, pWaterLoc) + locTravel * 12;
            iceOffY = lerp(iceOffY, 96, pWaterLoc) - locTravel * 18;
            iceRot = lerp(iceRot, -14 - locTravel * 18, pWaterLoc);

            limeOffX = lerp(limeOffX, 94, pWaterLoc) - locTravel * 14;
            limeOffY = lerp(limeOffY, 86, pWaterLoc) + locTravel * 16;
            limeRot = lerp(limeRot, 14 + locTravel * 22, pWaterLoc);
          }

          // Stage 4: Map Preview (Bottle & liquid shrink gracefully into Right XL safe lane or fade on <1280px)
          if (mapEl) {
            const mapTop = mapEl.getBoundingClientRect().top;
            const pMap = smoothstep((vh * 0.92 - mapTop) / (vh * 0.54));

            if (sMap.visible) {
              targetX = lerp(targetX, sMap.centerX, pMap);
              slotW = lerp(slotW, sMap.width, pMap);
              targetY = lerp(targetY, midY + 12, pMap);
              bottleScale = lerp(bottleScale, 0.64, pMap);
              bottleRot = lerp(bottleRot, 7, pMap);

              splashOffX = lerp(splashOffX, -8, pMap);
              splashOffY = lerp(splashOffY, 32, pMap);
              splashRot = lerp(splashRot, 8, pMap);
              splashScaleMul = lerp(splashScaleMul, 0.62, pMap);
              splashOpacity = lerp(splashOpacity, 0.62, pMap);

              iceOffX = lerp(iceOffX, -66, pMap);
              iceOffY = lerp(iceOffY, 72, pMap);
              limeOffX = lerp(limeOffX, 66, pMap);
              limeOffY = lerp(limeOffY, 64, pMap);
            } else {
              bottleOpacity = lerp(bottleOpacity, 0, pMap);
              splashOpacity = lerp(splashOpacity, 0, pMap);
              bottleScale = lerp(bottleScale, 0.48, pMap);
              targetY = lerp(targetY, midY + 46, pMap);
            }
          }

          // Stage 5: Smoothly fade out before Interactive Feature Showcase & Footer
          if (benefitsEl) {
            const benTop = benefitsEl.getBoundingClientRect().top;
            const pExit = smoothstep((vh * 0.98 - benTop) / (vh * 0.42));
            bottleOpacity = lerp(bottleOpacity, 0, pExit);
            splashOpacity = lerp(splashOpacity, 0, pExit);
            bottleScale = lerp(bottleScale, 0.42, pExit);
            targetY = lerp(targetY, midY + 90, pExit);
          }

          // Strict bounding-box clamping inside slot & navbar-safe stage
          const maxScaleBySlotW = (slotW * 0.84) / BASE_BOTTLE_W;
          const maxScaleByStageH = (stageH * 0.7) / BASE_BOTTLE_H;
          const safeBottleScale = clamp(
            Math.min(bottleScale, maxScaleBySlotW, maxScaleByStageH),
            0.34,
            1.05
          );

          const halfBW = (BASE_BOTTLE_W * safeBottleScale) / 2;
          const halfBH = (BASE_BOTTLE_H * safeBottleScale) / 2;
          const clampedX = clamp(targetX, halfBW + 16, vw - halfBW - 16);
          const clampedY = clamp(targetY, halfBH + 22, stageH - halfBH - 22);

          // Live collision guard against visible content zones
          const overlap = computeContentOverlap(
            clampedX,
            clampedY + NAVBAR_HEIGHT,
            halfBW * 0.88,
            halfBH * 0.85
          );
          const collisionMul =
            overlap > 0.08 ? clamp(1 - (overlap - 0.08) * 1.45, 0.2, 1) : 1;

          const maxSplashBySlot = (slotW * 1.16) / BASE_SPLASH_W;
          const safeSplashScale = clamp(
            Math.min(safeBottleScale * splashScaleMul, maxSplashBySlot),
            0.3,
            1.0
          );

          desired.bx = clampedX;
          desired.by = clampedY;
          desired.bScale = safeBottleScale;
          desired.bRot = bottleRot;
          desired.bOpacity = bottleOpacity * collisionMul;

          desired.sx = clamp(
            clampedX + splashOffX * safeBottleScale,
            (BASE_SPLASH_W * safeSplashScale) / 2 - 24,
            vw - (BASE_SPLASH_W * safeSplashScale) / 2 + 24
          );
          desired.sy = clamp(
            clampedY + splashOffY * safeBottleScale,
            (BASE_SPLASH_H * safeSplashScale) / 2 + 12,
            stageH - (BASE_SPLASH_H * safeSplashScale) / 2 - 8
          );
          desired.sScale = safeSplashScale;
          desired.sScaleX = splashStretchX;
          desired.sScaleY = splashStretchY;
          desired.sRot = splashRot;
          desired.sOpacity = splashOpacity * collisionMul;

          desired.ix = clampedX + iceOffX * safeBottleScale;
          desired.iy = clampedY + iceOffY * safeBottleScale;
          desired.iScale = safeSplashScale * 0.94;
          desired.iRot = iceRot;
          desired.iOpacity = splashOpacity * collisionMul;

          desired.lx = clampedX + limeOffX * safeBottleScale;
          desired.ly = clampedY + limeOffY * safeBottleScale;
          desired.lScale = safeSplashScale * 0.92;
          desired.lRot = limeRot;
          desired.lOpacity = splashOpacity * collisionMul;

          desired.gx = clampedX;
          desired.gy = clampedY;
          desired.gOpacity = bottleOpacity * 0.58;

          if (!initialized) {
            Object.assign(current, desired);
            initialized = true;
          }
        };

        const tick = (_time: number, deltaMs: number) => {
          const dt = Math.min(deltaMs / 1000, 0.05);
          const paused = pausedRef.current;

          if (!paused) {
            animTime += dt;
          }

          // Measure scroll velocity to energize the liquid distortion subtly during scrolling
          const nowY = window.scrollY;
          const rawVel = Math.abs(nowY - lastScrollY);
          lastScrollY = nowY;
          scrollVelocity = lerp(
            scrollVelocity,
            Math.min(1, rawVel / 42),
            0.14
          );

          pointerSmoothRef.current.x = lerp(
            pointerSmoothRef.current.x,
            pointerTargetRef.current.x,
            0.08
          );
          pointerSmoothRef.current.y = lerp(
            pointerSmoothRef.current.y,
            pointerTargetRef.current.y,
            0.08
          );

          // Distinct inertia curves per layer so elements feel genuinely physically separate!
          current.bx = lerp(current.bx, desired.bx, 0.12);
          current.by = lerp(current.by, desired.by, 0.12);
          current.bScale = lerp(current.bScale, desired.bScale, 0.12);
          current.bRot = lerp(current.bRot, desired.bRot, 0.12);
          current.bOpacity = lerp(current.bOpacity, desired.bOpacity, 0.12);

          current.sx = lerp(current.sx, desired.sx, 0.085);
          current.sy = lerp(current.sy, desired.sy, 0.085);
          current.sScale = lerp(current.sScale, desired.sScale, 0.085);
          current.sScaleX = lerp(current.sScaleX, desired.sScaleX, 0.085);
          current.sScaleY = lerp(current.sScaleY, desired.sScaleY, 0.085);
          current.sRot = lerp(current.sRot, desired.sRot, 0.085);
          current.sOpacity = lerp(current.sOpacity, desired.sOpacity, 0.1);

          // Ice has heavier buoyancy lag (0.068)
          current.ix = lerp(current.ix, desired.ix, 0.068);
          current.iy = lerp(current.iy, desired.iy, 0.068);
          current.iScale = lerp(current.iScale, desired.iScale, 0.075);
          current.iRot = lerp(current.iRot, desired.iRot, 0.068);
          current.iOpacity = lerp(current.iOpacity, desired.iOpacity, 0.1);

          // Lime has crisp buoyant drift (0.078)
          current.lx = lerp(current.lx, desired.lx, 0.078);
          current.ly = lerp(current.ly, desired.ly, 0.078);
          current.lScale = lerp(current.lScale, desired.lScale, 0.08);
          current.lRot = lerp(current.lRot, desired.lRot, 0.078);
          current.lOpacity = lerp(current.lOpacity, desired.lOpacity, 0.1);

          current.gx = lerp(current.gx, desired.gx, 0.07);
          current.gy = lerp(current.gy, desired.gy, 0.07);
          current.gOpacity = lerp(current.gOpacity, desired.gOpacity, 0.08);

          const px = pointerSmoothRef.current.x;
          const py = pointerSmoothRef.current.y;
          const t = animTime;

          // Update SVG Liquid Surface Displacement Shader (organic flowing water, never harsh)
          if (turbulenceRef.current && displacementRef.current) {
            const bfX = (0.01 + Math.sin(t * 0.72) * 0.0022).toFixed(4);
            const bfY = (0.02 + Math.cos(t * 0.58) * 0.0028).toFixed(4);
            const targetDisp = paused ? 0 : 5.2 + scrollVelocity * 8.5;
            smoothDispScale = lerp(smoothDispScale, targetDisp, 0.12);
            turbulenceRef.current.setAttribute("baseFrequency", `${bfX} ${bfY}`);
            displacementRef.current.setAttribute(
              "scale",
              smoothDispScale.toFixed(2)
            );
          }

          // Bottle transform (gentle float + pointer)
          const bottleBob = Math.sin(t * 1.65) * 9;
          const bottleSway = Math.cos(t * 1.15) * 1.5;
          bottleEl.style.transform = `translate3d(${(current.bx + px * 12).toFixed(1)}px, ${(current.by + bottleBob + py * 9).toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(current.bRot + bottleSway + px * 2.2).toFixed(2)}deg) scale(${current.bScale.toFixed(3)})`;
          bottleEl.style.opacity = current.bOpacity.toFixed(3);
          bottleEl.style.visibility =
            current.bOpacity < 0.015 ? "hidden" : "visible";

          // Pure Liquid Splash transform (counter-phase organic morph + liquid breathing)
          const splashBob = Math.sin(t * 1.25 + 1.4) * 11;
          const splashDriftX = Math.cos(t * 0.95) * 7;
          const liquidMorphX = current.sScaleX + Math.sin(t * 1.4) * 0.022;
          const liquidMorphY = current.sScaleY + Math.cos(t * 1.2) * 0.022;
          splashEl.style.transform = `translate3d(${(current.sx + splashDriftX - px * 20).toFixed(1)}px, ${(current.sy + splashBob - py * 13).toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(current.sRot + Math.sin(t * 0.85) * 2.4 - px * 3.5).toFixed(2)}deg) scale(${(current.sScale * liquidMorphX).toFixed(3)}, ${(current.sScale * liquidMorphY).toFixed(3)})`;
          splashEl.style.opacity = current.sOpacity.toFixed(3);
          splashEl.style.visibility =
            current.sOpacity < 0.015 ? "hidden" : "visible";

          // Independent Ice Cubes transform
          const iceBob = Math.sin(t * 1.35 + 2.6) * 10;
          const iceRock = Math.cos(t * 0.9 + 0.8) * 4.2;
          iceEl.style.transform = `translate3d(${(current.ix - px * 24).toFixed(1)}px, ${(current.iy + iceBob - py * 15).toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(current.iRot + iceRock).toFixed(2)}deg) scale(${current.iScale.toFixed(3)})`;
          iceEl.style.opacity = current.iOpacity.toFixed(3);
          iceEl.style.visibility =
            current.iOpacity < 0.015 ? "hidden" : "visible";

          // Independent Fresh Lime Slice transform
          const limeBob = Math.sin(t * 1.55 + 4.1) * 12;
          const limeTilt = Math.sin(t * 1.1 + 1.2) * 5.0;
          limeEl.style.transform = `translate3d(${(current.lx - px * 28).toFixed(1)}px, ${(current.ly + limeBob - py * 16).toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(current.lRot + limeTilt).toFixed(2)}deg) scale(${current.lScale.toFixed(3)})`;
          limeEl.style.opacity = current.lOpacity.toFixed(3);
          limeEl.style.visibility =
            current.lOpacity < 0.015 ? "hidden" : "visible";

          // Subtle Concentric Ripple Center
          if (rippleEl) {
            rippleEl.style.transform = `translate3d(${current.sx.toFixed(1)}px, ${(current.sy + 38 * current.bScale).toFixed(1)}px, 0) translate(-50%, -50%) scale(${current.bScale.toFixed(3)})`;
            rippleEl.style.opacity = (current.sOpacity * 0.7).toFixed(3);
            rippleEl.style.visibility =
              current.sOpacity < 0.02 ? "hidden" : "visible";
          }

          // 8 Independent Floating Water Droplets (individual speeds & parallax depths!)
          INDEPENDENT_DROPLETS.forEach((drop, idx) => {
            const node = dropletRefs.current[idx];
            if (!node) return;
            const orbitX = Math.cos(t * drop.speed + drop.phase) * 14;
            const orbitY = Math.sin(t * drop.speed * 1.15 + drop.phase) * 18;
            const scrollFloatY = -scrollVelocity * 18 * drop.depth;
            const dx =
              current.bx +
              drop.ox * current.bScale +
              orbitX -
              px * 16 * drop.depth;
            const dy =
              current.by +
              drop.oy * current.bScale +
              orbitY +
              scrollFloatY -
              py * 12 * drop.depth;
            const dropScale =
              current.bScale * (0.92 + Math.sin(t * drop.speed + drop.phase) * 0.14);
            node.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${dropScale.toFixed(3)})`;
            node.style.opacity = (current.sOpacity * 0.85).toFixed(3);
            node.style.visibility =
              current.sOpacity < 0.02 ? "hidden" : "visible";
          });

          if (glowEl) {
            glowEl.style.transform = `translate3d(${current.gx.toFixed(1)}px, ${current.gy.toFixed(1)}px, 0) translate(-50%, -50%)`;
            glowEl.style.opacity = current.gOpacity.toFixed(3);
          }
        };

        const rootEl =
          document.querySelector<HTMLElement>("#landing-scroll-root") ??
          document.body;

        ScrollTrigger.create({
          trigger: rootEl,
          start: "top top",
          end: "bottom bottom",
          onRefresh: () => {
            refreshSlots();
            evaluateTargets();
          },
          onUpdate: () => {
            evaluateTargets();
          },
        });

        refreshSlots();
        evaluateTargets();
        gsap.ticker.add(tick);

        const onResize = () => {
          refreshSlots();
          ScrollTrigger.refresh();
        };
        window.addEventListener("resize", onResize);

        return () => {
          gsap.ticker.remove(tick);
          window.removeEventListener("resize", onResize);
        };
      }
    );

    // =========================================================================
    // TABLET & SMARTPHONE (< 1024px) & MOTION ENABLED: Per-Card Vertical Scrub
    // =========================================================================
    mm.add(
      "(max-width: 1023px) and (prefers-reduced-motion: no-preference)",
      () => {
        attachIndividualCardTriggers(false);
      }
    );

    return () => {
      mm.revert();
    };
  }, [mounted, layoutVersion]);

  return (
    <ParallaxContext.Provider
      value={{ mounted, isDesktop, isPaused, reducedMotion }}
    >
      {/* Persistent Desktop Multi-Layer Parallax & Liquid Shader Stage strictly BELOW Navbar */}
      {mounted && isDesktop && !reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-16 bottom-0 z-10 overflow-hidden"
        >
          {/* SVG Liquid Displacement Filter (animates water splash organically) */}
          <svg
            className="pointer-events-none absolute h-0 w-0"
            aria-hidden="true"
          >
            <defs>
              <filter
                id="rf-liquid-flow"
                x="-12%"
                y="-12%"
                width="124%"
                height="124%"
              >
                <feTurbulence
                  ref={turbulenceRef}
                  type="fractalNoise"
                  baseFrequency="0.01 0.02"
                  numOctaves="2"
                  seed="4"
                  result="liquidNoise"
                />
                <feDisplacementMap
                  ref={displacementRef}
                  in="SourceGraphic"
                  in2="liquidNoise"
                  scale="6"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>
            </defs>
          </svg>

          {/* Layer 0: Turquoise Studio Aura */}
          <div
            ref={glowRef}
            className="absolute top-0 left-0 h-[360px] w-[360px] rounded-full bg-[radial-gradient(circle,rgba(19,184,166,0.26)_0%,rgba(8,125,112,0.09)_50%,rgba(6,59,56,0)_74%)] blur-2xl will-change-transform"
          />

          {/* Layer 1: Subtle Concentric Liquid Ripples */}
          <div
            ref={rippleWrapRef}
            className="absolute top-0 left-0 h-[140px] w-[280px] will-change-transform"
          >
            <div
              className={`rf-liquid-ripple absolute inset-0 rounded-full border border-[#5EEAD4]/35 ${isPaused ? "rf-anim-paused" : ""}`}
            />
            <div
              className={`rf-liquid-ripple rf-liquid-ripple-delayed absolute inset-4 rounded-full border border-white/25 ${isPaused ? "rf-anim-paused" : ""}`}
            />
          </div>

          {/* Layer 2: Pure Flowing Liquid Water Splash (with live SVG liquid displacement filter) */}
          <div
            ref={splashWrapRef}
            style={{ width: BASE_SPLASH_W, height: BASE_SPLASH_H }}
            className="absolute top-0 left-0 will-change-transform"
          >
            <picture>
              <source
                srcSet="/images/refillmap-splash-pure.webp"
                type="image/webp"
              />
              <img
                src="/images/refillmap-splash-pure.png"
                alt=""
                width={1150}
                height={767}
                fetchPriority="high"
                decoding="async"
                style={{ filter: "url(#rf-liquid-flow)" }}
                className="h-full w-full object-contain drop-shadow-[0_14px_24px_rgba(4,39,37,0.22)] select-none"
              />
            </picture>
          </div>

          {/* Layer 3: Independent Matte White RefillMap Bottle */}
          <div
            ref={bottleWrapRef}
            style={{ width: BASE_BOTTLE_W, height: BASE_BOTTLE_H }}
            className="absolute top-0 left-0 will-change-transform"
          >
            <picture>
              <source
                srcSet="/images/refillmap-bottle.webp"
                type="image/webp"
              />
              <img
                src="/images/refillmap-bottle.png"
                alt=""
                width={767}
                height={1150}
                fetchPriority="high"
                decoding="async"
                className="h-full w-full object-contain drop-shadow-[0_24px_34px_rgba(4,39,37,0.34)] select-none"
              />
            </picture>
          </div>

          {/* Layer 4: Independent Crystal Ice Cubes */}
          <div
            ref={iceWrapRef}
            style={{ width: BASE_ICE_W, height: BASE_ICE_H }}
            className="absolute top-0 left-0 will-change-transform"
          >
            <picture>
              <source srcSet="/images/refillmap-ice.webp" type="image/webp" />
              <img
                src="/images/refillmap-ice.png"
                alt=""
                width={435}
                height={309}
                fetchPriority="high"
                decoding="async"
                className="h-full w-full object-contain drop-shadow-[0_14px_20px_rgba(4,39,37,0.24)] select-none"
              />
            </picture>
          </div>

          {/* Layer 5: Independent Fresh Lime Slice */}
          <div
            ref={limeWrapRef}
            style={{ width: BASE_LIME_W, height: BASE_LIME_H }}
            className="absolute top-0 left-0 will-change-transform"
          >
            <picture>
              <source srcSet="/images/refillmap-lime.webp" type="image/webp" />
              <img
                src="/images/refillmap-lime.png"
                alt=""
                width={370}
                height={275}
                fetchPriority="high"
                decoding="async"
                className="h-full w-full object-contain drop-shadow-[0_14px_20px_rgba(4,39,37,0.24)] select-none"
              />
            </picture>
          </div>

          {/* Layer 6: 8 Independent Translucent Floating Water Droplets */}
          {INDEPENDENT_DROPLETS.map((drop, idx) => (
            <div
              key={idx}
              ref={(el) => {
                dropletRefs.current[idx] = el;
              }}
              style={{ width: drop.size, height: drop.size }}
              className="absolute top-0 left-0 rounded-full border border-white/55 bg-[radial-gradient(circle_at_32%_28%,rgba(255,255,255,0.92)_0%,rgba(153,246,228,0.52)_45%,rgba(19,184,166,0.22)_100%)] shadow-[0_4px_12px_rgba(6,59,56,0.22)] will-change-transform"
            />
          ))}
        </div>
      )}

      {children}

      {/* Minimal Pause/Play Control (WCAG 2.2.2) */}
      {mounted && !reducedMotion && (
        <button
          type="button"
          onClick={() => setIsPaused((prev) => !prev)}
          aria-label={isPaused ? "Putar animasi" : "Jeda animasi"}
          title={isPaused ? "Putar animasi" : "Jeda animasi"}
          className="fixed right-3 bottom-3 z-30 inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-[#063B38]/90 px-2.5 text-[11px] font-medium text-white opacity-90 backdrop-blur-md transition-colors hover:border-[#13B8A6] hover:bg-[#087D70] hover:opacity-100 sm:right-4 sm:bottom-4 sm:px-3"
        >
          {isPaused ? (
            <>
              <Play className="h-3.5 w-3.5 sm:h-3 sm:w-3" aria-hidden="true" />
              <span className="hidden sm:inline">Putar Animasi</span>
            </>
          ) : (
            <>
              <Pause className="h-3.5 w-3.5 sm:h-3 sm:w-3" aria-hidden="true" />
              <span className="hidden sm:inline">Jeda Animasi</span>
            </>
          )}
        </button>
      )}
    </ParallaxContext.Provider>
  );
}

/**
 * Hero right-side safe area slot (`data-parallax-slot="hero"`).
 * - Desktop + motion: open transparent safe space for the persistent layered showcase.
 * - Reduced motion / initial SSR: single `refillmap-composition` fallback.
 * - Tablet & Mobile (< 1024px) with motion: independent floating bottle, splash, ice & lime inline in Hero.
 */
export function HeroParallaxSlot() {
  const { mounted, isDesktop, isPaused, reducedMotion } =
    useContext(ParallaxContext);
  const mobileBottleRef = useRef<HTMLDivElement>(null);
  const mobileSplashRef = useRef<HTMLDivElement>(null);
  const mobileIceRef = useRef<HTMLDivElement>(null);
  const mobileLimeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mounted || isDesktop || reducedMotion) return;
    const bEl = mobileBottleRef.current;
    const sEl = mobileSplashRef.current;
    const iEl = mobileIceRef.current;
    const lEl = mobileLimeRef.current;
    if (!bEl || !sEl || !iEl || !lEl) return;

    const tweens = [
      gsap.to(bEl, {
        y: -9,
        rotation: 12,
        duration: 3.4,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      }),
      gsap.to(sEl, {
        y: 9,
        rotation: -4,
        scaleX: 1.03,
        scaleY: 0.98,
        duration: 4.2,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      }),
      gsap.to(iEl, {
        y: -7,
        rotation: 6,
        duration: 3.9,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      }),
      gsap.to(lEl, {
        y: 10,
        rotation: -7,
        duration: 4.6,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      }),
    ];

    if (isPaused) {
      tweens.forEach((tw) => tw.pause());
    }

    return () => {
      tweens.forEach((tw) => tw.kill());
    };
  }, [mounted, isDesktop, isPaused, reducedMotion]);

  const showStaticComposition = !mounted || reducedMotion;
  const showMobileLayered = mounted && !isDesktop && !reducedMotion;

  return (
    <div
      data-parallax-slot="hero"
      className="relative flex h-[310px] w-full items-center justify-center sm:h-[370px] lg:h-[450px]"
    >
      {showStaticComposition && (
        <picture className="relative z-10 flex h-full w-full items-center justify-center">
          <source
            srcSet="/images/refillmap-composition.webp"
            type="image/webp"
          />
          <img
            src="/images/refillmap-composition.png"
            alt="Botol minum RefillMap dengan percikan air segar"
            width={1100}
            height={825}
            fetchPriority="high"
            decoding="async"
            className="h-[92%] w-auto max-w-full object-contain drop-shadow-[0_24px_34px_rgba(4,39,37,0.34)] select-none"
          />
        </picture>
      )}

      {showMobileLayered && (
        <div className="relative flex h-full w-full max-w-[360px] items-center justify-center">
          <div
            ref={mobileSplashRef}
            className="pointer-events-none absolute inset-x-0 bottom-4 mx-auto flex h-[70%] w-[94%] items-center justify-center will-change-transform"
          >
            <picture>
              <source
                srcSet="/images/refillmap-splash-pure.webp"
                type="image/webp"
              />
              <img
                src="/images/refillmap-splash-pure.png"
                alt=""
                width={1150}
                height={767}
                fetchPriority="high"
                decoding="async"
                className="h-full w-full object-contain select-none"
              />
            </picture>
          </div>

          <div
            ref={mobileBottleRef}
            style={{ transform: "rotate(9deg)" }}
            className="pointer-events-none relative z-10 flex h-[84%] w-auto items-center justify-center will-change-transform"
          >
            <picture>
              <source
                srcSet="/images/refillmap-bottle.webp"
                type="image/webp"
              />
              <img
                src="/images/refillmap-bottle.png"
                alt="Botol minum RefillMap"
                width={767}
                height={1150}
                fetchPriority="high"
                decoding="async"
                className="h-full w-auto object-contain drop-shadow-[0_20px_30px_rgba(4,39,37,0.34)] select-none"
              />
            </picture>
          </div>

          <div
            ref={mobileIceRef}
            className="pointer-events-none absolute bottom-5 left-3 z-20 w-24 will-change-transform"
          >
            <picture>
              <source srcSet="/images/refillmap-ice.webp" type="image/webp" />
              <img
                src="/images/refillmap-ice.png"
                alt=""
                width={435}
                height={309}
                fetchPriority="high"
                decoding="async"
                className="h-auto w-full object-contain select-none"
              />
            </picture>
          </div>

          <div
            ref={mobileLimeRef}
            className="pointer-events-none absolute right-3 bottom-6 z-20 w-20 will-change-transform"
          >
            <picture>
              <source srcSet="/images/refillmap-lime.webp" type="image/webp" />
              <img
                src="/images/refillmap-lime.png"
                alt=""
                width={370}
                height={275}
                fetchPriority="high"
                decoding="async"
                className="h-auto w-full object-contain select-none"
              />
            </picture>
          </div>
        </div>
      )}
    </div>
  );
}
