// Client-side navigation with page crossfade. Port of navigation.rs:
// intercept same-origin clicks, fetch the target HTML, parse the embedded
// bootstrap + article, swap the page in place with a crossfade, and keep the
// URL/history in sync. Falls back to a normal navigation on failure.
import { flush } from "solid-js";

import type { PageBootstrap, SiteBootstrap } from "../../site/model";
import { refreshScrollspy } from "./scrollspy";

const PAGE_TRANSITION_DURATION_MS = 325;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export interface NavigationOptions {
  base: string;
  initialRoute: string;
  setPage: (page: PageBootstrap) => void;
  setArticleHtml: (html: string) => void;
}

interface PageTransition {
  id: number;
  oldLayer: HTMLElement;
}

let transitionId = 0;
let currentRoute = "/";

export function installNavigation(options: NavigationOptions): void {
  currentRoute = options.initialRoute;
  document.addEventListener("click", (event) => {
    onClick(event, options);
  });
  window.addEventListener("popstate", () => {
    onPopState(options);
  });
}

function onClick(event: MouseEvent, options: NavigationOptions): void {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return;
  }
  const target = event.target;
  if (!(target instanceof Element)) {
    return;
  }
  const anchor = target.closest("a[href]");
  const htmlAnchor = anchor instanceof HTMLAnchorElement ? anchor : undefined;
  if (htmlAnchor === undefined) {
    return;
  }
  if (
    htmlAnchor.hasAttribute("download") ||
    (htmlAnchor.target !== "" && htmlAnchor.target !== "_self")
  ) {
    return;
  }

  const href = htmlAnchor.href;
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return;
  }
  if (window.location.origin !== url.origin) {
    return;
  }
  if (url.pathname !== options.base && !url.pathname.startsWith(`${options.base}/`)) {
    return;
  }

  const sameDocumentHash =
    url.hash !== "" &&
    window.location.pathname === url.pathname &&
    window.location.search === url.search;

  if (sameDocumentHash) {
    event.preventDefault();
    const fragment =
      htmlAnchor.getAttribute("href")?.split("#")[1] ?? decodeURIComponent(url.hash.slice(1));
    window.history.pushState(null, "", href);
    if (!scrollToFragment(fragment, true)) {
      window.location.hash = fragment;
    }
    return;
  }

  event.preventDefault();
  const route = routeFromPath(options.base, url.pathname);
  const fetchUrl = `${url.origin}${url.pathname}${url.search}`;
  const hash = url.hash;
  void loadPage(fetchUrl, route, hash, href, options, true);
}

function onPopState(options: NavigationOptions): void {
  const pathname = window.location.pathname;
  if (pathname !== options.base && !pathname.startsWith(`${options.base}/`)) {
    return;
  }
  const route = routeFromPath(options.base, pathname);
  const fetchUrl = `${window.location.origin}${pathname}${window.location.search}`;
  const hash = window.location.hash;
  if (currentRoute === route) {
    if (hash === "") {
      window.scrollTo(0, 0);
    } else {
      void scrollToFragment(hash.slice(1), true);
    }
    return;
  }
  const fallback = window.location.href;
  void loadPage(fetchUrl, route, hash, fallback, options, false);
}

function routeFromPath(base: string, pathname: string): string {
  const rest = pathname.slice(base.length);
  if (rest === "" || rest === "/") {
    return "/";
  }
  return `/${rest.replace(/\/+$/, "")}/`;
}

async function loadPage(
  fetchUrl: string,
  route: string,
  hash: string,
  fallback: string,
  options: NavigationOptions,
  commitHistory: boolean,
): Promise<void> {
  try {
    const response = await fetch(fetchUrl, {
      headers: { accept: "text/html" },
    });
    if (!response.ok) {
      throw new Error(`navigation returned HTTP ${response.status}`);
    }
    const html = await response.text();
    const parsed = new DOMParser().parseFromString(html, "text/html");
    if (parsed.querySelector("[data-doc-compatible]") === null) {
      throw new Error("target is not compatible with client navigation");
    }
    const bootstrapScript = parsed.getElementById("site-bootstrap");
    if (bootstrapScript?.textContent == null) {
      throw new Error("target bootstrap is missing");
    }
    const bootstrap = JSON.parse(bootstrapScript.textContent) as SiteBootstrap;
    if (bootstrap.page.route !== route) {
      throw new Error("target route does not match its bootstrap");
    }
    const nextArticle = parsed.getElementById("doc-article-body")?.innerHTML;
    if (nextArticle === undefined) {
      throw new Error("target article is missing");
    }

    if (commitHistory) {
      window.history.pushState(null, "", `${fetchUrl}${hash}`);
    }
    const title = `${bootstrap.page.metadata.title} | ${bootstrap.site.title}`;
    commitPageUpdate(options, nextArticle, bootstrap.page, title, hash);
  } catch (error) {
    if (fallback !== "") {
      window.location.href = fallback;
    } else {
      console.error(error);
    }
  }
}

