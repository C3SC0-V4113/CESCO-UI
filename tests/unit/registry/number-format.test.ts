import { describe, expect, it } from 'vitest';

import {
  addDecimal,
  formatNumber,
  fromMinorUnits,
  getMinorUnitDigits,
  getNumberFormatInfo,
  parseNumberText,
  parsePastedNumber,
  roundHalfAwayFromZero,
  roundToDisplay,
  toMinorUnits,
  withResolvedFractionDigits,
} from '@/registry/shared/lib/number-format';

const info = (locale: string, options: Intl.NumberFormatOptions = {}) =>
  getNumberFormatInfo(locale, withResolvedFractionDigits(locale, options));

describe('parseNumberText', () => {
  it.each([
    ['en-US', {}, '1,234.5', 1234.5],
    ['en-US', {}, '-12.34', -12.34],
    ['en-US', {}, '−12', -12],
    ['en-US', {}, '5.', 5],
    ['en-US', {}, '.5', 0.5],
    ['en-US', { style: 'currency', currency: 'USD' }, '$1,234.50', 1234.5],
    ['en-US', { style: 'currency', currency: 'USD' }, '-$5.25', -5.25],
    ['en-US', { style: 'currency', currency: 'USD', currencySign: 'accounting' }, '($5.25)', -5.25],
    ['es-ES', {}, '1.234,5', 1234.5],
    ['es-ES', {}, '1234,5', 1234.5],
    ['es-ES', { style: 'currency', currency: 'EUR' }, '1234,50 €', 1234.5],
    ['es-ES', { style: 'currency', currency: 'EUR' }, '1.234,50 €', 1234.5],
    ['de-DE', {}, '1.234.567,89', 1234567.89],
    ['fr-FR', {}, '1 234,5', 1234.5],
    ['en-US', { style: 'percent' }, '25%', 0.25],
    ['en-US', { style: 'percent', maximumFractionDigits: 2 }, '7.5%', 0.075],
    ['ar-EG', {}, '١٢٣٬٤٥٠٫٥', 123450.5],
    ['en-US', {}, '１２．５', 12.5],
  ] as const)('reads %s %j %j', (locale, options, text, expected) => {
    expect(parseNumberText(text, info(locale, options), { strict: true })).toEqual({
      kind: 'value',
      value: expected,
    });
  });

  it('keeps partial input apart from invalid input', () => {
    const en = info('en-US');
    expect(parseNumberText('', en)).toEqual({ kind: 'empty' });
    expect(parseNumberText('-', en)).toEqual({ kind: 'partial' });
    expect(parseNumberText('.', en)).toEqual({ kind: 'partial' });
    expect(parseNumberText('1,', en)).toEqual({ kind: 'partial' });
    expect(parseNumberText('1a', en)).toEqual({ kind: 'invalid' });
    expect(parseNumberText('-', en, { strict: true })).toEqual({ kind: 'invalid' });
    expect(parseNumberText('1.2.3', en)).toEqual({ kind: 'invalid' });
    expect(parseNumberText('-5', en, { allowNegative: false })).toEqual({ kind: 'invalid' });
  });

  it('rejects misplaced group separators and unsafe lengths', () => {
    const en = info('en-US');
    expect(parseNumberText('12,34', en, { strict: true })).toEqual({ kind: 'invalid' });
    expect(parseNumberText('1,2345', en, { strict: true })).toEqual({ kind: 'invalid' });
    expect(parseNumberText('1234567890123456', en, { strict: true })).toEqual({ kind: 'invalid' });
  });

  it('never returns NaN or negative zero', () => {
    const en = info('en-US');
    expect(parseNumberText('-0', en, { strict: true })).toEqual({ kind: 'value', value: 0 });
    expect(
      Object.is((parseNumberText('-0', en, { strict: true }) as { value: number }).value, 0)
    ).toBe(true);
  });
});

