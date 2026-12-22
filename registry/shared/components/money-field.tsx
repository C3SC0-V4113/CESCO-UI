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
   * Whether the field takes cents. Defaults to `true`. With `false` the field shows and accepts
   * whole amounts only (`maximumFractionDigits` and `minimumFractionDigits` are 0): typing the
   * decimal separator is rejected like any other invalid character, and pasting a decimal amount
   * is rejected with the paste error. `valueUnit="minor"` stays correct: `$12` is `1200`.
   */
  allowDecimals?: boolean;
  /** Extra `Intl.NumberFormat` options. `style` and `currency` are owned by the field. */
  formatOptions?: Omit<Intl.NumberFormatOptions, 'style' | 'currency'>;
};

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

  const toField = (amount: number | null | undefined) =>
    amount == null || !minor ? amount : fromMinorUnits(amount, digits);
  return {
    ...rest,
    value: toField(value),
    defaultValue: toField(defaultValue),
    onValueChange: onValueChange
      ? (next) => onValueChange(!minor || next == null ? next : toMinorUnits(next, digits))
      : undefined,
    min: toField(min) ?? undefined,
    max: toField(max) ?? undefined,
    step: toField(step) ?? undefined,
    formatOptions: resolvedFormatOptions,
  };
}
