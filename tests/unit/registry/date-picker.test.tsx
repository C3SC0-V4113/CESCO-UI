import { act, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createRef, useState, type ReactNode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString as toHtml } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import * as AriaPicker from '@/registry/bases/aria/date-picker/date-picker';
import * as BasePicker from '@/registry/bases/base/date-picker/date-picker';
import * as RadixPicker from '@/registry/bases/radix/date-picker/date-picker';

configure({ testIdAttribute: 'data-slot' });

type Parts = typeof BasePicker;
const bases: [string, Parts][] = [
  ['base', BasePicker],
  ['radix', RadixPicker as unknown as Parts],
  ['aria', AriaPicker as unknown as Parts],
];
type RootProps = Omit<Parameters<Parts['DatePicker']>[0], 'children'>;

function Probe({ parts }: { parts: Parts }) {
  const state = parts.useDatePicker();
  return (
    <p data-slot="probe">
      {JSON.stringify({
        value: state.value,
        text: state.text,
        invalid: state.invalidReason,
        example: state.formatExample,
        weekStartsOn: state.weekStartsOn,
      })}
    </p>
  );
}

function Harness({
  parts,
  presets,
  input: inputAttributes,
  hasClear = true,
  children,
  ...props
}: RootProps & {
  parts: Parts;
  presets?: Parameters<Parts['DatePickerPresets']>[0]['presets'];
  input?: Record<string, unknown>;
  hasClear?: boolean;
  children?: ReactNode;
}) {
  const {
    DatePicker,
    DatePickerGroup,
    DatePickerInput,
    DatePickerClear,
    DatePickerTrigger,
    DatePickerContent,
    DatePickerPresets,
    DatePickerCalendar,
  } = parts;
  return (
    <DatePicker today="2026-06-15" {...props}>
      <DatePickerGroup>
        <DatePickerInput aria-label="Due date" {...inputAttributes} />
        {hasClear && <DatePickerClear />}
        <DatePickerTrigger />
      </DatePickerGroup>
      <DatePickerContent>
        <DatePickerPresets presets={presets} />
        <DatePickerCalendar />
      </DatePickerContent>
      <Probe parts={parts} />
      {children}
    </DatePicker>
  );
}

function ControlledHarness({ parts, ...props }: RootProps & { parts: Parts }) {
  const [value, setValue] = useState<string | null>(props.value ?? null);
  return (
    <>
      <Harness
        {...props}
        parts={parts}
        value={value}
        onValueChange={(next) => {
          setValue(next);
          props.onValueChange?.(next);
        }}
      />
      <button type="button" onClick={() => setValue('2027-01-02')}>
        external
      </button>
    </>
  );
}

const input = () => screen.getByLabelText('Due date') as HTMLInputElement;
const trigger = () => screen.getByRole('button', { name: 'Choose date' });
const probe = () => JSON.parse(screen.getByTestId('probe').textContent!);
const liveRegion = () =>
  screen
    .getAllByRole('status')
    .find((element) => element.getAttribute('data-slot') === 'date-picker-live-region')!;

function type(text: string) {
  act(() => input().focus());
  fireEvent.change(input(), { target: { value: text } });
}
function commitByBlur() {
  fireEvent.blur(input());
}

async function openCalendar() {
  fireEvent.click(trigger());
  return screen.findByRole('dialog', { name: 'Choose date' });
}

const isBlocked = (dialog: HTMLElement, name: RegExp) => {
  const day = within(dialog).getByRole('button', { name });
  return (
    day.hasAttribute('disabled') ||
    day.getAttribute('aria-disabled') === 'true' ||
    day.hasAttribute('data-unavailable') ||
    day.hasAttribute('data-disabled')
  );
};

