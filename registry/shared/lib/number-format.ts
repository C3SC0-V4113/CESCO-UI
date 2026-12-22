/**
 * Locale-aware number formatting, strict parsing and minor-unit helpers shared by the
 * number-field and money-field items. Pure functions: no React, no DOM.
 */

/** Largest count of significant digits accepted before a value could lose float precision. */
const MAX_SIGNIFICANT_DIGITS = 15;
const MINUS_SIGNS = '-−‐‑‒–—﹣－';
const PLUS_SIGNS = '+＋';

export type NumberFormatInfo = {
  locale: string;
  options: Intl.NumberFormatOptions;
  decimal: string;
  group: string;
  /** Strings removed before parsing: currency symbols, percent signs, units, literals. */
  affixes: string[];
  /** Numeral characters of the locale numbering system, index = digit. */
  digits: string[];
  percent: boolean;
  /** Fraction digits the field displays and commits. `null` when notation or significant digits apply. */
  minFractionDigits: number | null;
  maxFractionDigits: number | null;
  /** Accounting style: negatives are shown as `(1.00)`. */
  parenthesesNegative: boolean;
  /** Formats the integer digits with the locale's grouping, used to validate group positions. */
  formatGroupedInteger: (digits: string) => string;
};

export type ParsedNumber =
  | { kind: 'value'; value: number }
  | { kind: 'empty' }
  /** Typable prefix that is not a number yet, such as `-`, `.` or `1,2` while editing. */
  | { kind: 'partial' }
  | { kind: 'invalid' };

const infoCache = new Map<string, NumberFormatInfo>();

/** Moves the decimal point of a number by `exponent` places using exponent notation, never `x * 10 ** n`. */
export function shiftDecimal(value: number, exponent: number): number {
  const [mantissa, currentExponent = '0'] = String(value).split('e');
  return Number(`${mantissa}e${Number(currentExponent) + exponent}`);
}

/** Rounds half away from zero, so `-0.5` rounds to `-1` just like `0.5` rounds to `1`. */
export function roundHalfAwayFromZero(value: number, fractionDigits = 0): number {
  if (!Number.isFinite(value)) return value;
  const sign = value < 0 ? -1 : 1;
  const rounded = shiftDecimal(
    Math.round(shiftDecimal(Math.abs(value), fractionDigits)),
    -fractionDigits
  );
  return normalizeZero(sign * rounded);
}

function normalizeZero(value: number) {
  return Object.is(value, -0) ? 0 : value;
}

function countDecimals(value: number): number {
  const [mantissa, exponent = '0'] = String(value).split('e');
  const decimals = (mantissa.split('.')[1] ?? '').length;
  return Math.max(0, decimals - Number(exponent));
}

/** Adds two numbers without binary float noise (`0.1 + 0.2` is `0.3`). */
export function addDecimal(a: number, b: number): number {
  const digits = Math.max(countDecimals(a), countDecimals(b));
  return normalizeZero(
    shiftDecimal(Math.round(shiftDecimal(a, digits) + shiftDecimal(b, digits)), -digits)
  );
}

export function clampNumber(value: number, min?: number, max?: number): number {
  let result = value;
  if (min != null && result < min) result = min;
  if (max != null && result > max) result = max;
  return result;
}

function normalizeText(text: string) {
  return text.normalize('NFKC');
}

