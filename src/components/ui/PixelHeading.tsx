import type { HTMLAttributes } from "react";
import clsx from "clsx";

export interface PixelHeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  as?: "h1" | "h2" | "h3" | "h4";
  aberration?: boolean;
}

/**
 * Silkscreen uppercase heading with optional chromatic-aberration text shadow.
 */
export function PixelHeading({
  as: Tag = "h1",
  aberration = false,
  className,
  style,
  children,
  ...props
}: PixelHeadingProps) {
  return (
    <Tag
      className={clsx(
        "font-pixel tracking-wider text-bm-white uppercase",
        className
      )}
      style={
        aberration
          ? {
              textShadow: "-3px 0 var(--bm-pink), 3px 0 var(--bm-cyan)",
              ...style,
            }
          : style
      }
      {...props}
    >
      {children}
    </Tag>
  );
}
