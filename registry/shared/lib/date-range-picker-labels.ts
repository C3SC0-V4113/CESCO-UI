import { DEFAULT_CALENDAR_STRINGS } from './date-intl';
import { DEFAULT_DATE_PICKER_LABELS, type DatePickerLabels } from './date-picker-labels';
import { DEFAULT_RANGE_PRESET_LABELS, type DateRangePresetLabels } from './date-range-presets';

/**
 * Strings that no part renders, so they live in one record on the root. Names of elements the app
 * renders (the trigger, the clear button, the presets group, the dialog, the two inputs) are
 * `aria-label` props of their parts instead. The single picker's presets and its `selectedDate`
 * announcement do not apply to a range.
 */
export type DateRangePickerLabels = Omit<
  DatePickerLabels,
  'selectedDate' | 'tomorrow' | 'inSevenDays' | keyof DateRangePresetLabels
> &
  DateRangePresetLabels & {
    /** Announced after a range is chosen. Receive the dates in full, such as `Thursday, December 31, 2026`. */
    selectedRange: (start: string, end: string) => string;
    /** Announced after the first click, while the end is still to be chosen. Not used on React Aria, whose calendar announces it. */
    draftStart: (start: string) => string;
    /** Announced when a picked range is refused because an unavailable day lies inside it. Used on React Aria, where the calendar cannot block it. */
    rangeUnavailable: string;
  };

export const DEFAULT_DATE_RANGE_PICKER_LABELS: DateRangePickerLabels = {
  ...DEFAULT_CALENDAR_STRINGS,
  cleared: DEFAULT_DATE_PICKER_LABELS.cleared,
  rejectUnparseable: DEFAULT_DATE_PICKER_LABELS.rejectUnparseable,
  hint: DEFAULT_DATE_PICKER_LABELS.hint,
  close: DEFAULT_DATE_PICKER_LABELS.close,
  ...DEFAULT_RANGE_PRESET_LABELS,
  selectedRange: (start, end) =>
    start === end ? `Selected ${start}` : `Selected ${start} to ${end}`,
  draftStart: (start) => `Start date ${start}. Choose an end date.`,
  rangeUnavailable: 'That range includes an unavailable date. Choose the dates again.',
};
