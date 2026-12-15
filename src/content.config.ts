import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { entryPathToId } from "./lib/routes";

const heroAction = z.object({
  text: z.string().optional(),
  label: z.string().optional(),
  link: z.string().optional(),
  href: z.string().optional(),
  icon: z.string().optional(),
  variant: z.string().optional(),
  primary: z.boolean().optional(),
});

const docs = defineCollection({
  loader: glob({
    base: "./docs",
    pattern: "**/*.{md,mdx}",
    generateId: ({ entry }) => entryPathToId(entry),
  }),
  schema: z.object({
    title: z.string().optional(),
    description: z.string().optional(),
    template: z.enum(["doc", "splash"]).optional(),
    layout: z.enum(["doc", "home"]).optional(),
    hero: z
      .object({
        title: z.string(),
        tagline: z.string().optional(),
        actions: z.array(heroAction).optional(),
      })
      .optional(),
    toc: z
      .union([
        z.boolean(),
        z.object({
          minHeadingLevel: z.number().int().min(1).max(6).default(2),
          maxHeadingLevel: z.number().int().min(1).max(6).default(3),
        }),
      ])
      .default(true),
    sidebar: z
      .object({
        label: z.string().optional(),
        order: z.number().optional(),
        hidden: z.boolean().optional(),
      })
      .optional(),
  }),
});

export const collections = { docs };
