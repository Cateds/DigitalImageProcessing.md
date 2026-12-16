import { useEffect, useRef, useState, type MouseEvent } from "react";
import { GlassLens } from "@/components/liquid-glass";

export interface TocHeadingItem {
  depth: number;
  slug: string;
  text: string;
}

interface GlassTocProps {
  headings: TocHeadingItem[];
}

export default function GlassToc({ headings }: GlassTocProps) {
  const items = headings.filter((h) => h.depth >= 2 && h.depth <= 3);
  const [activeSlug, setActiveSlug] = useState<string>(items[0]?.slug ?? "");
  const [progress, setProgress] = useState(0);
  const lockUntilRef = useRef(0);

  useEffect(() => {
    if (items.length === 0) return;

    const targets = items
      .map((item) => document.getElementById(item.slug))
      .filter((el): el is HTMLElement => Boolean(el));

    const observer = new IntersectionObserver(
      (entries) => {
        if (performance.now() < lockUntilRef.current) return;
        const visible = entries.find((e) => e.isIntersecting);
        if (visible?.target.id) {
          setActiveSlug(visible.target.id);
        }
      },
      { rootMargin: "-96px 0px -66% 0px", threshold: 0 },
    );

    targets.forEach((el) => observer.observe(el));

    const updateProgress = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.max(0, Math.min(100, (window.scrollY / scrollable) * 100)));
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", updateProgress);
    };
  }, [items.length]);

  const handleSelect = (e: MouseEvent<HTMLAnchorElement>, slug: string) => {
    const target = document.getElementById(slug);
    if (!target) return;
    e.preventDefault();
    lockUntilRef.current = performance.now() + 650;
    setActiveSlug(slug);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    window.history.replaceState(null, "", `#${slug}`);
  };

  if (items.length === 0) return null;

  return (
    <aside
      aria-label="本页目录"
      data-pagefind-ignore
      className="hidden xl:block sticky top-[calc(var(--header-height)+10px)] w-[var(--toc-width)] shrink-0 pr-4 pl-1 py-2"
    >
      <div className="md3-panel p-4 max-h-[calc(100vh-var(--header-height)-32px)] overflow-y-auto overflow-x-clip">
        <div className="flex items-center justify-between mb-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--md-on-surface-muted)]">
            本页大纲
          </p>
          <span className="text-[10.5px] font-mono tabular-nums text-[var(--md-primary)]">
            {Math.round(progress)}%
          </span>
        </div>

        <div className="h-[3px] w-full rounded-full bg-[var(--md-surface-container-highest)] overflow-hidden mb-3">
          <div
            className="h-full rounded-full bg-[var(--md-primary)] transition-[width] duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Vertical Liquid Glass Lens over MD3 Neutral Highlight.
            The lens canvas is an oversized absolute layer; clip it in a padded wrapper so it
            cannot create scrollbars in the scrollable panel above while still having room to swell. */}
        <div className="-m-4 overflow-clip p-4">
          <div
            role="tablist"
            aria-orientation="vertical"
            data-glass-host=""
            className="relative isolate space-y-0.5 text-[12.5px] leading-snug"
          >
          <GlassLens value={activeSlug} orientation="vertical" />
          {items.map((heading) => {
            const active = activeSlug === heading.slug;
            return (
              <a
                key={heading.slug}
                role="tab"
                aria-selected={active}
                href={`#${heading.slug}`}
                draggable={false}
                onClick={(e) => handleSelect(e, heading.slug)}
                className={`relative block py-1.5 rounded-[12px] select-none no-underline transition-colors duration-200 [[data-glass-moving]_&]:transition-none ${
                  heading.depth === 3 ? "pl-5 pr-2.5" : "px-2.5"
                } ${
                  active
                    ? "font-medium text-[var(--md-on-secondary-container)] [[data-glass-traveling]_&]:text-[var(--md-on-surface-variant)]"
                    : "text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] md3-nav-hover"
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    data-glass-highlight=""
                    className="absolute inset-0 rounded-[12px] bg-[var(--md-secondary-container)] [[data-glass-moving]_&]:opacity-0"
                  />
                )}
                <span className="relative z-20 block">{heading.text}</span>
              </a>
            );
          })}
          </div>
        </div>
      </div>
    </aside>
  );
}
