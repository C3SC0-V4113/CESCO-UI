import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  createDayPickerIntl,
  DEFAULT_CALENDAR_STRINGS,
  formatExampleText,
  formatIsoLong,
  formatIsoText,
  getDateFormatInfo,
  getWeekStartsOn,
  normalizeDigits,
  parseDateText,
  stripBidiMarks,
  withGregory,
} from '@/registry/shared/lib/date-intl';

afterEach(() => vi.unstubAllGlobals());

describe('formatIsoText and parseDateText', () => {
  it.each([
    ['en-US', '12/31/2026', ['month', 'day', 'year']],
    ['es-ES', '31/12/2026', ['day', 'month', 'year']],
    ['de-DE', '31.12.2026', ['day', 'month', 'year']],
    ['ja-JP', '2026/12/31', ['year', 'month', 'day']],
    ['sv-SE', '2026-12-31', ['year', 'month', 'day']],
  ])('uses the %s order', (locale, text, order) => {
    expect(formatIsoText('2026-12-31', locale)).toBe(text);
    expect(getDateFormatInfo(locale).order).toEqual(order);
    expect(parseDateText(text, locale)).toEqual({ kind: 'value', iso: '2026-12-31' });
    expect(formatExampleText(locale)).toBe(text);
  });

  it('pads years below 1000 to four digits and reads them back', () => {
    expect(formatIsoText('0099-12-31', 'en-US')).toBe('12/31/0099');
    expect(parseDateText('12/31/0099', 'en-US')).toEqual({ kind: 'value', iso: '0099-12-31' });
    expect(parseDateText('01/01/0001', 'en-US')).toEqual({ kind: 'value', iso: '0001-01-01' });
  });

  it('always accepts ISO', () => {
    for (const locale of ['en-US', 'es-ES', 'ja-JP']) {
      expect(parseDateText('2026-12-31', locale)).toEqual({ kind: 'value', iso: '2026-12-31' });
      expect(parseDateText('2026/12/31', locale)).toEqual({ kind: 'value', iso: '2026-12-31' });
    }
  });

  it('accepts one-digit days and months and any separator', () => {
    expect(parseDateText('1/5/2026', 'en-US')).toEqual({ kind: 'value', iso: '2026-01-05' });
    expect(parseDateText('1.5.2026', 'es-ES')).toEqual({ kind: 'value', iso: '2026-05-01' });
    expect(parseDateText(' 12 - 31 - 2026 ', 'en-US')).toEqual({
      kind: 'value',
      iso: '2026-12-31',
    });
  });

  it('reads eight bare digits in the locale order only', () => {
    expect(parseDateText('12312026', 'en-US')).toEqual({ kind: 'value', iso: '2026-12-31' });
    expect(parseDateText('31122026', 'es-ES')).toEqual({ kind: 'value', iso: '2026-12-31' });
    expect(parseDateText('20261231', 'ja-JP')).toEqual({ kind: 'value', iso: '2026-12-31' });
    // No YYYYMMDD fallback for a locale with another order.
    expect(parseDateText('20261231', 'en-US')).toEqual({ kind: 'invalid' });
  });

  it('is empty for blank text and invalid for everything else', () => {
    expect(parseDateText('', 'en-US')).toEqual({ kind: 'empty' });
    expect(parseDateText('   ', 'en-US')).toEqual({ kind: 'empty' });
    for (const text of [
      '12/31/26',
      '13/01/2026',
      '02/30/2026',
      '12/31',
      'tomorrow',
      '12/31/2026 x',
      '1/2/3/2026',
      '12/31/0000',
    ]) {
      expect(parseDateText(text, 'en-US')).toEqual({ kind: 'invalid' });
    }
  });

  it('normalises Arabic-Indic digits and bidi marks (ar-EG)', () => {
    const text = formatIsoText('2026-12-31', 'ar-EG');
    expect(text).not.toMatch(/[‎‏؜]/);
    expect(text).toMatch(/٢٠٢٦/);
    expect(parseDateText(text, 'ar-EG')).toEqual({ kind: 'value', iso: '2026-12-31' });
    expect(parseDateText('٣١‏/١٢‏/٢٠٢٦', 'ar-EG')).toEqual({ kind: 'value', iso: '2026-12-31' });
    expect(normalizeDigits('٠١٢٣٤٥٦٧٨٩ ۰۱۲ १२३')).toBe('0123456789 012 123');
    expect(stripBidiMarks('a‎b‏c؜d')).toBe('abcd');
  });

  it('is Gregorian in locales that default to another calendar', () => {
    expect(withGregory('th-TH')).toContain('ca-gregory');
    expect(formatIsoText('2026-12-31', 'th-TH')).toContain('2026');
    expect(parseDateText('31/12/2026', 'th-TH')).toEqual({ kind: 'value', iso: '2026-12-31' });
    expect(formatIsoText('2026-12-31', 'ar-SA')).toMatch(/٢٠٢٦/);
  });

  it('falls back to en-US for an invalid locale', () => {
    expect(formatIsoText('2026-12-31', 'not a locale')).toBe('12/31/2026');
  });

  it('formats long dates in the locale', () => {
    expect(formatIsoLong('2026-12-31', 'en-US')).toBe('Thursday, December 31, 2026');
    expect(formatIsoLong('2026-12-31', 'es-ES')).toBe('jueves, 31 de diciembre de 2026');
  });
});

