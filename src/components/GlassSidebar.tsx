import { useEffect, useState } from "react";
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

export interface SidebarNavLink {
  label: string;
  href: string;
  external?: boolean;
}

interface GlassSidebarProps {
  groups: SidebarGroupItem[];
  currentId: string;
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
  const [activeId, setActiveId] = useState(currentId);

  useEffect(() => {
    setActiveId(currentId);
  }, [currentId]);

  useEffect(() => {
    const syncFromLocation = () => {
      const matched = resolveSidebarId(groups, window.location.pathname);
      if (matched) setActiveId(matched);
    };
    syncFromLocation();
    document.addEventListener("astro:page-load", syncFromLocation);
    return () => document.removeEventListener("astro:page-load", syncFromLocation);
  }, [groups]);

  return (
    <aside
      aria-label="课程目录"
      data-pagefind-ignore
      className="hidden lg:block sticky top-[calc(var(--header-height)+10px)] w-[var(--sidebar-width)] shrink-0 pl-4 pr-1 py-2"
    >
      <div className="md3-panel p-3.5 max-h-[calc(100vh-var(--header-height)-32px)] overflow-y-auto overflow-x-clip">
        {/* Oversized GlassLens canvas is clipped in a padded wrapper so it cannot create scrollbars. */}
        <div className="-m-3.5 overflow-clip p-3.5">
        <nav
          role="tablist"
          aria-orientation="vertical"
          data-glass-host=""
          className="relative isolate space-y-5"
        >
          <GlassLens value={activeId} orientation="vertical" />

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
                        role="tab"
                        aria-selected={active}
                        aria-current={active ? "page" : undefined}
                        href={item.href}
                        draggable={false}
                        onClick={() => setActiveId(item.id)}
                        className={`relative block px-3 py-1.5 rounded-[14px] text-[13.5px] leading-snug select-none no-underline transition-colors duration-200 [[data-glass-moving]_&]:transition-none ${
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
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </nav>
        </div>
      </div>
    </aside>
  );
}