describe('parsePastedNumber', () => {
  it('reads the locale convention and the swapped one when both separators appear', () => {
    const es = info('es-ES');
    const en = info('en-US');
    expect(parsePastedNumber('1.234,50', es)).toEqual({ ok: true, value: 1234.5 });
    expect(parsePastedNumber('1,234.50', es)).toEqual({ ok: true, value: 1234.5 });
    expect(parsePastedNumber('1,234.50', en)).toEqual({ ok: true, value: 1234.5 });
    expect(parsePastedNumber('1.234,50', en)).toEqual({ ok: true, value: 1234.5 });
  });

  it('rejects swapped readings with invalid grouping or too many fraction digits', () => {
    const es = info('es-ES', { style: 'currency', currency: 'EUR' });
    expect(parsePastedNumber('1,23,4.50', es)).toEqual({ ok: false });
    expect(parsePastedNumber('1,234.567', es)).toEqual({ ok: false });
    expect(parsePastedNumber('1.2.3,4.5', es)).toEqual({ ok: false });
  });

  it('reads a single separator with the locale meaning', () => {
    expect(parsePastedNumber('1,234', info('en-US'))).toEqual({ ok: true, value: 1234 });
    expect(parsePastedNumber('1.234', info('es-ES'))).toEqual({ ok: true, value: 1234 });
  });

  it('rejects instead of rounding extra fraction digits', () => {
    const usd = info('en-US', { style: 'currency', currency: 'USD' });
    expect(parsePastedNumber('$12.345', usd)).toEqual({ ok: false });
    expect(parsePastedNumber('$12.34', usd)).toEqual({ ok: true, value: 12.34 });
  });

  it('treats empty text as a clear and words as a rejection', () => {
    expect(parsePastedNumber('  ', info('en-US'))).toEqual({ ok: true, value: null });
    expect(parsePastedNumber('twelve', info('en-US'))).toEqual({ ok: false });
  });
});

describe('formatting and rounding', () => {
  it('uses the real es-ES outputs', () => {
    expect(formatNumber(1234.5, 'es-ES', { style: 'currency', currency: 'EUR' })).toBe('1234,50 €');
    expect(formatNumber(12345.5, 'es-ES', { style: 'currency', currency: 'EUR' })).toBe(
      '12.345,50 €'
    );
  });

  it('rounds half away from zero symmetrically', () => {
    expect(roundHalfAwayFromZero(-100.5)).toBe(-101);
    expect(roundHalfAwayFromZero(100.5)).toBe(101);
    expect(roundHalfAwayFromZero(1.005, 2)).toBe(1.01);
    expect(roundHalfAwayFromZero(-1.005, 2)).toBe(-1.01);
  });

  it('adds without float noise', () => {
    expect(addDecimal(0.1, 0.2)).toBe(0.3);
    expect(addDecimal(1.1, -1.1)).toBe(0);
  });

  it('rounds to the displayed digits, percent included', () => {
    expect(roundToDisplay(12.345, info('en-US', { style: 'currency', currency: 'USD' }))).toBe(
      12.35
    );
    expect(roundToDisplay(0.255, info('en-US', { style: 'percent' }))).toBe(0.26);
  });
});

describe('minor units', () => {
  it('derives the digits from the currency, CLDR via Intl, with an override', () => {
    expect(getMinorUnitDigits('USD')).toBe(2);
    expect(getMinorUnitDigits('JPY')).toBe(0);
    expect(getMinorUnitDigits('KWD')).toBe(3);
    expect(getMinorUnitDigits('ISK')).toBe(0);
    expect(getMinorUnitDigits('HUF')).toBe(
      new Intl.NumberFormat('en-US', { style: 'currency', currency: 'HUF' }).resolvedOptions()
        .maximumFractionDigits
    );
    expect(getMinorUnitDigits('HUF', 2)).toBe(2);
    expect(() => getMinorUnitDigits('USD', -1)).toThrow(RangeError);
  });

  it('converts without float error and half away from zero', () => {
    expect(toMinorUnits(12.34, 'USD')).toBe(1234);
    expect(toMinorUnits(0.29, 'USD')).toBe(29);
    expect(toMinorUnits(1.005, 'USD')).toBe(101);
    expect(toMinorUnits(-1.005, 'USD')).toBe(-101);
    expect(toMinorUnits(1234, 'JPY')).toBe(1234);
    expect(toMinorUnits(1.2345, 'KWD')).toBe(1235);
    expect(toMinorUnits(12.5, 2)).toBe(1250);
    expect(fromMinorUnits(1234, 'USD')).toBe(12.34);
    expect(fromMinorUnits(5, 'USD')).toBe(0.05);
    expect(fromMinorUnits(-1234, 'USD')).toBe(-12.34);
    expect(fromMinorUnits(0, 'USD')).toBe(0);
  });

  it('round-trips minor to major to minor', () => {
    for (let minor = -2000; minor <= 2000; minor += 7) {
      expect(toMinorUnits(fromMinorUnits(minor, 'USD'), 'USD')).toBe(minor);
    }
    expect(toMinorUnits(fromMinorUnits(Number.MAX_SAFE_INTEGER - 1, 0), 0)).toBeNull();
  });

  it('rejects unsafe or non-finite amounts', () => {
    expect(toMinorUnits(null, 'USD')).toBeNull();
    expect(toMinorUnits(Number.NaN, 'USD')).toBeNull();
    expect(toMinorUnits(12345678901234.56, 'USD')).toBeNull();
    expect(fromMinorUnits(1.5, 'USD')).toBeNull();
    expect(fromMinorUnits(2 ** 53, 'USD')).toBeNull();
  });
});
