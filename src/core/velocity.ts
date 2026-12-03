/**
 * Review pace (growth-signals G1): written reviews per month from the iTunes customer-reviews RSS.
 * Pure. A month before what the feed returns is "not visible" (null), never zero: the feed serves at
 * most 500 reviews, so a busy app's history is cut, and a cut history can't show a rise.
 */
import type { IsoDate } from './types';

export interface VelocitySample {
  /** 0 for a site. */
  appId: number;
  /** Set for a site peer (its peer id); apps are keyed by `app:<appId>`. */
  peerId?: string;
  /** What is counted: written App Store reviews (default) or Hacker News stories linking to the site. */
  unit?: 'reviews' | 'hn_links';
  store: string;
  /** "2026-03" → written reviews dated that month. */
  months: Record<string, number>;
  /** Earliest date the counts cover: the window start, or the oldest review read when the feed ran out first. */
  visibleFrom: IsoDate;
  read: number;
  url: string;
}

export interface VelocitySeries {
  appId: number;
  store: string;
  /** One value per month of `months`; null = not visible. The last month is the current, partial one. */
  counts: Array<number | null>;
  /** Reviews in the last 3 full months, and in the 6 full months before them (null if any is not visible). */
  last3: number | null;
  prev6: number | null;
  /** G1.2: at least 6 reviews in the last 3 full months, and at least as many as in the 6 before (the monthly rate doubled). */
  rising: boolean;
  url: string;
}

export const WINDOW_MONTHS = 24;
export const MIN_RISING_REVIEWS = 6;

const monthOf = (d: string) => d.slice(0, 7);

/** The `n` months ending with the month of `today`, oldest first ("2024-12" … "2026-11"). */
export function monthsEnding(today: IsoDate, n = WINDOW_MONTHS): string[] {
  const [y, m] = today.split('-').map(Number);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const t = y * 12 + (m - 1) - i;
    out.push(`${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`);
  }
  return out;
}

export function buildSeries(s: VelocitySample, today: IsoDate): VelocitySeries {
  const months = monthsEnding(today);
  // The month that holds visibleFrom is only partly covered, so it is not visible either (unless it is the window start).
  const windowStart = months[0];
  const firstVisible = monthOf(s.visibleFrom) <= windowStart ? windowStart : nextMonth(monthOf(s.visibleFrom));
  const counts = months.map((m) => (m >= firstVisible ? (s.months[m] ?? 0) : null));
  const full = counts.slice(0, -1); // drop the current, partial month
  const sum = (xs: Array<number | null>) => (xs.some((x) => x === null) ? null : xs.reduce<number>((n, x) => n + (x ?? 0), 0));
  const last3 = sum(full.slice(-3));
  const prev6 = sum(full.slice(-9, -3));
  const rising = last3 !== null && prev6 !== null && last3 >= MIN_RISING_REVIEWS && last3 >= prev6;
  return { appId: s.appId, store: s.store, counts, last3, prev6, rising, url: s.url };
}

function nextMonth(m: string): string {
  const [y, mo] = m.split('-').map(Number);
  return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`;
}

/** Counts reviews by month inside the window. `exhausted` = the feed had no more pages. */
export function toSample(appId: number, store: string, dates: readonly IsoDate[], since: IsoDate, exhausted: boolean, url: string): VelocitySample {
  const inWindow = dates.filter((d) => d >= since);
  const months: Record<string, number> = {};
  for (const d of inWindow) months[monthOf(d)] = (months[monthOf(d)] ?? 0) + 1;
  const oldest = [...dates].sort()[0];
  // If the feed stopped (page 10) while still inside the window, we only see back to the oldest review read.
  const visibleFrom = exhausted || !oldest || oldest < since ? since : oldest;
  return { appId, store, months, visibleFrom, read: inWindow.length, url };
}
