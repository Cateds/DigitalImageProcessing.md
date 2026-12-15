import type { GlassOptics } from "@/components/liquid-glass";

/**
 * Monet Low-Saturation × Apple HIG Liquid Glass Design System
 *
 * Strictly follows Apple HIG Liquid Glass layering:
 *   1. Content Layer: Clean, low-saturation Monet surfaces (paper/translucent cards,
 *      scholarly typography, diagrams). Never wrapped in heavy refractive glass.
 *   2. Functional Glass Layer: Floating navigation capsules, tactile buttons, tabs,
 *      sliders, switches, and elevated overlays (Search, Mobile Drawer).
 *      Never stack Liquid Glass on top of Liquid Glass.
 *
 * Optical tuning:
 *   Uses `radial` rim refraction with a tight falloff (`bendCurve: 14`) and subtle
 *   1px specular rim — avoiding thick milky 3D bevel rings.
 */

export const MONET_PALETTE = {
  light: {
    celadon: "#527c7a",
    celadonDeep: "#365958",
    wisteria: "#7a7094",
    ochre: "#b0866a",
    sage: "#648672",
    rose: "#a66c6d",
    tint: "#f7faf9",
    rim: "#ffffff",
    outline: "#2b4244",
  },
  dark: {
    celadon: "#88b6b3",
    celadonDeep: "#a6cecb",
    wisteria: "#aea3c8",
    ochre: "#cfa88f",
    sage: "#90b59e",
    rose: "#d49393",
    tint: "#1a2328",
    rim: "#e4f0ee",
    outline: "#070c0f",
  },
} as const;

export const MONET_GLASS_OPTICS = {
  /**
   * Floating navigation capsule (Topbar nav pill).
   * Crisp thin edge refraction + clean 1px rim, zero pillowy bevel.
   */
  chrome: {
    bendMode: "radial",
    bendDepth: 0.32,
    bendCurve: 14,
    refraction: 0.55,
    dispersion: 0.08,
    frostMix: 0.96,
    frostEdge: 0.95,
    saturation: 1.4,
    light: 0.16,
    rim: 0.5,
    bevel: 0.4,
    fresnel: 0.35,
    inner: 0.2,
    reflection: 0.35,
    caustic: 0.15,
    mirror: 0.35,
    cursorLight: true,
    shadow: 0,
    tintColor: MONET_PALETTE.light.tint,
    borderColor: MONET_PALETTE.light.rim,
    borderAlpha: 0.65,
    borderWidth: 1,
    outlineColor: MONET_PALETTE.light.outline,
    outlineAlpha: 0.09,
    outlineWidth: 0.75,
    dark: {
      tintColor: MONET_PALETTE.dark.tint,
      tint: 0.56,
      borderColor: MONET_PALETTE.dark.rim,
      borderAlpha: 0.24,
      outlineColor: MONET_PALETTE.dark.outline,
      outlineAlpha: 0.32,
    },
  } satisfies GlassOptics,

  /**
   * Elevated overlays (Search Modal, Mobile Drawer).
   * Higher frost for crisp readability over dense document text.
   */
  overlay: {
    bendMode: "radial",
    bendDepth: 0.28,
    bendCurve: 15,
    refraction: 0.45,
    dispersion: 0.06,
    frostMix: 1,
    frostEdge: 1,
    saturation: 1.38,
    light: 0.14,
    rim: 0.45,
    bevel: 0.35,
    fresnel: 0.3,
    inner: 0.18,
    reflection: 0.3,
    mirror: 0.25,
    cursorLight: false,
    shadow: 0,
    tintColor: "#f8fbfa",
    borderColor: "#ffffff",
    borderAlpha: 0.72,
    borderWidth: 1,
    outlineColor: MONET_PALETTE.light.outline,
    outlineAlpha: 0.1,
    outlineWidth: 0.75,
    dark: {
      tintColor: "#172025",
      tint: 0.68,
      borderColor: "#e4f0ee",
      borderAlpha: 0.26,
      outlineColor: "#040709",
      outlineAlpha: 0.4,
    },
  } satisfies GlassOptics,
} as const;

export const MONET_GLASS_PARAMS = {
  chrome: { tint: 0.58, blur: 16 },
  overlay: { tint: 0.72, blur: 20 },
} as const;
