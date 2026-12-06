import { Building2, Repeat2, Star, Truck, type LucideIcon } from "lucide-react";
import type { Accent, Slide, Theme, Visuals } from "../lib/types";

const THEMES: Record<Theme, { bg: string; ink: string; muted: string; panel: string }> = {
  chalk: {
    bg: "radial-gradient(90% 120% at 100% 0%, rgba(255,92,64,.55), rgba(255,92,64,0) 58%), radial-gradient(70% 70% at 0% 100%, rgba(255,160,40,.14), transparent 60%), #1c2421",
    ink: "#F6F2EA",
    muted: "rgba(246,242,234,.6)",
    panel: "rgba(255,255,255,.07)",
  },
  paper: { bg: "#F4EEDF", ink: "#1F2623", muted: "rgba(31,38,35,.55)", panel: "rgba(31,38,35,.07)" },
  bold: { bg: "linear-gradient(135deg,#FF3D77 0%,#FF8A1F 100%)", ink: "#FFFFFF", muted: "rgba(255,255,255,.78)", panel: "rgba(255,255,255,.18)" },
};

const ACCENTS: Record<Accent, string> = {
  "valley-dusk": "linear-gradient(90deg,#FF3D77,#FF9A1F)",
  canopy: "linear-gradient(90deg,#35C9A0,#A3E635)",
};

const ICONS: LucideIcon[] = [Repeat2, Truck, Building2, Star];

function headingSize(text: string): number {
  const len = text.length;
  if (len <= 5) return 15;
  if (len <= 14) return 8;
  if (len <= 30) return 5.2;
  return 4;
}

interface Props {
  slide: Slide;
  theme: Theme;
  visuals?: Visuals;
  accent?: Accent;
  showSource?: boolean;
  className?: string;
}

