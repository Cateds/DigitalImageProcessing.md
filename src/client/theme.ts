// Theme toggle (client only). The synchronous head script lives in
// theme-inline.js and is inlined via ?raw by document-context.
export function toggleTheme(): void {
  const root = document.documentElement;
  const current = root.getAttribute("data-theme") ?? "light";
  const next = current === "dark" ? "light" : "dark";
  root.setAttribute("data-theme", next);
  try {
    localStorage.setItem("dip-theme", next);
  } catch {
    // storage unavailable (private mode etc.)
  }
}
