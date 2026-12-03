import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * KLARFALL-Bildmarke: stilisiertes „K“ aus drei Flächen + Schutzschild mit Haken.
 * Nachgebaut aus dem Markenlogo als skalierbares, theme-fähiges SVG.
 */
export function LogoMark({ className, glow = true }: { className?: string; glow?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 100 100" className={cn("size-8", className)} role="img" aria-label="KLARFALL">
      <defs>
        <linearGradient id={`${id}-stem`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#3EE4FF" />
          <stop offset="0.55" stopColor="#3C8DFF" />
          <stop offset="1" stopColor="#3570FF" />
        </linearGradient>
        <linearGradient id={`${id}-bar`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8AF0FF" />
          <stop offset="0.45" stopColor="#4FB4FF" />
          <stop offset="1" stopColor="#3D86FF" />
        </linearGradient>
        <linearGradient id={`${id}-leg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1E46F5" />
          <stop offset="1" stopColor="#5B5BFF" />
        </linearGradient>
        <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {/* Stamm */}
      <path
        d="M30 14h20.5c1.6 0 2.6 1.7 1.8 3.1L26.5 83.4C25 86.8 21.9 88 18.6 88H17c-1.7 0-3-1.3-3-3V30c0-8.8 7.2-16 16-16Z"
        fill={`url(#${id}-stem)`}
      />
      {/* Unteres Bein */}
      <path
        d="M47 58.5 56.8 47l29 36.2c1.5 1.9.2 4.8-2.3 4.8H66.9c-2.4 0-4.6-1.1-6-3Z"
        fill={`url(#${id}-leg)`}
      />
      {/* Diagonale */}
      <path
        d="M24.4 87.6c-6.6 0-10.4-7.4-6.6-12.8L59.3 17.9c2.4-2.4 5.4-3.9 8.9-3.9h4.2c3.3 0 5.1 3.8 3 6.4L33.5 83.1c-2.2 2.9-5.6 4.5-9.1 4.5Z"
        fill={`url(#${id}-bar)`}
      />
      {/* Schild */}
      <g filter={glow ? `url(#${id}-glow)` : undefined} className="kf-shield">
        <path
          d="M80 3.5 92 8v9.2c0 8-5.2 13.6-12 16.3-6.8-2.7-12-8.3-12-16.3V8Z"
          fill="#0B1435"
          stroke="#E9F1FF"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path d="m74.6 18 3.9 3.9 7.2-7.6" fill="none" stroke="#E9F1FF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("text-[15px] font-bold tracking-[0.08em] text-foreground", className)}>KLARFALL</span>
  );
}

export function Logo({ className, markClassName }: { className?: string; markClassName?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className={markClassName} />
      <Wordmark />
    </span>
  );
}
