import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRef, useState } from 'react';
import { renderToString as toHtml } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import * as AriaNumber from '@/registry/bases/aria/number-field/number-field';
import * as BaseNumber from '@/registry/bases/base/number-field/number-field';
import * as RadixNumber from '@/registry/bases/radix/number-field/number-field';

type Parts = typeof BaseNumber;
const bases: [string, Parts][] = [
  ['base', BaseNumber],
  ['radix', RadixNumber as unknown as Parts],
  ['aria', AriaNumber as unknown as Parts],
];
type RootProps = Omit<Parameters<Parts['NumberField']>[0], 'children'>;

function Harness({
  parts,
  hasSteppers = false,
  units,
  input: inputAttributes,
  ...props
}: RootProps & {
  parts: Parts;
  hasSteppers?: boolean;
  units?: string;
  input?: Record<string, unknown>;
}) {
  const {
    NumberField,
    NumberFieldGroup,
    NumberFieldInput,
    NumberFieldIncrement,
    NumberFieldDecrement,
    NumberFieldAddon,
  } = parts;
  return (
    <NumberField {...props}>
      <NumberFieldGroup>
        {hasSteppers && <NumberFieldDecrement />}
        <NumberFieldInput aria-label="Amount" {...inputAttributes} />
        {units && <NumberFieldAddon align="inline-end">{units}</NumberFieldAddon>}
        {hasSteppers && <NumberFieldIncrement />}
      </NumberFieldGroup>
    </NumberField>
  );
}

function ControlledHarness({
  parts,
  hasSteppers,
  ...props
}: RootProps & { parts: Parts; hasSteppers?: boolean }) {
  const [value, setValue] = useState<number | null>(props.value ?? null);
  return (
    <>
      <Harness
        {...props}
        parts={parts}
        hasSteppers={hasSteppers}
        value={value}
        onValueChange={(next) => {
          setValue(next);
          props.onValueChange?.(next);
        }}
      />
      <button type="button" onClick={() => setValue(42.5)}>
        external
      </button>
      <p data-testid="model">{value === null ? 'null' : String(value)}</p>
    </>
  );
}

const input = () => screen.getByLabelText('Amount') as HTMLInputElement;
const liveRegion = () =>
  screen
    .getAllByRole('status')
    .find((element) => element.getAttribute('data-slot') === 'number-field-live-region')!;
const model = () => screen.getByTestId('model').textContent;

function type(text: string) {
  fireEvent.focus(input());
  fireEvent.change(input(), { target: { value: text } });
}
function blur() {
  fireEvent.blur(input());
}
function key(name: string, init: KeyboardEventInit = {}) {
  fireEvent.keyDown(input(), { key: name, ...init });
}
function paste(text: string) {
  fireEvent.focus(input());
  fireEvent.paste(input(), { clipboardData: { getData: () => text } });
}

