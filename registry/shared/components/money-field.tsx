'use client';

import { useMemo } from 'react';

import { fromMinorUnits, getMinorUnitDigits, toMinorUnits } from '../lib/number-format';

import type { NumberFieldCoreProps } from './number-field';

export type MoneyFieldCoreProps = Omit<NumberFieldCoreProps, 'formatOptions'> & {
  /** ISO 4217 currency code. */
  currency: string;
  /**
   * What `value`, `defaultValue`, `onValueChange`, `min`, `max` and `step` hold. `"major"` is a
   * decimal amount (12.34); `"minor"` is an integer count of the smallest unit (1234).
   */
  valueUnit?: 'major' | 'minor';
  /** Digits of the minor unit. Defaults to the currency's digits (USD 2, JPY 0, KWD 3). */
  minorUnitDigits?: number;
  /**
   * Whether the field takes cents. Defaults to `true`. With `false` the field works in whole major
   * units, and that holds for the displayed text, `onValueChange` and the native form value alike:
   * - Typing the decimal separator is rejected like any other invalid character, and pasting a
   *   decimal amount is rejected with the paste error.
   * - An incoming `value` or `defaultValue` is rounded to a whole major unit, half away from zero
   *   like the displayed text (`valueUnit="minor"`, `1250` EUR shows `13 €`, submits `13` and emits
   *   `1300` on the next change). Rounding alone never calls `onValueChange`.
   * - `min` rounds up, `max` rounds down, and `step` is at least one major unit and a whole number.
   * - It wins over `formatOptions`: fraction digits are forced to 0 and `minimumSignificantDigits`,
   *   `maximumSignificantDigits` and `roundingPriority` are ignored.
   * `valueUnit="minor"` stays correct: `$12` is `1200`.
   */
  allowDecimals?: boolean;
  /** Extra `Intl.NumberFormat` options. `style` and `currency` are owned by the field. */
  formatOptions?: Omit<Intl.NumberFormatOptions, 'style' | 'currency'>;
};

const roundHalfAwayFromZero = (amount: number) =>
  Math.sign(amount) * Math.round(Math.abs(amount)) || 0;

/** Props for the number field root that implement the money behavior. */
export function useMoneyFieldProps({
  currency,
  valueUnit = 'major',
  minorUnitDigits,
  allowDecimals = true,
  formatOptions,
  value,
  defaultValue,
  onValueChange,
  min,
  max,
  step,
  ...rest
}: MoneyFieldCoreProps): NumberFieldCoreProps {
  const digits = getMinorUnitDigits(currency, minorUnitDigits);
  const minor = valueUnit === 'minor';
  const formatOptionsKey = JSON.stringify(formatOptions ?? {});
  const resolvedFormatOptions = useMemo(() => {
    const extra = JSON.parse(formatOptionsKey) as Intl.NumberFormatOptions;
    if (!allowDecimals) {
      delete extra.minimumSignificantDigits;
      delete extra.maximumSignificantDigits;
      delete extra.roundingPriority;
    }
    const maximum = allowDecimals
      ? Math.min(extra.maximumFractionDigits ?? digits, minor ? digits : 20)
      : 0;
    return {
      ...extra,
      minimumFractionDigits: allowDecimals
        ? Math.min(extra.minimumFractionDigits ?? digits, maximum)
        : 0,
      maximumFractionDigits: maximum,
      style: 'currency',
      currency,
    } satisfies Intl.NumberFormatOptions;
  }, [formatOptionsKey, digits, minor, currency, allowDecimals]);

  const toMajor = (amount: number | null | undefined) =>
    amount == null || !minor ? amount : fromMinorUnits(amount, digits);
  const toBound = (amount: number | null | undefined, round: (amount: number) => number) => {
    const major = toMajor(amount);
    return major == null || allowDecimals ? major : round(major);
  };
  const toField = (amount: number | null | undefined) => toBound(amount, roundHalfAwayFromZero);
  const wholeStep = toMajor(step);
  return {
    ...rest,
    value: toField(value),
    defaultValue: toField(defaultValue),
    onValueChange: onValueChange
      ? (next) => onValueChange(!minor || next == null ? next : toMinorUnits(next, digits))
      : undefined,
    min: toBound(min, Math.ceil) ?? undefined,
    max: toBound(max, Math.floor) ?? undefined,
    step:
      wholeStep == null || allowDecimals
        ? (wholeStep ?? undefined)
        : Math.max(1, roundHalfAwayFromZero(wholeStep)),
    formatOptions: resolvedFormatOptions,
  };
}
