"use client";

import { useEffect, useRef, type MutableRefObject } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  hex: string;
  colorIndex: number;
}

const HEX_SAMPLES = [
  "0x00",
  "0x1F",
  "0x4A",
  "0x7E",
  "0x80",
  "0xA5",
  "0xC3",
  "0xFF",
];

const PARTICLE_COUNT = 90;
const FRAME_INTERVAL_MS = 1000 / 60;

export interface DescentParticlesProps {
  cameraYRef: MutableRefObject<number>;
  progressRef: MutableRefObject<number>;
  reducedMotion: boolean;
}

export function DescentParticles({
  cameraYRef,
  progressRef,
  reducedMotion,
}: DescentParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion) {
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const isLowEndDevice =
      typeof navigator !== "undefined" &&
      typeof navigator.hardwareConcurrency === "number" &&
      navigator.hardwareConcurrency <= 4;
    const count = isLowEndDevice
      ? Math.floor(PARTICLE_COUNT / 2)
      : PARTICLE_COUNT;

    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      x: ((i * 97.3) % 1) * width || Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() * 0.5 + 0.25) * (i % 2 === 0 ? 1 : -1),
      vy: Math.random() * 0.6 + 0.25,
      size: (i % 3) + 2,
      phase: Math.random() * Math.PI * 2,
      hex: HEX_SAMPLES[i % HEX_SAMPLES.length],
      colorIndex: i % 3,
    }));

    let rafId = 0;
    let lastTime = performance.now();
    let lastCameraY = cameraYRef.current;

    const wrapY = (y: number) => {
      if (height <= 0) return 0;
      return ((y % height) + height) % height;
    };

    const wrapX = (x: number) => {
      if (width <= 0) return 0;
      return ((x % width) + width) % width;
    };

    const renderFrame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }

      const elapsed = now - lastTime;
      if (elapsed < FRAME_INTERVAL_MS - 0.5) {
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }

      const dt = Math.min(elapsed / 16.6667, 2.5);
      lastTime = now - (elapsed % FRAME_INTERVAL_MS);

      const camY = cameraYRef.current;
      const deltaCameraY = camY - lastCameraY;
      lastCameraY = camY;

      const progress = progressRef.current;
      const zoneFloat = progress * 8;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.y = wrapY(p.y + deltaCameraY * 1.15);

        if (zoneFloat < 1.5) {
          // Zones 1-2: drifting small pixel clouds and floating UI window bits
          p.x = wrapX(p.x - Math.abs(p.vx) * 0.45 * dt);
          ctx.fillStyle =
            p.colorIndex === 0
              ? "rgba(255, 255, 255, 0.36)"
              : "rgba(94, 231, 255, 0.24)";
          if (p.colorIndex === 0) {
            ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size * 5, 4);
            ctx.fillRect(
              Math.round(p.x + 4),
              Math.round(p.y - 4),
              p.size * 3,
              4
            );
          } else {
            ctx.fillRect(Math.round(p.x), Math.round(p.y), 6, 6);
          }
        } else if (zoneFloat < 3.5) {
          // Zones 3-4: falling hex digits
          p.y = wrapY(p.y + p.vy * 0.9 * dt);
          ctx.font = "11px monospace";
          ctx.fillStyle =
            p.colorIndex === 0
              ? "rgba(61, 220, 132, 0.35)"
              : "rgba(255, 179, 71, 0.3)";
          ctx.fillText(p.hex, Math.round(p.x), Math.round(p.y));
        } else if (zoneFloat < 5.5) {
          // Zones 5-6: signal pulses moving along horizontal traces
          p.x = wrapX(p.x + Math.abs(p.vx) * 2.2 * dt);
          ctx.fillStyle = "rgba(30, 58, 95, 0.25)";
          ctx.fillRect(0, Math.round(p.y), width, 1);
          ctx.fillStyle =
            p.colorIndex === 0
              ? "rgba(155, 123, 255, 0.6)"
              : "rgba(94, 231, 255, 0.6)";
          ctx.fillRect(Math.round(p.x), Math.round(p.y - 1), 10, 3);
        } else if (zoneFloat < 7.5) {
          // Zones 7-8: dopant dots
          p.x = wrapX(p.x + p.vx * 0.2 * dt);
          p.y = wrapY(p.y + Math.sin(now * 0.001 + p.phase) * 0.15 * dt);
          const colors = [
            "rgba(217, 138, 74, 0.55)",
            "rgba(255, 92, 138, 0.5)",
            "rgba(255, 179, 71, 0.5)",
          ];
          ctx.fillStyle = colors[p.colorIndex];
          ctx.fillRect(
            Math.round(p.x),
            Math.round(p.y),
            p.size + 1,
            p.size + 1
          );
        } else {
          // Zone 9: twinkling quantum probability cloud
          const alpha =
            0.15 + 0.55 * (0.5 + 0.5 * Math.sin(now * 0.004 + p.phase));
          ctx.fillStyle =
            p.colorIndex === 0
              ? `rgba(94, 231, 255, ${alpha.toFixed(2)})`
              : `rgba(155, 123, 255, ${alpha.toFixed(2)})`;
          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        }
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    const handleVisibility = () => {
      if (!document.hidden) {
        lastTime = performance.now();
        lastCameraY = cameraYRef.current;
      }
    };

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", handleVisibility);
    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [cameraYRef, progressRef, reducedMotion]);

  if (reducedMotion) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10"
    />
  );
}
