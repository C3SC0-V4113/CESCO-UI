import { addDays, type WeekStart } from './date-iso';

/** What a preset reads to compute its date. */
export type PresetContext = {
  /** Today's ISO date, read when the calendar opens. */
  today: string;
  locale: string;
  weekStartsOn: WeekStart;
};

export type DatePreset = {
  id: string;
  label: string;
  /** Returns the ISO date the preset selects. */
  value: (context: PresetContext) => string;
};

/** Names of the default presets. English by default, overridable by the app. */
export type DatePresetLabels = {
  today: string;
  yesterday: string;
  tomorrow: string;
  inSevenDays: string;
};

export const DEFAULT_PRESET_LABELS: DatePresetLabels = {
  today: 'Today',
  yesterday: 'Yesterday',
  tomorrow: 'Tomorrow',
  inSevenDays: 'In 7 days',
};

/** Today, Yesterday, Tomorrow and In 7 days. Computed with ISO arithmetic, so there is no DST drift. */
export function getDefaultDatePresets(labels: Partial<DatePresetLabels> = {}): DatePreset[] {
  const names = { ...DEFAULT_PRESET_LABELS, ...labels };
  return [
    { id: 'today', label: names.today, value: ({ today }) => today },
    { id: 'yesterday', label: names.yesterday, value: ({ today }) => addDays(today, -1) },
    { id: 'tomorrow', label: names.tomorrow, value: ({ today }) => addDays(today, 1) },
    { id: 'in-7-days', label: names.inSevenDays, value: ({ today }) => addDays(today, 7) },
  ];
}
