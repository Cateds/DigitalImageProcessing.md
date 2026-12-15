import { ArrowUpRight, BookOpen, Sigma } from "lucide-react";

export interface CourseSectionCard {
  label: string;
  description: string;
  count: number;
  href: string;
  accent: "celadon" | "wisteria";
  highlights: { title: string; href: string }[];
}

export default function CourseGlassGrid({ sections }: { sections: CourseSectionCard[] }) {
  return (
    <section
      aria-label="课程模块导览"
      data-pagefind-ignore
      className="mb-14 grid grid-cols-1 md:grid-cols-2 gap-5"
    >
      {sections.map((section) => {
        const isCeladon = section.accent === "celadon";
        return (
          <div
            key={section.label}
            className="md3-card md3-card-interactive p-6 flex flex-col justify-between gap-5"
          >
            <div>
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <span
                    className={`size-10 rounded-[14px] flex items-center justify-center ${
                      isCeladon
                        ? "bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]"
                        : "bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)]"
                    }`}
                  >
                    {isCeladon ? <BookOpen className="size-4.5" /> : <Sigma className="size-4.5" />}
                  </span>
                  <div>
                    <h2 className="font-[family-name:var(--font-display)] text-[18px] font-semibold tracking-[-0.015em] text-[var(--md-on-surface)]">
                      {section.label}
                    </h2>
                    <p className="text-[12.5px] text-[var(--md-on-surface-variant)]">
                      {section.description}
                    </p>
                  </div>
                </div>
                <span className="rounded-full px-3 py-1 text-[11px] font-mono tabular-nums bg-[var(--md-surface-container-high)] text-[var(--md-on-surface-variant)]">
                  {section.count} 篇
                </span>
              </div>

              <div className="rounded-[18px] bg-[var(--md-surface-container)] p-2 space-y-0.5">
                {section.highlights.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-[12px] text-[13.5px] text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] md3-nav-hover no-underline"
                  >
                    <span className="truncate">{item.title}</span>
                    <ArrowUpRight className="size-3.5 shrink-0 opacity-50" />
                  </a>
                ))}
              </div>
            </div>

            <a
              href={section.href}
              className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--md-primary)] hover:opacity-80 transition-opacity no-underline self-start"
            >
              <span>进入 {section.label}</span>
              <ArrowUpRight className="size-3.5" />
            </a>
          </div>
        );
      })}
    </section>
  );
}
