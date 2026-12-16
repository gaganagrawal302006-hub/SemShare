import { useId } from "react";

import { cn } from "@/lib/utils";

interface SemShareLogoProps {
  className?: string;
  /** Rendered size in pixels (square). Comfortable between 20 and 40. */
  size?: number;
}

/**
 * The SemShare brand mark: a rounded tile carrying an forest-to-brass gradient
 * with a white graduation-cap / stacked-pages glyph. Pure inline SVG — no
 * external asset or network fetch — so it stays crisp from favicon scale up to
 * the header.
 */
export function SemShareLogo({ className, size = 32 }: SemShareLogoProps) {
  const gradientId = useId().replace(/:/g, "");

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0", className)}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#234b3b" />
          <stop offset="100%" stopColor="#c9a86f" />
        </linearGradient>
      </defs>
      <rect width="24" height="24" rx="6" fill={`url(#${gradientId})`} />
      <g transform="translate(4.2 4.2) scale(0.65)" fill="#ffffff">
        <path d="M12 3L1 9l11 6 9-4.91V17h2V9z" />
        <path d="M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z" opacity="0.82" />
      </g>
    </svg>
  );
}

interface SemShareWordmarkProps {
  className?: string;
  withTagline?: boolean;
}

/**
 * The "SemShare" wordmark in the display face, with an optional tagline. Uses
 * `text-current`, so it takes its colour from the surrounding brand container —
 * dark on the light header, light inside the dark footer.
 */
export function SemShareWordmark({ className, withTagline = false }: SemShareWordmarkProps) {
  return (
    <span className={cn("flex flex-col leading-none", className)}>
      <span className="font-display text-lg font-semibold tracking-tight text-current">
        SemShare
      </span>
      {withTagline ? (
        <span className="mt-1 text-[11px] text-current opacity-70">
          Find what you need. Share what you know.
        </span>
      ) : null}
    </span>
  );
}
