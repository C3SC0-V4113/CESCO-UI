import {
  addDecimal,
  clampNumber,
  formatEditableText,
  parseNumberText,
  parsePastedNumber,
  roundToDisplay,
} from './number-format';

import type { NumberFieldContextValue } from '../components/number-field';
import type { ClipboardEvent } from 'react';

/** Writes text through the native setter and dispatches `input`, so the primitive's own handler runs. */
export function writeInputText(input: HTMLInputElement, text: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(input, text);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

/** Merges space separated id lists into one `aria-describedby` value. */
export function mergeDescribedBy(...ids: (string | undefined | string[])[]) {
  const merged = ids
    .flat()
    .flatMap((value) => (value ? value.split(' ') : []))
    .filter(Boolean);
  return merged.length ? [...new Set(merged)].join(' ') : undefined;
}

export type CommitResolution =
  | { action: 'clear' }
  | { action: 'revert' }
  | { action: 'value'; value: number; adjusted: boolean };

/** Decides what committing the typed text does: clear, revert to the last value, or commit a number. */
export function resolveCommit(text: string, context: NumberFieldContextValue): CommitResolution {
  const parsed = parseNumberText(text, context.info, {
    strict: true,
    allowNegative: context.allowNegative,
  });
  if (parsed.kind === 'empty') return { action: 'clear' };
  if (parsed.kind !== 'value') return { action: 'revert' };
  const rounded = roundToDisplay(parsed.value, context.info);
  const final = context.clampOnBlur ? clampNumber(rounded, context.min, context.max) : rounded;
  return { action: 'value', value: final, adjusted: final !== parsed.value };
}

/** Reads pasted text for an input. Returns the value to commit, or a rejection to keep the old value. */
export function interpretPaste(
  event: ClipboardEvent<HTMLInputElement>,
  context: NumberFieldContextValue
): { ok: true; value: number | null; text: string } | { ok: false } {
  const input = event.currentTarget;
  const pasted = event.clipboardData.getData('text/plain');
  const start = input.selectionStart ?? 0;
  const end = input.selectionEnd ?? input.value.length;
  const replacesAll = input.value === '' || (start === 0 && end === input.value.length);
  const candidate = replacesAll
    ? pasted
    : input.value.slice(0, start) + pasted + input.value.slice(end);
  const result = parsePastedNumber(candidate, context.info, {
    allowNegative: context.allowNegative,
  });
  if (!result.ok) return { ok: false };
  return {
    ok: true,
    value: result.value,
    text: result.value == null ? '' : formatEditableText(result.value, context.info),
  };
}

/** Next value after a step from `current`, clamped to the range. From empty it starts at 0 clamped. */
export function stepValue(
  current: number | null,
  direction: 1 | -1,
  multiplier: number,
  context: Pick<NumberFieldContextValue, 'stepAmount' | 'min' | 'max' | 'info'>
): number {
  const base = current ?? 0;
  const next =
    current == null ? base : addDecimal(base, direction * context.stepAmount * multiplier);
  return roundToDisplay(clampNumber(next, context.min, context.max), context.info);
}
