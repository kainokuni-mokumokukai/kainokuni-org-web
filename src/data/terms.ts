import type { ImageMetadata } from 'astro';
import term1 from '../assets/term-1.jpg';
import term2 from '../assets/term-2.jpg';
import term3 from '../assets/term-3.jpg';
import banner1 from '../assets/banner-1.jpg';
import banner2 from '../assets/banner-2.jpg';
import banner3 from '../assets/banner-3.jpg';
import lookback1 from '../assets/lookback-1.png';
import lookback2 from '../assets/lookback-2.png';

export interface Term {
  number: number;
  slug: string;
  start: string;
  end: string;
  cover: ImageMetadata;
  /** 期のページ上部に敷く写真 */
  banner: ImageMetadata;
  lookback?: { url: string; cover: ImageMetadata };
}

/** 新しい期が先頭 */
export const terms: Term[] = [
  { number: 3, slug: '3rd', start: '2026.03', end: '2027.02', cover: term3, banner: banner3 },
  {
    number: 2,
    slug: '2nd',
    start: '2025.03',
    end: '2026.02',
    cover: term2,
    banner: banner2,
    lookback: { url: 'https://www.docswell.com/s/kainokuni_org/KWMJN4-20260222-lookback', cover: lookback2 },
  },
  {
    number: 1,
    slug: '1st',
    start: '2024.03',
    end: '2025.02',
    cover: term1,
    banner: banner1,
    lookback: { url: 'https://www.docswell.com/s/kainokuni_org/5R2W6N-20250223-lookback', cover: lookback1 },
  },
];

export const termLabel = (t: Term) => `${t.number}期 (${t.start} - ${t.end})`;
