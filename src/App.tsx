// App shell: topbar, sidebar, drawer, search dialog, page switching.
// Port of app.rs; signals carry the current page (bootstrap-driven),
// exactly like the previous Leptos design.
import { createSignal, onSettled } from "solid-js";

import type { NavItem, PageBootstrap, PageRef, SidebarSection, SiteBootstrap } from "../site/model";
import { installContentUpdates } from "./client/dev-content";
import { installNavigation } from "./client/navigation";
import { openSearch } from "./client/search";
import { installScrollspy } from "./client/scrollspy";
import { toggleTheme } from "./client/theme";
import { dctBasisSvg } from "./dct";
import { CloseIcon, MenuIcon, SearchIcon, ThemeIcon } from "./icons";

export default function App(props: { bootstrap: SiteBootstrap; articleHtml: string }) {
  const [page, setPage] = createSignal(props.bootstrap.page);
  const [articleHtml, setArticleHtml] = createSignal(props.articleHtml);
  // Shell state (site/nav/sidebar) is signal-driven so dev content updates
  // can repaint navigation without a full reload.
  const [shell, setShell] = createSignal({
    site: props.bootstrap.site,
    nav: props.bootstrap.nav,
    sidebar: props.bootstrap.sidebar,
  });
  const [drawerOpen, setDrawerOpen] = createSignal(false);
  const base = props.bootstrap.base;
  const site = shell().site;
  const nav = shell().nav;

  return (
    <>
      <a class="skip-link" href="#doc-article-body">
        Skip to content
      </a>
      <header class="topbar" data-pagefind-ignore>
        <div class="topbar-inner">
          <button
            class="icon-button mobile-menu-button"
            type="button"
            hidden={page().route === "/"}
            aria-label="Open navigation"
            aria-expanded={drawerOpen() ? "true" : "false"}
            onClick={() => setDrawerOpen(!drawerOpen())}
          >
            <MenuIcon />
          </button>
          <a class="site-brand" href={publicHref(base, "/")} aria-label={`${site.title} home`}>
            <span class="brand-name">{site.title}</span>
          </a>
          <nav class="topnav" aria-label="Primary navigation">
            {nav.map((item) => (
              <NavLink item={item} base={base} />
            ))}
          </nav>
          <div class="topbar-actions">
            <button
              class="search-button"
              type="button"
              aria-label="Search documentation"
              onClick={() => openSearch(base)}
            >
              <SearchIcon />
              <span>Search</span>
              <kbd>⌘ K</kbd>
            </button>
            <button
              class="icon-button"
              type="button"
              aria-label="Toggle color theme"
              onClick={() => toggleTheme()}
            >
              <ThemeIcon />
            </button>
          </div>
        </div>
      </header>

      <div
        class={["drawer-scrim", { visible: drawerOpen() }]}
        hidden={page().route === "/"}
        onClick={() => setDrawerOpen(false)}
        aria-hidden="true"
      ></div>
      <Sidebar
        base={base}
        sections={shell().sidebar}
        nav={nav}
        page={page}
        drawerOpen={drawerOpen}
        setDrawerOpen={setDrawerOpen}
      />

      <main class={["site-main", { home: page().route === "/" }]}>
        {page().route === "/" ? (
          <HomePage base={base} page={page()} articleHtml={articleHtml()} />
        ) : (
          <DocumentPage base={base} page={page()} articleHtml={articleHtml()} />
        )}
      </main>

      <SearchDialog />
      <ClientRuntime
        initialRoute={page().route}
        setPage={setPage}
        setArticleHtml={setArticleHtml}
        setShell={setShell}
        base={base}
      />
    </>
  );
}

function NavLink(props: { item: NavItem; base: string; onClick?: () => void }) {
  const href = props.item.external ? props.item.link : publicHref(props.base, props.item.link);
  return (
    <a
      href={href}
      target={props.item.external ? "_blank" : undefined}
      rel={props.item.external ? "noreferrer" : undefined}
      onClick={props.onClick}
    >
      {props.item.text}
    </a>
  );
}

