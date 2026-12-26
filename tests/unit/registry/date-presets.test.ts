import { describe, expect, it } from 'vitest';

import { getDefaultDatePresets, type PresetContext } from '@/registry/shared/lib/date-presets';

const context = (today: string): PresetContext => ({ today, locale: 'en-US', weekStartsOn: 0 });
const compute = (today: string) =>
  Object.fromEntries(
    getDefaultDatePresets().map((preset) => [preset.id, preset.value(context(today))])
  );

describe('getDefaultDatePresets', () => {
  it('lists today, yesterday, tomorrow and in 7 days with English labels', () => {
    expect(getDefaultDatePresets().map(({ id, label }) => [id, label])).toEqual([
      ['today', 'Today'],
      ['yesterday', 'Yesterday'],
      ['tomorrow', 'Tomorrow'],
      ['in-7-days', 'In 7 days'],
    ]);
  });

  it('overrides the labels', () => {
    const labels = getDefaultDatePresets({ today: 'Hoy', inSevenDays: 'En 7 días' }).map(
      ({ label }) => label
    );
    expect(labels).toEqual(['Hoy', 'Yesterday', 'Tomorrow', 'En 7 días']);
  });

  it('does the math at month and year boundaries', () => {
    expect(compute('2026-12-31')).toEqual({
      today: '2026-12-31',
      yesterday: '2026-12-30',
      tomorrow: '2027-01-01',
      'in-7-days': '2027-01-07',
    });
    expect(compute('2024-03-01')).toMatchObject({
      yesterday: '2024-02-29',
      tomorrow: '2024-03-02',
    });
    expect(compute('2026-01-01')).toMatchObject({ yesterday: '2025-12-31' });
  });
});
