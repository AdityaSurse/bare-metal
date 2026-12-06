"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DEPTH_MARKERS } from "@/lib/markers";
import { formatDepth, zoneForDepth } from "@/lib/scoring";
import { useSettingsStore } from "@/lib/settings/settings";
import { ZONE_VISUALS } from "@/lib/zones";
import { DescentParticles } from "./DescentParticles";
import { DescentVolt } from "./DescentVolt";

export interface DescentProps {
  depthNm: number;
  surfaceMode?: boolean;
  showVolt?: boolean;
}

const STIFFNESS = 120;
const DAMPING = 20;

function depthToProgress(depthNm: number): number {
  const clamped = Math.min(Math.max(depthNm, 0.1), 10000);
  return Math.min(
    Math.max(Math.log10(10000 / clamped) / Math.log10(10000 / 0.1), 0),
    1
  );
}

export function Descent({
  depthNm,
  surfaceMode = false,
  showVolt = true,
}: DescentProps) {
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);
  const reducedMotionOverride = useSettingsStore(
    (s) => s.reducedMotionOverride
  );
  const reducedMotion = systemReducedMotion || reducedMotionOverride;

  const currentZoneIndex = useMemo(() => {
    if (surfaceMode) return 0;
    return Math.min(8, Math.max(0, zoneForDepth(depthNm).zone - 1));
  }, [depthNm, surfaceMode]);

  const [maxLoadedZone, setMaxLoadedZone] = useState<number>(currentZoneIndex);

  useEffect(() => {
    setMaxLoadedZone((prev) => Math.max(prev, currentZoneIndex));
  }, [currentZoneIndex]);

  // Preload only the immediate next zone SVG as the player descends.
  useEffect(() => {
    const nextIdx = currentZoneIndex + 1;
    if (nextIdx >= ZONE_VISUALS.length) return;
    const preloader = new window.Image();
    preloader.src = ZONE_VISUALS[nextIdx].asset;
  }, [currentZoneIndex]);

  const gradientLayerRef = useRef<HTMLDivElement | null>(null);
  const artLayerRef = useRef<HTMLDivElement | null>(null);
  const markersLayerRef = useRef<HTMLDivElement | null>(null);
  const vignetteRef = useRef<HTMLDivElement | null>(null);
  const rulerLabelRef = useRef<HTMLDivElement | null>(null);

  const progress = useMemo(() => depthToProgress(depthNm), [depthNm]);

  const cameraYRef = useRef(0);
  const velocityRef = useRef(0);
  const targetCameraYRef = useRef(0);
  const progressRef = useRef(progress);
  const initializedRef = useRef(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setSystemReducedMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    const applyTransforms = (camY: number, vh: number) => {
      const clampedProgress =
        vh > 0 ? Math.min(Math.max(-camY / (8 * vh), 0), 1) : 0;

      if (gradientLayerRef.current) {
        gradientLayerRef.current.style.transform = `translate3d(0, ${camY}px, 0)`;
      }
      if (artLayerRef.current) {
        artLayerRef.current.style.transform = `translate3d(0, ${camY * 0.85}px, 0)`;
      }
      if (markersLayerRef.current) {
        markersLayerRef.current.style.transform = `translate3d(0, ${camY}px, 0)`;
      }
      if (vignetteRef.current) {
        const darkness = (clampedProgress * 0.7).toFixed(3);
        vignetteRef.current.style.background = `radial-gradient(circle at 50% 42%, transparent 25%, rgba(2, 4, 8, ${darkness}) 100%)`;
      }
      if (rulerLabelRef.current && vh > 0) {
        const minY = vh * 0.08;
        const maxY = vh * 0.92;
        const rulerY = minY + clampedProgress * (maxY - minY);
        rulerLabelRef.current.style.transform = `translate3d(0, ${rulerY}px, 0)`;
      }
    };

    const getViewportHeight = () => window.innerHeight || 900;

    const updateTarget = () => {
      const vh = getViewportHeight();
      targetCameraYRef.current = surfaceMode ? vh : -progress * 8 * vh;
      if (!initializedRef.current || reducedMotion) {
        cameraYRef.current = targetCameraYRef.current;
        velocityRef.current = 0;
        initializedRef.current = true;
        applyTransforms(cameraYRef.current, vh);
      }
    };

    updateTarget();

    const handleResize = () => {
      const vh = getViewportHeight();
      targetCameraYRef.current = surfaceMode ? vh : -progress * 8 * vh;
      if (reducedMotion) {
        cameraYRef.current = targetCameraYRef.current;
      }
      applyTransforms(cameraYRef.current, vh);
    };

    window.addEventListener("resize", handleResize);

    if (reducedMotion) {
      return () => window.removeEventListener("resize", handleResize);
    }

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.033);
      lastTime = now;

      const target = targetCameraYRef.current;
      const current = cameraYRef.current;
      const displacement = current - target;
      const accel = -STIFFNESS * displacement - DAMPING * velocityRef.current;

      velocityRef.current += accel * dt;
      const next = current + velocityRef.current * dt;

      if (
        Math.abs(target - next) < 0.25 &&
        Math.abs(velocityRef.current) < 0.5
      ) {
        cameraYRef.current = target;
        velocityRef.current = 0;
      } else {
        cameraYRef.current = next;
      }

      applyTransforms(cameraYRef.current, getViewportHeight());
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
    };
  }, [progress, reducedMotion, surfaceMode]);

  const inZone9 = progress >= 0.86 && !surfaceMode;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-bm-bg select-none"
    >
      {/* 1.0x camera speed gradient column (9 x 100vh + sky cap above Zone 1) */}
      <div
        ref={gradientLayerRef}
        className="absolute inset-x-0 top-0 will-change-transform"
        style={{
          height: "900vh",
          background:
            "linear-gradient(to bottom, #9fd3ff 0%, #4a7fb8 11.1%, #24456e 22.2%, #152a47 33.3%, #0f1f37 44.4%, #0b1729 55.5%, #08111f 66.6%, #060d18 77.7%, #050a14 88.8%, #020408 100%)",
        }}
      >
        <div
          className="absolute inset-x-0"
          style={{
            top: "-100vh",
            height: "100vh",
            background: "linear-gradient(to bottom, #bfe3ff 0%, #9fd3ff 100%)",
          }}
        />

        {ZONE_VISUALS.map((zone, index) => (
          <div
            key={zone.id}
            className="absolute inset-x-0"
            style={{
              top: `${index === 0 ? 0 : index * 100 - 10}vh`,
              height: index === 0 || index === 8 ? "110vh" : "120vh",
              background:
                index === 0
                  ? `linear-gradient(to bottom, ${zone.topColor} 0%, ${zone.bottomColor} 82%, transparent 100%)`
                  : index === 8
                    ? `linear-gradient(to bottom, transparent 0%, ${zone.topColor} 18%, ${zone.bottomColor} 100%)`
                    : `linear-gradient(to bottom, transparent 0%, ${zone.topColor} 16%, ${zone.bottomColor} 84%, transparent 100%)`,
            }}
          />
        ))}
      </div>

      {/* 0.85x parallax zone illustrations */}
      <div
        ref={artLayerRef}
        className="absolute inset-x-0 top-0 will-change-transform"
        style={{ height: "900vh" }}
      >
        {ZONE_VISUALS.map((zone, index) => {
          const shouldLoad = index <= maxLoadedZone + 1;
          return (
            <div
              key={zone.id}
              className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2"
              style={{
                top: `${50 + index * 85}vh`,
                width: "min(90vw, 680px)",
              }}
            >
              {shouldLoad && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={zone.asset}
                  alt=""
                  loading={index <= currentZoneIndex + 1 ? "eager" : "lazy"}
                  decoding="async"
                  className="pixel block h-auto w-full opacity-90"
                />
              )}
            </div>
          );
        })}
      </div>

      {/* 1.15x parallax particles canvas */}
      <DescentParticles
        cameraYRef={cameraYRef}
        progressRef={progressRef}
        reducedMotion={reducedMotion}
      />

      {/* 1.0x camera speed trivia depth markers */}
      <div
        ref={markersLayerRef}
        className="absolute inset-x-0 top-0 will-change-transform"
        style={{ height: "900vh" }}
      >
        {DEPTH_MARKERS.map((marker) => (
          <div
            key={marker.pos}
            className={`absolute font-mono text-[12px] text-white/85 ${
              marker.align === "right"
                ? "right-12 text-right sm:right-16"
                : "left-4 text-left sm:left-8"
            }`}
            style={{
              top: `${14 + (marker.pos / 8.5) * 866}vh`,
              textShadow: "0 1px 3px rgba(5, 10, 20, 0.85)",
            }}
          >
            {marker.text}
          </div>
        ))}
      </div>

      {/* Ambient radial vignette + Zone 9 cyan glow behind Volt */}
      <div ref={vignetteRef} className="fixed inset-0 z-10" />

      {showVolt && !surfaceMode && (
        <DescentVolt
          depthNm={depthNm}
          inZone9={inZone9}
          reducedMotion={reducedMotion}
        />
      )}

      {/* Right-hand depth ruler with 30px ticks + current depth label */}
      <div className="fixed top-0 right-0 bottom-0 z-20 w-12">
        <div
          className="absolute top-0 right-0 bottom-0 w-2 opacity-60"
          style={{
            backgroundImage:
              "repeating-linear-gradient(to bottom, #6b8aa8 0px, #6b8aa8 2px, transparent 2px, transparent 30px)",
          }}
        />
        {!surfaceMode && (
          <div
            ref={rulerLabelRef}
            className="absolute top-0 right-3 border border-bm-line bg-bm-panel/90 px-1.5 py-0.5 font-mono text-[10px] whitespace-nowrap text-bm-cyan will-change-transform"
          >
            {formatDepth(depthNm)}
          </div>
        )}
      </div>
    </div>
  );
}
