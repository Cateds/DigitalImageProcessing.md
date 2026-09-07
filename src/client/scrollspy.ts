// TOC scrollspy. Port of install_toc_scrollspy/update_toc_scrollspy from the
// previous client/mod.rs: highlights the current section in both the outline
// and the compact outline, throttled with requestAnimationFrame.
const HEADING_SELECTOR =
  "#doc-article-body h2[id], #doc-article-body h3[id], #doc-article-body h4[id]";
const LINK_SELECTOR = ".outline a[href*='#'], .compact-outline a[href*='#']";
const ACTIVE_TOP = 104;

let installed = false;
let updatePending = false;

export function installScrollspy(): void {
  if (installed) {
    refreshScrollspy();
    return;
  }
  installed = true;
  window.addEventListener("scroll", scheduleUpdate);
  window.addEventListener("resize", scheduleUpdate);
  refreshScrollspy();
}

export function refreshScrollspy(): void {
  scheduleUpdate();
}

function scheduleUpdate(): void {
  if (updatePending) {
    return;
  }
  updatePending = true;
  window.requestAnimationFrame(() => {
    updatePending = false;
    updateScrollspy();
  });
}

function updateScrollspy(): void {
  const headings = document.querySelectorAll(HEADING_SELECTOR);
  const links = document.querySelectorAll(LINK_SELECTOR);

  const headingIds: string[] = [];
  let activeId: string | undefined;
  for (const heading of headings) {
    const id = heading.id;
    if (id === "") {
      continue;
    }
    if (activeId === undefined || heading.getBoundingClientRect().top <= ACTIVE_TOP) {
      activeId = id;
    }
    headingIds.push(id);
  }

  const root = document.documentElement;
  const atPageEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
  if (atPageEnd) {
    activeId = headingIds[headingIds.length - 1] ?? activeId;
  }

  for (const link of links) {
    const fragment = link.getAttribute("href")?.split("#")[1];
    if (fragment === activeId) {
      link.setAttribute("data-active", "");
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("data-active");
      link.removeAttribute("aria-current");
    }
  }
}