export function getNumberFormatInfo(
  locale: string,
  options: Intl.NumberFormatOptions = {}
): NumberFormatInfo {
  const key = `${locale}|${JSON.stringify(options)}`;
  const cached = infoCache.get(key);
  if (cached) return cached;

  const separators = new Intl.NumberFormat(locale, {
    numberingSystem: options.numberingSystem,
    useGrouping: 'always',
    minimumFractionDigits: 1,
  }).formatToParts(-1234567.5);
  const decimal = separators.find((part) => part.type === 'decimal')?.value ?? '.';
  const group = separators.find((part) => part.type === 'group')?.value ?? ',';
  const digitFormatter = new Intl.NumberFormat(locale, {
    numberingSystem: options.numberingSystem,
    useGrouping: false,
  });
  const digits = Array.from({ length: 10 }, (_, digit) => digitFormatter.format(digit));
  const groupedFormatter = new Intl.NumberFormat(locale, {
    numberingSystem: options.numberingSystem,
    useGrouping: 'always',
    maximumFractionDigits: 0,
  });

  const formatter = new Intl.NumberFormat(locale, options);
  const resolved = formatter.resolvedOptions();
  const affixes = new Set<string>();
  for (const sample of [-1234.5, 0, 1, 2.5]) {
    for (const part of formatter.formatToParts(sample)) {
      if (!['literal', 'currency', 'percentSign', 'unit', 'compact'].includes(part.type)) continue;
      const trimmed = normalizeText(part.value).trim();
      if (trimmed && trimmed !== '(' && trimmed !== ')') affixes.add(trimmed);
    }
  }
  const negativeParts = formatter.formatToParts(-1);
  const info: NumberFormatInfo = {
    locale,
    options,
    decimal: normalizeText(decimal),
    group: normalizeText(group),
    affixes: [...affixes].sort((a, b) => b.length - a.length),
    digits,
    percent: options.style === 'percent',
    parenthesesNegative: !negativeParts.some((part) => part.type === 'minusSign'),
    ...resolveRounding(options, resolved),
    formatGroupedInteger: (integerDigits) => {
      let grouped = normalizeText(groupedFormatter.format(Number(integerDigits)));
      digits.forEach((digit, index) => {
        grouped = grouped.split(digit).join(String(index));
      });
      return grouped;
    },
  };
  infoCache.set(key, info);
  return info;
}

function resolveRounding(
  options: Intl.NumberFormatOptions,
  resolved: Intl.ResolvedNumberFormatOptions
) {
  const usesSignificantDigits =
    options.minimumSignificantDigits != null ||
    options.maximumSignificantDigits != null ||
    (options.notation != null && options.notation !== 'standard') ||
    options.roundingIncrement != null;
  if (usesSignificantDigits) {
    return { minFractionDigits: null, maxFractionDigits: null };
  }
  return {
    minFractionDigits: resolved.minimumFractionDigits ?? 0,
    maxFractionDigits: resolved.maximumFractionDigits ?? 0,
  };
}

/**
 * Format options with the resolved fraction digits written out, so the value committed by the
 * primitive is rounded to what the field displays.
 */
export function withResolvedFractionDigits(
  locale: string,
  options: Intl.NumberFormatOptions = {}
): Intl.NumberFormatOptions {
  const { minFractionDigits, maxFractionDigits } = getNumberFormatInfo(locale, options);
  if (minFractionDigits == null || maxFractionDigits == null) return options;
  return {
    ...options,
    minimumFractionDigits: minFractionDigits,
    maximumFractionDigits: maxFractionDigits,
  };
}

export function formatNumber(
  value: number | null,
  locale: string,
  options: Intl.NumberFormatOptions = {}
): string {
  if (value == null || Number.isNaN(value)) return '';
  return new Intl.NumberFormat(locale, options).format(value);
}

/** Rounds a value to the fraction digits the field displays (percent counts two extra digits). */
export function roundToDisplay(value: number, info: NumberFormatInfo): number {
  if (info.maxFractionDigits == null) return value;
  const digits = info.maxFractionDigits + (info.percent ? 2 : 0);
  return roundHalfAwayFromZero(value, digits);
}

function isDigitsOnly(text: string) {
  return /^[0-9]*$/.test(text);
}

function significantDigitCount(integer: string, fraction: string) {
  return `${integer}${fraction}`.replace(/^0+/, '').length;
}

function stripAffixes(text: string, info: NumberFormatInfo) {
  let result = text;
  for (const affix of info.affixes) result = result.split(affix).join('');
  return result.trim();
}

