import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import * as AriaMoney from '@/registry/bases/aria/money-field/money-field';
import * as AriaNumber from '@/registry/bases/aria/number-field/number-field';
import * as BaseMoney from '@/registry/bases/base/money-field/money-field';
import * as BaseNumber from '@/registry/bases/base/number-field/number-field';
import * as RadixMoney from '@/registry/bases/radix/money-field/money-field';
import * as RadixNumber from '@/registry/bases/radix/number-field/number-field';

type Money = typeof BaseMoney & typeof BaseNumber;
type MoneyProps = Parameters<Money['MoneyField']>[0];
const bases: [string, Money][] = [
  ['base', { ...BaseMoney, ...BaseNumber }],
  ['radix', { ...RadixMoney, ...RadixNumber } as unknown as Money],
  ['aria', { ...AriaMoney, ...AriaNumber } as unknown as Money],
];

function Controlled({
  parts,
  initial = null,
  ...props
}: Omit<MoneyProps, 'value' | 'children'> & { parts: Money; initial?: number | null }) {
  const [value, setValue] = useState<number | null>(initial);
  const { MoneyField, NumberFieldGroup, NumberFieldInput } = parts;
  return (
    <>
      <MoneyField
        {...props}
        value={value}
        onValueChange={(next) => {
          setValue(next);
          props.onValueChange?.(next);
        }}
      >
        <NumberFieldGroup>
          <NumberFieldInput aria-label="Amount" />
        </NumberFieldGroup>
      </MoneyField>
      <p data-testid="model">{value === null ? 'null' : String(value)}</p>
    </>
  );
}

const input = () => screen.getByLabelText('Amount') as HTMLInputElement;
const model = () => screen.getByTestId('model').textContent;
const commit = (text: string) => {
  fireEvent.focus(input());
  fireEvent.change(input(), { target: { value: text } });
  fireEvent.blur(input());
};

