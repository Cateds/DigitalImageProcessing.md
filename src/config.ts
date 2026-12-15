export type SidebarPage = string;

export interface SidebarAutogenerate {
  directory: string;
}

export interface SidebarGroup {
  label: string;
  description?: string;
  items?: SidebarEntry[];
  autogenerate?: SidebarAutogenerate;
  collapsed?: boolean;
}

export type SidebarEntry = SidebarPage | SidebarGroup;

export interface SiteRepository {
  owner: string;
  name: string;
}

export interface SiteNavLink {
  label: string;
  href: string;
  external?: boolean;
}

export interface SiteConfig {
  title: string;
  subtitle?: string;
  description: string;
  lang: string;
  origin: string;
  repository?: SiteRepository;
  nav: SiteNavLink[];
  sidebar: SidebarEntry[];
}

export function defineSiteConfig(config: SiteConfig): SiteConfig {
  return config;
}

export function resolveBase(
  config: SiteConfig,
  env: Record<string, string | undefined> = process.env,
): string {
  const explicitBase = env.ASTRO_BASE;
  if (explicitBase) return normalizeBase(explicitBase);

  if (env.ASTRO_DEPLOY_TARGET !== "github-pages") return "/";

  const repository = config.repository;
  if (!repository) {
    throw new Error(
      "ASTRO_DEPLOY_TARGET=github-pages requires siteConfig.repository or an explicit ASTRO_BASE.",
    );
  }

  return repository.name.endsWith(".github.io") ? "/" : normalizeBase(repository.name);
}

export function normalizeBase(base: string): string {
  const segment = base.trim().replace(/^\/+|\/+$/g, "");
  return segment ? `/${segment}/` : "/";
}

export function withBase(pathname: string, base: string): string {
  if (/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(pathname) || pathname.startsWith("//")) {
    return pathname;
  }

  const normalizedBase = normalizeBase(base);
  const normalizedPath = pathname.replace(/^\/+/, "");

  // Avoid double-prefixing if pathname already starts with the base segment
  if (normalizedBase !== "/" && `/${normalizedPath}`.startsWith(normalizedBase)) {
    return `/${normalizedPath}`;
  }

  if (!normalizedPath) return normalizedBase;
  return `${normalizedBase}${normalizedPath}`;
}
