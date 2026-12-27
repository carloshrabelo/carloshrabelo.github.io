import { defineCollection } from "astro:content"
import { glob } from "astro/loaders"
import { z } from "astro/zod"

/** Year-month, e.g. "2022-10". */
const yearMonth = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use o formato YYYY-MM")

/** A text in Portuguese (required) with an optional English version. */
const localized = <T extends z.ZodType>(schema: T) =>
  z.object({ pt: schema, en: schema.optional() })

const experience = defineCollection({
  loader: glob({
    pattern: "**/*.{yaml,yml}",
    base: "./src/content/experience",
  }),
  schema: z.object({
    company: z.string(),
    role: localized(z.string()),
    start: yearMonth,
    /** Omit for the current job. */
    end: yearMonth.optional(),
    /** Client the work was done for, when hired through a consultancy. */
    client: z.string().optional(),
    /** City / work model, e.g. "Lisbon (Hybrid)". */
    location: localized(z.string()).optional(),
    /** Each item may contain inline Markdown links: [text](https://…) */
    description: localized(z.array(z.string())).optional(),
    technologies: z.array(z.string()).default([]),
  }),
})

const education = defineCollection({
  loader: glob({ pattern: "**/*.{yaml,yml}", base: "./src/content/education" }),
  schema: z.object({
    order: z.number(),
    institution: localized(z.string()),
    start: yearMonth.optional(),
    end: yearMonth.optional(),
    courses: z
      .array(z.object({ name: localized(z.string()), date: yearMonth }))
      .default([]),
  }),
})

const projects = defineCollection({
  loader: glob({ pattern: "**/*.{yaml,yml}", base: "./src/content/projects" }),
  schema: z.object({
    /** Optional subsection inside the section; consecutive snippets of one group are shown together. */
    group: z.enum(["hooks"]).optional(),
    order: z.number(),
    title: localized(z.string()),
    about: localized(z.string()),
    description: localized(z.array(z.string())).optional(),
  }),
})

const personalProjects = defineCollection({
  loader: glob({
    pattern: "**/*.{yaml,yml}",
    base: "./src/content/personal-projects",
  }),
  schema: ({ image }) =>
    z.object({
      order: z.number(),
      title: localized(z.string()),
      about: localized(z.string()),
      description: localized(z.array(z.string())).optional(),
      /** Live site / demo. */
      url: z.url().optional(),
      /** Source code. */
      repository: z.url().optional(),
      technologies: z.array(z.string()).default([]),
      /** Screenshot, path relative to the YAML file. */
      image: image().optional(),
      imageAlt: localized(z.string()).optional(),
    }),
})

const snippets = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/snippets" }),
  schema: z.object({
    /** Page section, in the order of `snippetSections` (src/i18n/ui.ts). */
    section: z.enum(["utils", "tanstack", "react", "tests"]),
    /** Optional subsection inside the section; consecutive snippets of one group are shown together. */
    group: z.enum(["hooks"]).optional(),
    order: z.number(),
    title: localized(z.string()),
    about: localized(z.string()),
    tags: z.array(z.string()).default([]),
    /** Where the code comes from, when it is a published project. */
    source: z.url().optional(),
  }),
})

/** Blog posts: posts/<lang>/<slug>.md, one file per language. */
const posts = defineCollection({
  loader: glob({ pattern: "{pt,en}/*.md", base: "./src/content/posts" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
  }),
})

export const collections = {
  experience,
  education,
  projects,
  personalProjects,
  snippets,
  posts,
}
