// Shared data contract. Mirror of the previous Rust model (model.rs):
// the JSON serialized into #site-bootstrap must keep the same shape.
// Types only — safe to import from the client bundle.

export interface PublicSiteMetadata {
  title: string;
  language: string;
  origin: string;
}

export interface NavItem {
  text: string;
  link: string;
  external: boolean;
}

export interface Heading {
  level: number;
  id: string;
  text: string;
}

export interface HeroAction {
  text: string;
  link: string;
  icon?: string;
  variant?: string;
}

export interface Hero {
  title: string;
  tagline?: string;
  actions: HeroAction[];
}

export interface PageMetadata {
  title: string;
  description?: string;
  updated?: string;
  template?: string;
  hero?: Hero;
}

export interface PageRef {
  title: string;
  route: string;
}

export interface SidebarSection {
  label: string;
  items: PageRef[];
}

export interface PageBootstrap {
  route: string;
  metadata: PageMetadata;
  headings: Heading[];
  previous?: PageRef | null;
  next?: PageRef | null;
}

export interface SiteBootstrap {
  base: string;
  site: PublicSiteMetadata;
  nav: NavItem[];
  sidebar: SidebarSection[];
  page: PageBootstrap;
}
