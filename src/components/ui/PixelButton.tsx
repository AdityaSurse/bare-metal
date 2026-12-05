import type { ButtonHTMLAttributes } from "react";
import clsx from "clsx";

export type PixelButtonVariant = "primary" | "danger" | "ghost";

export interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: PixelButtonVariant;
}

const VARIANT_CLASSES: Record<PixelButtonVariant, string> = {
  primary:
    "bg-bm-panel border-2 border-bm-cyan text-bm-white hover:bg-bm-navy active:translate-y-px",
  danger:
    "bg-bm-pink border-2 border-bm-pink text-bm-bg font-bold hover:brightness-110 active:translate-y-px",
  ghost:
    "bg-transparent border border-bm-line text-bm-dim hover:border-bm-cyan/60 hover:text-bm-white active:translate-y-px",
};

/**
 * Pixel-styled action button with accessible focus ring and 44px minimum height.
 */
export function PixelButton({
  variant = "primary",
  type = "button",
  className,
  children,
  ...props
}: PixelButtonProps) {
  return (
    <button
      type={type}
      className={clsx(
        "relative inline-flex min-h-[44px] cursor-pointer items-center justify-center px-6 py-2.5 font-pixel text-sm tracking-wider uppercase transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan disabled:cursor-not-allowed disabled:opacity-50",
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    >
      {variant === "primary" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[4px] border border-bm-cyan/40"
        />
      )}
      <span className="relative z-10">{children}</span>
    </button>
  );
}
