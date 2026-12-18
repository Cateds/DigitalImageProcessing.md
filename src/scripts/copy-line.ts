const BOUND = "__dipCopyLineBound";

function bindCopyLine() {
  const globalWindow = window as unknown as Window & Record<string, unknown>;
  if (globalWindow[BOUND]) return;
  globalWindow[BOUND] = true;

  document.addEventListener("click", async (event) => {
    const target =
      event.target instanceof Element
        ? event.target.closest<HTMLButtonElement>("[data-copy-line]")
        : null;
    if (!target) return;

    const code = target.closest(".copy-line")?.querySelector<HTMLElement>(".copy-line-value");
    const value = code?.textContent?.trim() ?? "";
    if (!value) return;

    const label = target.querySelector<HTMLElement>(".copy-line-label");
    let next: "copied" | "failed" = "copied";
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      next = "failed";
    }

    target.dataset.copyState = next;
    if (label) label.textContent = next === "copied" ? "已复制" : "复制失败";
    window.setTimeout(() => {
      target.dataset.copyState = "";
      if (label) label.textContent = "复制";
    }, 1800);
  });
}

bindCopyLine();
