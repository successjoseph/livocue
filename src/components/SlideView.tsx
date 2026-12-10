import { Building2, Repeat2, Star, Truck, type LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { fitText, resolveLook, type Look } from "../lib/templates";
import type { Slide, Visuals } from "../lib/types";

const ICONS: LucideIcon[] = [Repeat2, Truck, Building2, Star];

/** Usable area inside the slide padding, in cqw. The slide is 100 wide and 56.25 high. */
const PAD = 6;
const INNER_W = 100 - PAD * 2;
const INNER_H = 56.25 - PAD * 2;
/** Average glyph width of Instrument Serif as a share of font size; it is narrower than the sans. */
const SERIF_GLYPH = 0.37;

interface Props {
  slide: Slide;
  /** Template id. Missing means the LivoCue template. */
  template?: string;
  /** Colour pair id within the template. */
  theme: string;
  visuals?: Visuals;
  accent?: string;
  showSource?: boolean;
  className?: string;
}

/** Renders one slide from its template. All sizes use container units, so it scales to any frame size. */
export function SlideView({ slide, template, theme, visuals = "illustrations", accent, showSource = false, className = "" }: Props) {
  const look = resolveLook(template, theme, accent);
  const { palette, template: tpl } = look;
  const centred = slide.variant === "centred" && tpl.layouts[slide.layout]?.variants.includes("centred");
  const align = centred ? "items-center text-center" : "items-start text-left";

  return (
    <div
      className={`@container relative aspect-video w-full overflow-hidden ${className}`}
      style={{ background: palette.background, color: palette.ink, fontFamily: tpl.fonts.body.css }}
    >
      <Decoration look={look} />
      <div className={`absolute inset-0 flex flex-col justify-center ${align}`} style={{ padding: `${PAD}cqw` }}>
        <Body slide={slide} look={look} visuals={visuals} centred={Boolean(centred)} />
      </div>
      {showSource && slide.source && (
        <p className="absolute" style={{ left: `${PAD}cqw`, bottom: "2.4cqw", fontSize: `${tpl.type.source}cqw`, color: look.muted }}>Source: {slide.source}</p>
      )}
    </div>
  );
}

function Body({ slide, look, visuals, centred }: { slide: Slide; look: Look; visuals: Visuals; centred: boolean }) {
  const { template: tpl, palette } = look;
  const t = tpl.type;
  const min = tpl.fitting.minimum;
  const s = tpl.style;
  const heading: CSSProperties = {
    fontFamily: tpl.fonts.heading.css,
    fontWeight: tpl.fonts.heading.weight,
    letterSpacing: s.headingTracking,
    textTransform: s.headingCase === "upper" ? "uppercase" : undefined,
  };
  const accentText: CSSProperties = s.gradientHeadings
    ? { backgroundImage: look.gradient, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }
    : { color: palette.ink };
  const fitted = (text: string, base: number, width: number, height: number, lh = 1.1, glyph = 0.5) => {
    const f = fitText(text, { base, min, width, height, lineHeight: lh, glyph });
    return { fontSize: `${f.size}cqw`, lineHeight: lh, ...clamp(f.lines) };
  };

  switch (slide.layout) {
    case "title":
      return (
        <>
          {slide.eyebrow && <Label look={look}>{slide.eyebrow}</Label>}
          <h2 style={{ ...heading, ...fitted(slide.heading, t.title, INNER_W * 0.85, t.title * 2.3, 1.05), maxWidth: "85%" }}>{slide.heading}</h2>
          <Rule look={look} width={5} margin="2cqw 0" />
          {slide.text && <p style={{ fontSize: `${Math.max(1.6, t.label * 1.4)}cqw`, color: look.muted }}>{slide.text}</p>}
        </>
      );

    case "statement": {
      const split = slide.arrangement === 1 && !centred && Boolean(slide.text);
      const head = <h2 style={{ ...heading, ...accentText, ...fitted(slide.heading, t.statement, split ? INNER_W * 0.46 : INNER_W * 0.88, INNER_H * 0.55, 1.02) }}>{slide.heading}</h2>;
      const support = slide.text && <p style={{ ...fitted(slide.text, t.supporting, split ? INNER_W * 0.4 : INNER_W * 0.62, INNER_H * (split ? 0.85 : 0.35), 1.3) }}>{slide.text}</p>;
      if (split) {
        return (
          <>
            {slide.eyebrow && <Label look={look}>{slide.eyebrow}</Label>}
            <div className="grid w-full items-center" style={{ gridTemplateColumns: "1fr auto 0.9fr", gap: "3cqw" }}>
              {head}
              <div style={{ width: "0.25cqw", alignSelf: "stretch", background: look.gradient, borderRadius: 99 }} />
              {support}
            </div>
          </>
        );
      }
      return (
        <>
          {slide.eyebrow && <Label look={look}>{slide.eyebrow}</Label>}
          <div style={{ maxWidth: "88%" }}>{head}</div>
          {support && <div style={{ marginTop: "2cqw", maxWidth: "62%" }}>{support}</div>}
        </>
      );
    }

    case "list": {
      const items = (slide.items ?? []).slice(0, 4);
      const grid = slide.arrangement === 1;
      const itemSize = fitText(items.reduce((a, b) => (b.length > a.length ? b : a), ""), { base: t.listItem, min, width: grid ? INNER_W * 0.36 : INNER_W * 0.56, height: t.listItem * 2.6, lineHeight: 1.25 });
      return (
        <>
          {slide.eyebrow && <Label look={look}>{slide.eyebrow}</Label>}
          <h2 style={{ ...heading, ...fitted(slide.heading, t.heading * 0.85, INNER_W * 0.8, t.heading * 1.1, 1.1) }}>{slide.heading}</h2>
          <Rule look={look} width={4} margin="0.8cqw 0 2.4cqw" />
          <ul style={{ display: "grid", gap: "1.4cqw", width: grid ? "84%" : "68%", gridTemplateColumns: grid ? "1fr 1fr" : "1fr" }}>
            {items.map((item, i) => (
              <li key={`${i}-${item}`} className="flex items-center text-left" style={{ gap: "1.6cqw", background: s.listMarker === "dash" ? "transparent" : palette.panel, borderRadius: `${s.radius}cqw`, padding: s.listMarker === "dash" ? "0.6cqw 0" : "1.3cqw 1.6cqw", fontSize: `${itemSize.size}cqw`, lineHeight: 1.25 }}>
                <Marker look={look} index={i} />
                <span style={clamp(itemSize.lines)}>{item}</span>
              </li>
            ))}
          </ul>
        </>
      );
    }

    case "section":
      return (
        <>
          {slide.eyebrow && <Label look={look}>{slide.eyebrow}</Label>}
          <h2 style={{ ...heading, ...fitted(slide.heading, t.statement, INNER_W * 0.8, INNER_H * 0.6, 1.05), maxWidth: "80%" }}>{slide.heading}</h2>
          <Rule look={look} width={7} margin="2.4cqw 0 0" />
        </>
      );

    case "image": {
      const textW = 100 - tpl.picture.width - tpl.picture.safeMargin * 2 - PAD;
      return (
        <>
          <h2 style={{ ...heading, ...fitted(slide.heading, t.heading, textW, INNER_H * 0.5, 1.05), maxWidth: `${textW}cqw` }}>{slide.heading}</h2>
          {slide.text && <p style={{ ...fitted(slide.text, t.supporting * 0.8, textW * 0.95, INNER_H * 0.35, 1.35), marginTop: "2cqw", maxWidth: `${textW}cqw`, color: look.muted }}>{slide.text}</p>}
          <Picture visuals={visuals} look={look} />
        </>
      );
    }

    case "quote": {
      const author = slide.author?.trim();
      return (
        <>
          {s.quoteMark === "serif" ? (
            <span style={{ fontFamily: tpl.fonts.quote.css, fontSize: "13cqw", lineHeight: 0.7, backgroundImage: look.gradient, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>“</span>
          ) : (
            <div style={{ width: "6cqw", height: "0.5cqw", background: look.gradient, borderRadius: 99, marginBottom: "1cqw" }} />
          )}
          <p style={{ fontFamily: tpl.fonts.quote.css, fontStyle: "italic", ...fitted(slide.heading, t.quote, INNER_W * 0.78, INNER_H * 0.55, 1.12, SERIF_GLYPH), maxWidth: "78%", marginTop: "1.6cqw" }}>{slide.heading}</p>
          <div style={{ marginTop: "2.6cqw" }}>
            {author ? (
              <>
                <p className="font-semibold" style={{ fontSize: "1.8cqw" }}>{author}</p>
                {slide.authorNote && <p style={{ fontSize: `${min}cqw`, color: look.muted, marginTop: "0.3cqw" }}>{slide.authorNote}</p>}
              </>
            ) : (
              // No author: a deliberate, quiet placeholder rather than an empty gap.
              <p style={{ fontSize: `${min}cqw`, color: look.muted, letterSpacing: "0.08em", borderTop: `0.15cqw solid ${look.accentSolid}`, paddingTop: "0.8cqw", display: "inline-block" }}>Add attribution</p>
            )}
          </div>
        </>
      );
    }

    case "scripture":
      // The reference always shows; the verse shrinks in steps so one verse up to about eight fit.
      return (
        <>
          <Label look={look}>{slide.reference}</Label>
          <p style={{ fontFamily: tpl.fonts.quote.css, ...fitted(slide.heading, t.verse, INNER_W * 0.84, INNER_H * 0.8, 1.18, SERIF_GLYPH), maxWidth: "84%" }}>{slide.heading}</p>
          {slide.text && <p style={{ fontSize: `${Math.max(min * 0.8, t.source * 1.3)}cqw`, color: look.muted, marginTop: "1.6cqw" }}>{slide.text}</p>}
        </>
      );

    case "closing":
      return (
        <>
          <h2 style={{ ...heading, ...accentText, ...fitted(slide.heading, t.statement * 1.1, INNER_W * 0.85, INNER_H * 0.45, 1) }}>{slide.heading}</h2>
          {slide.text && <p style={{ fontSize: `${t.supporting * 0.85}cqw`, marginTop: "2cqw" }}>{slide.text}</p>}
          {slide.eyebrow && <p style={{ fontSize: `${min * 0.85}cqw`, color: look.muted, marginTop: "1cqw" }}>{slide.eyebrow}</p>}
        </>
      );
  }
}

/** Cuts text with an ellipsis after the given number of lines. */
function clamp(lines: number): CSSProperties {
  return { display: "-webkit-box", WebkitLineClamp: lines, WebkitBoxOrient: "vertical", overflow: "hidden" };
}

function Label({ children, look }: { children: ReactNode; look: Look }) {
  return (
    <p className="uppercase" style={{ fontSize: `${look.template.type.label}cqw`, letterSpacing: "0.14em", color: look.template.style.decoration === "grid" ? look.accentSolid : look.muted, marginBottom: "1.6cqw", fontWeight: 600 }}>
      {children}
    </p>
  );
}

function Rule({ look, width, margin }: { look: Look; width: number; margin: string }) {
  const rule = look.template.style.rule;
  if (rule === "none") return <div style={{ margin, height: 0 }} />;
  return <div style={{ height: rule === "bar" ? "0.35cqw" : "0.15cqw", width: `${rule === "line" ? width * 1.6 : width}cqw`, margin, background: rule === "bar" ? look.gradient : look.accentSolid, borderRadius: 99 }} />;
}

function Marker({ look, index }: { look: Look; index: number }) {
  const s = look.template.style;
  const box: CSSProperties = { width: "3.4cqw", height: "3.4cqw", flexShrink: 0, borderRadius: `${Math.min(s.radius, 1.7)}cqw`, display: "grid", placeItems: "center" };
  if (s.listMarker === "dash") return <span style={{ width: "2.4cqw", height: "0.2cqw", flexShrink: 0, background: look.accentSolid }} />;
  if (s.listMarker === "number") {
    return (
      <span style={{ ...box, background: s.radius >= 1.5 ? look.accentSolid : "transparent", color: s.radius >= 1.5 ? (look.palette.mode === "dark" ? "#16131F" : "#FFFFFF") : look.accentSolid, fontWeight: 700, fontSize: "1.9cqw", fontVariantNumeric: "tabular-nums" }}>
        {String(index + 1).padStart(s.radius >= 1.5 ? 1 : 2, "0")}
      </span>
    );
  }
  const Icon = ICONS[index % ICONS.length]!;
  return (
    <span style={{ ...box, background: look.palette.panel }}>
      <Icon style={{ width: "1.9cqw", height: "1.9cqw" }} strokeWidth={1.8} />
    </span>
  );
}

/** Background ornament for the template. Always behind the text and outside the safe area. */
function Decoration({ look }: { look: Look }) {
  const d = look.template.style.decoration;
  if (d === "frame") return <div className="pointer-events-none absolute" style={{ inset: "2.2cqw", border: `0.12cqw solid ${look.accentSolid}`, opacity: 0.45, borderRadius: "0.4cqw" }} />;
  if (d === "band") return <div className="pointer-events-none absolute inset-x-0 top-0" style={{ height: "1cqw", background: look.gradient }} />;
  if (d === "grid") {
    const line = look.palette.mode === "dark" ? "rgba(255,255,255,.045)" : "rgba(0,0,0,.05)";
    return <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: `linear-gradient(${line} 1px, transparent 1px), linear-gradient(90deg, ${line} 1px, transparent 1px)`, backgroundSize: "6.25cqw 6.25cqw" }} />;
  }
  if (d === "corner") return <div className="pointer-events-none absolute" style={{ right: "-10cqw", bottom: "-14cqw", width: "34cqw", height: "34cqw", borderRadius: "50%", background: look.gradient, opacity: 0.16 }} />;
  return null;
}

/** Picture slot. Its ratio, width and safe margin come from the template. With no picture, a gradient shape stands in. */
function Picture({ visuals, look }: { visuals: Visuals; look: Look }) {
  if (visuals === "none") return null;
  const p = look.template.picture;
  const [rw, rh] = p.ratio.split(":").map(Number) as [number, number];
  const width = p.width;
  const height = Math.min(width * (rh / rw), 56.25 - p.safeMargin * 2);
  const radius = `${look.template.style.radius * 1.4}cqw`;
  const base = { position: "absolute", right: `${p.safeMargin}cqw`, top: "50%", transform: "translateY(-50%)", width: `${width}cqw`, height: `${height}cqw`, borderRadius: radius } as const;
  if (visuals === "abstract") return <div style={{ ...base, borderRadius: "50%", background: look.gradient, filter: "blur(2.4cqw)", opacity: 0.85 }} />;
  if (visuals === "photos") return <div style={{ ...base, background: `linear-gradient(160deg, rgba(255,160,60,.55), rgba(20,30,40,.9)), ${look.palette.panel}` }} />;
  return (
    <div style={{ ...base, background: look.palette.panel, display: "grid", placeItems: "center" }}>
      <div style={{ width: `${Math.min(width, height) * 0.55}cqw`, height: `${Math.min(width, height) * 0.55}cqw`, borderRadius: "50%", background: look.gradient, opacity: 0.9 }} />
    </div>
  );
}
