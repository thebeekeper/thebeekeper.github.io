import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const field = z.enum(['pc', 'pw', 'em', 'dg', 'rf', 'rb', 'sw']);

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '*.mdx' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    order: z.number(),
    fields: z.array(field).min(1),
    year: z.string(),
    status: z.string(),
    context: z.string(),
    summary: z.string(),
    specs: z.array(z.string()),
    why: z.string(), // one or two short sentences
    did: z.array(z.string()), // 2-4 short points
    broke: z.array(z.string()).optional(), // shown once filled in
    features: z.array(z.string()).optional(),
    video: z.object({ src: z.string(), poster: z.string(), label: z.string() }).optional(), // files in public/media/, replaces the drawing at the top
    screen: z.object({ src: image(), alt: z.string() }).optional(), // phone screenshot, shown beside the features
    pictures: z.array(z.object({ src: image(), alt: z.string(), cap: z.string(), invert: z.boolean().optional() })).optional(), // invert: dark-on-white diagrams, flipped in the dark theme
    repo: z.url().optional(),
    // Hyperion work: photos or renders only, never schematics or design files.
    team: z.literal('hyperion').optional(),
  }),
});

export const collections = { projects };
