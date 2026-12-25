/**
 * Pure helpers for ISO calendar dates (`YYYY-MM-DD`, proleptic Gregorian, years 0001 to 9999).
 * Dates are plain strings, so nothing here depends on the time zone of the runtime, except the
 * conversions to and from `Date`, which always use local noon (some zones skip midnight on a DST day).
 */

export const MIN_YEAR = 1;
export const MAX_YEAR = 9999;
export const MIN_ISO = '0001-01-01';
export const MAX_ISO = '9999-12-31';

/** 0 is Sunday, 6 is Saturday. */
export type WeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type IsoParts = { year: number; month: number; day: number };

const ISO_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

function utcDate(year: number, month: number, day: number): Date {
  // `Date.UTC` and the constructor map the years 0 to 99 to 1900 to 1999, so set the year apart.
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date;
}

export function daysInMonth(year: number, month: number): number {
  return utcDate(year, month + 1, 0).getUTCDate();
}

export function pad(value: number, length: number): string {
  return String(value).padStart(length, '0');
}

export function isoFromParts({ year, month, day }: IsoParts): string {
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
}

/** Splits a valid ISO date. Returns `null` for anything else, such as `2026-02-30`. */
export function parseIso(value: unknown): IsoParts | null {
  if (typeof value !== 'string') return null;
  const match = ISO_PATTERN.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < MIN_YEAR || month < 1 || month > 12 || day < 1) return null;
  if (day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

export function isIso(value: unknown): value is string {
  return parseIso(value) !== null;
}

/** Builds an ISO date from numbers, or `null` when they do not form a real date. */
export function isoFromNumbers(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  if (year < MIN_YEAR || year > MAX_YEAR || month < 1 || month > 12 || day < 1) return null;
  if (day > daysInMonth(year, month)) return null;
  return isoFromParts({ year, month, day });
}

/** Local noon of an ISO date, or `null` for an invalid ISO string. */
export function isoToDate(iso: string): Date | null {
  const parts = parseIso(iso);
  if (!parts) return null;
  const date = new Date(2000, 0, 1, 12);
  date.setFullYear(parts.year, parts.month - 1, parts.day);
  return date;
}

/** The ISO date of the local calendar day of a `Date`. Never goes through UTC. */
export function dateToIso(date: Date): string {
  return isoFromParts({
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  });
}

function toDayNumber(parts: IsoParts): number {
  return Math.round(utcDate(parts.year, parts.month, parts.day).getTime() / MS_PER_DAY);
}

function fromDayNumber(dayNumber: number): IsoParts {
  const date = new Date(dayNumber * MS_PER_DAY);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

export function compareIso(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Keeps an ISO date inside `[min, max]`. */
export function clampIso(iso: string, min?: string | null, max?: string | null): string {
  if (min && compareIso(iso, min) < 0) return min;
  if (max && compareIso(iso, max) > 0) return max;
  return iso;
}

/** Adds days, clamped to the supported years. An invalid input is returned unchanged. */
export function addDays(iso: string, days: number): string {
  const parts = parseIso(iso);
  if (!parts) return iso;
  const next = fromDayNumber(toDayNumber(parts) + days);
  if (next.year < MIN_YEAR) return MIN_ISO;
  if (next.year > MAX_YEAR) return MAX_ISO;
  return isoFromParts(next);
}

/** Adds months and keeps the day when it exists, otherwise uses the last day of the month. */
export function addMonths(iso: string, months: number): string {
  const parts = parseIso(iso);
  if (!parts) return iso;
  const index = parts.year * 12 + (parts.month - 1) + months;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  if (year < MIN_YEAR) return MIN_ISO;
  if (year > MAX_YEAR) return MAX_ISO;
  return isoFromParts({ year, month, day: Math.min(parts.day, daysInMonth(year, month)) });
}

/** The day of the week of an ISO date: 0 is Sunday. */
export function dayOfWeek(iso: string): WeekStart {
  const parts = parseIso(iso);
  if (!parts) return 0;
  return utcDate(parts.year, parts.month, parts.day).getUTCDay() as WeekStart;
}

export function startOfWeek(iso: string, weekStartsOn: WeekStart): string {
  return addDays(iso, -((dayOfWeek(iso) - weekStartsOn + 7) % 7));
}

export function startOfMonth(iso: string): string {
  const parts = parseIso(iso);
  return parts ? isoFromParts({ ...parts, day: 1 }) : iso;
}

export function endOfMonth(iso: string): string {
  const parts = parseIso(iso);
  return parts ? isoFromParts({ ...parts, day: daysInMonth(parts.year, parts.month) }) : iso;
}

export function startOfYear(iso: string): string {
  const parts = parseIso(iso);
  return parts ? isoFromParts({ year: parts.year, month: 1, day: 1 }) : iso;
}

/**
 * Today's ISO date in an IANA time zone, or in the runtime's zone when none is given.
 * Reads the clock, so call it from an event handler or an effect, never while rendering on the server.
 */
export function todayIso(timeZone?: string, now: Date = new Date()): string {
  if (!timeZone) return dateToIso(now);
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      calendar: 'gregory',
      numberingSystem: 'latn',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(now);
    const read = (type: string) => Number(parts.find((part) => part.type === type)?.value);
    return isoFromNumbers(read('year'), read('month'), read('day')) ?? dateToIso(now);
  } catch {
    return dateToIso(now);
  }
}

/** A valid ISO date, or `null` for anything else. */
export const normalizeIso = (next: string | null | undefined): string | null =>
  isIso(next) ? next : null;
