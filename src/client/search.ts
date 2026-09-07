// Client-only search wiring: lazy-loads the pagefind UI on first open,
// binds the keyboard shortcuts. Port of search_script from html.rs.
declare global {
  interface Window {
    __dipLoadSearch?: () => Promise<void>;
  }
}

let searchPromise: Promise<void> | undefined;

function loadSearch(base: string, pagefindAvailable: boolean): Promise<void> {
  const results = document.querySelector("#search-results");
  if (!pagefindAvailable) {
    if (results) {
      results.textContent = "Search is available after a production build.";
    }
    return Promise.resolve();
  }
  if (searchPromise) {
    return searchPromise;
  }
  searchPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `${base}/pagefind/pagefind-ui.js`;
    script.onload = () => {
      new (
        window as unknown as {
          PagefindUI: new (options: {
            element: string;
            bundlePath: string;
            baseUrl: string;
            showSubResults: boolean;
            showImages: boolean;
          }) => unknown;
        }
      ).PagefindUI({
        element: "#search-results",
        bundlePath: `${base}/pagefind/`,
        baseUrl: `${base}/`,
        showSubResults: true,
        showImages: false,
      });
      resolve();
    };
    script.onerror = reject;
    document.head.append(script);
  }).catch((error) => {
    searchPromise = undefined;
    const results = document.querySelector("#search-results");
    if (results) {
      results.textContent = "Search is available after a production build.";
    }
    console.warn(error);
  });
  return searchPromise;
}

export function openSearch(base: string): void {
  document.querySelector<HTMLDialogElement>("#site-search")?.showModal();
  window.__dipLoadSearch?.();
}

export function installSearch(base: string, pagefindAvailable: boolean): void {
  window.__dipLoadSearch = () => loadSearch(base, pagefindAvailable);
  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      document.querySelector<HTMLElement>('[aria-label="Search documentation"]')?.click();
    }
    if (event.key === "Escape") {
      document.querySelector<HTMLDialogElement>("#site-search")?.close();
    }
  });
}
