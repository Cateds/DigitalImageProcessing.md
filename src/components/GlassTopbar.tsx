import { useEffect, useState } from "react";
import { Menu, Moon, Search, Sun, ExternalLink } from "lucide-react";
import { GlassLens } from "@/components/liquid-glass";
import KineticGlassButton from "./KineticGlassButton";

export interface TopbarNavItem {
  label: string;
  href: string;
  external?: boolean;
  active?: boolean;
}

interface GlassTopbarProps {
  title: string;
  homeHref: string;
  nav: TopbarNavItem[];
  showSidebarToggle?: boolean;
}

function resolveActiveHref(nav: TopbarNavItem[], pathname: string): string | null {
  const norm = pathname.endsWith("/") ? pathname : `${pathname}/`;
  for (const item of nav) {
    if (item.external) continue;
    const itemNorm = item.href.endsWith("/") ? item.href : `${item.href}/`;
    if (itemNorm === norm) return item.href;
    const sectionPrefix = itemNorm.replace(/[^/]+\/$/, "");
    if (sectionPrefix !== "/" && sectionPrefix.length > 1 && norm.startsWith(sectionPrefix)) {
      return item.href;
    }
  }
  return nav.find((item) => item.active)?.href ?? null;
}

export default function GlassTopbar({
  title,
  homeHref,
  nav,
  showSidebarToggle = false,
}: GlassTopbarProps) {
  const [isDark, setIsDark] = useState(false);
  const [activeHref, setActiveHref] = useState<string | null>(
    () => nav.find((item) => item.active)?.href ?? null,
  );
  const [hasSidebar, setHasSidebar] = useState(showSidebarToggle);

  useEffect(() => {
    const syncRoute = () => {
      setActiveHref(resolveActiveHref(nav, window.location.pathname));
      setHasSidebar(Boolean(document.querySelector('[aria-label="课程目录"]')));
    };
    syncRoute();
    document.addEventListener("astro:page-load", syncRoute);
    return () => document.removeEventListener("astro:page-load", syncRoute);
  }, [nav]);

  useEffect(() => {
    const sync = () => {
      setIsDark(document.documentElement.dataset.theme === "dark");
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class"],
    });
    return () => observer.disconnect();
  }, []);

  const toggleTheme = () => {
    const next = isDark ? "light" : "dark";
    const commit = () => {
      document.documentElement.dataset.theme = next;
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        localStorage.setItem("dip-theme", next);
      } catch {
        // ignore storage errors
      }
      setIsDark(next === "dark");
    };

    const startViewTransition = (
      document as Document & { startViewTransition?: (cb: () => void) => unknown }
    ).startViewTransition;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && typeof startViewTransition === "function") {
      startViewTransition.call(document, commit);
      return;
    }
    commit();
  };

  const openSearch = () => {
    window.dispatchEvent(new CustomEvent("dip:open-search"));
  };

  const toggleSidebar = () => {
    window.dispatchEvent(new CustomEvent("dip:toggle-sidebar"));
  };

  return (
    <>
      <div className="progressive-blur-top" aria-hidden="true" data-pagefind-ignore />

      <header
        className="fixed top-3 inset-x-0 z-40 px-4 sm:px-6 pointer-events-none"
        data-pagefind-ignore
      >
        <div className="mx-auto max-w-[1400px] h-[48px] flex items-center justify-between gap-3">
          {/* Left: Brand Lockup */}
          <a
            href={homeHref}
            className="pointer-events-auto flex items-center gap-2.5 py-1.5 px-1 transition-opacity hover:opacity-80 min-w-0 shrink-0 no-underline"
          >
            <span
              aria-hidden="true"
              className="grid grid-cols-3 gap-[1.5px] p-[3px] rounded-[7px] bg-[var(--md-surface-container)] shrink-0"
            >
              <span className="size-[4.5px] rounded-[1px] bg-[var(--md-primary)]" />
              <span className="size-[4.5px] rounded-[1px] bg-[var(--md-primary)]/70" />
              <span className="size-[4.5px] rounded-[1px] bg-[var(--md-primary)]/45" />
              <span className="size-[4.5px] rounded-[1px] bg-[var(--md-primary)]/65" />
              <span className="size-[4.5px] rounded-[1px] bg-[var(--md-primary)]/90" />
              <span className="size-[4.5px] rounded-[1px] bg-[var(--md-primary)]/55" />
              <span className="size-[4.5px] rounded-[1px] bg-[var(--md-primary)]/40" />
              <span className="size-[4.5px] rounded-[1px] bg-[var(--md-primary)]/65" />
              <span className="size-[4.5px] rounded-[1px] bg-[var(--md-primary)]/85" />
            </span>
            <span className="font-[family-name:var(--font-display)] font-semibold tracking-[-0.02em] text-[15.5px] text-[var(--md-on-surface)] truncate">
              {title}
            </span>
          </a>

          {/* Center: MD3 Neutral Nav Track at rest + Liquid Glass Travelling Lens in motion */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:block pointer-events-auto"
          >
            <div
              role="tablist"
              aria-orientation="horizontal"
              data-glass-host=""
              className="relative isolate inline-flex items-center gap-0.5 rounded-full p-1 bg-[var(--md-surface-container-low)]"
            >
              <GlassLens value={activeHref} orientation="horizontal" />
              {nav.map((item) => {
                const selected = item.href === activeHref;
                return (
                  <a
                    key={item.href}
                    role="tab"
                    aria-selected={selected}
                    href={item.href}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noreferrer" : undefined}
                    onClick={() => {
                      if (!item.external) setActiveHref(item.href);
                    }}
                    className={`relative inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-[13px] whitespace-nowrap select-none no-underline transition-colors duration-200 [[data-glass-moving]_&]:transition-none ${
                      selected
                        ? "font-semibold text-[var(--md-on-secondary-container)] [[data-glass-traveling]_&]:text-[var(--md-on-surface-variant)]"
                        : "font-medium text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]"
                    }`}
                  >
                    {selected && (
                      <span
                        aria-hidden="true"
                        data-glass-highlight=""
                        className="absolute inset-0 rounded-full bg-[var(--md-secondary-container)] [[data-glass-moving]_&]:opacity-0"
                      />
                    )}
                    <span className="relative z-20 inline-flex items-center gap-1">
                      <span>{item.label}</span>
                      {item.external && <ExternalLink className="size-3 opacity-55" />}
                    </span>
                  </a>
                );
              })}
            </div>
          </nav>

          {/* Right: KineticGlassButton — 100% identical MD3 Neutral look at rest, Liquid Glass on hover/press */}
          <div className="pointer-events-auto flex items-center gap-2 shrink-0">
            <KineticGlassButton
              size="sm"
              onClick={openSearch}
              aria-label="搜索讲义"
              className="bg-[var(--md-surface-container-low)] hover:bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]"
            >
              <Search className="size-3.5 text-[var(--md-on-surface-muted)]" />
              <span className="hidden sm:inline text-[13px]">搜索</span>
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 ml-0.5 text-[10.5px] font-mono rounded-full bg-[var(--md-surface-container-high)] text-[var(--md-on-surface-muted)]">
                ⌘K
              </kbd>
            </KineticGlassButton>

            <KineticGlassButton
              size="sm"
              onClick={toggleTheme}
              aria-label={isDark ? "切换到浅色主题" : "切换到深色主题"}
              className="!px-2.5 !min-w-0 bg-[var(--md-surface-container-low)] hover:bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]"
              icon={isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            />

            {hasSidebar && (
              <KineticGlassButton
                size="sm"
                aria-label="打开章节目录"
                onClick={toggleSidebar}
                className="lg:hidden !px-2.5 !min-w-0 bg-[var(--md-surface-container-low)] hover:bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]"
                icon={<Menu className="size-4" />}
              />
            )}
          </div>
        </div>
      </header>
    </>
  );
}
