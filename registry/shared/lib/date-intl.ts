import { isoFromNumbers, parseIso, type WeekStart } from './date-iso';

/**
 * Locale helpers for the date picker, all built on `Intl` (no date-fns locales to bundle).
 * Everything is Gregorian: the value is an ISO date, so a locale that defaults to another calendar
 * (`ar-SA`, `th-TH`) is forced to Gregorian.
 */

/** Left-to-right and right-to-left marks and the Arabic letter mark, which `Intl` adds in some locales. */
const BIDI_MARKS = /[‎‏؜]/g;

export function stripBidiMarks(text: string): string {
  return text.replace(BIDI_MARKS, '');
}

const FALLBACK_LOCALE = 'en-US';

const dateTimeFormats = new Map<string, Intl.DateTimeFormat>();
const numberFormats = new Map<string, Intl.NumberFormat>();

function dateTimeFormat(locale: string, options: Intl.DateTimeFormatOptions) {
  const key = `${locale}|${JSON.stringify(options)}`;
  let formatter = dateTimeFormats.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, options);
    dateTimeFormats.set(key, formatter);
  }
  return formatter;
}

function numberFormat(locale: string, options: Intl.NumberFormatOptions) {
  const key = `${locale}|${JSON.stringify(options)}`;
  let formatter = numberFormats.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, options);
    numberFormats.set(key, formatter);
  }
  return formatter;
}

/** A valid BCP 47 locale forced to the Gregorian calendar. Invalid input falls back to `en-US`. */
export function withGregory(locale: string): string {
  try {
    return new Intl.Locale(locale, { calendar: 'gregory' }).toString();
  } catch {
    return new Intl.Locale(FALLBACK_LOCALE, { calendar: 'gregory' }).toString();
  }
}

type WeekInfoLocale = Intl.Locale & {
  getWeekInfo?: () => { firstDay: number };
  weekInfo?: { firstDay: number };
};

// Regions whose week starts on Saturday or Sunday (CLDR). Every other region starts on Monday.
const SATURDAY_REGIONS = new Set('AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY'.split(' '));
const SUNDAY_REGIONS = new Set(
  (
    'AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ ' +
    'NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW'
  ).split(' ')
);

/**
 * The first day of the week for a locale, from `Intl.Locale` week info when the browser has it
 * and from a region table otherwise. 0 is Sunday.
 */
export function getWeekStartsOn(locale: string): WeekStart {
  let parsed: WeekInfoLocale;
  try {
    parsed = new Intl.Locale(locale) as WeekInfoLocale;
  } catch {
    return 0;
  }
  const info = parsed.getWeekInfo?.() ?? parsed.weekInfo;
  // `firstDay` is 1 (Monday) to 7 (Sunday).
  if (info && typeof info.firstDay === 'number') return (info.firstDay % 7) as WeekStart;
  const region = parsed.region ?? parsed.maximize().region ?? '';
  if (SUNDAY_REGIONS.has(region)) return 0;
  if (SATURDAY_REGIONS.has(region)) return 6;
  return 1;
}

/** The first-day names RAC uses. */
export const WEEK_START_NAMES = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

const ZERO_CODE_POINTS = [
  0x30, 0x660, 0x6f0, 0x7c0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xe50,
  0xed0, 0xf20, 0x1040, 0x17e0, 0x1810, 0xff10,
];

/** Maps the digits of the common numbering systems (Arabic-Indic, Devanagari, Thai, ...) to ASCII. */
export function normalizeDigits(text: string): string {
  let result = '';
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    const zero = ZERO_CODE_POINTS.find((start) => code >= start && code < start + 10);
    result += zero === undefined ? char : String(code - zero);
  }
  return result;
}

type Field = 'year' | 'month' | 'day';

export type DateFormatInfo = {
  /** Order of the fields in the locale's short numeric date. */
  order: Field[];
};

const formatInfoCache = new Map<string, DateFormatInfo>();

export function getDateFormatInfo(locale: string): DateFormatInfo {
  const key = withGregory(locale);
  const cached = formatInfoCache.get(key);
  if (cached) return cached;
  const parts = dateTimeFormat(key, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'UTC',
  }).formatToParts(Date.UTC(2000, 10, 22));
  const order = parts
    .map((part) => part.type)
    .filter((type): type is Field => type === 'year' || type === 'month' || type === 'day');
  const info: DateFormatInfo = {
    order: order.length === 3 ? order : ['month', 'day', 'year'],
  };
  formatInfoCache.set(key, info);
  return info;
}

function utcDateOf(iso: string): Date | null {
  const parts = parseIso(iso);
  if (!parts) return null;
  const date = new Date(0);
  date.setUTCFullYear(parts.year, parts.month - 1, parts.day);
  return date;
}

/** The text of an ISO date in the locale's short numeric format, such as `12/31/2026` or `31/12/2026`. */
export function formatIsoText(iso: string | null, locale: string): string {
  if (!iso) return '';
  const date = utcDateOf(iso);
  if (!date) return '';
  const resolved = withGregory(locale);
  const yearFormat = numberFormat(resolved, {
    useGrouping: false,
    minimumIntegerDigits: 4,
  });
  const text = dateTimeFormat(resolved, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'UTC',
  })
    .formatToParts(date)
    .map((part) => (part.type === 'year' ? yearFormat.format(date.getUTCFullYear()) : part.value))
    .join('');
  return stripBidiMarks(text);
}

