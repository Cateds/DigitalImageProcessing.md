// Shared page-document context, computed identically on server (entry-server)
// and client (entry-client) so hydration matches.
import type { SiteBootstrap } from "../site/model";

export interface DocumentContext {
  base: string;
  language: string;
  /** Full <title>: "page | site". */
  title: string;
  description?: string;
  canonical: string;
  bootstrapJson: string;
  stylesheet: string;
  katexStylesheet: string;
  pagefindStylesheet?: string;
  themeScript: string;
  searchScript: string;
}

export function documentContext(
  bootstrap: SiteBootstrap,
  options: { dev: boolean },
): DocumentContext {
  const { base, site, page } = bootstrap;
  const route = page.route;
  const canonical = `${site.origin.replace(/\/+$/, "")}${
    route === "/" ? `${base}/` : `${base}${route}`
  }`;
  const bootstrapJson = JSON.stringify(bootstrap).replaceAll("<", "\\u003c");
  return {
    base,
    language: site.language,
    title: `${page.metadata.title} | ${site.title}`,
    description: page.metadata.description,
    canonical,
    bootstrapJson,
    stylesheet: `${base}/assets/main.css`,
    katexStylesheet: `${base}/assets/katex/katex.min.css`,
    pagefindStylesheet: options.dev ? undefined : `${base}/pagefind/pagefind-ui.css`,
    themeScript: THEME_SCRIPT,
    searchScript: searchScript(base, options.dev),
  };
}

const THEME_SCRIPT = `(()=>{try{const saved=localStorage.getItem('dip-theme');const theme=saved||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=theme}catch(_){document.documentElement.dataset.theme='light'}})();`;

function searchScript(base: string, pagefindAvailable: boolean): string {
  return `const base=${JSON.stringify(base)};const pagefindAvailable=${pagefindAvailable};let searchPromise;window.__dipLoadSearch=()=>{if(!pagefindAvailable){document.querySelector('#search-results').textContent='Search is available after a production build.';return Promise.resolve()}if(searchPromise)return searchPromise;searchPromise=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=\`\${base}/pagefind/pagefind-ui.js\`;script.onload=()=>{new window.PagefindUI({element:'#search-results',bundlePath:\`\${base}/pagefind/\`,baseUrl:\`\${base}/\`,showSubResults:true,showImages:false});resolve()};script.onerror=reject;document.head.append(script)}).catch(error=>{searchPromise=undefined;document.querySelector('#search-results').textContent='Search is available after a production build.';console.warn(error)});return searchPromise};document.addEventListener('keydown',event=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();document.querySelector('[aria-label="Search documentation"]')?.click()}if(event.key==='Escape')document.querySelector('#site-search')?.close()});`;
}
