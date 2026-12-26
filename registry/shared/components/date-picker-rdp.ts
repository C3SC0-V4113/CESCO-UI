'use client';

import { useCallback, useMemo, useState, useSyncExternalStore, type RefCallback } from 'react';

import { useDatePickerContext } from './date-picker';
import { createDayPickerIntl } from '../lib/date-intl';
import { clampIso, dateToIso, isoToDate } from '../lib/date-iso';

const subscribeToNothing = () => () => {};
const getPageDirection = () => (document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr');
const getServerDirection = () => 'ltr';

/**
 * The react-day-picker props every date-picker calendar sets from the root: dates, limits, the
 * locale, the week start and every name from `Intl`. Used by the Base UI and Radix variants.
 */
export function useDatePickerDayPicker() {
  const context = useDatePickerContext();
  const { value, min, max, locale, weekStartsOn, labels, dir, isDisabled, selectDate, today } =
    context;
  // Read once per open, so a page left open past midnight is right the next time it opens.
  const [todayAtOpen] = useState(today);
  const intl = useMemo(() => createDayPickerIntl(locale, labels), [locale, labels]);
  const pageDirection = useSyncExternalStore(
    subscribeToNothing,
    getPageDirection,
    getServerDirection
  );

  return {
    selected: value ? (isoToDate(value) ?? undefined) : undefined,
    onSelect: (date: Date) => selectDate(dateToIso(date)),
    today: isoToDate(todayAtOpen) ?? undefined,
    defaultMonth: isoToDate(clampIso(value ?? todayAtOpen, min, max)) ?? undefined,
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

/**
 * A ref for a day button that takes DOM focus when react-day-picker marks it focused. The
 * vendored base-nova `CalendarDayButton` has this effect but never attaches its ref, so arrow keys
 * would move the grid's focus state without moving real focus. The callback changes only when
 * `focused` does, so React calls it again exactly then.
 */
export function useFocusRef(focused?: boolean): RefCallback<HTMLButtonElement> {
  return useCallback(
    (node: HTMLButtonElement | null) => {
      if (focused) node?.focus();
    },
    [focused]
  );
}

/** The day button a calendar should focus when it opens: the selected day, else today, else the first allowed. */
export function findFocusableDay(container: ParentNode | null): HTMLElement | null {
  return (
    container?.querySelector<HTMLElement>(
      '[role="grid"] button[tabindex="0"], [role="grid"] [role="button"][tabindex="0"]'
    ) ?? null
  );
}
