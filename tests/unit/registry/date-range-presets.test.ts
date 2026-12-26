import { describe, expect, it } from 'vitest';

import { DEFAULT_DATE_RANGE_PICKER_LABELS } from '@/registry/shared/lib/date-range-picker-labels';
import { getDefaultDateRangePresets } from '@/registry/shared/lib/date-range-presets';

import type { PresetContext } from '@/registry/shared/lib/date-presets';

const context = (
  today: string,
  weekStartsOn: PresetContext['weekStartsOn'] = 0
): PresetContext => ({
  today,
  locale: 'en-US',
  weekStartsOn,
});
const compute = (today: string, weekStartsOn: PresetContext['weekStartsOn'] = 0) =>
  Object.fromEntries(
    getDefaultDateRangePresets().map((preset) => [
      preset.id,
      preset.value(context(today, weekStartsOn)),
    ])
  );

describe('getDefaultDateRangePresets', () => {
  it('lists the eight presets with English labels', () => {
    expect(getDefaultDateRangePresets().map(({ id, label }) => [id, label])).toEqual([
      ['today', 'Today'],
      ['yesterday', 'Yesterday'],
      ['last-7-days', 'Last 7 days'],
      ['last-30-days', 'Last 30 days'],
      ['this-week', 'This week'],
      ['this-month', 'This month'],
      ['last-month', 'Last month'],
      ['year-to-date', 'Year to date'],
    ]);
  });

  it('overrides the labels', () => {
    expect(
      getDefaultDateRangePresets({ last7Days: 'Últimos 7 días' }).map(({ label }) => label)[2]
    ).toBe('Últimos 7 días');
  });

  it('computes inclusive ranges in the middle of a month', () => {
    expect(compute('2026-06-15')).toEqual({
      today: { start: '2026-06-15', end: '2026-06-15' },
      yesterday: { start: '2026-06-14', end: '2026-06-14' },
      'last-7-days': { start: '2026-06-09', end: '2026-06-15' },
      'last-30-days': { start: '2026-05-17', end: '2026-06-15' },
      'this-week': { start: '2026-06-14', end: '2026-06-20' },
      'this-month': { start: '2026-06-01', end: '2026-06-30' },
      'last-month': { start: '2026-05-01', end: '2026-05-31' },
      'year-to-date': { start: '2026-01-01', end: '2026-06-15' },
    });
  });

  it('does the math at month, year and leap boundaries', () => {
    const january = compute('2027-01-01');
    expect(january.yesterday).toEqual({ start: '2026-12-31', end: '2026-12-31' });
    expect(january['last-month']).toEqual({ start: '2026-12-01', end: '2026-12-31' });
    expect(january['year-to-date']).toEqual({ start: '2027-01-01', end: '2027-01-01' });
    const march = compute('2028-03-31');
    expect(march['last-month']).toEqual({ start: '2028-02-01', end: '2028-02-29' });
    expect(march['last-30-days']).toEqual({ start: '2028-03-02', end: '2028-03-31' });
  });

  it('starts the week on the locale first day', () => {
    expect(compute('2026-06-15', 1)['this-week']).toEqual({
      start: '2026-06-15',
      end: '2026-06-21',
    });
    expect(compute('2026-06-15', 6)['this-week']).toEqual({
      start: '2026-06-13',
      end: '2026-06-19',
    });
  });
});

describe('DEFAULT_DATE_RANGE_PICKER_LABELS', () => {
  it('words the announcements', () => {
    expect(DEFAULT_DATE_RANGE_PICKER_LABELS.selectedRange('A', 'B')).toBe('Selected A to B');
    expect(DEFAULT_DATE_RANGE_PICKER_LABELS.selectedRange('A', 'A')).toBe('Selected A');
    expect(DEFAULT_DATE_RANGE_PICKER_LABELS.draftStart('A')).toBe(
      'Start date A. Choose an end date.'
    );
  });
});
