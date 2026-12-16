import { ArrowLeft, ArrowRight } from "lucide-react";
import { GlassLayer, type GlassOptics } from "@/components/liquid-glass";

export interface AdjacentLink {
  title: string;
  href: string;
}

interface GlassPrevNextProps {
  previous?: AdjacentLink;
  next?: AdjacentLink;
}

const CARD_OPTICS: GlassOptics = {
  light: 0.12,
  rim: 0.2,
  bevel: 0.22,
  fresnel: 0.12,
  inner: 0.05,
  reflection: 0.16,
  caustic: 0.1,
  shadow: 0.08,
  shadowSoftness: 0.7,
  shadowOffset: 0.4,
  cursorLight: true,
};

const CARD_CLASS =
  "group relative isolate block overflow-hidden rounded-[var(--shape-lg)] p-5 no-underline select-none bg-[var(--md-surface-container-low)] border border-[var(--md-outline-variant)] transition-colors duration-200 hover:bg-[var(--md-surface-container)] cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] focus-visible:ring-offset-2";

export default function GlassPrevNext({ previous, next }: GlassPrevNextProps) {
  if (!previous && !next) return null;

  return (
    <nav
      aria-label="上下篇切换"
      data-pagefind-ignore
      className="mt-14 pt-6 border-t border-[var(--md-outline-variant)] grid grid-cols-1 sm:grid-cols-2 gap-4"
    >
      {previous ? (
        <a href={previous.href} draggable={false} data-glass-host="" className={CARD_CLASS}>
          <GlassLayer material="tinted" pull={true} swell={true} optics={CARD_OPTICS} />
          <span className="relative z-20 block">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-mono text-[var(--md-on-surface-muted)] mb-1.5">
              <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
              <span>Previous</span>
            </span>
            <span className="block text-[15px] font-medium text-[var(--md-on-surface)] group-hover:text-[var(--md-primary)] transition-colors">
              {previous.title}
            </span>
          </span>
        </a>
      ) : (
        <div />
      )}

      {next && (
        <a href={next.href} draggable={false} data-glass-host="" className={`${CARD_CLASS} sm:text-right`}>
          <GlassLayer material="tinted" pull={true} swell={true} optics={CARD_OPTICS} />
          <span className="relative z-20 block">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-mono text-[var(--md-on-surface-muted)] mb-1.5">
              <span>Next</span>
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
            <span className="block text-[15px] font-medium text-[var(--md-on-surface)] group-hover:text-[var(--md-primary)] transition-colors">
              {next.title}
            </span>
          </span>
        </a>
      )}
    </nav>
  );
}
