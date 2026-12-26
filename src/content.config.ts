import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { parseWhen } from './lib/dates';
import { FIELDS, FIELD_KEYS } from './lib/site';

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

// timeline.yaml. Strict, with plain messages, because it is edited by hand: a typo stops the build and the live site stays as it was.
const names = FIELD_KEYS.map(k => FIELDS[k].n).join(', ');
const read = <T,>(parse: (v: unknown) => T | null | undefined, hint: string) => z.any().transform((v, ctx) => parse(v) ?? (ctx.addIssue({ code: 'custom', message: hint }), z.NEVER));
const date = read(parseWhen, 'Write the date like "24 Nov 2026", "Nov 2026" or "2026".');
const list = <T extends z.ZodType>(item: T) => z.array(item).nullish().transform(v => v ?? []);
const timeline = defineCollection({
  loader: glob({ base: '.', pattern: 'timeline.yaml' }),
  schema: z.strictObject({
    milestones: list(z.strictObject({
      date,
      title: z.string(),
      field: read(v => FIELD_KEYS.find(k => FIELDS[k].n.toLowerCase() === String(v).toLowerCase()), `Use one of: ${names}.`).optional(),
      team: z.string().optional(),
      project: z.string().optional(),
    })),
    roles: list(z.strictObject({
      name: z.string(),
      from: date.optional(),
      to: read(v => String(v).toLowerCase() === 'now' ? 'now' as const : parseWhen(v), 'Write "now", or a date like "Nov 2026".').optional(),
      about: z.string().optional(),
      tags: list(z.string()),
    })),
  }),
});

export const collections = { projects, timeline };
