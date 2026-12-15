import { useEffect, useState } from "react";
import { BookOpen, X } from "lucide-react";
import { GlassLens } from "@/components/liquid-glass";

export interface SidebarLinkItem {
  id: string;
  label: string;
  href: string;
}

export interface SidebarGroupItem {
  label: string;
  description?: string;
  items: SidebarLinkItem[];
}

interface GlassSidebarProps {
  groups: SidebarGroupItem[];
  currentId: string;
}

function SidebarNavList({
  groups,
  activeId,
  onSelect,
  enableLens = false,
}: {
  groups: SidebarGroupItem[];
  activeId: string;
  onSelect?: (id: string) => void;
  enableLens?: boolean;
}) {
  return (
    <nav
      role={enableLens ? "tablist" : undefined}
      aria-orientation={enableLens ? "vertical" : undefined}
      data-glass-host={enableLens ? "" : undefined}
      className="relative isolate space-y-5"
    >
      {enableLens && <GlassLens value={activeId} orientation="vertical" />}

      {groups.map((group) => (
        <section key={group.label}>
          <div className="px-3 mb-1.5 flex items-center justify-between">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--md-on-surface-muted)]">
              {group.label}
            </h2>
            <span className="text-[10.5px] font-mono tabular-nums text-[var(--md-on-surface-muted)]">
              {group.items.length}
            </span>
          </div>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = item.id === activeId;
              return (
                <li key={item.id}>
                  <a
                    role={enableLens ? "tab" : undefined}
                    aria-selected={enableLens ? active : undefined}
                    aria-current={active ? "page" : undefined}
                    href={item.href}
                    onClick={() => onSelect?.(item.id)}
                    className={`relative block px-3 py-1.5 rounded-[14px] text-[13.5px] leading-snug select-none no-underline transition-colors duration-200 [[data-glass-moving]_&]:transition-none ${
                      active
                        ? "font-medium text-[var(--md-on-secondary-container)] [[data-glass-traveling]_&]:text-[var(--md-on-surface-variant)]"
                        : "text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] md3-nav-hover"
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        data-glass-highlight={enableLens ? "" : undefined}
                        className={`absolute inset-0 rounded-[14px] bg-[var(--md-secondary-container)] ${
                          enableLens ? "[[data-glass-moving]_&]:opacity-0" : ""
                        }`}
                      />
                    )}
                    <span className="relative z-20 block">{item.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </nav>
  );
}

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

export default function GlassSidebar({ groups, currentId }: GlassSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeId, setActiveId] = useState(currentId);

  useEffect(() => {
    setActiveId(currentId);
  }, [currentId]);

  useEffect(() => {
    const syncFromLocation = () => {
      const matched = resolveSidebarId(groups, window.location.pathname);
      if (matched) setActiveId(matched);
      setMobileOpen(false);
    };
    syncFromLocation();
    document.addEventListener("astro:page-load", syncFromLocation);
    return () => document.removeEventListener("astro:page-load", syncFromLocation);
  }, [groups]);

  useEffect(() => {
    const onToggle = () => setMobileOpen((prev) => !prev);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("dip:toggle-sidebar", onToggle);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("dip:toggle-sidebar", onToggle);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <>
      {/* Desktop: Unified MD3E Tonal Sidebar + Vertical Liquid Glass Lens */}
      <aside
        aria-label="课程目录"
        data-pagefind-ignore
        className="hidden lg:block sticky top-[calc(var(--header-height)+10px)] w-[var(--sidebar-width)] shrink-0 pl-4 pr-1 py-2"
      >
        <div className="md3-panel p-3.5 max-h-[calc(100vh-var(--header-height)-32px)] overflow-y-auto overflow-x-visible">
          <SidebarNavList
            groups={groups}
            activeId={activeId}
            onSelect={(id) => setActiveId(id)}
            enableLens={true}
          />
        </div>
      </aside>

      {/* Mobile: Unified MD3E Tonal Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          data-pagefind-ignore
          role="dialog"
          aria-modal="true"
          aria-label="课程章节目录"
        >
          <div
            className="fixed inset-0 bg-black/28 dark:bg-black/52 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[min(86vw,310px)] p-3 h-full flex flex-col">
            <div className="rounded-[28px] bg-[var(--md-surface-container-low)] p-4 flex-1 flex flex-col overflow-hidden shadow-2xl">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--md-outline-variant)]">
                <div className="flex items-center gap-2 text-[13.5px] font-semibold text-[var(--md-on-surface)]">
                  <BookOpen className="size-4 text-[var(--md-primary)]" />
                  <span>课程目录</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="关闭目录"
                  className="size-8 rounded-full flex items-center justify-center text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] md3-nav-hover cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="overflow-y-auto flex-1 pr-0.5">
                <SidebarNavList
                  groups={groups}
                  activeId={activeId}
                  onSelect={(id) => {
                    setActiveId(id);
                    setMobileOpen(false);
                  }}
                  enableLens={false}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
