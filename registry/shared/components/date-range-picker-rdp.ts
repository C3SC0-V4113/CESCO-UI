'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import { useDateRangePickerContext } from './date-range-picker';
import { createDayPickerIntl } from '../lib/date-intl';
import { clampIso, compareIso, dateToIso, isoToDate } from '../lib/date-iso';
import { findBlockingDays, sortDateRange } from '../lib/date-range-presets';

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
  // A committed range with one end shows that day as a one-day range. It is a complete range for
  // react-day-picker, so the next click starts a new range instead of finishing this one: only the
  // draft is an unfinished selection.
  if (startDate) return { from: startDate, to: endDate ?? startDate };
  if (endDate) return { from: endDate, to: endDate };
  return undefined;
}

/**
 * The react-day-picker props every date-range-picker calendar sets from the root, in `range` mode.
 * Used by the Base UI and Radix variants.
 *
 * - `resetOnSelect`: with a complete range, a click starts a new one instead of extending it, as in
 *   React Aria. The first click is a draft held by the root. Only the second click commits.
 * - `excludeDisabled`: with an `isDateDisabled` rule, a range cannot cross an unavailable day.
 *   react-day-picker would restart at the clicked day, so `onSelect` ignores that click instead, as
 *   React Aria disables the days past it. Without a rule the ends are enough, and nothing is scanned.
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
    unavailableRule,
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
  // With a start chosen, the days past an unavailable day cannot end the range. They are disabled
  // like in React Aria, instead of ignoring the click.
  // Only an `isDateDisabled` rule can block the middle of a range, and a new function checks again.
  const blocking = useMemo(
    () => (draft && unavailableRule ? findBlockingDays(draft, isDisabled) : null),
    [draft, isDisabled, unavailableRule]
  );

  return {
    selected,
    onSelect: (range: DateRange) => {
      if (!range.from) return;
      // With a start chosen, a click that leaves only a start crossed an unavailable day. React Aria
      // disables the days past it, so ignore the click here too and keep the start.
      if (!range.to && selected?.from && !selected.to) return;
      if (range.to) selectRange(dateToIso(range.from), dateToIso(range.to));
      else setDraft(dateToIso(range.from), true);
    },
    resetOnSelect: true as const,
    // Only a rule can block a day inside a range, and the check walks every day of it.
    excludeDisabled: unavailableRule !== undefined,
    required: true as const,
    today: isoToDate(todayAtOpen) ?? undefined,
    defaultMonth: isoToDate(clampIso(start ?? end ?? todayAtOpen, min, max)) ?? undefined,
    startMonth: min ? (isoToDate(min) ?? undefined) : undefined,
    endMonth: max ? (isoToDate(max) ?? undefined) : undefined,
    disabled: (date: Date) => {
      const iso = dateToIso(date);
      if (isDisabled(iso)) return true;
      if (!blocking) return false;
      return (
        (blocking.after !== null && compareIso(iso, blocking.after) > 0) ||
        (blocking.before !== null && compareIso(iso, blocking.before) < 0)
      );
    },
    weekStartsOn,
    lang: locale,
    dir: dir ?? pageDirection,
    formatters: intl.formatters,
    labels: intl.labels,
  };
}