function commitPageUpdate(
  options: NavigationOptions,
  nextArticle: string,
  nextPage: PageBootstrap,
  title: string,
  hash: string,
): void {
  const transition = preparePageTransition();
  options.setArticleHtml(nextArticle);
  options.setPage(nextPage);
  flush();
  currentRoute = nextPage.route;
  document.title = title;
  scrollAfterUpdate(hash);
  if (transition !== undefined) {
    startPageCrossfade(transition);
  }
}

function preparePageTransition(): PageTransition | undefined {
  if (prefersReducedMotion()) {
    return undefined;
  }
  const siteMain = document.querySelector<HTMLElement>(".site-main");
  const current = siteMain?.querySelector<HTMLElement>(".route-page-content");
  if (siteMain == null || current == null) {
    return undefined;
  }

  const oldLayer = current.cloneNode(true) as HTMLElement;
  stripCloneIds(oldLayer);
  const classes = oldLayer.getAttribute("class") ?? "";
  oldLayer.setAttribute("class", `${classes} route-transition-old`);
  oldLayer.setAttribute("aria-hidden", "true");
  oldLayer.setAttribute("inert", "");

  const rect = current.getBoundingClientRect();
  oldLayer.setAttribute(
    "style",
    `top:${rect.top}px;left:${rect.left}px;width:${rect.width}px;height:${rect.height}px;box-sizing:border-box`,
  );

  const id = ++transitionId;
  oldLayer.setAttribute("data-route-transition-old", String(id));
  document.body.append(oldLayer);
  siteMain.setAttribute("data-route-transition-id", String(id));
  return { id, oldLayer };
}

function startPageCrossfade(transition: PageTransition): void {
  window.requestAnimationFrame(() => {
    runPageCrossfade(transition);
  });
}

function runPageCrossfade(transition: PageTransition): void {
  const siteMain = document.querySelector<HTMLElement>(".site-main");
  if (siteMain?.getAttribute("data-route-transition-id") !== String(transition.id)) {
    transition.oldLayer.remove();
    return;
  }
  const nextPage = siteMain?.querySelector<HTMLElement>(".route-page-content");
  if (nextPage == null) {
    finishPageCrossfade(transition, undefined, undefined);
    return;
  }

  try {
    const oldAnimation = animateOpacity(transition.oldLayer, 1, 0, "route-page-old");
    const newAnimation = animateOpacity(nextPage, 0, 1, "route-page-new");
    void Promise.all([oldAnimation.finished, newAnimation.finished]).finally(() => {
      finishPageCrossfade(transition, oldAnimation, newAnimation);
    });
  } catch {
    finishPageCrossfade(transition, undefined, undefined);
  }
}

function animateOpacity(
  element: HTMLElement,
  fromOpacity: number,
  toOpacity: number,
  id: string,
): Animation {
  const animation = element.animate([{ opacity: fromOpacity }, { opacity: toOpacity }], {
    duration: PAGE_TRANSITION_DURATION_MS,
    easing: "cubic-bezier(0.4, 0, 0.2, 1)",
    fill: "both",
  });
  animation.id = id;
  return animation;
}

function finishPageCrossfade(
  transition: PageTransition,
  oldAnimation: Animation | undefined,
  newAnimation: Animation | undefined,
): void {
  const siteMain = document.querySelector<HTMLElement>(".site-main");
  if (siteMain?.getAttribute("data-route-transition-id") === String(transition.id)) {
    siteMain.removeAttribute("data-route-transition-id");
  }
  transition.oldLayer.remove();
  oldAnimation?.cancel();
  newAnimation?.cancel();
}

function stripCloneIds(clone: HTMLElement): void {
  clone.removeAttribute("id");
  clone.querySelectorAll("[id]").forEach((element) => {
    element.removeAttribute("id");
  });
}

function prefersReducedMotion(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function scrollAfterUpdate(hash: string): void {
  const fragment = hash.slice(1);
  if (fragment === "") {
    window.scrollTo(0, 0);
  } else {
    void scrollToFragment(fragment, false);
  }
  window.requestAnimationFrame(() => {
    refreshScrollspy();
  });
}

function scrollToFragment(fragment: string, smooth: boolean): boolean {
  const element = document.getElementById(fragment);
  if (element == null) {
    return false;
  }
  element.scrollIntoView({
    behavior: smooth ? "smooth" : "auto",
    block: "start",
  });
  return true;
}
