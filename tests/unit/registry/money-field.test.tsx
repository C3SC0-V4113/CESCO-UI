import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import * as AriaMoney from '@/registry/bases/aria/money-field/money-field';
import * as BaseMoney from '@/registry/bases/base/money-field/money-field';
import * as RadixMoney from '@/registry/bases/radix/money-field/money-field';

type Money = typeof BaseMoney;
type MoneyProps = Parameters<Money['MoneyField']>[0];
const bases: [string, Money][] = [
  ['base', BaseMoney],
  ['radix', RadixMoney as unknown as Money],
  ['aria', AriaMoney as unknown as Money],
];

function Controlled({
  parts,
  initial = null,
  ...props
}: Omit<MoneyProps, 'value'> & { parts: Money; initial?: number | null }) {
  const [value, setValue] = useState<number | null>(initial);
  const { MoneyField } = parts;
  return (
    <>
      <MoneyField
        {...props}
        value={value}
        onValueChange={(next) => {
          setValue(next);
          props.onValueChange?.(next);
        }}
        inputProps={{ 'aria-label': 'Amount' }}
      />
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
    const { MoneyField } = parts;
    render(
      <form>
        <MoneyField
          currency="USD"
          valueUnit="minor"
          name="amount"
          min={0}
          defaultValue={1234}
          locale="en-US"
          inputProps={{ 'aria-label': 'Amount' }}
        />
      </form>
    );
    expect(new FormData(input().form!).get('amount')).toBe('12.34');
    expect(input().form!.checkValidity()).toBe(true);
  });
});
