import { DEFAULT_CALENDAR_STRINGS, type CalendarStrings } from './date-intl';
import { DEFAULT_PRESET_LABELS, type DatePresetLabels } from './date-presets';

/**
 * Strings that no part renders, so they live in one record on the root. Names of elements the app
 * renders (the trigger, the clear button, the presets group, the dialog) are `aria-label` props
 * of their parts instead.
 */
export type DatePickerLabels = CalendarStrings &
  DatePresetLabels & {
    /** Announced after a date is chosen. Receives the date in full, such as `Thursday, December 31, 2026`. */
    selectedDate: (date: string) => string;
    /** Announced after the clear button empties the field. */
    cleared: string;
    /** Announced when typed text is not a date and the previous value is restored. */
    rejectUnparseable: (text: string) => string;
    /**
     * The hidden description of the input. `includeFormat` is false when the app already describes
     * the format with its own `aria-describedby`.
     */
    hint: (example: string, includeFormat: boolean) => string;
    /** Text of the button that closes the dialog. */
    close: string;
  };

export const DEFAULT_DATE_PICKER_LABELS: DatePickerLabels = {
  ...DEFAULT_CALENDAR_STRINGS,
  ...DEFAULT_PRESET_LABELS,
  selectedDate: (date) => `Selected ${date}`,
  cleared: 'Date cleared',
  rejectUnparseable: (text) => `"${text}" is not a date. The previous value was restored.`,
  hint: (example, includeFormat) =>
    `${includeFormat ? `Format: ${example} or 2026-12-31. ` : ''}Press Alt and Down Arrow to open the calendar.`,
  close: 'Close',
};
