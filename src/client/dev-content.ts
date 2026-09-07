// Dev-only: in-place content hot updates. The dev server broadcasts
// "dip:content-updated" when docs/** change; we re-fetch the current page,
// swap the article (and title), preserving scroll, theme, and state.
// Tree-shaken from production builds (import.meta.hot is replaced).
if (import.meta.hot) {
  import.meta.hot.on("dip:content-updated", () => {
    void refreshCurrentPage();
  });
}

async function refreshCurrentPage(): Promise<void> {
  try {
    const response = await fetch(location.href, {
      headers: { accept: "text/html" },
    });
    if (!response.ok) {
      return;
    }
    const html = await response.text();
    const parsed = new DOMParser().parseFromString(html, "text/html");
    const article = parsed.getElementById("doc-article-body");
    if (article) {
      document.getElementById("doc-article-body")?.replaceWith(article);
      document.title = parsed.title;
    }
  } catch {
    // transient failures leave the current page untouched
  }
}
