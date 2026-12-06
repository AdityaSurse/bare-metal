"use client";

import { useEffect, useRef, useState } from "react";
import { ASSETS } from "@/lib/assets";

export interface DescentVoltProps {
  depthNm: number;
  inZone9: boolean;
  reducedMotion: boolean;
}

const TRAIL_OFFSETS = [
  { x: -10, y: -14, color: "#5ee7ff", delay: 0 },
  { x: 10, y: -22, color: "#ffb347", delay: 40 },
  { x: -6, y: -32, color: "#5ee7ff", delay: 80 },
  { x: 8, y: -42, color: "#ff5c8a", delay: 120 },
  { x: -12, y: -52, color: "#5ee7ff", delay: 160 },
  { x: 4, y: -62, color: "#ffb347", delay: 200 },
] as const;

export function DescentVolt({
  depthNm,
  inZone9,
  reducedMotion,
}: DescentVoltProps) {
  const [frame, setFrame] = useState<0 | 1>(0);
  const [sinkKey, setSinkKey] = useState(0);
  const [showTrail, setShowTrail] = useState(false);
  const prevDepthRef = useRef(depthNm);

  useEffect(() => {
    if (reducedMotion) {
      setFrame(0);
      return;
    }

    const timer = window.setInterval(() => {
      setFrame((prev) => (prev === 0 ? 1 : 0));
    }, 400);

    return () => window.clearInterval(timer);
  }, [reducedMotion]);

  useEffect(() => {
    const prev = prevDepthRef.current;
    prevDepthRef.current = depthNm;

    if (reducedMotion) return;

    // Sinking deeper means depthNm decreased (e.g. 10000 -> 1000).
    if (depthNm < prev - 1e-6) {
      setSinkKey((k) => k + 1);
      setShowTrail(true);
      const timeout = window.setTimeout(() => setShowTrail(false), 600);
      return () => window.clearTimeout(timeout);
    }
  }, [depthNm, reducedMotion]);

  const src =
    reducedMotion || frame === 0 ? ASSETS.volt.frame1 : ASSETS.volt.frame2;
  const bobY = !reducedMotion && frame === 1 ? -6 : 0;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-[40%] left-1/2 z-20 -translate-x-1/2 -translate-y-1/2"
    >
      {inZone9 && (
        <div
          className="pointer-events-none absolute -inset-12 rounded-full transition-opacity duration-500"
          style={{
            background:
              "radial-gradient(circle, rgba(94,231,255,0.22) 0%, rgba(94,231,255,0) 70%)",
          }}
        />
      )}

      {showTrail &&
        !reducedMotion &&
        TRAIL_OFFSETS.map((dot, idx) => (
          <span
            key={`${sinkKey}-${idx}`}
            className="bm-trail-dot absolute top-0 left-1/2 h-2 w-2"
            style={{
              marginLeft: `${dot.x}px`,
              marginTop: `${dot.y}px`,
              backgroundColor: dot.color,
              animationDelay: `${dot.delay}ms`,
            }}
          />
        ))}

      <div
        key={sinkKey}
        className={sinkKey > 0 && !reducedMotion ? "bm-volt-squash" : undefined}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          className="pixel h-16 w-16 transition-transform duration-300 select-none md:h-24 md:w-24"
          style={{
            transform: `translate3d(0, ${bobY}px, 0)`,
          }}
        />
      </div>
    </div>
  );
}
