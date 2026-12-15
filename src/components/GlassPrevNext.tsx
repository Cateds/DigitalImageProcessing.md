import { ArrowLeft, ArrowRight } from "lucide-react";

export interface AdjacentLink {
  title: string;
  href: string;
}

interface GlassPrevNextProps {
  previous?: AdjacentLink;
  next?: AdjacentLink;
}

export default function GlassPrevNext({ previous, next }: GlassPrevNextProps) {
  if (!previous && !next) return null;

  return (
    <nav
      aria-label="上下篇切换"
      data-pagefind-ignore
      className="mt-14 pt-6 border-t border-[var(--md-outline-variant)] grid grid-cols-1 sm:grid-cols-2 gap-4"
    >
      {previous ? (
        <a
          href={previous.href}
          className="group md3-card md3-card-interactive p-5 no-underline"
        >
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-mono text-[var(--md-on-surface-muted)] mb-1.5">
            <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
            <span>Previous</span>
          </span>
          <span className="block text-[15px] font-medium text-[var(--md-on-surface)] group-hover:text-[var(--md-primary)] transition-colors">
            {previous.title}
          </span>
        </a>
      ) : (
        <div />
      )}

      {next && (
        <a
          href={next.href}
          className="group md3-card md3-card-interactive p-5 sm:text-right no-underline"
        >
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-mono text-[var(--md-on-surface-muted)] mb-1.5">
            <span>Next</span>
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
          <span className="block text-[15px] font-medium text-[var(--md-on-surface)] group-hover:text-[var(--md-primary)] transition-colors">
            {next.title}
          </span>
        </a>
      )}
    </nav>
  );
}