/** A readable example date used as the placeholder and in the format hint. */
export function formatExampleText(locale: string): string {
  return formatIsoText('2026-12-31', locale);
}

/** Formats an ISO date in full, such as `Thursday, December 31, 2026`. */
export function formatIsoLong(iso: string, locale: string): string {
  const date = utcDateOf(iso);
  if (!date) return iso;
  return dateTimeFormat(withGregory(locale), {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export type ParsedDateText =
  { kind: 'empty' } | { kind: 'value'; iso: string } | { kind: 'invalid' };

/**
 * Reads what a person typed. Accepts the locale's numeric order with any separators and an ISO
 * `YYYY-MM-DD` date in every locale. Day and month may have one or two digits, the year needs four.
 * Eight bare digits are read in the locale order. Marks and digits of other numbering systems are normalised.
 */
export function parseDateText(text: string, locale: string): ParsedDateText {
  const cleaned = normalizeDigits(stripBidiMarks(text)).trim();
  if (cleaned === '') return { kind: 'empty' };
  const { order } = getDateFormatInfo(locale);
  const groups = cleaned.split(/\D+/).filter(Boolean);
  // Reject letters and other stray characters: only digits and separators are allowed.
  if (/[\p{L}\p{N}]/u.test(cleaned.replace(/\d/g, ''))) return { kind: 'invalid' };

  let fields: string[];
  let fieldOrder: Field[] = order;
  if (groups.length === 3) {
    fields = groups;
    if (groups[0].length === 4) fieldOrder = ['year', 'month', 'day'];
  } else if (groups.length === 1 && groups[0].length === 8) {
    const lengths = order.map((field) => (field === 'year' ? 4 : 2));
    let cursor = 0;
    fields = lengths.map((length) => {
      const slice = groups[0].slice(cursor, cursor + length);
      cursor += length;
      return slice;
    });
  } else {
    return { kind: 'invalid' };
  }

  const values: Record<Field, string> = { year: '', month: '', day: '' };
  fieldOrder.forEach((field, index) => {
    values[field] = fields[index];
  });
  if (values.year.length !== 4 || values.month.length > 2 || values.day.length > 2) {
    return { kind: 'invalid' };
  }
  const iso = isoFromNumbers(Number(values.year), Number(values.month), Number(values.day));
  return iso ? { kind: 'value', iso } : { kind: 'invalid' };
}

/** Strings of the calendar grid that are not dates. English by default, overridable by the app. */
export type CalendarStrings = {
  todayPrefix: string;
  selectedSuffix: string;
  previousMonth: string;
  nextMonth: string;
  navigation: string;
  monthDropdown: string;
  yearDropdown: string;
  weekNumber: (week: number) => string;
  weekNumberHeader: string;
};

export const DEFAULT_CALENDAR_STRINGS: CalendarStrings = {
  todayPrefix: 'Today',
  selectedSuffix: 'selected',
  previousMonth: 'Go to the previous month',
  nextMonth: 'Go to the next month',
  navigation: 'Navigation bar',
  monthDropdown: 'Month',
  yearDropdown: 'Year',
  weekNumber: (week) => `Week ${week}`,
  weekNumberHeader: 'Week',
};

type DayModifiers = { today?: boolean; selected?: boolean };

/**
 * The `formatters` and `labels` that react-day-picker needs so every name it renders comes from
 * `Intl` in the locale. Dates it passes in are local-noon dates.
 */
export function createDayPickerIntl(locale: string, strings: CalendarStrings) {
  const resolved = withGregory(locale);
  const format = (options: Intl.DateTimeFormatOptions) => {
    const formatter = dateTimeFormat(resolved, options);
    return (date: Date) => formatter.format(date);
  };
  const number = numberFormat(resolved, { useGrouping: false });
  const caption = format({ month: 'long', year: 'numeric' });
  const weekdayShort = format({ weekday: 'short' });
  const weekdayLong = format({ weekday: 'long' });
  const monthShort = format({ month: 'short' });
  const full = format({ weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const dayLabel = (date: Date, modifiers?: DayModifiers) => {
    let label = full(date);
    if (modifiers?.today) label = `${strings.todayPrefix}, ${label}`;
    if (modifiers?.selected) label = `${label}, ${strings.selectedSuffix}`;
    return label;
  };

  return {
    formatters: {
      formatCaption: (month: Date) => caption(month),
      formatDay: (date: Date) => number.format(date.getDate()),
      formatWeekdayName: (date: Date) => weekdayShort(date),
      formatMonthDropdown: (month: Date) => monthShort(month),
      formatYearDropdown: (year: Date) => number.format(year.getFullYear()),
      formatWeekNumber: (week: number) => number.format(week),
      formatWeekNumberHeader: () => strings.weekNumberHeader,
    },
    labels: {
      labelDayButton: (date: Date, modifiers: DayModifiers) => dayLabel(date, modifiers),
      labelGridcell: (date: Date, modifiers?: DayModifiers) => dayLabel(date, modifiers),
      labelGrid: (month: Date) => caption(month),
      labelNav: () => strings.navigation,
      labelNext: () => strings.nextMonth,
      labelPrevious: () => strings.previousMonth,
      labelWeekday: (date: Date) => weekdayLong(date),
      labelMonthDropdown: () => strings.monthDropdown,
      labelYearDropdown: () => strings.yearDropdown,
      labelWeekNumber: (week: number) => strings.weekNumber(week),
      labelWeekNumberHeader: () => strings.weekNumberHeader,
    },
  };
}
