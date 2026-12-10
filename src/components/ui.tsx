import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-accent text-[#1a0d02] hover:bg-accent-hover font-semibold",
  secondary: "bg-surface-2 text-ink hover:bg-[#2e3b36] border border-line",
  ghost: "text-muted hover:text-ink hover:bg-surface-2",
  danger: "bg-bad/15 text-bad hover:bg-bad/25 border border-bad/30",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "sm" | "md";
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", className = "", ...props },
  ref,
) {
  const sizing = size === "sm" ? "h-8 px-3 text-[13px]" : "h-10 px-4 text-sm";
  return (
    <button
      ref={ref}
      className={`inline-flex items-center justify-center gap-2 rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${sizing} ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
});

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className = "", ...props }, ref) {
  return (
    <input
      ref={ref}
      className={`h-11 w-full rounded-lg border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-faint focus:border-accent/60 focus:outline-none ${className}`}
      {...props}
    />
  );
});

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-faint">{hint}</span>}
    </label>
  );
}

const PILLS = {
  ready: { dot: "bg-ok", label: "Ready" },
  draft: { dot: "bg-faint", label: "Draft" },
  preparing: { dot: "bg-warn", label: "Preparing slides" },
} as const;

export function StatusPill({ status }: { status: keyof typeof PILLS }) {
  const p = PILLS[status];
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-1 text-xs text-ink">
      <span className={`size-1.5 rounded-full ${p.dot}`} />
      {p.label}
    </span>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-lg border border-line bg-canvas p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`h-8 flex-1 whitespace-nowrap rounded-md px-3 text-[13px] transition-colors ${o.value === value ? "bg-surface-2 text-ink" : "text-muted hover:text-ink"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function PageTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <h1 className="text-[24px] font-semibold tracking-tight sm:text-[28px]">{children}</h1>
      {action}
    </div>
  );
}
