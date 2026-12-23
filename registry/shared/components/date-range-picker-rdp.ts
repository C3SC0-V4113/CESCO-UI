'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import { useDateRangePickerContext } from './date-range-picker';
import { createDayPickerIntl } from '../lib/date-intl';
import { clampIso, dateToIso, isoToDate } from '../lib/date-iso';
import { sortDateRange } from '../lib/date-range-presets';

import type { DateRange } from 'react-day-picker';

const subscribeToNothing = () => () => {};
const getPageDirection = () => (document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr');
const getServerDirection = () => 'ltr';

/** The range react-day-picker shows: the unfinished click, else the committed range, else one end. */
function toDayPickerRange(
  draft: string | null,
  start: string | null,
  end: string | null
): DateRange | undefined {
  const draftDate = draft ? isoToDate(draft) : null;
  if (draftDate) return { from: draftDate, to: undefined };
  const startDate = start ? isoToDate(start) : null;
  const endDate = end ? isoToDate(end) : null;
  if (startDate) return { from: startDate, to: endDate ?? undefined };
  if (endDate) return { from: endDate, to: endDate };
  return undefined;
}

/**
 * The react-day-picker props every date-range-picker calendar sets from the root, in `range` mode.
 * Used by the Base UI and Radix variants.
 *
 * - `resetOnSelect`: with a complete range, a click starts a new one instead of extending it, as in
 *   React Aria. The first click is a draft held by the root. Only the second click commits.
 * - `excludeDisabled`: a range that would cross an unavailable day starts again at the clicked day,
 *   as React Aria does by default.
 * - `required`: a click never clears the range. Clearing goes through the clear button.
 * - The calendar gets a copy with its ends in order, so a typed end before the start still shows.
 */
export function useDateRangePickerDayPicker() {
  const {
    value,
    draft,
    min,
    max,
    locale,
    weekStartsOn,
    labels,
    dir,
    isDisabled,
    selectRange,
    setDraft,
    clearDraft,
    today,
  } = useDateRangePickerContext();
  // Read once per open, so a page left open past midnight is right the next time it opens.
  const [todayAtOpen] = useState(today);
  const intl = useMemo(() => createDayPickerIntl(locale, labels), [locale, labels]);
  const pageDirection = useSyncExternalStore(
    subscribeToNothing,
    getPageDirection,
    getServerDirection
  );
  // An unfinished click does not outlive the calendar: Escape or an outside click discards it.
  useEffect(() => clearDraft, [clearDraft]);

  const { start, end } = sortDateRange(value);
  const selected = toDayPickerRange(draft, start, end);

  return {
    selected,
    onSelect: (range: DateRange) => {
      if (!range.from) return;
      if (range.to) selectRange(dateToIso(range.from), dateToIso(range.to));
      else setDraft(dateToIso(range.from), true);
    },
    resetOnSelect: true as const,
    excludeDisabled: true as const,
    required: true as const,
    today: isoToDate(todayAtOpen) ?? undefined,
    defaultMonth: isoToDate(clampIso(start ?? end ?? todayAtOpen, min, max)) ?? undefined,
    startMonth: min ? (isoToDate(min) ?? undefined) : undefined,
    endMonth: max ? (isoToDate(max) ?? undefined) : undefined,
    disabled: (date: Date) => isDisabled(dateToIso(date)),
    weekStartsOn,
    lang: locale,
    dir: dir ?? pageDirection,
    formatters: intl.formatters,
    labels: intl.labels,
  };
}
