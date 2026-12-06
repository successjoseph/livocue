import { AudioLines } from "lucide-react";

export function Logo({ size = "md" }: { size?: "sm" | "md" }) {
  const box = size === "sm" ? "size-6" : "size-7";
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className={`grid ${box} place-items-center rounded-md bg-ink text-canvas`}>
        <AudioLines className="size-4" strokeWidth={2.4} aria-hidden />
      </span>
      <span className="text-[15px] font-semibold tracking-tight">LivoCue</span>
    </span>
  );
}

/** Cue, the LivoCue mascot. */
export function Cue({ className = "size-24" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label="Cue, the LivoCue mascot">
      <circle cx="60" cy="60" r="56" fill="#222d29" />
      <ellipse cx="60" cy="62" rx="34" ry="30" fill="#f6f2ea" />
      <circle cx="49" cy="60" r="3.6" fill="#1c2421" />
      <circle cx="71" cy="60" r="3.6" fill="#1c2421" />
      <path d="M52 72 Q60 78 68 72" stroke="#1c2421" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M24 62 A36 36 0 0 1 96 62" stroke="#1c2421" strokeWidth="5" fill="none" strokeLinecap="round" />
      <rect x="18" y="56" width="10" height="18" rx="5" fill="#1c2421" />
      <rect x="92" y="56" width="10" height="18" rx="5" fill="#1c2421" />
      <path d="M96 72 Q94 88 78 90" stroke="#ff7a1f" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="76" cy="90" r="4" fill="#ff7a1f" />
    </svg>
  );
}
