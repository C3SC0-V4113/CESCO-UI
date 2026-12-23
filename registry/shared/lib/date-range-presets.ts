import {
  addDays,
  addMonths,
  compareIso,
  endOfMonth,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from './date-iso';

import type { PresetContext } from './date-presets';

/** An ISO range with both ends set. */
export type DateRangeIso = { start: string; end: string };

export type DateRangePreset = {
  id: string;
  label: string;
  /** Returns the ISO range the preset selects. */
  value: (context: PresetContext) => DateRangeIso;
};

/** Names of the default range presets. English by default, overridable by the app. */
export type DateRangePresetLabels = {
  today: string;
  yesterday: string;
  last7Days: string;
  last30Days: string;
  thisWeek: string;
  thisMonth: string;
  lastMonth: string;
  yearToDate: string;
};

export const DEFAULT_RANGE_PRESET_LABELS: DateRangePresetLabels = {
  today: 'Today',
  yesterday: 'Yesterday',
  last7Days: 'Last 7 days',
  last30Days: 'Last 30 days',
  thisWeek: 'This week',
  thisMonth: 'This month',
  lastMonth: 'Last month',
  yearToDate: 'Year to date',
};

/**
 * Today, Yesterday, Last 7 days, Last 30 days, This week, This month, Last month and Year to date.
 * Computed with ISO arithmetic, so there is no daylight saving drift. "Last 7 days" is today and the
 * six days before it. "This week" runs from the first day of the week to the last, whatever today is.
 */
export function getDefaultDateRangePresets(
  labels: Partial<DateRangePresetLabels> = {}
): DateRangePreset[] {
  const names = { ...DEFAULT_RANGE_PRESET_LABELS, ...labels };
  return [
    { id: 'today', label: names.today, value: ({ today }) => ({ start: today, end: today }) },
    {
      id: 'yesterday',
      label: names.yesterday,
      value: ({ today }) => {
        const day = addDays(today, -1);
        return { start: day, end: day };
      },
    },
    {
      id: 'last-7-days',
      label: names.last7Days,
      value: ({ today }) => ({ start: addDays(today, -6), end: today }),
    },
    {
      id: 'last-30-days',
      label: names.last30Days,
      value: ({ today }) => ({ start: addDays(today, -29), end: today }),
    },
    {
      id: 'this-week',
      label: names.thisWeek,
      value: ({ today, weekStartsOn }) => {
        const start = startOfWeek(today, weekStartsOn);
        return { start, end: addDays(start, 6) };
      },
    },
    {
      id: 'this-month',
      label: names.thisMonth,
      value: ({ today }) => ({ start: startOfMonth(today), end: endOfMonth(today) }),
    },
    {
      id: 'last-month',
      label: names.lastMonth,
      value: ({ today }) => {
        const start = startOfMonth(addMonths(startOfMonth(today), -1));
        return { start, end: endOfMonth(start) };
      },
    },
    {
      id: 'year-to-date',
      label: names.yearToDate,
      value: ({ today }) => ({ start: startOfYear(today), end: today }),
    },
  ];
}

/** The ends of a range with either end possibly empty, such as the value of a range picker. */
export type DateRangeEnds = { start: string | null; end: string | null };

/** The range with its ends in order, for the calendar. The committed value is never reordered. */
export function sortDateRange({ start, end }: DateRangeEnds): DateRangeEnds {
  return start && end && compareIso(start, end) > 0 ? { start: end, end: start } : { start, end };
}