/** Renders one slide. All sizes use container units, so it scales to any frame size. */
export function SlideView({ slide, theme, visuals = "illustrations", accent = "valley-dusk", showSource = false, className = "" }: Props) {
  const t = THEMES[theme];
  const gradient = ACCENTS[accent];
  const centred = slide.variant === "centred";
  const align = centred ? "items-center text-center" : "items-start text-left";
  const gradientText = { backgroundImage: gradient, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" } as const;

  return (
    <div
      className={`@container relative aspect-video w-full overflow-hidden ${className}`}
      style={{ background: t.bg, color: t.ink }}
    >
      <div className={`absolute inset-0 flex flex-col justify-center ${align}`} style={{ padding: "6cqw" }}>
        {slide.layout === "title" && (
          <>
            {slide.eyebrow && <Eyebrow color={t.muted}>{slide.eyebrow}</Eyebrow>}
            <h2 className="font-semibold leading-[1.05]" style={{ fontSize: "6.4cqw", maxWidth: "62%" }}>{slide.heading}</h2>
            <div style={{ height: "0.35cqw", width: "5cqw", margin: "2cqw 0", background: gradient, borderRadius: 99 }} />
            {slide.text && <p style={{ fontSize: "1.4cqw", color: t.muted }}>{slide.text}</p>}
          </>
        )}

        {slide.layout === "statement" && (
          <>
            {slide.eyebrow && <Eyebrow color={t.muted}>{slide.eyebrow}</Eyebrow>}
            <h2 className="font-bold leading-none" style={{ fontSize: `${headingSize(slide.heading)}cqw`, ...gradientText, maxWidth: "88%" }}>
              {slide.heading}
            </h2>
            {slide.text && <p style={{ fontSize: "2.6cqw", marginTop: "2cqw", maxWidth: "62%", lineHeight: 1.3 }}>{slide.text}</p>}
          </>
        )}

        {slide.layout === "list" && (
          <>
            <h2 className="font-semibold" style={{ fontSize: "3.8cqw", marginBottom: "0.8cqw" }}>{slide.heading}</h2>
            <div style={{ height: "0.3cqw", width: "4cqw", marginBottom: "2.4cqw", background: gradient, borderRadius: 99 }} />
            <ul className="w-[68%]" style={{ display: "grid", gap: "1.4cqw" }}>
              {(slide.items ?? []).map((item, i) => {
                const Icon = ICONS[i % ICONS.length]!;
                return (
                  <li key={item} className="flex items-center" style={{ gap: "1.6cqw", background: t.panel, borderRadius: "1cqw", padding: "1.3cqw 1.6cqw", fontSize: "2.3cqw" }}>
                    <span className="grid place-items-center" style={{ width: "3.4cqw", height: "3.4cqw", borderRadius: "0.8cqw", background: t.panel }}>
                      <Icon style={{ width: "1.9cqw", height: "1.9cqw" }} strokeWidth={1.8} />
                    </span>
                    {item}
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {slide.layout === "section" && (
          <>
            {slide.eyebrow && <Eyebrow color={t.muted}>{slide.eyebrow}</Eyebrow>}
            <h2 className="font-semibold leading-[1.05]" style={{ fontSize: "8cqw", maxWidth: "80%" }}>{slide.heading}</h2>
            <div style={{ height: "0.4cqw", width: "7cqw", marginTop: "2.4cqw", background: gradient, borderRadius: 99 }} />
          </>
        )}

        {slide.layout === "image" && (
          <>
            <h2 className="font-semibold leading-[1.05]" style={{ fontSize: "5.4cqw", maxWidth: "50%" }}>{slide.heading}</h2>
            {slide.text && <p style={{ fontSize: "2cqw", marginTop: "2cqw", maxWidth: "46%", color: t.muted, lineHeight: 1.35 }}>{slide.text}</p>}
            <Visual visuals={visuals} gradient={gradient} panel={t.panel} />
          </>
        )}

        {slide.layout === "quote" && (
          <>
            <span className="font-serif" style={{ fontSize: "13cqw", lineHeight: 0.7, ...gradientText }}>“</span>
            <p className="font-serif italic" style={{ fontSize: slide.heading.length > 60 ? "4.2cqw" : "5cqw", lineHeight: 1.12, maxWidth: "78%", marginTop: "1.6cqw" }}>
              {slide.heading}
            </p>
            {slide.author && (
              <div style={{ marginTop: "2.6cqw" }}>
                <p className="font-semibold" style={{ fontSize: "1.7cqw" }}>{slide.author}</p>
                {slide.authorNote && <p style={{ fontSize: "1.25cqw", color: t.muted, marginTop: "0.3cqw" }}>{slide.authorNote}</p>}
              </div>
            )}
          </>
        )}

        {slide.layout === "scripture" && (
          <>
            <Eyebrow color={t.muted}>{slide.reference}</Eyebrow>
            <p className="font-serif" style={{ fontSize: slide.heading.length > 70 ? "4.2cqw" : "5cqw", lineHeight: 1.15, maxWidth: "80%" }}>{slide.heading}</p>
            {slide.text && <p style={{ fontSize: "1.3cqw", color: t.muted, marginTop: "2cqw" }}>{slide.text}</p>}
          </>
        )}

        {slide.layout === "closing" && (
          <>
            <h2 className="font-semibold leading-none" style={{ fontSize: "9cqw", ...gradientText }}>{slide.heading}</h2>
            {slide.text && <p style={{ fontSize: "2.2cqw", marginTop: "2cqw" }}>{slide.text}</p>}
            {slide.eyebrow && <p style={{ fontSize: "1.3cqw", color: t.muted, marginTop: "1cqw" }}>{slide.eyebrow}</p>}
          </>
        )}
      </div>

      {showSource && slide.source && (
        <p className="absolute" style={{ left: "6cqw", bottom: "2.4cqw", fontSize: "1cqw", color: t.muted }}>Source: {slide.source}</p>
      )}
    </div>
  );
}

function Eyebrow({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <p className="uppercase" style={{ fontSize: "1cqw", letterSpacing: "0.14em", color, marginBottom: "1.6cqw" }}>
      {children}
    </p>
  );
}

function Visual({ visuals, gradient, panel }: { visuals: Visuals; gradient: string; panel: string }) {
  if (visuals === "none") return null;
  const base = { position: "absolute", right: "7cqw", top: "50%", transform: "translateY(-50%)", width: "30cqw", height: "30cqw", borderRadius: "50%" } as const;
  if (visuals === "abstract") return <div style={{ ...base, background: gradient, filter: "blur(2.4cqw)", opacity: 0.85 }} />;
  if (visuals === "photos") return <div style={{ ...base, borderRadius: "1.4cqw", height: "34cqw", background: `linear-gradient(160deg, rgba(255,160,60,.55), rgba(20,30,40,.9)), ${panel}` }} />;
  return (
    <div style={{ ...base, background: panel, display: "grid", placeItems: "center" }}>
      <div style={{ width: "16cqw", height: "16cqw", borderRadius: "50%", background: gradient, opacity: 0.9 }} />
    </div>
  );
}
