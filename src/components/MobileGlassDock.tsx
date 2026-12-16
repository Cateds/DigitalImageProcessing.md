import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import {
  ArrowRight,
  ArrowUp,
  BookOpen,
  Compass,
  ExternalLink,
  ListTree,
  Search,
  X,
} from "lucide-react";
import { GlassLens } from "@/components/liquid-glass";
import KineticGlassButton from "./KineticGlassButton";
import type { SidebarGroupItem, SidebarNavLink } from "./GlassSidebar";
import type { TocHeadingItem } from "./GlassToc";

interface MobileGlassDockProps {
  mode: "doc" | "home";
  topNav: SidebarNavLink[];
  groups?: SidebarGroupItem[];
  currentId?: string;
  headings?: TocHeadingItem[];
  startReadingHref?: string;
}

type SheetKind = "sidebar" | "toc" | "nav" | null;

function resolveSidebarId(groups: SidebarGroupItem[], pathname: string): string | null {
  const norm = pathname.endsWith("/") ? pathname : `${pathname}/`;
  for (const group of groups) {
    for (const item of group.items) {
      const itemNorm = item.href.endsWith("/") ? item.href : `${item.href}/`;
      if (itemNorm === norm) return item.id;
    }
  }
  return null;
}

export default function MobileGlassDock({
  mode,
  topNav,
  groups = [],
  currentId = "",
  headings = [],
  startReadingHref = "/lectures/lec1/",
}: MobileGlassDockProps) {
  const tocItems = headings.filter((h) => h.depth >= 2 && h.depth <= 3);
  const [activeSheet, setActiveSheet] = useState<SheetKind>(null);
  const [renderedSheet, setRenderedSheet] = useState<SheetKind>(null);
  const [sheetVisible, setSheetVisible] = useState(false);

  const [activeId, setActiveId] = useState(currentId);
  const [activeSlug, setActiveSlug] = useState(tocItems[0]?.slug ?? "");
  const [progress, setProgress] = useState(0);
  const [bodyHeight, setBodyHeight] = useState<number | null>(null);

  const groupTabs = [
    ...groups.map((g) => g.label),
    ...(topNav.length > 0 ? ["导航"] : []),
  ];
  const [dirTab, setDirTab] = useState<string>(groupTabs[0] ?? "Lectures");

  const lockUntilRef = useRef(0);
  const sheetBodyRef = useRef<HTMLDivElement>(null);
  const sheetContentRef = useRef<HTMLDivElement>(null);

  // Sync active sidebar item across Astro View Transitions
  useEffect(() => {
    setActiveId(currentId);
  }, [currentId]);

  useEffect(() => {
    const syncRoute = () => {
      if (groups.length > 0) {
        const matched = resolveSidebarId(groups, window.location.pathname);
        if (matched) setActiveId(matched);
      }
      setActiveSheet(null);
    };
    syncRoute();
    document.addEventListener("astro:page-load", syncRoute);
    return () => document.removeEventListener("astro:page-load", syncRoute);
  }, [groups]);

  // Track reading progress + active heading
  useEffect(() => {
    const targets = tocItems
      .map((item) => document.getElementById(item.slug))
      .filter((el): el is HTMLElement => Boolean(el));

    const observer =
      targets.length > 0
        ? new IntersectionObserver(
            (entries) => {
              if (performance.now() < lockUntilRef.current) return;
              const visible = entries.find((e) => e.isIntersecting);
              if (visible?.target.id) {
                setActiveSlug(visible.target.id);
              }
            },
            { rootMargin: "-82px 0px -66% 0px", threshold: 0 },
          )
        : null;

    targets.forEach((el) => observer?.observe(el));

    const onScroll = () => {
      const y = window.scrollY;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(scrollable <= 0 ? 0 : Math.max(0, Math.min(100, (y / scrollable) * 100)));
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [tocItems.length]);

  // Reliable Bottom Sheet enter / exit animation + scroll lock
  useEffect(() => {
    if (activeSheet) {
      setRenderedSheet(activeSheet);
      document.documentElement.setAttribute("data-menu-open", "");
      const timer = window.setTimeout(() => setSheetVisible(true), 16);
      return () => window.clearTimeout(timer);
    }

    setSheetVisible(false);
    document.documentElement.removeAttribute("data-menu-open");
    const timer = window.setTimeout(() => {
      setRenderedSheet(null);
      setBodyHeight(null);
    }, 260);
    return () => window.clearTimeout(timer);
  }, [activeSheet]);

  // Smoothly animate sheet body height when switching Lectures / Papers / 导航 or 目录 / 大纲
  useLayoutEffect(() => {
    if (!renderedSheet) return;
    const contentEl = sheetContentRef.current;
    if (!contentEl) return;

    const measure = () => {
      const maxH = Math.max(180, Math.round(window.innerHeight * 0.48));
      const naturalH = contentEl.offsetHeight + 24;
      setBodyHeight(Math.min(naturalH, maxH));
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(contentEl);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [renderedSheet, dirTab, tocItems.length]);

  // Auto-scroll active Lecture/TOC item into view when sheet opens or tab switches
  useEffect(() => {
    if (!sheetVisible || !renderedSheet) return;
    const timer = window.setTimeout(() => {
      sheetBodyRef.current
        ?.querySelector<HTMLElement>('[aria-current="page"], [aria-selected="true"]')
        ?.scrollIntoView({ block: "nearest" });
    }, 90);
    return () => window.clearTimeout(timer);
  }, [sheetVisible, renderedSheet, dirTab]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveSheet(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.documentElement.removeAttribute("data-menu-open");
    };
  }, []);

  const toggleSheet = (kind: Exclude<SheetKind, null>) => {
    setActiveSheet((prev) => (prev === kind ? null : kind));
  };

  const openSearch = () => {
    setActiveSheet(null);
    window.dispatchEvent(new CustomEvent("dip:open-search"));
  };

  const scrollToHeading = (e: MouseEvent<HTMLAnchorElement>, slug: string) => {
    const target = document.getElementById(slug);
    if (!target) return;
    e.preventDefault();
    lockUntilRef.current = performance.now() + 650;
    setActiveSlug(slug);
    setActiveSheet(null);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    window.history.replaceState(null, "", `#${slug}`);
  };

  const scrollToTop = () => {
    setActiveSheet(null);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  };

  const activeGroup = groups.find((g) => g.label === dirTab) ?? groups[0];
  const visibilityClass = mode === "home" ? "md:hidden" : "xl:hidden";

  return (
    <div className={visibilityClass} data-pagefind-ignore>
      {/* MD3 Neutral Bottom Sheet — centered within the main content column, above the Dock */}
      {renderedSheet && (
        <div
          className="fixed inset-0 z-40 flex items-end pb-[74px]"
          role="dialog"
          aria-modal="true"
          aria-label={
            renderedSheet === "toc"
              ? "本页大纲"
              : renderedSheet === "sidebar"
                ? "课程目录"
                : "站点导航"
          }
        >
          <div
            className={`fixed inset-0 bg-black/24 dark:bg-black/50 backdrop-blur-[4px] transition-opacity duration-200 ease-out ${
              sheetVisible ? "opacity-100" : "opacity-0"
            }`}
            onClick={() => setActiveSheet(null)}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full mx-auto max-w-[1440px] flex items-end gap-2 sm:gap-4 pointer-events-none">
            {mode === "doc" && (
              <div aria-hidden="true" className="hidden lg:block w-[var(--sidebar-width)] shrink-0" />
            )}
            <div className="min-w-0 flex-1 flex justify-center px-3 sm:px-8 lg:px-12">
              <div
                className={`pointer-events-auto w-full max-w-[540px] transition-[transform,opacity] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  sheetVisible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
                }`}
              >
                <div className="rounded-[26px] bg-[var(--md-surface-container-low)] shadow-[0_20px_50px_-18px_rgba(0,0,0,0.28)] flex flex-col overflow-hidden">
                  {/* Drag Handle */}
                  <div className="flex justify-center pt-2.5 pb-1 shrink-0">
                    <span
                      aria-hidden="true"
                      className="w-9 h-1 rounded-full bg-[var(--md-on-surface-muted)]/25"
                    />
                  </div>

                  {/* Sheet Header */}
                  {renderedSheet === "toc" && (
                    <div key="hdr-toc" className="dip-tab-in shrink-0">
                      <div className="px-5 pt-1 pb-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="text-[14px] font-semibold text-[var(--md-on-surface)]">
                            本页大纲
                          </span>
                          <span className="text-[11.5px] font-mono tabular-nums text-[var(--md-primary)]">
                            {Math.round(progress)}%
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={scrollToTop}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] text-[var(--md-on-surface-variant)] hover:text-[var(--md-primary)] md3-nav-hover cursor-pointer"
                          >
                            <ArrowUp className="size-3.5" />
                            <span>回顶部</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveSheet(null)}
                            aria-label="关闭大纲"
                            className="size-8 rounded-full flex items-center justify-center text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] md3-nav-hover cursor-pointer"
                          >
                            <X className="size-4" />
                          </button>
                        </div>
                      </div>
                      <div className="mx-5 h-[3px] rounded-full bg-[var(--md-surface-container-highest)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--md-primary)] transition-[width] duration-150"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {renderedSheet === "sidebar" && (
                    <div key="hdr-sidebar" className="dip-tab-in shrink-0">
                      <div className="px-5 pt-1 pb-2.5 flex items-center justify-between gap-2">
                        <span className="text-[14px] font-semibold text-[var(--md-on-surface)]">
                          课程目录
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveSheet(null)}
                          aria-label="关闭目录"
                          className="size-8 rounded-full flex items-center justify-center text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] md3-nav-hover cursor-pointer"
                        >
                          <X className="size-4" />
                        </button>
                      </div>

                      {groupTabs.length > 1 && (
                        <div className="px-5 pb-1.5">
                          <div
                            role="tablist"
                            aria-orientation="horizontal"
                            data-glass-host=""
                            className="relative isolate inline-flex items-center gap-0.5 p-1 rounded-full bg-[var(--md-surface-container)]"
                          >
                            <GlassLens value={dirTab} orientation="horizontal" />
                            {groupTabs.map((tab) => {
                              const selected = dirTab === tab;
                              return (
                                <button
                                  key={tab}
                                  type="button"
                                  role="tab"
                                  aria-selected={selected}
                                  onClick={() => setDirTab(tab)}
                                  className={`relative px-3.5 py-1 rounded-full text-[12.5px] whitespace-nowrap select-none cursor-pointer transition-colors duration-200 [[data-glass-moving]_&]:transition-none ${
                                    selected
                                      ? "font-semibold text-[var(--md-on-secondary-container)] [[data-glass-traveling]_&]:text-[var(--md-on-surface-variant)]"
                                      : "font-medium text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]"
                                  }`}
                                >
                                  {selected && (
                                    <span
                                      aria-hidden="true"
                                      data-glass-highlight=""
                                      className="absolute inset-0 rounded-full bg-[var(--md-surface-container-lowest)] dark:bg-[var(--md-surface-container-highest)] [[data-glass-moving]_&]:opacity-0"
                                    />
                                  )}
                                  <span className="relative z-20">{tab}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {renderedSheet === "nav" && (
                    <div key="hdr-nav" className="dip-tab-in shrink-0">
                      <div className="px-5 pt-1 pb-2 flex items-center justify-between gap-2">
                        <span className="text-[14px] font-semibold text-[var(--md-on-surface)]">
                          站点导航
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveSheet(null)}
                          aria-label="关闭导航"
                          className="size-8 rounded-full flex items-center justify-center text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] md3-nav-hover cursor-pointer"
                        >
                          <X className="size-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Unified Scrollable Body with Smooth Animated Height */}
                  <div
                    ref={sheetBodyRef}
                    style={bodyHeight !== null ? { height: `${bodyHeight}px` } : undefined}
                    className={`overflow-y-auto px-5 py-3 ${
                      sheetVisible
                        ? "transition-[height] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                        : ""
                    }`}
                  >
                    {/* Clip the oversized GlassLens canvas in the sheet's padding box so it never
                        creates spurious scrollbars, while leaving its swell room inside the sheet. */}
                    <div className="-mx-5 -my-3 overflow-clip px-5 py-3">
                    <div ref={sheetContentRef}>
                      {renderedSheet === "toc" && (
                        <div
                          key="body-toc"
                          role="tablist"
                          aria-orientation="vertical"
                          data-glass-host=""
                          className="dip-tab-in relative isolate space-y-0.5 text-[13.5px] leading-snug"
                        >
                          <GlassLens value={activeSlug} orientation="vertical" />
                          {tocItems.map((heading) => {
                            const active = activeSlug === heading.slug;
                            return (
                              <a
                                key={heading.slug}
                                role="tab"
                                aria-selected={active}
                                href={`#${heading.slug}`}
                                draggable={false}
                                onClick={(e) => scrollToHeading(e, heading.slug)}
                                className={`relative block py-2 rounded-[14px] select-none no-underline transition-colors duration-200 [[data-glass-moving]_&]:transition-none ${
                                  heading.depth === 3 ? "pl-6 pr-3" : "px-3.5"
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
                                    className="absolute inset-0 rounded-[14px] bg-[var(--md-secondary-container)] [[data-glass-moving]_&]:opacity-0"
                                  />
                                )}
                                <span className="relative z-20 block">{heading.text}</span>
                              </a>
                            );
                          })}
                        </div>
                      )}

                      {renderedSheet === "sidebar" &&
                        (dirTab === "导航" ? (
                          <div key="tab-nav" className="dip-tab-in space-y-1">
                            {topNav.map((link) => (
                              <a
                                key={link.href}
                                href={link.href}
                                draggable={false}
                                target={link.external ? "_blank" : undefined}
                                rel={link.external ? "noreferrer" : undefined}
                                onClick={() => setActiveSheet(null)}
                                className="flex items-center justify-between px-3.5 py-2.5 rounded-[14px] text-[14px] font-medium text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] md3-nav-hover no-underline"
                              >
                                <span>{link.label}</span>
                                {link.external && <ExternalLink className="size-3.5 opacity-55" />}
                              </a>
                            ))}
                          </div>
                        ) : (
                          activeGroup && (
                            <nav
                              key={`tab-${activeGroup.label}`}
                              role="tablist"
                              aria-orientation="vertical"
                              data-glass-host=""
                              className="dip-tab-in relative isolate space-y-0.5"
                            >
                              <GlassLens value={activeId} orientation="vertical" />
                              {activeGroup.items.map((item) => {
                                const active = item.id === activeId;
                                return (
                                  <a
                                    key={item.id}
                                    role="tab"
                                    aria-selected={active}
                                    aria-current={active ? "page" : undefined}
                                    href={item.href}
                                    draggable={false}
                                    onClick={() => {
                                      setActiveId(item.id);
                                      setActiveSheet(null);
                                    }}
                                    className={`relative block px-3.5 py-2 rounded-[14px] text-[13.5px] leading-snug select-none no-underline transition-colors duration-200 [[data-glass-moving]_&]:transition-none ${
                                      active
                                        ? "font-medium text-[var(--md-on-secondary-container)] [[data-glass-traveling]_&]:text-[var(--md-on-surface-variant)]"
                                        : "text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] md3-nav-hover"
                                    }`}
                                  >
                                    {active && (
                                      <span
                                        aria-hidden="true"
                                        data-glass-highlight=""
                                        className="absolute inset-0 rounded-[14px] bg-[var(--md-secondary-container)] [[data-glass-moving]_&]:opacity-0"
                                      />
                                    )}
                                    <span className="relative z-20 block">{item.label}</span>
                                  </a>
                                );
                              })}
                            </nav>
                          )
                        ))}

                      {renderedSheet === "nav" && (
                        <nav key="body-nav" className="dip-tab-in space-y-1">
                          {topNav.map((link) => (
                            <a
                              key={link.href}
                              href={link.href}
                              draggable={false}
                              target={link.external ? "_blank" : undefined}
                              rel={link.external ? "noreferrer" : undefined}
                              onClick={() => setActiveSheet(null)}
                              className="flex items-center justify-between px-3.5 py-2.5 rounded-[14px] text-[14px] font-medium text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] md3-nav-hover no-underline"
                            >
                              <span>{link.label}</span>
                              {link.external && <ExternalLink className="size-3.5 opacity-55" />}
                            </a>
                          ))}
                        </nav>
                      )}
                    </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Thumb-Zone Liquid Glass Dock — centered within the main content column */}
      <div className="fixed bottom-4 inset-x-0 z-50 pointer-events-none">
        <div className="mx-auto max-w-[1440px] flex items-center gap-2 sm:gap-4">
          {mode === "doc" && (
            <div aria-hidden="true" className="hidden lg:block w-[var(--sidebar-width)] shrink-0" />
          )}
          <div className="min-w-0 flex-1 flex justify-center px-4 sm:px-8 lg:px-12">
            <div className="pointer-events-auto inline-flex items-center gap-2">
              {mode === "doc" ? (
                <>
                  {/* Unified MD3 Neutral Pill Track + Liquid Glass Lens */}
                  <div
                    role="tablist"
                    aria-orientation="horizontal"
                    data-glass-host=""
                    className="relative isolate inline-flex items-center gap-0.5 p-1 rounded-full bg-[var(--md-surface-container-low)] shadow-[0_10px_28px_-12px_rgba(0,0,0,0.22)]"
                  >
                    <GlassLens value={activeSheet} orientation="horizontal" />

                    {/* Directory trigger: below lg */}
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeSheet === "sidebar"}
                      onClick={() => toggleSheet("sidebar")}
                      className={`lg:hidden relative inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] whitespace-nowrap select-none cursor-pointer transition-colors duration-200 [[data-glass-moving]_&]:transition-none ${
                        activeSheet === "sidebar"
                          ? "font-semibold text-[var(--md-on-secondary-container)] [[data-glass-traveling]_&]:text-[var(--md-on-surface-variant)]"
                          : "font-medium text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]"
                      }`}
                    >
                      {activeSheet === "sidebar" && (
                        <span
                          aria-hidden="true"
                          data-glass-highlight=""
                          className="absolute inset-0 rounded-full bg-[var(--md-secondary-container)] [[data-glass-moving]_&]:opacity-0"
                        />
                      )}
                      <span className="relative z-20 inline-flex items-center gap-1.5">
                        <BookOpen className="size-3.5" />
                        <span>目录</span>
                      </span>
                    </button>

                    {/* TOC trigger */}
                    {tocItems.length > 0 && (
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeSheet === "toc"}
                        onClick={() => toggleSheet("toc")}
                        className={`relative inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] whitespace-nowrap select-none cursor-pointer transition-colors duration-200 [[data-glass-moving]_&]:transition-none ${
                          activeSheet === "toc"
                            ? "font-semibold text-[var(--md-on-secondary-container)] [[data-glass-traveling]_&]:text-[var(--md-on-surface-variant)]"
                            : "font-medium text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]"
                        }`}
                      >
                        {activeSheet === "toc" && (
                          <span
                            aria-hidden="true"
                            data-glass-highlight=""
                            className="absolute inset-0 rounded-full bg-[var(--md-secondary-container)] [[data-glass-moving]_&]:opacity-0"
                          />
                        )}
                        <span className="relative z-20 inline-flex items-center gap-1.5">
                          <ListTree className="size-3.5" />
                          <span>大纲</span>
                          <span className="text-[11px] font-mono tabular-nums text-[var(--md-primary)]">
                            {Math.round(progress)}%
                          </span>
                        </span>
                      </button>
                    )}

                    {/* Tablet (lg..xl): quick Back to Top */}
                    <button
                      type="button"
                      onClick={scrollToTop}
                      aria-label="回到顶部"
                      className="hidden lg:inline-flex relative items-center gap-1 h-9 px-3 rounded-full text-[12.5px] font-medium text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] cursor-pointer"
                    >
                      <ArrowUp className="size-3.5" />
                      <span>顶部</span>
                    </button>
                  </div>

                  {/* Standalone Floating Liquid Glass Search Button */}
                  <KineticGlassButton
                    size="md"
                    onClick={openSearch}
                    aria-label="搜索讲义"
                    className="lg:hidden !h-11 !w-11 !px-0 bg-[var(--md-surface-container-low)] hover:bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] shadow-[0_10px_28px_-12px_rgba(0,0,0,0.22)]"
                    icon={<Search className="size-4" />}
                  />
                </>
              ) : (
                <>
                  <KineticGlassButton
                    size="md"
                    onClick={() => toggleSheet("nav")}
                    aria-label="站点导航"
                    className={`!h-11 !px-4 shadow-[0_10px_28px_-12px_rgba(0,0,0,0.22)] ${
                      activeSheet === "nav"
                        ? "bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)]"
                        : "bg-[var(--md-surface-container-low)] hover:bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]"
                    }`}
                    icon={<Compass className="size-4" />}
                    iconPosition="start"
                  >
                    导航
                  </KineticGlassButton>

                  <KineticGlassButton
                    asChild
                    size="md"
                    className="!h-11 !px-5 bg-[var(--md-primary)] text-[var(--md-on-primary)] shadow-[0_10px_28px_-12px_rgba(0,0,0,0.22)]"
                  >
                    <a href={startReadingHref} className="inline-flex items-center gap-1.5 no-underline">
                      <span>开始阅读</span>
                      <ArrowRight className="size-4" />
                    </a>
                  </KineticGlassButton>

                  <KineticGlassButton
                    size="md"
                    onClick={openSearch}
                    aria-label="搜索讲义"
                    className="!h-11 !w-11 !px-0 bg-[var(--md-surface-container-low)] hover:bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] shadow-[0_10px_28px_-12px_rgba(0,0,0,0.22)]"
                    icon={<Search className="size-4" />}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
