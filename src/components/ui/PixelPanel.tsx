import type { HTMLAttributes, ReactNode } from "react";
import clsx from "clsx";

export interface PixelPanelProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  innerClassName?: string;
}

const CHAMFER_CLIP =
  "polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 8px)";

const INNER_CHAMFER_CLIP =
  "polygon(7px 0, calc(100% - 7px) 0, 100% 7px, 100% calc(100% - 7px), calc(100% - 7px) 100%, 7px 100%, 0 calc(100% - 7px), 0 7px)";

/**
 * Chamfered dark panel matching the HUD geometry in hud-top.svg.
 * Uses a nested 2px outer frame so the 45-degree corner bevels stay crisp.
 */
export function PixelPanel({
  children,
  className,
  innerClassName,
  style,
  ...props
}: PixelPanelProps) {
  return (
    <div
      className={clsx("bg-bm-line p-[2px]", className)}
      style={{ clipPath: CHAMFER_CLIP, ...style }}
      {...props}
    >
      <div
        className={clsx("h-full w-full bg-bm-panel p-4", innerClassName)}
        style={{ clipPath: INNER_CHAMFER_CLIP }}
      >
        {children}
      </div>
    </div>
  );
}
