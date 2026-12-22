import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const field = z.enum(['pc', 'pw', 'em', 'dg', 'rf', 'rb', 'sw']);

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '*.mdx' }),
  schema: z.object({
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
    // Hyperion work: photos or renders only, never schematics or design files.
    team: z.literal('hyperion').optional(),
  }),
});

export const collections = { projects };
