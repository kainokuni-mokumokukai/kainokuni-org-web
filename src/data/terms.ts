import type { ImageMetadata } from 'astro';
import lookback1 from '../assets/lookback-1.png';
import lookback2 from '../assets/lookback-2.png';

export interface Term {
  number: number;
  start: string;
  end: string;
  /** 活動ふりかえり資料 */
  lookback?: { url: string; cover: ImageMetadata };
}

/** 新しい期が先頭 */
export const terms: Term[] = [
  { number: 3, start: '2026.03', end: '2027.02' },
  {
    number: 2,
    start: '2025.03',
    end: '2026.02',
    lookback: { url: 'https://www.docswell.com/s/kainokuni_org/KWMJN4-20260222-lookback', cover: lookback2 },
  },
  {
    number: 1,
    start: '2024.03',
    end: '2025.02',
    lookback: { url: 'https://www.docswell.com/s/kainokuni_org/5R2W6N-20250223-lookback', cover: lookback1 },
  },
];