function Sidebar(props: {
  base: string;
  sections: SidebarSection[];
  nav: NavItem[];
  page: () => PageBootstrap;
  drawerOpen: () => boolean;
  setDrawerOpen: (open: boolean) => void;
}) {
  return (
    <aside
      class={["sidebar", { open: props.drawerOpen() }]}
      hidden={props.page().route === "/"}
      data-pagefind-ignore
      aria-label="Course navigation"
    >
      <div class="sidebar-header">
        <button
          class="icon-button sidebar-close"
          type="button"
          aria-label="Close navigation"
          onClick={() => props.setDrawerOpen(false)}
        >
          <CloseIcon />
        </button>
      </div>
      <div class="sidebar-scroll">
        <nav class="sidebar-course-nav" aria-label="Course pages">
          {props.sections.map((section) => (
            <section class="sidebar-section">
              <h2>{section.label}</h2>
              <ul>
                {section.items.map((item) => (
                  <li>
                    <a
                      href={publicHref(props.base, item.route)}
                      class={{
                        active: props.page().route === item.route,
                      }}
                      aria-current={props.page().route === item.route ? "page" : undefined}
                      onClick={() => props.setDrawerOpen(false)}
                    >
                      {item.title}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
      </div>
      <nav class="sidebar-site-nav" aria-label="Site navigation">
        {props.nav.map((item) => (
          <NavLink item={item} base={props.base} onClick={() => props.setDrawerOpen(false)} />
        ))}
      </nav>
    </aside>
  );
}

function HomePage(props: { base: string; page: PageBootstrap; articleHtml: string }) {
  const hero = props.page.metadata.hero;
  if (hero === undefined) {
    throw new Error("splash homepage must define hero frontmatter");
  }
  return (
    <div class="home-page route-page-content">
      <section class="hero" data-pagefind-ignore>
        <div class="hero-copy">
          <h1 innerHTML={hero.title}></h1>
          {hero.tagline && <p class="hero-tagline">{hero.tagline}</p>}
          <div class="hero-actions">
            {hero.actions.map((action) => {
              const external =
                action.link.startsWith("https://") || action.link.startsWith("http://");
              const href = external ? action.link : publicHref(props.base, action.link);
              const primary = action.variant !== "minimal";
              return (
                <a
                  class={[
                    "button",
                    {
                      "button-primary": primary,
                      "button-secondary": !primary,
                    },
                  ]}
                  href={href}
                  target={external ? "_blank" : undefined}
                  rel={external ? "noreferrer" : undefined}
                >
                  {action.text}
                  {action.icon && (
                    <span class="button-icon" aria-hidden="true">
                      →
                    </span>
                  )}
                </a>
              );
            })}
          </div>
        </div>
        <div class="hero-visual" innerHTML={dctBasisSvg()}></div>
      </section>

      <article class="home-content" data-doc-page data-doc-compatible>
        <div
          id="doc-article-body"
          class="article-content"
          data-pagefind-body
          innerHTML={props.articleHtml}
        ></div>
      </article>
    </div>
  );
}

function DocumentPage(props: { base: string; page: PageBootstrap; articleHtml: string }) {
  const outline = props.page.headings.filter((heading) => heading.level >= 2 && heading.level <= 4);
  const [outlineOpen, setOutlineOpen] = createSignal(false);

  return (
    <div class="document-layout">
      <article class="document" data-doc-page data-doc-compatible>
        {outline.length > 0 && (
          <div class={["compact-outline", { open: outlineOpen() }]} data-pagefind-ignore>
            <button
              class="compact-outline-toggle"
              type="button"
              aria-expanded={outlineOpen() ? "true" : "false"}
              onClick={() => setOutlineOpen(!outlineOpen())}
            >
              On this page
            </button>
            <ul>
              {outline.map((heading) => (
                <li class={`outline-level-${heading.level}`}>
                  <a
                    href={`${props.base}${props.page.route}#${heading.id}`}
                    onClick={() => setOutlineOpen(false)}
                  >
                    {heading.text}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div class="route-page-content">
          {props.page.metadata.updated && (
            <header class="document-meta" data-pagefind-ignore>
              <p>
                最近更新{" "}
                <time datetime={props.page.metadata.updated}>{props.page.metadata.updated}</time>
              </p>
            </header>
          )}
          <div
            id="doc-article-body"
            class="article-content"
            data-pagefind-body
            innerHTML={props.articleHtml}
          ></div>
          <nav class="page-nav" aria-label="Adjacent pages" data-pagefind-ignore>
            <PageNavLink base={props.base} page={props.page.previous} previous />
            <PageNavLink base={props.base} page={props.page.next} previous={false} />
          </nav>
        </div>
      </article>
      <aside class="outline" data-pagefind-ignore aria-label="On this page">
        <p>On this page</p>
        <ul>
          {outline.map((heading) => (
            <li class={`outline-level-${heading.level}`}>
              <a href={`${props.base}${props.page.route}#${heading.id}`}>{heading.text}</a>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

function PageNavLink(props: { base: string; page?: PageRef | null; previous: boolean }) {
  if (props.page == null) {
    return null;
  }
  return (
    <a
      class={["page-nav-link", { next: !props.previous }]}
      href={publicHref(props.base, props.page.route)}
    >
      <span>{props.previous ? "Previous" : "Next"}</span>
      <strong>{props.page.title}</strong>
    </a>
  );
}

function SearchDialog() {
  return (
    <dialog id="site-search" class="search-dialog" data-pagefind-ignore>
      <div class="search-dialog-header">
        <div>
          <p>Search notes</p>
          <span>Chinese and English full-text search</span>
        </div>
        <button
          class="icon-button"
          type="button"
          aria-label="Close search"
          onClick={() => document.querySelector<HTMLDialogElement>("#site-search")?.close()}
        >
          <CloseIcon />
        </button>
      </div>
      <div id="search-results"></div>
    </dialog>
  );
}

/**
 * Client runtime placeholder: navigation, scrollspy, search/theme wiring
 * land in M4. Kept as a component so both server and client render it.
 */
function ClientRuntime(props: {
  initialRoute: string;
  setPage: (value: PageBootstrap) => void;
  setArticleHtml: (value: string) => void;
  setShell: (value: {
    site: SiteBootstrap["site"];
    nav: NavItem[];
    sidebar: SidebarSection[];
  }) => void;
  base: string;
}) {
  onSettled(() => {
    installNavigation({
      base: props.base,
      initialRoute: props.initialRoute,
      setPage: props.setPage,
      setArticleHtml: props.setArticleHtml,
    });
    installContentUpdates({
      initialRoute: props.initialRoute,
      setPage: props.setPage,
      setArticleHtml: props.setArticleHtml,
      setShell: props.setShell,
    });
    installScrollspy();
  });
  return <span id="client-runtime" hidden data-pagefind-ignore></span>;
}

export function publicHref(base: string, route: string): string {
  if (route === "/") {
    return `${base}/`;
  }
  return `${base}${route.startsWith(base) ? route.slice(base.length) : route}`;
}
