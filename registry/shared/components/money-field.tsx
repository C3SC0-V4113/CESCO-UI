'use client';

import { useEffect, useMemo } from 'react';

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
   * - When no whole amount fits the bounds (`ceil(min) > floor(max)`, such as `[12.2, 12.8]`), both
   *   bounds collapse to the whole amount nearest their midpoint, a non-empty `value` or
   *   `defaultValue` becomes that amount too, and development logs an error.
   * - It wins over `formatOptions`: fraction digits are forced to 0 (see `formatOptions`).
   * `valueUnit="minor"` stays correct: `$12` is `1200`.
   */
  allowDecimals?: boolean;
  /**
   * Display options only. `style` and `currency` are owned by the field, and any option that could
   * change the number or its precision (`notation`, `roundingIncrement`, `roundingMode`,
   * `roundingPriority`, significant digits, `trailingZeroDisplay`, ...) is not accepted and is
   * ignored at runtime. `minimumFractionDigits` and `maximumFractionDigits` apply only when
   * `allowDecimals` is `true`, capped to the minor unit digits in minor mode.
   */
  formatOptions?: MoneyFormatOptions;
};

export type MoneyFormatOptions = Pick<
  Intl.NumberFormatOptions,
  | 'currencyDisplay'
  | 'currencySign'
  | 'useGrouping'
  | 'minimumIntegerDigits'
  | 'minimumFractionDigits'
  | 'maximumFractionDigits'
> & {
  /** `"never"` is not accepted: hiding the sign would turn a negative amount positive on commit. */
  signDisplay?: Exclude<Intl.NumberFormatOptions['signDisplay'], 'never'>;
};

const ALLOWED_FORMAT_OPTIONS = [
  'currencyDisplay',
  'currencySign',
  'signDisplay',
  'useGrouping',
  'minimumIntegerDigits',
] as const;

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
    const parsed = JSON.parse(formatOptionsKey) as Intl.NumberFormatOptions;
    const extra: Intl.NumberFormatOptions = {};
    for (const key of ALLOWED_FORMAT_OPTIONS) {
      if (parsed[key] !== undefined) Object.assign(extra, { [key]: parsed[key] });
    }
    if (extra.signDisplay === 'never') delete extra.signDisplay;
    if (allowDecimals) {
      extra.minimumFractionDigits = parsed.minimumFractionDigits;
      extra.maximumFractionDigits = parsed.maximumFractionDigits;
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
  const wholeStep = toMajor(step);
  let minField = toBound(min, Math.ceil);
  let maxField = toBound(max, Math.floor);
  let emptyIntervalMessage: string | null = null;
  if (!allowDecimals && minField != null && maxField != null && minField > maxField) {
    const rawMin = toMajor(min) as number;
    const rawMax = toMajor(max) as number;
    emptyIntervalMessage =
      `MoneyField: no whole amount fits min ${rawMin} and max ${rawMax} with allowDecimals={false}. ` +
      'Both bounds use the whole amount nearest their midpoint.';
    minField = roundHalfAwayFromZero((rawMin + rawMax) / 2);
    maxField = minField;
  }
  // In the collapsed case the only whole amount allowed is the shared bound, so values use it too.
  const collapsedValue = emptyIntervalMessage ? minField : null;
  const toField = (amount: number | null | undefined) => {
    const rounded = toBound(amount, roundHalfAwayFromZero);
    return rounded != null && collapsedValue != null ? collapsedValue : rounded;
  };
  // Logged once per distinct pair of bounds, and only in development.
  useEffect(() => {
    if (emptyIntervalMessage && process.env.NODE_ENV !== 'production') {
      console.error(emptyIntervalMessage);
    }
  }, [emptyIntervalMessage]);
  return {
    ...rest,
    value: toField(value),
    defaultValue: toField(defaultValue),
    onValueChange: onValueChange
      ? (next) => onValueChange(!minor || next == null ? next : toMinorUnits(next, digits))
      : undefined,
    min: minField ?? undefined,
    max: maxField ?? undefined,
    step:
      wholeStep == null || allowDecimals
        ? (wholeStep ?? undefined)
        : Math.max(1, roundHalfAwayFromZero(wholeStep)),
    formatOptions: resolvedFormatOptions,
  };
}
