import { ArrowRight, ExternalLink } from "lucide-react";
import KineticGlassButton from "./KineticGlassButton";

export interface HeroActionItem {
  label: string;
  href: string;
  primary?: boolean;
  external?: boolean;
}

export default function HeroActions({ actions }: { actions: HeroActionItem[] }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {actions.map((action, idx) => {
        const isPrimary = action.primary ?? idx === 0;
        return (
          <KineticGlassButton
            key={action.href}
            asChild
            size="lg"
            className={
              isPrimary
                ? "bg-[var(--md-primary)] text-[var(--md-on-primary)] font-medium tracking-[-0.01em] px-6"
                : "bg-[var(--md-surface-container-low)] hover:bg-[var(--md-surface-container)] text-[var(--md-on-surface)] border border-[var(--md-outline-variant)] font-medium px-5"
            }
          >
            <a
              href={action.href}
              draggable={false}
              target={action.external ? "_blank" : undefined}
              rel={action.external ? "noreferrer" : undefined}
              className="inline-flex items-center gap-2 no-underline"
            >
              <span>{action.label}</span>
              {action.external ? (
                <ExternalLink className="size-4 opacity-70" />
              ) : (
                <ArrowRight className="size-4" />
              )}
            </a>
          </KineticGlassButton>
        );
      })}
    </div>
  );
}