describe.each(bases)('%s number field', (_base, parts) => {
  it('keeps 12.34 with the default step and submits it natively', () => {
    const onValueChange = vi.fn();
    render(
      <form>
        <Harness
          parts={parts}
          name="amount"
          min={0}
          defaultValue={1}
          onValueChange={onValueChange}
        />
      </form>
    );
    type('12.34');
    blur();
    expect(input().value).toBe('12.34');
    expect(onValueChange).toHaveBeenLastCalledWith(12.34);
    const form = input().form!;
    expect(new FormData(form).get('amount')).toBe('12.34');
    expect(form.checkValidity()).toBe(true);
  });

  it('formats the value and exposes the text input semantics', () => {
    render(
      <Harness
        parts={parts}
        defaultValue={1234.5}
        formatOptions={{ style: 'currency', currency: 'USD' }}
        locale="en-US"
      />
    );
    expect(input().value).toBe('$1,234.50');
    expect(input().getAttribute('role')).toBeNull();
    expect(input().hasAttribute('aria-valuenow')).toBe(false);
    expect(input().getAttribute('aria-roledescription')).toBeTruthy();
  });

  it('formats es-ES with the real locale output', () => {
    render(
      <Harness
        parts={parts}
        defaultValue={12345.5}
        locale="es-ES"
        formatOptions={{ style: 'currency', currency: 'EUR' }}
      />
    );
    expect(input().value).toBe('12.345,50 €');
  });

  it('finds the input by its label through the id on NumberFieldInput', () => {
    const { NumberField, NumberFieldGroup, NumberFieldInput, NumberFieldIncrement } = parts;
    render(
      <>
        <label htmlFor="seats">Seats</label>
        <NumberField defaultValue={3}>
          <NumberFieldGroup>
            <NumberFieldInput id="seats" />
            <NumberFieldIncrement />
          </NumberFieldGroup>
        </NumberField>
      </>
    );
    const seats = screen.getByLabelText('Seats') as HTMLInputElement;
    expect(seats.tagName).toBe('INPUT');
    expect(seats.id).toBe('seats');
    expect(seats.value).toBe('3');
    const increase = screen.getByRole('button', { name: /^(Increase|Increment)/ });
    expect(increase.getAttribute('aria-controls')).toBe('seats');
  });

  it('never renders aria-controls that points at a missing id on the server', () => {
    const { NumberField, NumberFieldGroup, NumberFieldInput, NumberFieldIncrement } = parts;
    const markup = toHtml(
      <NumberField defaultValue={3}>
        <NumberFieldGroup>
          <NumberFieldInput id="seats" aria-label="Seats" />
          <NumberFieldIncrement />
        </NumberFieldGroup>
      </NumberField>
    );
    const ids = new Set([...markup.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));
    const controls = [...markup.matchAll(/aria-controls="([^"]+)"/g)].map((match) => match[1]);
    expect(ids.has('seats')).toBe(true);
    expect(controls.filter((id) => !ids.has(id))).toEqual([]);
  });

  it('points the steppers at the generated input id after mount', () => {
    render(<Harness parts={parts} hasSteppers defaultValue={3} />);
    for (const button of screen.getAllByRole('button')) {
      expect(button.getAttribute('aria-controls')).toBe(input().id);
    }
  });

  it('rejects a decimal separator inserted without a key press when no fraction digits show', () => {
    render(
      <Harness
        parts={parts}
        defaultValue={12}
        locale="en-US"
        formatOptions={{ maximumFractionDigits: 0 }}
      />
    );
    fireEvent.focus(input());
    const insert = (data: string, inputType: string, init: InputEventInit = {}) => {
      const event = new InputEvent('beforeinput', { data, inputType, cancelable: true, ...init });
      input().dispatchEvent(event);
      return event.defaultPrevented;
    };
    const prevented = [
      insert('.', 'insertText'),
      insert('1.5', 'insertReplacementText'),
      insert('5', 'insertText'),
      insert('.', 'insertCompositionText'),
      insert('.', 'insertText', { isComposing: true }),
    ];
    // Only Base UI needs the guard: Radix and Aria reject the typed text themselves.
    expect(prevented).toEqual(
      _base === 'base' ? [true, true, false, false, false] : [false, false, false, false, false]
    );
  });

  it('rejects typed decimal text right away on Radix and Aria and on blur on Base UI', () => {
    render(
      <Harness
        parts={parts}
        defaultValue={12}
        locale="en-US"
        formatOptions={{ maximumFractionDigits: 0 }}
      />
    );
    fireEvent.focus(input());
    fireEvent.change(input(), { target: { value: '12.5' } });
    expect(input().value).toBe(_base === 'base' ? '12.5' : '12');
    fireEvent.blur(input());
    expect(input().value).toBe('12');
  });

  it('leaves a composing decimal key alone', () => {
    render(
      <Harness
        parts={parts}
        defaultValue={12}
        locale="en-US"
        formatOptions={{ maximumFractionDigits: 0 }}
      />
    );
    fireEvent.focus(input());
    // Browsers report keyCode 229 for key events inside a composition.
    expect(fireEvent.keyDown(input(), { key: '.', keyCode: 229, isComposing: true })).toBe(true);
    expect(fireEvent.keyDown(input(), { key: '.', keyCode: 229 })).toBe(true);
    expect(fireEvent.keyDown(input(), { key: '.' })).toBe(_base !== 'base');
  });

  it('keeps the es-ES group separator insertable when no fraction digits show', () => {
    render(
      <Harness
        parts={parts}
        defaultValue={12}
        locale="es-ES"
        formatOptions={{ maximumFractionDigits: 0 }}
      />
    );
    fireEvent.focus(input());
    const grouping = new InputEvent('beforeinput', {
      data: '.',
      inputType: 'insertText',
      cancelable: true,
    });
    input().dispatchEvent(grouping);
    expect(grouping.defaultPrevented).toBe(false);
    const decimal = new InputEvent('beforeinput', {
      data: ',',
      inputType: 'insertText',
      cancelable: true,
    });
    input().dispatchEvent(decimal);
    expect(decimal.defaultPrevented).toBe(_base === 'base');
  });

  it('does not accept the props the field owns on the input', () => {
    const { NumberField, NumberFieldGroup, NumberFieldInput } = parts;
    render(
      <NumberField defaultValue={3}>
        <NumberFieldGroup>
          {/* @ts-expect-error the field owns type, value, defaultValue, inputMode, min, max and step */}
          <NumberFieldInput aria-label="Owned" type="number" value="1" inputMode="text" min={1} />
        </NumberFieldGroup>
      </NumberField>
    );
    expect(screen.getByLabelText('Owned')).toBeTruthy();
  });

  it('gives the input an id of its own and keeps the label association without one', () => {
    const { NumberField, NumberFieldGroup, NumberFieldInput } = parts;
    render(
      <NumberField defaultValue={3}>
        <NumberFieldGroup>
          <NumberFieldInput aria-label="Plain" />
        </NumberFieldGroup>
      </NumberField>
    );
    expect(screen.getByLabelText('Plain').id).not.toBe('');
  });

  it('commits null when cleared and never emits NaN', () => {
    const onValueChange = vi.fn();
    render(<Harness parts={parts} defaultValue={5} onValueChange={onValueChange} />);
    type('');
    blur();
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    for (const [value] of onValueChange.mock.calls) {
      expect(Number.isNaN(value)).toBe(false);
    }
    expect(input().value).toBe('');
  });

  it('reverts unparseable text on blur to the last value', async () => {
    const onValueChange = vi.fn();
    render(<Harness parts={parts} defaultValue={7} onValueChange={onValueChange} />);
    type('-');
    blur();
    await waitFor(() => expect(input().value).toBe('7'));
    expect(onValueChange).not.toHaveBeenCalledWith(null);
  });

  it('reflects external value changes without a blur', () => {
    render(<ControlledHarness parts={parts} value={1} />);
    fireEvent.click(screen.getByRole('button', { name: 'external' }));
    expect(input().value).toBe('42.5');
    expect(model()).toBe('42.5');
  });

  it('clamps on blur by default and keeps out-of-range values when disabled', () => {
    const { unmount } = render(<ControlledHarness parts={parts} min={0} max={10} />);
    type('50');
    blur();
    expect(model()).toBe('10');
    expect(input().value).toBe('10');
    unmount();
    render(<ControlledHarness parts={parts} min={0} max={10} clampOnBlur={false} />);
    type('50');
    blur();
    expect(model()).toBe('50');
  });

  it('steps with the arrow keys and jumps with Home and End', () => {
    render(<ControlledHarness parts={parts} min={0} max={100} value={5} />);
    fireEvent.focus(input());
    key('ArrowUp');
    expect(model()).toBe('6');
    key('ArrowDown');
    key('ArrowDown');
    expect(model()).toBe('4');
    key('Home');
    expect(model()).toBe('0');
    key('End');
    expect(model()).toBe('100');
  });

  it('steps by ten steps with PageUp and PageDown', () => {
    render(<ControlledHarness parts={parts} min={0} max={100} value={50} />);
    fireEvent.focus(input());
    key('PageUp');
    expect(model()).toBe('60');
    key('PageDown');
    key('PageDown');
    expect(model()).toBe('40');
  });

  it('steps from empty with ArrowUp starting at min', () => {
    render(<ControlledHarness parts={parts} min={3} max={100} />);
    fireEvent.focus(input());
    key('ArrowUp');
    expect(model()).toBe('3');
  });

  it('steps decimal amounts without float noise', () => {
    render(<ControlledHarness parts={parts} step={0.1} value={0.2} />);
    fireEvent.focus(input());
    key('ArrowUp');
    expect(model()).toBe('0.3');
  });

  it('renders overridable stepper labels and stops at the bounds', () => {
    render(<Harness parts={parts} hasSteppers min={0} max={1} defaultValue={1} />);
    const increase = screen.getByRole('button', { name: /increase/i }) as HTMLButtonElement;
    expect(screen.getByRole('button', { name: /decrease/i })).toBeTruthy();
    expect(increase.getAttribute('tabindex')).toBe('-1');
    expect(increase.disabled || increase.getAttribute('aria-disabled') === 'true').toBe(true);
  });

  it('steps with the stepper buttons and stops at the bound', () => {
    render(<ControlledHarness parts={parts} hasSteppers min={0} max={2} value={1} />);
    fireEvent.click(screen.getByRole('button', { name: /increase/i }));
    expect(model()).toBe('2');
    expect(input().value).toBe('2');
    fireEvent.click(screen.getByRole('button', { name: /decrease/i }));
    fireEvent.click(screen.getByRole('button', { name: /decrease/i }));
    expect(model()).toBe('0');
  });

  it('does not step with the wheel unless allowed', () => {
    render(<ControlledHarness parts={parts} value={5} />);
    fireEvent.focus(input());
    input().focus();
    fireEvent.wheel(input(), { deltaY: -100 });
    expect(model()).toBe('5');
  });

  it('lets the stepper labels be overridden', () => {
    const {
      NumberField,
      NumberFieldGroup,
      NumberFieldInput,
      NumberFieldIncrement,
      NumberFieldDecrement,
    } = parts;
    render(
      <NumberField defaultValue={1}>
        <NumberFieldGroup>
          <NumberFieldDecrement aria-label="Menos" />
          <NumberFieldInput aria-label="Amount" />
          <NumberFieldIncrement aria-label="Mas" />
        </NumberFieldGroup>
      </NumberField>
    );
    expect(screen.getByRole('button', { name: 'Menos' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mas' })).toBeTruthy();
  });

  it('describes the input by its unit addon and keeps the consumer description', () => {
    render(
      <>
        <p id="hint">Hint</p>
        <Harness parts={parts} units="kg" input={{ 'aria-describedby': 'hint' }} />
      </>
    );
    const ids = (input().getAttribute('aria-describedby') ?? '').split(' ');
    expect(ids).toContain('hint');
    expect(ids.length).toBe(2);
    expect(screen.getByText('kg').id).toBe(ids[1]);
  });

  it('passes aria-invalid, disabled, readOnly and a ref to the input', () => {
    const ref = createRef<HTMLInputElement>();
    render(<Harness parts={parts} disabled input={{ 'aria-invalid': true, ref }} />);
    expect(input().getAttribute('aria-invalid')).toBe('true');
    expect(input().disabled).toBe(true);
    expect(ref.current).toBe(input());
  });

  it('rejects letters while typing and keeps negatives out when min is 0', () => {
    render(<ControlledHarness parts={parts} min={0} value={3} />);
    type('3x');
    expect(input().value).not.toContain('x');
    type('-3');
    blur();
    expect(Number(model())).toBeGreaterThanOrEqual(0);
  });

  it('allows negative values without a min', () => {
    render(<ControlledHarness parts={parts} />);
    type('-4.5');
    blur();
    expect(model()).toBe('-4.5');
  });

  it('parses a pasted formatted string in the field locale', () => {
    render(
      <ControlledHarness
        parts={parts}
        locale="es-ES"
        formatOptions={{ style: 'currency', currency: 'EUR' }}
      />
    );
    paste('1.234,50');
    blur();
    expect(model()).toBe('1234.5');
    expect(input().value).toBe('1234,50 €');
  });

  it('reads an es-ES paste in the swapped convention when both separators appear', () => {
    render(<ControlledHarness parts={parts} locale="es-ES" value={5} />);
    input().select();
    paste('1,234.50');
    blur();
    expect(model()).toBe('1234.5');
  });

  it('rejects ambiguous paste, keeps the value, announces it and calls onPasteReject', async () => {
    const onPasteReject = vi.fn();
    render(
      <ControlledHarness parts={parts} locale="es-ES" value={5} onPasteReject={onPasteReject} />
    );
    paste('1,23,4.50');
    blur();
    expect(model()).toBe('5');
    expect(input().value).toBe('5');
    expect(onPasteReject).toHaveBeenCalledWith('1,23,4.50');
    await waitFor(() => expect(liveRegion().textContent).toContain("Couldn't read pasted number"));
  });

  it('restores the last committed value when blurring on unreadable text', () => {
    render(<ControlledHarness parts={parts} locale="es-ES" value={5} />);
    fireEvent.focus(input());
    type('abc');
    blur();
    expect(model()).toBe('5');
    expect(input().value).toBe('5');
  });

  it('does not commit a lenient reading of English format typed in one change event in es-ES', () => {
    render(<ControlledHarness parts={parts} locale="es-ES" value={5} />);
    type('1,234.50');
    blur();
    expect(model()).not.toBe('1.2345');
    expect(model()).not.toBe('1.23');
  });

  it('restores the last committed value after typing a misplaced grouping', () => {
    render(<ControlledHarness parts={parts} locale="es-ES" value={5} />);
    fireEvent.focus(input());
    type('1,2,3');
    blur();
    expect(model()).toBe('5');
    expect(input().value).toBe('5');
  });

  it('parses a pasted $1,234.50 in en-US and lets the message be overridden', async () => {
    const { unmount } = render(
      <ControlledHarness
        parts={parts}
        locale="en-US"
        formatOptions={{ style: 'currency', currency: 'USD' }}
      />
    );
    paste('$1,234.50');
    blur();
    expect(model()).toBe('1234.5');
    unmount();
    render(<ControlledHarness parts={parts} locale="en-US" pasteErrorMessage="No se pudo leer" />);
    paste('abc');
    await waitFor(() => expect(liveRegion().textContent).toContain('No se pudo leer'));
  });

  it('lets the role description be overridden', () => {
    render(<Harness parts={parts} roleDescription="Campo numerico" />);
    expect(input().getAttribute('aria-roledescription')).toBe('Campo numerico');
  });

  it('resets uncontrolled values with the form', async () => {
    render(
      <form>
        <Harness parts={parts} name="amount" defaultValue={2} />
        <button type="reset">reset</button>
      </form>
    );
    type('9');
    blur();
    expect(input().value).toBe('9');
    act(() => input().form!.reset());
    await waitFor(() => expect(input().value).toBe('2'));
    expect(new FormData(input().form!).get('amount')).toBe('2');
  });

  it('submits an empty string for a null value and the raw number otherwise', () => {
    render(
      <form>
        <Harness parts={parts} name="amount" />
      </form>
    );
    expect(new FormData(input().form!).get('amount') ?? '').toBe('');
    type('1234.5');
    blur();
    expect(new FormData(input().form!).get('amount')).toBe('1234.5');
  });

  it('percent uses Intl scaling and a 0.01 default step', () => {
    render(
      <ControlledHarness
        parts={parts}
        formatOptions={{ style: 'percent' }}
        locale="en-US"
        value={0.25}
      />
    );
    expect(input().value).toBe('25%');
    fireEvent.focus(input());
    key('ArrowUp');
    expect(model()).toBe('0.26');
    type('50%');
    blur();
    expect(model()).toBe('0.5');
  });
});
