// Minimal 404 page, shared by the SSR handler and the static generator.
export function notFoundHtml(base: string, language: string, title: string): string {
  return `<!doctype html><html lang="${language}" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found | ${title}</title><link rel="stylesheet" href="${base}/assets/main.css"></head><body><main class="not-found"><p class="hero-eyebrow">404</p><h1>Page not found</h1><p>The requested note does not exist.</p><a class="button button-primary" href="${base}/">Return home</a></main></body></html>`;
}