describe.each(bases)('%s money field', (_base, parts) => {
  it('does not throw when formatOptions ask for more minimum digits than the currency allows', () => {
    render(
      <Controlled
        parts={parts}
        currency="JPY"
        valueUnit="minor"
        locale="en-US"
        formatOptions={{ minimumFractionDigits: 4 }}
        initial={1234}
      />
    );
    expect(input().value).toBe('¥1,234');
  });

  it('shows major units and emits decimals', () => {
    render(<Controlled parts={parts} currency="USD" locale="en-US" initial={1234.5} />);
    expect(input().value).toBe('$1,234.50');
    commit('$99.99');
    expect(model()).toBe('99.99');
  });

  it('stores integer minor units without float error', () => {
    const onValueChange = vi.fn();
    render(
      <Controlled
        parts={parts}
        currency="USD"
        valueUnit="minor"
        locale="en-US"
        initial={123450}
        onValueChange={onValueChange}
      />
    );
    expect(input().value).toBe('$1,234.50');
    commit('0.29');
    expect(model()).toBe('29');
    commit('$12.34');
    expect(model()).toBe('1234');
    expect(Number.isInteger(Number(model()))).toBe(true);
    commit('');
    expect(model()).toBe('null');
  });

  it('uses the currency digits: JPY has none and KWD has three', () => {
    const { unmount } = render(
      <Controlled parts={parts} currency="JPY" valueUnit="minor" locale="en-US" initial={1500} />
    );
    expect(input().value).toBe('¥1,500');
    unmount();
    render(
      <Controlled parts={parts} currency="KWD" valueUnit="minor" locale="en-US" initial={1234} />
    );
    expect(input().value).toContain('1.234');
  });

  it('lets minorUnitDigits override the CLDR digits', () => {
    const cldr = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'HUF',
    }).resolvedOptions().maximumFractionDigits as number;
    const { unmount } = render(
      <Controlled parts={parts} currency="HUF" valueUnit="minor" locale="en-US" initial={150} />
    );
    // CLDR digits: 150 minor units shown with the CLDR scale.
    expect(input().value).toBe(
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'HUF',
        minimumFractionDigits: cldr,
        maximumFractionDigits: cldr,
      }).format(150 / 10 ** cldr)
    );
    unmount();
    render(
      <Controlled
        parts={parts}
        currency="HUF"
        valueUnit="minor"
        minorUnitDigits={2}
        locale="en-US"
        initial={150}
      />
    );
    expect(input().value).toMatch(/1\.50$/);
    commit('2.5');
    expect(model()).toBe('250');
  });

  it('formats EUR in es-ES and reads Spanish input', () => {
    render(
      <Controlled parts={parts} currency="EUR" valueUnit="minor" locale="es-ES" initial={123450} />
    );
    expect(input().value).toBe('1234,50 €');
    commit('12.345,5');
    expect(model()).toBe('1234550');
    expect(input().value).toBe('12.345,50 €');
  });

  it('allows negative amounts and blocks them with min 0', () => {
    const { unmount } = render(
      <Controlled parts={parts} currency="USD" valueUnit="minor" locale="en-US" />
    );
    commit('-5.25');
    expect(model()).toBe('-525');
    unmount();
    render(
      <Controlled
        parts={parts}
        currency="USD"
        valueUnit="minor"
        locale="en-US"
        min={0}
        initial={500}
      />
    );
    commit('-5');
    expect(Number(model())).toBeGreaterThanOrEqual(0);
  });

  it('keeps an over-limit amount when clampOnBlur is off and clamps by default', () => {
    const { unmount } = render(
      <Controlled
        parts={parts}
        currency="USD"
        valueUnit="minor"
        locale="en-US"
        max={10000}
        clampOnBlur={false}
      />
    );
    commit('500');
    expect(model()).toBe('50000');
    unmount();
    render(
      <Controlled parts={parts} currency="USD" valueUnit="minor" locale="en-US" max={10000} />
    );
    commit('500');
    expect(model()).toBe('10000');
  });

  it('rounds typed extra digits half away from zero to the minor unit', () => {
    render(<Controlled parts={parts} currency="USD" valueUnit="minor" locale="en-US" />);
    commit('1.005');
    expect(model()).toBe('101');
    commit('-1.005');
    expect(model()).toBe('-101');
  });

  it('submits the decimal major amount natively', () => {
    const { MoneyField, NumberFieldGroup, NumberFieldInput } = parts;
    render(
      <form>
        <MoneyField
          currency="USD"
          valueUnit="minor"
          name="amount"
          min={0}
          defaultValue={1234}
          locale="en-US"
        >
          <NumberFieldGroup>
            <NumberFieldInput aria-label="Amount" />
          </NumberFieldGroup>
        </MoneyField>
      </form>
    );
    expect(new FormData(input().form!).get('amount')).toBe('12.34');
    expect(input().form!.checkValidity()).toBe(true);
  });

  it('finds the input by its label through the id on NumberFieldInput', () => {
    const { MoneyField, NumberFieldGroup, NumberFieldInput } = parts;
    render(
      <>
        <label htmlFor="budget">Budget</label>
        <MoneyField currency="USD" defaultValue={12}>
          <NumberFieldGroup>
            <NumberFieldInput id="budget" />
          </NumberFieldGroup>
        </MoneyField>
      </>
    );
    const budget = screen.getByLabelText('Budget') as HTMLInputElement;
    expect(budget.id).toBe('budget');
    expect(budget.tagName).toBe('INPUT');
  });

  it('shows whole amounts only when allowDecimals is false', () => {
    render(
      <Controlled
        parts={parts}
        currency="USD"
        locale="en-US"
        allowDecimals={false}
        initial={1234.5}
      />
    );
    expect(input().value).toBe('$1,235');
  });

  it('keeps cents with allowDecimals left at its default', () => {
    render(<Controlled parts={parts} currency="USD" locale="en-US" initial={12} />);
    expect(input().value).toBe('$12.00');
  });

  it('reports whole minor units for $12 when allowDecimals is false', () => {
    const onValueChange = vi.fn();
    render(
      <Controlled
        parts={parts}
        currency="USD"
        valueUnit="minor"
        locale="en-US"
        allowDecimals={false}
        onValueChange={onValueChange}
      />
    );
    commit('$12');
    expect(onValueChange).toHaveBeenLastCalledWith(1200);
    expect(model()).toBe('1200');
    expect(input().value).toBe('$12');
  });

  it('rejects a typed decimal separator when allowDecimals is false', () => {
    render(
      <Controlled parts={parts} currency="USD" locale="en-US" allowDecimals={false} initial={12} />
    );
    fireEvent.focus(input());
    fireEvent.change(input(), { target: { value: '$12.5' } });
    fireEvent.blur(input());
    expect(model()).toBe('12');
    expect(input().value).toBe('$12');
  });

  it('rejects a pasted decimal amount when allowDecimals is false', () => {
    render(
      <Controlled parts={parts} currency="USD" locale="en-US" allowDecimals={false} initial={12} />
    );
    fireEvent.focus(input());
    fireEvent.paste(input(), { clipboardData: { getData: () => '34.5' } });
    expect(model()).toBe('12');
  });

  describe('whole amounts', () => {
    const renderForm = (
      props: Partial<MoneyProps> & { onValueChange?: (v: number | null) => void }
    ) => {
      const { MoneyField, NumberFieldGroup, NumberFieldInput } = parts;
      render(
        <form>
          <MoneyField currency="EUR" locale="es-ES" name="amount" allowDecimals={false} {...props}>
            <NumberFieldGroup>
              <NumberFieldInput aria-label="Amount" />
            </NumberFieldGroup>
          </MoneyField>
        </form>
      );
    };
    const submitted = () => new FormData(input().form!).get('amount');

    it('shows, submits and emits the same rounded amount', () => {
      const onValueChange = vi.fn();
      renderForm({ valueUnit: 'minor', defaultValue: 1250, onValueChange });
      expect(input().value.replace(/\s/g, ' ')).toBe('13 €');
      expect(submitted()).toBe('13');
      expect(onValueChange).not.toHaveBeenCalled();
      commit('14');
      expect(onValueChange).toHaveBeenLastCalledWith(1400);
      expect(submitted()).toBe('14');
    });

    it('rounds a negative amount half away from zero', () => {
      renderForm({ defaultValue: -12.5 });
      expect(submitted()).toBe('-13');
    });

    it('rounds a controlled value and bounds, and steps by whole units', () => {
      const onValueChange = vi.fn();
      renderForm({ value: 5.4, min: 2.2, max: 9.8, step: 0.4, onValueChange });
      expect(submitted()).toBe('5');
      fireEvent.focus(input());
      fireEvent.keyDown(input(), { key: 'ArrowUp' });
      expect(onValueChange).toHaveBeenLastCalledWith(6);
    });

    it('ignores significant-digit options', () => {
      renderForm({
        locale: 'en-US',
        defaultValue: 12.34,
        formatOptions: { maximumSignificantDigits: 5 } as MoneyProps['formatOptions'],
      });
      expect(submitted()).toBe('12');
      expect(input().value).toBe('€12');
      commit('€12.5');
      expect(input().value).toBe('€12');
    });

    it.each([
      ['roundingIncrement', { roundingIncrement: 5 }, 13, '13'],
      ['compact notation', { notation: 'compact' }, 1234, '1234'],
    ])('ignores %s so display, emit and submit agree', (_name, options, amount, expected) => {
      const onValueChange = vi.fn();
      renderForm({
        defaultValue: amount,
        formatOptions: options as MoneyProps['formatOptions'],
        onValueChange,
      });
      expect(input().value.replace(/\D/g, '')).toBe(expected);
      expect(submitted()).toBe(expected);
      expect(onValueChange).not.toHaveBeenCalled();
      commit('12,5');
      // Base UI emits its lenient reading while typing and restores the amount on blur.
      expect(onValueChange.mock.lastCall?.[0] ?? Number(expected)).toBe(Number(expected));
      expect(submitted()).toBe(expected);
    });

    it('collapses an interval with no whole amount to its midpoint', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const onValueChange = vi.fn();
      renderForm({ defaultValue: 12.5, min: 12.2, max: 12.8, onValueChange });
      expect(input().value.replace(/\s/g, ' ')).toBe('13 €');
      expect(submitted()).toBe('13');
      commit('20');
      expect(input().value.replace(/\s/g, ' ')).toBe('13 €');
      expect(submitted()).toBe('13');
      expect(onValueChange.mock.lastCall?.[0] ?? 13).toBe(13);
      error.mockRestore();
    });
    it.each([
      ['controlled value', { value: 12.2 }],
      ['default value', { defaultValue: 12.2 }],
    ])('moves a %s away from the midpoint to the collapsed amount', (_name, valueProps) => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      renderForm({ ...valueProps, min: 12.2, max: 12.8 });
      expect(input().value.replace(/\s/g, ' ')).toBe('13 €');
      expect(submitted()).toBe('13');
      error.mockRestore();
    });

    it('ignores signDisplay "never" so a negative amount stays negative', () => {
      const onValueChange = vi.fn();
      renderForm({
        locale: 'en-US',
        defaultValue: -12.6,
        formatOptions: { signDisplay: 'never' } as unknown as MoneyProps['formatOptions'],
        onValueChange,
      });
      expect(input().value).toBe('-€13');
      expect(submitted()).toBe('-13');
      fireEvent.focus(input());
      fireEvent.blur(input());
      expect(submitted()).toBe('-13');
      expect(onValueChange.mock.lastCall?.[0] ?? -13).toBe(-13);
    });
  });

  it('only keeps display options when decimals are allowed', () => {
    render(
      <Controlled
        parts={parts}
        currency="EUR"
        locale="en-US"
        formatOptions={{ roundingIncrement: 5, notation: 'compact' } as MoneyProps['formatOptions']}
        initial={1234.5}
      />
    );
    expect(input().value).toBe('€1,234.50');
  });
});
