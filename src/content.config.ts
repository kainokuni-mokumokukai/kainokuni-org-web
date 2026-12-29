import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const time = z.string().regex(/^\d{1,2}:\d{2}$/, '"13:30" の形で書いてください');

/** 1回の開催につき1ファイル。告知から開催報告まで、同じファイルとURL（/events/<番号>/）を使い続ける */
const events = defineCollection({
  loader: glob({ pattern: '*/index.md', base: './src/content/events' }),
  schema: ({ image }) =>
    z
      .strictObject({
        number: z.number().int().positive(),
        /** next: 次回の告知 / pending: 開催後で報告の準備中 / done: 報告あり */
        status: z.enum(['next', 'pending', 'done']).default('done'),
        title: z.string(),
        /** 出張版やコラボ回に付ける印 */
        special: z.string().optional(),
        date: z.coerce.date(),
        term: z.number().int().positive(),
        /** 開場 */
        open: time.optional(),
        start: time.optional(),
        end: time.optional(),
        /** 省略するとオンライン開催 */
        venues: z
          .array(
            z.strictObject({
              area: z.string(),
              name: z.string(),
              room: z.string().optional(),
              url: z.url().optional(),
              /** 地図の検索語か座標。省略時は会場名で検索 */
              map: z.string().optional(),
              /** 共催など、会場を運営した団体 */
              host: z.strictObject({ name: z.string(), url: z.url() }).optional(),
            }),
          )
          .default([]),
        connpass: z.url(),
        /** 参加者アンケートのフォーム。/q はいちばん新しい回のアンケートへ移る */
        survey: z.url().optional(),

        // 告知で使う項目
        online: z.boolean().default(true),
        fee: z.string().default('無料'),
        note: z.string().optional(),
        noticeImage: image().optional(),
        facebook: z.url().optional(),
        instagram: z.url().optional(),

        // 開催報告で使う項目
        slides: z.strictObject({ url: z.url(), cover: image() }).optional(),
        photos: z.array(image()).default([]),
        /** 一覧に使う写真。省略時は photos の1枚目 */
        thumbnail: image().optional(),
        talks: z
          .array(z.strictObject({ speaker: z.string(), title: z.string().optional(), url: z.url().optional() }))
          .default([]),
      })
      .refine((e) => e.status !== 'next' || (e.start && e.end), 'status: next の回には start と end が必要です'),
});

export const collections = { events };