describe('getWeekStartsOn', () => {
  it('uses Intl week info', () => {
    expect(getWeekStartsOn('en-US')).toBe(0);
    expect(getWeekStartsOn('es-ES')).toBe(1);
    expect(getWeekStartsOn('de-DE')).toBe(1);
    expect(getWeekStartsOn('ar-EG')).toBe(6);
    expect(getWeekStartsOn('pt-BR')).toBe(0);
  });

  it('falls back to a region table without Intl week info', () => {
    const original = Intl.Locale;
    class NoWeekInfo extends original {
      constructor(tag: string) {
        super(tag);
        // Browsers without week info expose neither accessor.
        Object.defineProperty(this, 'getWeekInfo', { value: undefined });
        Object.defineProperty(this, 'weekInfo', { value: undefined });
      }
    }
    vi.stubGlobal('Intl', { ...Intl, Locale: NoWeekInfo, DateTimeFormat: Intl.DateTimeFormat });
    expect(getWeekStartsOn('en-US')).toBe(0);
    expect(getWeekStartsOn('es-ES')).toBe(1);
    expect(getWeekStartsOn('ar-EG')).toBe(6);
    expect(getWeekStartsOn('ja')).toBe(0);
    expect(getWeekStartsOn('de')).toBe(1);
  });
});

describe('createDayPickerIntl', () => {
  const spanish = {
    ...DEFAULT_CALENDAR_STRINGS,
    todayPrefix: 'Hoy',
    selectedSuffix: 'seleccionado',
    previousMonth: 'Ir al mes anterior',
    nextMonth: 'Ir al mes siguiente',
  };
  const noon = new Date(2026, 11, 31, 12);

  it('names everything from Intl in the locale', () => {
    const { formatters, labels } = createDayPickerIntl('es-ES', spanish);
    expect(formatters.formatCaption(noon)).toBe('diciembre de 2026');
    expect(formatters.formatWeekdayName(noon)).toMatch(/^jue/);
    expect(formatters.formatMonthDropdown(noon)).toMatch(/^dic/);
    expect(formatters.formatDay(noon)).toBe('31');
    expect(labels.labelDayButton(noon, { today: true, selected: true })).toBe(
      'Hoy, jueves, 31 de diciembre de 2026, seleccionado'
    );
    expect(labels.labelWeekday(noon)).toBe('jueves');
    expect(labels.labelNext()).toBe('Ir al mes siguiente');
  });

  it('uses the locale digits', () => {
    const { formatters } = createDayPickerIntl('ar-EG', DEFAULT_CALENDAR_STRINGS);
    expect(formatters.formatDay(noon)).toBe('٣١');
    expect(formatters.formatYearDropdown(noon)).toBe('٢٠٢٦');
  });
});