describe.each(bases)('%s DatePicker', (name, parts) => {
  describe('text entry', () => {
    it('shows the committed ISO value in the locale format', () => {
      render(<Harness parts={parts} defaultValue="2026-12-31" locale="en-US" />);
      expect(input().value).toBe('12/31/2026');
      expect(probe().value).toBe('2026-12-31');
    });

    it('emits a complete date as it is typed and reformats the text on blur', () => {
      const onValueChange = vi.fn();
      render(<Harness parts={parts} locale="en-US" onValueChange={onValueChange} />);
      type('1/5/202');
      expect(onValueChange).not.toHaveBeenCalled();
      type('1/5/2026');
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2026-01-05');
      expect(input().value).toBe('1/5/2026');
      commitByBlur();
      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(input().value).toBe('01/05/2026');
    });

    it('emits null when the text is emptied and keeps the value when it is unreadable', () => {
      const onValueChange = vi.fn();
      render(
        <Harness
          parts={parts}
          locale="en-US"
          defaultValue="2026-01-05"
          onValueChange={onValueChange}
        />
      );
      type('someday');
      expect(onValueChange).not.toHaveBeenCalled();
      type('');
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith(null);
    });

    it('commits on Enter and keeps the key event going so a form can submit', () => {
      const onValueChange = vi.fn();
      render(<Harness parts={parts} locale="en-US" onValueChange={onValueChange} />);
      type('12/31/2026');
      const notPrevented = fireEvent.keyDown(input(), { key: 'Enter' });
      expect(notPrevented).toBe(true);
      expect(onValueChange).toHaveBeenCalledWith('2026-12-31');
    });

    it('reads the locale order and always accepts ISO', () => {
      render(<Harness parts={parts} locale="es-ES" />);
      type('31/12/2026');
      commitByBlur();
      expect(probe().value).toBe('2026-12-31');
      expect(input().value).toBe('31/12/2026');
      type('2027-02-03');
      commitByBlur();
      expect(probe().value).toBe('2027-02-03');
      expect(input().value).toBe('03/02/2027');
      expect(probe().weekStartsOn).toBe(1);
    });

    it('emits null for empty text', () => {
      const onValueChange = vi.fn();
      render(
        <Harness
          parts={parts}
          locale="en-US"
          defaultValue="2026-12-31"
          onValueChange={onValueChange}
        />
      );
      type('  ');
      commitByBlur();
      expect(onValueChange).toHaveBeenCalledWith(null);
      expect(input().value).toBe('');
    });

    it('reverts unreadable text, announces it and reports it', () => {
      const onValueChange = vi.fn();
      const onTextReject = vi.fn();
      render(
        <Harness
          parts={parts}
          locale="en-US"
          defaultValue="2026-12-31"
          onValueChange={onValueChange}
          onTextReject={onTextReject}
        />
      );
      type('someday');
      commitByBlur();
      expect(input().value).toBe('12/31/2026');
      expect(onValueChange).not.toHaveBeenCalled();
      expect(onTextReject).toHaveBeenCalledExactlyOnceWith('someday', 'unparseable');
      expect(liveRegion().textContent).toContain('"someday" is not a date');
    });

    it('rejects two-digit years', () => {
      const onTextReject = vi.fn();
      render(<Harness parts={parts} locale="en-US" onTextReject={onTextReject} />);
      type('12/31/26');
      commitByBlur();
      expect(onTextReject).toHaveBeenCalledOnce();
      expect(input().value).toBe('');
    });

    it('commits dates outside min, max and unavailable days, and reports the reason', () => {
      const onValueChange = vi.fn();
      render(
        <Harness
          parts={parts}
          locale="en-US"
          min="2026-06-01"
          max="2026-06-30"
          isDateDisabled={(iso) => iso === '2026-06-10'}
          onValueChange={onValueChange}
        />
      );
      type('07/04/2026');
      commitByBlur();
      expect(onValueChange).toHaveBeenLastCalledWith('2026-07-04');
      expect(probe().invalid).toBe('out-of-range');
      type('06/10/2026');
      commitByBlur();
      expect(probe().invalid).toBe('unavailable');
      type('06/11/2026');
      commitByBlur();
      expect(probe().invalid).toBeNull();
    });

    it('commits at once when the value changes while the input is not focused (autofill)', () => {
      const onValueChange = vi.fn();
      render(<Harness parts={parts} locale="en-US" onValueChange={onValueChange} />);
      fireEvent.change(input(), { target: { value: '03/04/2026' } });
      expect(onValueChange).toHaveBeenCalledWith('2026-03-04');
    });

    it('uses the example date as the placeholder and lets the app override it', () => {
      const { unmount } = render(<Harness parts={parts} locale="es-ES" />);
      expect(input().placeholder).toBe('31/12/2026');
      unmount();
      render(<Harness parts={parts} locale="es-ES" input={{ placeholder: 'dd/mm/aaaa' }} />);
      expect(input().placeholder).toBe('dd/mm/aaaa');
    });

    it('has the input attributes of a typed date', () => {
      const ref = createRef<HTMLInputElement>();
      render(<Harness parts={parts} required input={{ ref, id: 'due' }} />);
      expect(input().id).toBe('due');
      expect(input().getAttribute('inputmode')).toBe('numeric');
      expect(input().getAttribute('dir')).toBe('ltr');
      expect(input().getAttribute('aria-required')).toBe('true');
      expect(input().getAttribute('aria-keyshortcuts')).toBe('Alt+ArrowDown');
      expect(input().hasAttribute('name')).toBe(false);
      expect(ref.current).toBe(input());
    });
  });

  describe('value', () => {
    it('follows a controlled value', () => {
      render(<ControlledHarness parts={parts} locale="en-US" value="2026-12-31" />);
      expect(input().value).toBe('12/31/2026');
      fireEvent.click(screen.getByRole('button', { name: 'external' }));
      expect(input().value).toBe('01/02/2027');
    });

    it('treats an invalid value as empty', () => {
      render(<Harness parts={parts} value="2026-02-30" />);
      expect(input().value).toBe('');
      expect(probe().value).toBeNull();
    });

    it('clears with the clear button, announces it and moves focus to the input', () => {
      const onValueChange = vi.fn();
      render(<Harness parts={parts} defaultValue="2026-12-31" onValueChange={onValueChange} />);
      fireEvent.click(screen.getByRole('button', { name: 'Clear date' }));
      expect(onValueChange).toHaveBeenCalledWith(null);
      expect(input()).toHaveFocus();
      expect(liveRegion().textContent).toContain('Date cleared');
      expect(screen.queryByRole('button', { name: 'Clear date' })).toBeNull();
    });
  });

  describe('forms', () => {
    it('submits the ISO value through a hidden input and not the visible text', () => {
      render(
        <form data-slot="form">
          <Harness parts={parts} locale="es-ES" name="due" defaultValue="2026-12-31" />
        </form>
      );
      const form = screen.getByTestId('form') as HTMLFormElement;
      expect(new FormData(form).get('due')).toBe('2026-12-31');
      expect(input().value).toBe('31/12/2026');
      expect(input().name).toBe('');
      type('01/02/2027');
      fireEvent.keyDown(input(), { key: 'Enter' });
      expect(new FormData(form).get('due')).toBe('2027-02-01');
    });

    it('submits an empty string when empty and nothing when disabled', () => {
      const { rerender } = render(
        <form data-slot="form">
          <Harness parts={parts} name="due" />
        </form>
      );
      const form = screen.getByTestId('form') as HTMLFormElement;
      expect(new FormData(form).get('due')).toBe('');
      rerender(
        <form data-slot="form">
          <Harness parts={parts} name="due" disabled defaultValue="2026-12-31" />
        </form>
      );
      expect(new FormData(form).has('due')).toBe(false);
    });

    it('restores the default value and its text when the form resets', () => {
      const onValueChange = vi.fn();
      render(
        <form data-slot="form">
          <Harness
            parts={parts}
            name="due"
            locale="en-US"
            defaultValue="2026-12-31"
            onValueChange={onValueChange}
          />
        </form>
      );
      const form = screen.getByTestId('form') as HTMLFormElement;
      type('01/01/2027');
      commitByBlur();
      expect(new FormData(form).get('due')).toBe('2027-01-01');
      act(() => form.reset());
      expect(onValueChange).toHaveBeenLastCalledWith('2026-12-31');
      expect(input().value).toBe('12/31/2026');
      expect(new FormData(form).get('due')).toBe('2026-12-31');
    });

    it('drops half-typed text on reset even when the value did not change', () => {
      render(
        <form data-slot="form">
          <Harness parts={parts} locale="en-US" defaultValue="2026-12-31" />
        </form>
      );
      type('12/3');
      act(() => (screen.getByTestId('form') as HTMLFormElement).reset());
      expect(input().value).toBe('12/31/2026');
    });

    it('disables the input, the trigger and the clear button', () => {
      render(<Harness parts={parts} disabled defaultValue="2026-12-31" />);
      expect(input().disabled).toBe(true);
      const button = trigger();
      expect(button.hasAttribute('disabled') || button.hasAttribute('data-disabled')).toBe(true);
      expect(screen.queryByRole('button', { name: 'Clear date' })).toBeNull();
    });

    it('keeps read-only text, submits it and cannot open', () => {
      render(
        <form data-slot="form">
          <Harness parts={parts} readOnly name="due" defaultValue="2026-12-31" locale="en-US" />
        </form>
      );
      expect(input().readOnly).toBe(true);
      expect(input().value).toBe('12/31/2026');
      expect(new FormData(screen.getByTestId('form') as HTMLFormElement).get('due')).toBe(
        '2026-12-31'
      );
      fireEvent.click(trigger());
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  describe('accessibility wiring', () => {
    it('describes the input with the hidden hint and merges the app description', () => {
      const { unmount } = render(<Harness parts={parts} locale="en-US" />);
      const hint = screen.getByTestId('date-picker-hint');
      expect(input().getAttribute('aria-describedby')?.split(' ')).toContain(hint.id);
      expect(hint.textContent).toContain('Format: 12/31/2026');
      expect(hint.textContent).toContain('Alt and Down Arrow');
      unmount();
      render(
        <>
          <p id="desc">Format: 12/31/2026</p>
          <Harness parts={parts} locale="en-US" input={{ 'aria-describedby': 'desc' }} />
        </>
      );
      const merged = input().getAttribute('aria-describedby')!.split(' ');
      expect(merged[0]).toBe('desc');
      const nextHint = screen.getByTestId('date-picker-hint');
      expect(merged).toContain(nextHint.id);
      expect(nextHint.textContent).not.toContain('Format:');
      expect(nextHint.textContent).toContain('Alt and Down Arrow');
    });

    it('overrides the hidden hint through labels', () => {
      render(<Harness parts={parts} labels={{ hint: () => 'Pista' }} />);
      expect(screen.getByTestId('date-picker-hint').textContent).toBe('Pista');
    });

    it('marks the parts with data-slot', async () => {
      render(<Harness parts={parts} defaultValue="2026-12-31" name="due" />);
      await openCalendar();
      for (const slot of [
        'date-picker',
        'date-picker-trigger',
        'date-picker-clear',
        'date-picker-hidden-input',
        'date-picker-live-region',
        'date-picker-content',
        'date-picker-presets',
        'date-picker-preset',
        'date-picker-calendar',
      ]) {
        expect(screen.queryAllByTestId(slot).length).toBeGreaterThan(0);
      }
      // The input keeps the slot the input group uses for its focus ring.
      expect(input().getAttribute('data-slot')).toBe('input-group-control');
    });
  });

  describe('calendar', () => {
    it('opens from the trigger, names the dialog and puts focus on the selected day', async () => {
      render(<Harness parts={parts} locale="en-US" defaultValue="2026-12-31" />);
      const dialog = await openCalendar();
      await waitFor(() => {
        expect(
          within(screen.getByRole('grid')).getByRole('button', { name: /December 31, 2026/ })
        ).toHaveFocus();
      });
      expect(dialog).toBeTruthy();
    });

    it('focuses today when nothing is selected and the first allowed day when today is blocked', async () => {
      const { unmount } = render(<Harness parts={parts} locale="en-US" />);
      await openCalendar();
      await waitFor(() =>
        expect(document.activeElement?.getAttribute('aria-label')).toContain('June 15, 2026')
      );
      unmount();
      render(<Harness parts={parts} locale="en-US" min="2026-07-03" />);
      await openCalendar();
      await waitFor(() =>
        expect(document.activeElement?.getAttribute('aria-label')).toContain('July 3, 2026')
      );
    });

    it('opens with Alt+ArrowDown from the input', async () => {
      render(<Harness parts={parts} />);
      act(() => input().focus());
      fireEvent.keyDown(input(), { key: 'ArrowDown' });
      expect(screen.queryByRole('dialog')).toBeNull();
      fireEvent.keyDown(input(), { key: 'ArrowDown', altKey: true });
      expect(await screen.findByRole('dialog')).toBeTruthy();
    });

    it('selects a day, closes, fills the input and announces it once', async () => {
      const onValueChange = vi.fn();
      render(<Harness parts={parts} locale="en-US" onValueChange={onValueChange} />);
      const dialog = await openCalendar();
      fireEvent.click(within(dialog).getByRole('button', { name: /Thursday, June 18, 2026/ }));
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2026-06-18');
      expect(input().value).toBe('06/18/2026');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      // React Aria's calendar announces the chosen day itself, so the picker stays silent there.
      expect(liveRegion().textContent?.replaceAll('\u200B', '')).toBe(
        name === 'aria' ? '' : 'Selected Thursday, June 18, 2026'
      );
    });

    it('closes when the selected day is chosen again and keeps the value', async () => {
      const onValueChange = vi.fn();
      render(
        <Harness
          parts={parts}
          locale="en-US"
          defaultValue="2026-06-18"
          onValueChange={onValueChange}
        />
      );
      const dialog = await openCalendar();
      fireEvent.click(within(dialog).getByRole('button', { name: /June 18, 2026/ }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(onValueChange).not.toHaveBeenCalled();
      expect(probe().value).toBe('2026-06-18');
    });

    it('disables days outside min and max and unavailable days', async () => {
      render(
        <Harness
          parts={parts}
          locale="en-US"
          min="2026-06-10"
          max="2026-06-20"
          isDateDisabled={(iso) => iso === '2026-06-15'}
        />
      );
      const dialog = await openCalendar();
      expect(isBlocked(dialog, /June 9, 2026/)).toBe(true);
      expect(isBlocked(dialog, /June 21, 2026/)).toBe(true);
      expect(isBlocked(dialog, /June 15, 2026/)).toBe(true);
      expect(isBlocked(dialog, /June 12, 2026/)).toBe(false);
    });

    it('keeps a value outside the limits visible and opens the calendar', async () => {
      render(<Harness parts={parts} locale="en-US" max="2026-06-30" defaultValue="2030-01-01" />);
      expect(await openCalendar()).toBeTruthy();
      expect(input().value).toBe('01/01/2030');
    });

    it('starts the week on the locale first day', async () => {
      render(<Harness parts={parts} locale="es-ES" />);
      expect(probe().weekStartsOn).toBe(1);
      await openCalendar();
      expect(screen.getByRole('grid')).toBeTruthy();
    });

    it('writes no English into the es-ES grid', async () => {
      const spanish = {
        todayPrefix: 'Hoy',
        selectedSuffix: 'seleccionado',
        previousMonth: 'Ir al mes anterior',
        nextMonth: 'Ir al mes siguiente',
        navigation: 'Navegación',
        monthDropdown: 'Mes',
        yearDropdown: 'Año',
        close: 'Cerrar',
        yesterday: 'Ayer',
        tomorrow: 'Mañana',
        inSevenDays: 'En 7 días',
      };
      render(
        <Harness
          parts={parts}
          locale="es-ES"
          defaultValue="2026-12-31"
          today="2026-12-15"
          labels={spanish}
        />
      );
      const dialog = await openCalendar();
      const names = [
        ...within(dialog).getAllByRole('button'),
        ...within(dialog).getAllByRole('grid'),
        ...within(dialog).getAllByRole('group'),
      ].map((element) => element.getAttribute('aria-label') ?? '');
      const text = [dialog.textContent, ...names].join(' | ');
      expect(text).toContain('diciembre');
      expect(text).toContain('jueves, 31 de diciembre de 2026');
      expect(
        text.match(
          /\b(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|January|February|March|April|May|June|July|August|September|October|November|December|Today|selected|Previous|Next|Close|Yesterday|Tomorrow)\b/
        )
      ).toBeNull();
      const calendarRoot = screen.getByTestId(
        name === 'aria' ? 'date-picker-calendar' : 'calendar'
      );
      expect(calendarRoot.getAttribute('lang')).toBe('es-ES');
    });

    it('is Gregorian for locales that default to another calendar (th-TH)', async () => {
      const onValueChange = vi.fn();
      render(<Harness parts={parts} locale="th-TH" onValueChange={onValueChange} />);
      const dialog = await openCalendar();
      const days = within(dialog).getAllByRole('button', { name: /2026/ });
      expect(days.length).toBeGreaterThan(20);
      fireEvent.click(days[10]);
      expect(onValueChange.mock.calls[0][0]).toMatch(/^2026-\d{2}-\d{2}$/);
    });
  });

  describe('presets', () => {
    it('lists the default presets in a labelled group', async () => {
      render(<Harness parts={parts} locale="en-US" />);
      const dialog = await openCalendar();
      const group = within(dialog).getByRole('group', { name: 'Presets' });
      expect(
        within(group)
          .getAllByRole('button')
          .map((button) => button.textContent)
      ).toEqual(['Today', 'Yesterday', 'Tomorrow', 'In 7 days']);
    });

    it('picks the preset date, closes, fills the text and announces it', async () => {
      const onValueChange = vi.fn();
      render(<Harness parts={parts} locale="en-US" onValueChange={onValueChange} />);
      const dialog = await openCalendar();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Tomorrow' }));
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2026-06-16');
      expect(input().value).toBe('06/16/2026');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(liveRegion().textContent).toContain('Selected Tuesday, June 16, 2026');
    });

    it('accepts custom presets and disables the ones outside the limits', async () => {
      render(
        <Harness
          parts={parts}
          locale="en-US"
          max="2026-06-20"
          presets={[
            { id: 'soon', label: 'Soon', value: ({ today }) => today },
            { id: 'later', label: 'Later', value: () => '2026-12-31' },
            { id: 'broken', label: 'Broken', value: () => 'nope' },
          ]}
        />
      );
      const dialog = await openCalendar();
      const buttons = within(dialog).getByRole('group', { name: 'Presets' });
      const isDisabled = (label: string) => {
        const button = within(buttons).getByRole('button', { name: label });
        return button.hasAttribute('disabled') || button.hasAttribute('data-disabled');
      };
      expect(isDisabled('Soon')).toBe(false);
      expect(isDisabled('Later')).toBe(true);
      expect(isDisabled('Broken')).toBe(true);
    });

    it('overrides the default preset labels', async () => {
      render(<Harness parts={parts} labels={{ today: 'Hoy', inSevenDays: 'En 7 días' }} />);
      const dialog = await openCalendar();
      const group = within(dialog).getByRole('group', { name: 'Presets' });
      expect(within(group).getByRole('button', { name: 'Hoy' })).toBeTruthy();
      expect(within(group).getByRole('button', { name: 'En 7 días' })).toBeTruthy();
    });
  });

  describe('input method editors and controlled parents', () => {
    it('commits a date composed with an IME at the end of the composition, before blur', () => {
      const onValueChange = vi.fn();
      render(<Harness parts={parts} locale="en-US" onValueChange={onValueChange} />);
      act(() => input().focus());
      fireEvent.compositionStart(input());
      // Chromium fires the last `input` event before `compositionend`.
      fireEvent.change(input(), { target: { value: '06/20/2026' } });
      expect(onValueChange).not.toHaveBeenCalled();
      fireEvent.compositionEnd(input());
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2026-06-20');
      expect(probe().value).toBe('2026-06-20');
    });

    it('leaves half-composed text alone until it is a date', () => {
      const onValueChange = vi.fn();
      render(<Harness parts={parts} locale="en-US" onValueChange={onValueChange} />);
      act(() => input().focus());
      fireEvent.compositionStart(input());
      fireEvent.change(input(), { target: { value: '06/2' } });
      fireEvent.compositionEnd(input());
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('resets a form that is associated by id from outside it', () => {
      render(
        <>
          <form id="outside" data-slot="form" />
          <Harness
            parts={parts}
            locale="en-US"
            name="due"
            form="outside"
            defaultValue="2026-12-01"
          />
        </>
      );
      const form = screen.getByTestId('form') as HTMLFormElement;
      expect(input().form).toBe(form);
      type('01/01/2027');
      commitByBlur();
      expect(new FormData(form).get('due')).toBe('2027-01-01');
      act(() => form.reset());
      expect(input().value).toBe('12/01/2026');
      expect(new FormData(form).get('due')).toBe('2026-12-01');
    });

    it('takes the picker back to the value of a parent that declines the update', () => {
      const onValueChange = vi.fn();
      render(
        <form data-slot="form">
          <Harness
            parts={parts}
            locale="en-US"
            name="due"
            value="2027-01-02"
            onValueChange={onValueChange}
          />
        </form>
      );
      const form = screen.getByTestId('form') as HTMLFormElement;
      type('01/08/2027');
      commitByBlur();
      // Typing and blur propose the same date, and the parent hears it once.
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2027-01-08');
      expect(input().value).toBe('01/02/2027');
      expect(probe().value).toBe('2027-01-02');
      expect(new FormData(form).get('due')).toBe('2027-01-02');
    });
    it('proposes the same date again only as a new edit', () => {
      const onValueChange = vi.fn();
      render(
        <Harness parts={parts} locale="en-US" value="2027-01-02" onValueChange={onValueChange} />
      );
      type('01/08/2027');
      commitByBlur();
      type('01/08/2027');
      commitByBlur();
      expect(onValueChange).toHaveBeenCalledTimes(2);
    });

    it('keeps the text on the parent value when a preset, a day, clear or reset is declined', async () => {
      const onValueChange = vi.fn();
      render(
        <form data-slot="form">
          <Harness
            parts={parts}
            locale="en-US"
            name="due"
            value="2027-01-02"
            defaultValue="2026-12-01"
            onValueChange={onValueChange}
          />
        </form>
      );
      const form = screen.getByTestId('form') as HTMLFormElement;
      const expectUnchanged = () => {
        expect(input().value).toBe('01/02/2027');
        expect(probe().value).toBe('2027-01-02');
        expect(new FormData(form).get('due')).toBe('2027-01-02');
      };
      let dialog = await openCalendar();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Tomorrow' }));
      expect(onValueChange).toHaveBeenLastCalledWith('2026-06-16');
      expectUnchanged();
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      dialog = await openCalendar();
      fireEvent.click(within(dialog).getByRole('button', { name: /Friday, January 8, 2027/ }));
      expect(onValueChange).toHaveBeenLastCalledWith('2027-01-08');
      expectUnchanged();
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      fireEvent.click(screen.getByRole('button', { name: 'Clear date' }));
      expect(onValueChange).toHaveBeenLastCalledWith(null);
      expectUnchanged();
      act(() => form.reset());
      // The reset proposes the default, a new proposal, and the declined text stays on the parent's.
      expect(onValueChange).toHaveBeenLastCalledWith('2026-12-01');
      expectUnchanged();
    });

    it('resets the form that owns the picker now, even when its element is replaced or its id changes', () => {
      const props = {
        parts,
        locale: 'en-US',
        name: 'due',
        form: 'outside',
        defaultValue: '2026-12-01',
      };
      const { rerender } = render(
        <>
          <form key="one" id="outside" data-slot="form" />
          <Harness {...props} />
        </>
      );
      rerender(
        <>
          <form key="two" id="outside" data-slot="form" />
          <Harness {...props} />
        </>
      );
      let owner = screen.getByTestId('form') as HTMLFormElement;
      expect(input().form).toBe(owner);
      type('01/01/2027');
      commitByBlur();
      act(() => owner.reset());
      expect(input().value).toBe('12/01/2026');
      expect(new FormData(owner).get('due')).toBe('2026-12-01');
      rerender(
        <>
          <form key="two" id="outside" data-slot="form" />
          <form key="three" id="third" data-slot="third" />
          <Harness {...props} form="third" />
        </>
      );
      owner = screen.getByTestId('third') as HTMLFormElement;
      type('01/02/2027');
      commitByBlur();
      act(() => owner.reset());
      expect(input().value).toBe('12/01/2026');
      expect(new FormData(owner).get('due')).toBe('2026-12-01');
    });

    it('follows the form prop: a reset of the new owner restores the default', () => {
      const props = { parts, locale: 'en-US', name: 'due', defaultValue: '2026-12-01' };
      const { rerender } = render(
        <>
          <form id="outside" data-slot="form" />
          <form id="other" data-slot="other" />
          <Harness {...props} form="outside" />
        </>
      );
      const other = screen.getByTestId('other') as HTMLFormElement;
      rerender(
        <>
          <form id="outside" data-slot="form" />
          <form id="other" data-slot="other" />
          <Harness {...props} form="other" />
        </>
      );
      expect(input().form).toBe(other);
      type('01/01/2027');
      commitByBlur();
      expect(new FormData(other).get('due')).toBe('2027-01-01');
      act(() => other.reset());
      expect(input().value).toBe('12/01/2026');
      expect(new FormData(other).get('due')).toBe('2026-12-01');
    });
  });

  describe('server rendering', () => {
    it('renders the text, no calendar and no clock-dependent markup on the server', () => {
      const html = toHtml(
        <Harness parts={parts} defaultOpen defaultValue="2026-12-31" locale="es-ES" />
      );
      expect(html).toContain('31/12/2026');
      expect(html).not.toContain('role="grid"');
      expect(html).not.toContain('Today');
    });

    it('hydrates an open picker without a hydration warning', async () => {
      const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
      const tree = <Harness parts={parts} defaultOpen defaultValue="2026-12-31" locale="es-ES" />;
      const container = document.createElement('div');
      container.innerHTML = toHtml(tree);
      document.body.append(container);
      let root: ReturnType<typeof hydrateRoot> | undefined;
      await act(async () => {
        root = hydrateRoot(container, tree);
      });
      expect(await screen.findByRole('grid')).toBeTruthy();
      expect(errors).not.toHaveBeenCalled();
      await act(async () => root?.unmount());
      container.remove();
      errors.mockRestore();
    });
  });
});