function toAsciiDigits(text: string, info: NumberFormatInfo) {
  let result = text;
  info.digits.forEach((digit, index) => {
    if (digit !== String(index)) result = result.split(digit).join(String(index));
  });
  return result;
}

export type ParseOptions = {
  /** Reject text that is only a typable prefix instead of reporting `partial`. */
  strict?: boolean;
  /** Reject a leading minus sign. */
  allowNegative?: boolean;
};

/**
 * Parses text in the field locale. Group separators are only accepted in the integer part and in
 * the positions the locale uses, and at most one decimal separator may follow them. Text that
 * cannot be read this way is `invalid`; it is never guessed or rounded.
 */
export function parseNumberText(
  text: string,
  info: NumberFormatInfo,
  { strict = false, allowNegative = true }: ParseOptions = {}
): ParsedNumber {
  let working = toAsciiDigits(normalizeText(text), info);
  working = working.replace(/\s+/g, (match) => (info.group.trim() === '' ? ' ' : match));
  working = stripAffixes(working, info);
  if (working === '') return { kind: 'empty' };

  let negative = false;
  if (/^\(.*\)$/.test(working)) {
    negative = true;
    working = working.slice(1, -1).trim();
  }
  const signMatch = new RegExp(`^([${MINUS_SIGNS}${PLUS_SIGNS}])`).exec(working);
  if (signMatch) {
    if (MINUS_SIGNS.includes(signMatch[1])) negative = true;
    working = working.slice(1).trim();
  }
  if (negative && !allowNegative) return { kind: 'invalid' };

  const decimalIndex = working.indexOf(info.decimal);
  if (decimalIndex !== working.lastIndexOf(info.decimal)) return { kind: 'invalid' };
  // A field that shows no fraction digits has no decimal separator to accept.
  if (decimalIndex >= 0 && info.maxFractionDigits === 0 && !info.percent)
    return { kind: 'invalid' };
  const integerText = decimalIndex < 0 ? working : working.slice(0, decimalIndex);
  const fraction = decimalIndex < 0 ? '' : working.slice(decimalIndex + info.decimal.length);
  if (!isDigitsOnly(fraction)) return { kind: 'invalid' };

  const groupedParts = integerText.split(info.group);
  const hasGroups = groupedParts.length > 1;
  const integer = groupedParts.join('');
  if (!isDigitsOnly(integer)) {
    return { kind: 'invalid' };
  }
  if (
    hasGroups &&
    (strict || integer !== '') &&
    info.formatGroupedInteger(integer) !== integerText
  ) {
    return strict
      ? { kind: 'invalid' }
      : looksTypable(integerText, info)
        ? { kind: 'partial' }
        : { kind: 'invalid' };
  }
  if (significantDigitCount(integer, fraction) > MAX_SIGNIFICANT_DIGITS) return { kind: 'invalid' };

  if (integer === '' && fraction === '') {
    return strict ? { kind: 'invalid' } : { kind: 'partial' };
  }
  let value = Number(`${integer || '0'}.${fraction || '0'}`);
  if (info.percent) value = shiftDecimal(value, -2);
  return { kind: 'value', value: normalizeZero(negative ? -value : value) };
}

function looksTypable(integerText: string, info: NumberFormatInfo) {
  return integerText.split(info.group).every((part) => isDigitsOnly(part));
}

/** Result of reading pasted text: a value to commit, or a rejection that keeps the previous value. */
export type PasteResult = { ok: true; value: number | null } | { ok: false };

export function parsePastedNumber(
  text: string,
  info: NumberFormatInfo,
  options: Pick<ParseOptions, 'allowNegative'> = {}
): PasteResult {
  const direct = readPaste(text, info, options);
  if (direct.ok || !hasBothSeparators(text, info)) return direct;
  // Both separators appear, so the last one is the decimal: read the text in the swapped
  // convention (es-ES "1,234.50" is 1234.5). The swapped reading is still strict.
  const swapped: NumberFormatInfo = {
    ...info,
    decimal: info.group,
    group: info.decimal,
    formatGroupedInteger: (integer) =>
      info.formatGroupedInteger(integer).split(info.group).join(info.decimal),
  };
  return readPaste(text, swapped, options);
}

