"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { ASSETS } from "@/lib/assets";
import { useSettingsStore } from "@/lib/settings/settings";

export interface VoltProps {
  size?: number;
  className?: string;
  alt?: string;
}

/**
 * Animated Volt mascot alternating between idle frames every 400 ms with a 6px bob.
 * Falls back to static frame 1 when prefers-reduced-motion or override is enabled.
 */
export function Volt({
  size = 96,
  className,
  alt = "Volt the electron mascot",
}: VoltProps) {
  const [frame, setFrame] = useState<0 | 1>(0);
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);
  const reducedMotionOverride = useSettingsStore(
    (s) => s.reducedMotionOverride
  );
  const reducedMotion = systemReducedMotion || reducedMotionOverride;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      setSystemReducedMotion(media.matches);
      if (media.matches) {
        setFrame(0);
      }
    };

    syncMotion();
    media.addEventListener("change", syncMotion);
    return () => media.removeEventListener("change", syncMotion);
  }, []);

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

  const src = frame === 0 ? ASSETS.volt.frame1 : ASSETS.volt.frame2;
  const translateY = !reducedMotion && frame === 1 ? -6 : 0;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      className={clsx(
        "pixel transition-transform duration-300 select-none",
        className
      )}
      style={{
        width: size,
        height: size,
        transform: `translateY(${translateY}px)`,
      }}
    />
  );
}
