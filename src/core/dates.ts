import type { IsoDate } from './types';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

export function isIsoDate(value: unknown): value is IsoDate {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Normalizes 'YYYY-MM-DD', full ISO timestamps and Wayback 'YYYYMMDDhhmmss' to IsoDate. */
export function toIsoDate(value: string): IsoDate | undefined {
  if (/^\d{14}$/.test(value) || /^\d{8}$/.test(value)) {
    const d = `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`;
    return isIsoDate(d) ? d : undefined;
  }
  const head = value.slice(0, 10);
  return isIsoDate(head) ? head : undefined;
}

export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/** Days from `date` until `now` (positive when `date` is in the past). */
export function ageInDays(date: IsoDate, now: IsoDate): number {
  return daysBetween(date, now);
}

export const MONTH_DAYS = 30.44;

export function ageInMonths(date: IsoDate, now: IsoDate): number {
  return ageInDays(date, now) / MONTH_DAYS;
}

export function maxDate(...dates: Array<IsoDate | undefined>): IsoDate | undefined {
  let best: IsoDate | undefined;
  for (const d of dates) if (d && (!best || d > best)) best = d;
  return best;
}