function hasBothSeparators(text: string, info: NumberFormatInfo) {
  const isMark = (value: string) => value === '.' || value === ',';
  if (!isMark(info.group) || !isMark(info.decimal)) return false;
  return text.includes(info.group) && text.includes(info.decimal);
}

function readPaste(
  text: string,
  info: NumberFormatInfo,
  options: Pick<ParseOptions, 'allowNegative'>
): PasteResult {
  const parsed = parseNumberText(text, info, {
    strict: true,
    allowNegative: options.allowNegative,
  });
  if (parsed.kind === 'empty') return { ok: true, value: null };
  if (parsed.kind !== 'value') return { ok: false };
  const normalized = toAsciiDigits(normalizeText(text), info);
  const decimalIndex = normalized.indexOf(info.decimal);
  const typedFraction =
    decimalIndex < 0 ? '' : normalized.slice(decimalIndex + info.decimal.length).replace(/\D/g, '');
  // More fraction digits than the field displays is a likely mis-parse: reject, do not round.
  if (info.maxFractionDigits != null && typedFraction.length > info.maxFractionDigits) {
    return { ok: false };
  }
  return { ok: true, value: parsed.value };
}

/** Formats a value as editable text: locale decimal separator, no grouping, no symbols. */
export function formatEditableText(value: number | null, info: NumberFormatInfo): string {
  if (value == null) return '';
  const plain = new Intl.NumberFormat(info.locale, {
    numberingSystem: info.options.numberingSystem,
    useGrouping: false,
    style: info.percent ? 'percent' : 'decimal',
    minimumFractionDigits: info.minFractionDigits ?? 0,
    maximumFractionDigits: info.maxFractionDigits ?? 20,
  }).format(value);
  return plain;
}

function digitsFromCurrency(currency: string) {
  return (
    new Intl.NumberFormat('en-US', { style: 'currency', currency }).resolvedOptions()
      .maximumFractionDigits ?? 2
  );
}

/** Number of minor-unit digits of a currency (CLDR via Intl, fixed locale): USD 2, JPY 0, KWD 3. */
export function getMinorUnitDigits(currency: string, override?: number): number {
  if (override != null) {
    if (!Number.isInteger(override) || override < 0 || override > 20) {
      throw new RangeError(
        `minorUnitDigits must be an integer from 0 to 20, received ${override}.`
      );
    }
    return override;
  }
  return digitsFromCurrency(currency);
}

function resolveDigits(currencyOrDigits: string | number) {
  return typeof currencyOrDigits === 'number'
    ? getMinorUnitDigits('USD', currencyOrDigits)
    : getMinorUnitDigits(currencyOrDigits);
}

/** Converts a major-unit amount (12.34) to integer minor units (1234). `null` when unsafe. */
export function toMinorUnits(
  major: number | null,
  currencyOrDigits: string | number
): number | null {
  if (major == null || !Number.isFinite(major)) return null;
  const digits = resolveDigits(currencyOrDigits);
  const [mantissa] = String(Math.abs(major)).split('e');
  if (
    significantDigitCount(mantissa.split('.')[0], mantissa.split('.')[1] ?? '') >
    MAX_SIGNIFICANT_DIGITS
  ) {
    return null;
  }
  const minor = roundHalfAwayFromZero(shiftDecimal(major, digits));
  return Number.isSafeInteger(minor) ? minor : null;
}

/** Converts integer minor units (1234) to a major-unit amount (12.34). `null` when unsafe. */
export function fromMinorUnits(
  minor: number | null,
  currencyOrDigits: string | number
): number | null {
  if (minor == null || !Number.isFinite(minor) || !Number.isSafeInteger(minor)) return null;
  const digits = resolveDigits(currencyOrDigits);
  return normalizeZero(shiftDecimal(minor, -digits));
}
