import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const reports = defineCollection({
  loader: glob({ pattern: '*/index.md', base: './src/content/reports' }),
  schema: ({ image }) =>
    z.object({
      number: z.number().int().positive(),
      title: z.string(),
      date: z.coerce.date(),
      term: z.number().int().positive(),
      special: z.boolean().default(false),
      /** 本文がまだ無い回は true */
      reportPending: z.boolean().default(false),
      venues: z
        .array(
          z.object({
            area: z.string(),
            name: z.string(),
            host: z.object({ name: z.string(), url: z.url() }).optional(),
          }),
        )
        .min(1),
      connpass: z.url(),
      slides: z.object({ url: z.url(), cover: image() }).optional(),
      photos: z.array(image()).default([]),
      /** トップの一覧に使う写真。省略時は photos の1枚目 */
      thumbnail: image().optional(),
      talks: z
        .array(z.object({ speaker: z.string(), title: z.string().optional(), url: z.url().optional() }))
        .default([]),
    }),
});

const time = z.string().regex(/^\d{1,2}:\d{2}$/, '"13:30" の形で書いてください');

const nextEvent = defineCollection({
  loader: glob({ pattern: 'index.yaml', base: './src/content/next-event' }),
  schema: ({ image }) =>
    z.strictObject({
      title: z.string(),
      special: z.string().optional(),
      date: z.coerce.date(),
      open: time.optional(),
      start: time,
      end: time,
      venues: z
        .array(
          z.strictObject({
            area: z.string(),
            name: z.string(),
            room: z.string().optional(),
            url: z.url().optional(),
            map: z.string().optional(),
          }),
        )
        .default([]),
      online: z.boolean().default(true),
      fee: z.string().default('無料'),
      note: z.string().optional(),
      thumbnail: image().optional(),
      connpass: z.url(),
      facebook: z.url().optional(),
      instagram: z.url().optional(),
    }),
});

export const collections = { reports, nextEvent };
