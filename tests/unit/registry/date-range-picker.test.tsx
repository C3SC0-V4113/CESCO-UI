import { act, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useEffect, useState, type ReactNode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString as toHtml } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import * as AriaPicker from '@/registry/bases/aria/date-range-picker/date-range-picker';
import * as BasePicker from '@/registry/bases/base/date-range-picker/date-range-picker';
import * as RadixPicker from '@/registry/bases/radix/date-range-picker/date-range-picker';
import { useDateRangePickerDayPicker } from '@/registry/shared/components/date-range-picker-rdp';

configure({ testIdAttribute: 'data-slot' });

type Parts = typeof BasePicker;
type Value = BasePicker.DateRangeValue;
const bases: [string, Parts][] = [
  ['base', BasePicker],
  ['radix', RadixPicker as unknown as Parts],
  ['aria', AriaPicker as unknown as Parts],
];
type RootProps = Omit<Parameters<Parts['DateRangePicker']>[0], 'children'>;

function Probe({ parts }: { parts: Parts }) {
  const state = parts.useDateRangePicker();
  return (
    <p data-slot="probe">
      {JSON.stringify({
        value: state.value,
        startText: state.startText,
        endText: state.endText,
        invalid: state.invalidReason,
        draft: state.draft,
        example: state.formatExample,
        weekStartsOn: state.weekStartsOn,
      })}
    </p>
  );
}

function Harness({
  parts,
  presets,
  startInput,
  hasClear = true,
  children,
  ...props
}: RootProps & {
  parts: Parts;
  presets?: Parameters<Parts['DateRangePickerPresets']>[0]['presets'];
  startInput?: Record<string, unknown>;
  hasClear?: boolean;
  children?: ReactNode;
}) {
  const {
    DateRangePicker,
    DateRangePickerGroup,
    DateRangePickerStartInput,
    DateRangePickerSeparator,
    DateRangePickerEndInput,
    DateRangePickerClear,
    DateRangePickerTrigger,
    DateRangePickerContent,
    DateRangePickerPresets,
    DateRangePickerCalendar,
  } = parts;
  return (
    <DateRangePicker today="2026-06-15" {...props}>
      <DateRangePickerGroup>
        <DateRangePickerStartInput {...startInput} />
        <DateRangePickerSeparator />
        <DateRangePickerEndInput />
        {hasClear && <DateRangePickerClear />}
        <DateRangePickerTrigger />
      </DateRangePickerGroup>
      <DateRangePickerContent>
        <DateRangePickerPresets presets={presets} />
        <DateRangePickerCalendar numberOfMonths={1} />
      </DateRangePickerContent>
      <Probe parts={parts} />
      {children}
    </DateRangePicker>
  );
}

function ControlledHarness({ parts, ...props }: RootProps & { parts: Parts }) {
  const [value, setValue] = useState<Value>(props.value ?? { start: null, end: null });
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
      <button type="button" onClick={() => setValue({ start: '2027-01-02', end: '2027-01-09' })}>
        external
      </button>
    </>
  );
}

const startInput = () => screen.getByLabelText('Start date') as HTMLInputElement;
const endInput = () => screen.getByLabelText('End date') as HTMLInputElement;
const trigger = () => screen.getByRole('button', { name: 'Choose dates' });
const probe = () => JSON.parse(screen.getByTestId('probe').textContent!);
const liveRegion = () =>
  screen
    .getAllByRole('status', { hidden: true })
    .find((element) => element.getAttribute('data-slot') === 'date-picker-live-region')!;
const announced = () => liveRegion().textContent?.replaceAll('​', '');

function type(input: HTMLInputElement, text: string) {
  act(() => input.focus());
  fireEvent.change(input, { target: { value: text } });
}
function commitByBlur(input: HTMLInputElement) {
  fireEvent.blur(input);
}

async function openCalendar() {
  fireEvent.click(trigger());
  return screen.findByRole('dialog', { name: 'Choose dates' });
}
const day = (dialog: HTMLElement, name: RegExp) => within(dialog).getByRole('button', { name });

const isBlocked = (dialog: HTMLElement, name: RegExp) => {
  const button = day(dialog, name);
  return (
    button.hasAttribute('disabled') ||
    button.getAttribute('aria-disabled') === 'true' ||
    button.hasAttribute('data-unavailable') ||
    button.hasAttribute('data-disabled')
  );
};

describe.each(bases)('%s DateRangePicker', (name, parts) => {
  describe('range parsing and order', () => {
    it('shows both ends of the committed range in the locale format', () => {
      render(
        <Harness
          parts={parts}
          defaultValue={{ start: '2026-12-01', end: '2026-12-31' }}
          locale="es-ES"
        />
      );
      expect(startInput().value).toBe('01/12/2026');
      expect(endInput().value).toBe('31/12/2026');
      expect(probe().value).toEqual({ start: '2026-12-01', end: '2026-12-31' });
    });

    it('emits the whole object as each end is typed, reading the locale order and ISO', () => {
      const onValueChange = vi.fn();
      render(<Harness parts={parts} locale="en-US" onValueChange={onValueChange} />);
      type(startInput(), '1/5/202');
      expect(onValueChange).not.toHaveBeenCalled();
      type(startInput(), '12/01/2026');
      expect(onValueChange).toHaveBeenLastCalledWith({ start: '2026-12-01', end: null });
      type(endInput(), '2026-12-31');
      expect(onValueChange).toHaveBeenLastCalledWith({ start: '2026-12-01', end: '2026-12-31' });
      commitByBlur(endInput());
      expect(endInput().value).toBe('12/31/2026');
    });

    it('reads es-ES text in day-month-year order', () => {
      render(<Harness parts={parts} locale="es-ES" />);
      type(startInput(), '01/02/2027');
      commitByBlur(startInput());
      expect(probe().value.start).toBe('2027-02-01');
      expect(startInput().placeholder).toBe('31/12/2026');
    });

    it('is always an object when empty, never a top-level null', () => {
      const onValueChange = vi.fn();
      render(
        <Harness
          parts={parts}
          defaultValue={{ start: '2026-12-01', end: '2026-12-31' }}
          onValueChange={onValueChange}
        />
      );
      type(startInput(), '');
      expect(onValueChange).toHaveBeenLastCalledWith({ start: null, end: '2026-12-31' });
      type(endInput(), '');
      expect(onValueChange).toHaveBeenLastCalledWith({ start: null, end: null });
      for (const [value] of onValueChange.mock.calls) expect(value).not.toBeNull();
    });

    it('treats a missing or invalid value as an empty range', () => {
      render(
        <Harness
          parts={parts}
          value={{ start: '2026-02-30', end: '' as unknown as null }}
          onValueChange={() => {}}
        />
      );
      expect(probe().value).toEqual({ start: null, end: null });
    });

    it('reverts unreadable text on blur, announces it and reports the field', () => {
      const onTextReject = vi.fn();
      render(
        <Harness
          parts={parts}
          locale="en-US"
          defaultValue={{ start: '2026-06-01', end: '2026-06-10' }}
          onTextReject={onTextReject}
        />
      );
      type(endInput(), 'soon');
      commitByBlur(endInput());
      expect(endInput().value).toBe('06/10/2026');
      expect(probe().value.end).toBe('2026-06-10');
      expect(onTextReject).toHaveBeenCalledWith('soon', 'unparseable', 'end');
      expect(announced()).toContain('"soon" is not a date');
    });

    it('commits a start after the end as typed and reports the order', () => {
      const onValueChange = vi.fn();
      render(
        <Harness
          parts={parts}
          locale="en-US"
          defaultValue={{ start: '2026-06-01', end: '2026-06-10' }}
          onValueChange={onValueChange}
        />
      );
      type(startInput(), '06/20/2026');
      commitByBlur(startInput());
      expect(onValueChange).toHaveBeenLastCalledWith({ start: '2026-06-20', end: '2026-06-10' });
      expect(probe().invalid).toBe('order');
      expect(startInput().value).toBe('06/20/2026');
      expect(endInput().value).toBe('06/10/2026');
    });

    it('commits dates outside min, max and unavailable days and reports the reason', () => {
      render(
        <Harness
          parts={parts}
          locale="en-US"
          min="2026-06-01"
          max="2026-06-30"
          isDateDisabled={(iso) => iso === '2026-06-15'}
        />
      );
      type(startInput(), '05/01/2026');
      expect(probe().invalid).toBe('out-of-range');
      type(startInput(), '06/15/2026');
      expect(probe().invalid).toBe('unavailable');
      type(startInput(), '06/16/2026');
      expect(probe().invalid).toBeNull();
    });

    it('follows a controlled value and re-syncs both texts', () => {
      render(<ControlledHarness parts={parts} locale="en-US" />);
      fireEvent.click(screen.getByRole('button', { name: 'external' }));
      expect(startInput().value).toBe('01/02/2027');
      expect(endInput().value).toBe('01/09/2027');
    });

    it('clears both ends, announces it and moves focus to the start input', () => {
      const onValueChange = vi.fn();
      render(
        <Harness
          parts={parts}
          defaultValue={{ start: '2026-06-01', end: '2026-06-10' }}
          onValueChange={onValueChange}
        />
      );
      fireEvent.click(screen.getByRole('button', { name: 'Clear dates' }));
      expect(onValueChange).toHaveBeenCalledWith({ start: null, end: null });
      expect(startInput()).toHaveFocus();
      expect(announced()).toContain('Date cleared');
      expect(screen.queryByRole('button', { name: 'Clear dates' })).toBeNull();
    });
  });

  describe('forms', () => {
    it('submits both ISO values through hidden inputs and not the visible text', () => {
      render(
        <form data-slot="form">
          <Harness
            parts={parts}
            locale="es-ES"
            startName="trip-start"
            endName="trip-end"
            defaultValue={{ start: '2026-12-01', end: '2026-12-31' }}
          />
        </form>
      );
      const form = screen.getByTestId('form') as HTMLFormElement;
      expect(new FormData(form).get('trip-start')).toBe('2026-12-01');
      expect(new FormData(form).get('trip-end')).toBe('2026-12-31');
      expect(startInput().name).toBe('');
      type(endInput(), '15/01/2027');
      fireEvent.keyDown(endInput(), { key: 'Enter' });
      expect(new FormData(form).get('trip-end')).toBe('2027-01-15');
    });

    it('submits empty strings when empty, a partial range as typed, and nothing when disabled', () => {
      const { rerender } = render(
        <form data-slot="form">
          <Harness parts={parts} startName="a" endName="b" locale="en-US" />
        </form>
      );
      const form = screen.getByTestId('form') as HTMLFormElement;
      expect(new FormData(form).get('a')).toBe('');
      expect(new FormData(form).get('b')).toBe('');
      type(startInput(), '06/01/2026');
      expect(new FormData(form).get('a')).toBe('2026-06-01');
      expect(new FormData(form).get('b')).toBe('');
      rerender(
        <form data-slot="form">
          <Harness parts={parts} startName="a" endName="b" disabled />
        </form>
      );
      expect(new FormData(form).has('a')).toBe(false);
      expect(new FormData(form).has('b')).toBe(false);
    });

    it('restores the default range and both texts when the form resets', () => {
      const onValueChange = vi.fn();
      render(
        <form data-slot="form">
          <Harness
            parts={parts}
            startName="a"
            endName="b"
            locale="en-US"
            defaultValue={{ start: '2026-12-01', end: '2026-12-31' }}
            onValueChange={onValueChange}
          />
        </form>
      );
      const form = screen.getByTestId('form') as HTMLFormElement;
      type(startInput(), '01/01/2027');
      commitByBlur(startInput());
      type(endInput(), '12/3');
      expect(new FormData(form).get('a')).toBe('2027-01-01');
      act(() => form.reset());
      expect(onValueChange).toHaveBeenLastCalledWith({ start: '2026-12-01', end: '2026-12-31' });
      expect(startInput().value).toBe('12/01/2026');
      expect(endInput().value).toBe('12/31/2026');
      expect(new FormData(form).get('a')).toBe('2026-12-01');
      expect(new FormData(form).get('b')).toBe('2026-12-31');
    });

    it('disables both inputs, the trigger and the clear button, and keeps read-only text submitted', () => {
      const { unmount } = render(
        <Harness parts={parts} disabled defaultValue={{ start: '2026-06-01', end: '2026-06-02' }} />
      );
      expect(startInput().disabled).toBe(true);
      expect(endInput().disabled).toBe(true);
      expect(screen.queryByRole('button', { name: 'Clear dates' })).toBeNull();
      unmount();
      render(
        <form data-slot="form">
          <Harness
            parts={parts}
            readOnly
            startName="a"
            endName="b"
            defaultValue={{ start: '2026-06-01', end: '2026-06-02' }}
          />
        </form>
      );
      expect(startInput().readOnly).toBe(true);
      expect(new FormData(screen.getByTestId('form') as HTMLFormElement).get('b')).toBe(
        '2026-06-02'
      );
      fireEvent.click(trigger());
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  describe('accessibility wiring', () => {
    it('names the inputs, the trigger and the dialog by default and hides the separator', async () => {
      render(<Harness parts={parts} />);
      expect(startInput()).toBeTruthy();
      expect(endInput()).toBeTruthy();
      expect(screen.getByTestId('date-range-picker-separator').getAttribute('aria-hidden')).toBe(
        'true'
      );
      expect(await openCalendar()).toBeTruthy();
    });

    it('lets the app name an input with aria-labelledby instead of the default', () => {
      render(
        <>
          <span id="legend">Trip dates</span>
          <Harness parts={parts} startInput={{ 'aria-labelledby': 'legend' }} />
        </>
      );
      const named = screen.getByLabelText('Trip dates');
      expect(named.getAttribute('aria-label')).toBeNull();
    });

    it('describes both inputs with the hidden hint and merges the app description', () => {
      const { unmount } = render(<Harness parts={parts} locale="en-US" />);
      const hint = screen.getByTestId('date-range-picker-hint');
      for (const input of [startInput(), endInput()]) {
        expect(input.getAttribute('aria-describedby')?.split(' ')).toContain(hint.id);
      }
      expect(hint.textContent).toContain('Format: 12/31/2026');
      unmount();
      render(<Harness parts={parts} locale="en-US" startInput={{ 'aria-describedby': 'desc' }} />);
      expect(startInput().getAttribute('aria-describedby')?.split(' ')).toEqual([
        'desc',
        screen.getByTestId('date-range-picker-hint').id,
      ]);
      expect(screen.getByTestId('date-range-picker-hint').textContent).not.toContain('Format');
    });

    it('marks the parts with data-slot and keeps the input group slot on the inputs', async () => {
      render(<Harness parts={parts} defaultValue={{ start: '2026-06-01', end: '2026-06-02' }} />);
      await openCalendar();
      for (const slot of [
        'date-range-picker',
        'date-range-picker-clear',
        'date-range-picker-trigger',
        'date-range-picker-content',
        'date-range-picker-presets',
        'date-range-picker-preset',
        'date-range-picker-calendar',
        'date-range-picker-hint',
        'date-range-picker-separator',
      ]) {
        expect(screen.queryAllByTestId(slot).length > 0 ? slot : `${slot} missing`).toBe(slot);
      }
      expect(startInput().getAttribute('data-slot')).toBe('input-group-control');
    });
  });

  describe('calendar', () => {
    it('opens, puts focus on the start day and shows the range as selected', async () => {
      render(
        <Harness
          parts={parts}
          locale="en-US"
          defaultValue={{ start: '2026-06-10', end: '2026-06-12' }}
        />
      );
      const dialog = await openCalendar();
      await waitFor(() => expect(day(dialog, /Wednesday, June 10, 2026/)).toHaveFocus());
      expect(within(dialog).getAllByRole('gridcell', { selected: true }).length).toBe(3);
    });

    it('commits only on the second click, then closes and announces the range once', async () => {
      const onValueChange = vi.fn();
      render(<Harness parts={parts} locale="en-US" onValueChange={onValueChange} />);
      const dialog = await openCalendar();
      fireEvent.click(day(dialog, /Monday, June 15, 2026/));
      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog')).toBeTruthy();
      // React Aria announces its anchor itself, so only the draft is shared.
      expect(probe().draft).toBe('2026-06-15');
      expect(announced()).toBe(
        name === 'aria' ? '' : 'Start date Monday, June 15, 2026. Choose an end date.'
      );
      fireEvent.click(day(dialog, /Thursday, June 18, 2026/));
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
        start: '2026-06-15',
        end: '2026-06-18',
      });
      expect(startInput().value).toBe('06/15/2026');
      expect(endInput().value).toBe('06/18/2026');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(probe().draft).toBeNull();
      // React Aria's calendar announces the chosen range itself.
      expect(announced()).toBe(
        name === 'aria' ? '' : 'Selected Monday, June 15, 2026 to Thursday, June 18, 2026'
      );
    });

    it('swaps the ends when the second click is before the first', async () => {
      const onValueChange = vi.fn();
      render(<Harness parts={parts} locale="en-US" onValueChange={onValueChange} />);
      const dialog = await openCalendar();
      fireEvent.click(day(dialog, /Thursday, June 18, 2026/));
      fireEvent.click(day(dialog, /Monday, June 15, 2026/));
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
        start: '2026-06-15',
        end: '2026-06-18',
      });
    });

    it('starts a new range on the first click when a complete range is open (resetOnSelect)', async () => {
      const onValueChange = vi.fn();
      render(
        <Harness
          parts={parts}
          locale="en-US"
          defaultValue={{ start: '2026-06-10', end: '2026-06-12' }}
          onValueChange={onValueChange}
        />
      );
      const dialog = await openCalendar();
      fireEvent.click(day(dialog, /Monday, June 22, 2026/));
      // The old range is not extended, and nothing is emitted until the end is chosen.
      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog')).toBeTruthy();
      fireEvent.click(day(dialog, /Tuesday, June 23, 2026/));
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
        start: '2026-06-22',
        end: '2026-06-23',
      });
    });

    it('allows a one-day range', async () => {
      const onValueChange = vi.fn();
      render(<Harness parts={parts} locale="en-US" onValueChange={onValueChange} />);
      const dialog = await openCalendar();
      fireEvent.click(day(dialog, /Monday, June 15, 2026/));
      fireEvent.click(day(dialog, /Monday, June 15, 2026/));
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
        start: '2026-06-15',
        end: '2026-06-15',
      });
    });

    it('discards the first click when the dialog closes without an end', async () => {
      const onValueChange = vi.fn();
      render(<Harness parts={parts} locale="en-US" onValueChange={onValueChange} />);
      const dialog = await openCalendar();
      fireEvent.click(day(dialog, /Monday, June 15, 2026/));
      fireEvent.keyDown(dialog, { key: 'Escape' });
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(onValueChange).not.toHaveBeenCalled();
      expect(probe().draft).toBeNull();
      expect(startInput().value).toBe('');
    });

    it('does not complete a range across an unavailable day and keeps the start (excludeDisabled)', async () => {
      const onValueChange = vi.fn();
      render(
        <Harness
          parts={parts}
          locale="en-US"
          isDateDisabled={(iso) => iso === '2026-06-17'}
          onValueChange={onValueChange}
        />
      );
      const dialog = await openCalendar();
      fireEvent.click(day(dialog, /Monday, June 15, 2026/));
      // React Aria disables the days past the unavailable one, the others ignore the click.
      fireEvent.click(day(dialog, /Thursday, June 18, 2026/));
      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog')).toBeTruthy();
      // The start survives, so a day before the unavailable one still completes the range.
      fireEvent.click(day(dialog, /Tuesday, June 16, 2026/));
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
        start: '2026-06-15',
        end: '2026-06-16',
      });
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

    it('shows an inverted typed range in order and keeps the typed value', async () => {
      const onValueChange = vi.fn();
      render(
        <Harness
          parts={parts}
          locale="en-US"
          defaultValue={{ start: '2026-06-20', end: '2026-06-10' }}
          onValueChange={onValueChange}
        />
      );
      const dialog = await openCalendar();
      expect(within(dialog).getAllByRole('gridcell', { selected: true }).length).toBe(11);
      expect(probe().value).toEqual({ start: '2026-06-20', end: '2026-06-10' });
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('opens with Alt+ArrowDown from either input', async () => {
      render(<Harness parts={parts} />);
      act(() => endInput().focus());
      fireEvent.keyDown(endInput(), { key: 'ArrowDown' });
      expect(screen.queryByRole('dialog')).toBeNull();
      fireEvent.keyDown(endInput(), { key: 'ArrowDown', altKey: true });
      expect(await screen.findByRole('dialog')).toBeTruthy();
    });

    it('starts the week on the locale first day', async () => {
      render(<Harness parts={parts} locale="es-ES" />);
      expect(probe().weekStartsOn).toBe(1);
      await openCalendar();
      expect(screen.getByRole('grid')).toBeTruthy();
    });

    it('writes no English into the es-ES grid or the presets', async () => {
      const spanish = {
        todayPrefix: 'Hoy',
        selectedSuffix: 'seleccionado',
        previousMonth: 'Ir al mes anterior',
        nextMonth: 'Ir al mes siguiente',
        navigation: 'Navegación',
        monthDropdown: 'Mes',
        yearDropdown: 'Año',
        close: 'Cerrar',
        today: 'Hoy',
        yesterday: 'Ayer',
        last7Days: 'Últimos 7 días',
        last30Days: 'Últimos 30 días',
        thisWeek: 'Esta semana',
        thisMonth: 'Este mes',
        lastMonth: 'Mes pasado',
        yearToDate: 'Año hasta hoy',
      };
      render(
        <Harness
          parts={parts}
          locale="es-ES"
          defaultValue={{ start: '2026-12-29', end: '2026-12-31' }}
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
          /\b(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|January|February|March|April|May|June|July|August|September|October|November|December|Today|selected|Previous|Next|Close|Yesterday|Last|This|Year)\b/
        )
      ).toBeNull();
      const calendarRoot = screen.getByTestId(
        name === 'aria' ? 'date-range-picker-calendar' : 'calendar'
      );
      expect(calendarRoot.getAttribute('lang')).toBe('es-ES');
    });

    it('is Gregorian for locales that default to another calendar (th-TH)', async () => {
      const onValueChange = vi.fn();
      render(<Harness parts={parts} locale="th-TH" onValueChange={onValueChange} />);
      const dialog = await openCalendar();
      const days = within(dialog).getAllByRole('button', { name: /2026/ });
      fireEvent.click(days[10]!);
      fireEvent.click(within(dialog).getAllByRole('button', { name: /2026/ })[12]!);
      const { start, end } = onValueChange.mock.calls[0]![0] as Value;
      expect(start).toMatch(/^2026-\d{2}-\d{2}$/);
      expect(end).toMatch(/^2026-\d{2}-\d{2}$/);
    });
  });

  describe('presets', () => {
    it('lists the eight default presets in a labelled group', async () => {
      render(<Harness parts={parts} locale="en-US" />);
      const dialog = await openCalendar();
      const group = within(dialog).getByRole('group', { name: 'Presets' });
      expect(
        within(group)
          .getAllByRole('button')
          .map((button) => button.textContent)
      ).toEqual([
        'Today',
        'Yesterday',
        'Last 7 days',
        'Last 30 days',
        'This week',
        'This month',
        'Last month',
        'Year to date',
      ]);
    });

    it('picks the range, closes, fills both texts and announces it', async () => {
      const onValueChange = vi.fn();
      render(<Harness parts={parts} locale="en-US" onValueChange={onValueChange} />);
      const dialog = await openCalendar();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Last 7 days' }));
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
        start: '2026-06-09',
        end: '2026-06-15',
      });
      expect(startInput().value).toBe('06/09/2026');
      expect(endInput().value).toBe('06/15/2026');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(announced()).toContain('Selected Tuesday, June 9, 2026 to Monday, June 15, 2026');
    });

    it('uses the locale first day for This week', async () => {
      const onValueChange = vi.fn();
      render(<Harness parts={parts} locale="es-ES" onValueChange={onValueChange} />);
      const dialog = await openCalendar();
      fireEvent.click(within(dialog).getByRole('button', { name: 'This week' }));
      expect(onValueChange).toHaveBeenCalledWith({ start: '2026-06-15', end: '2026-06-21' });
    });

    it('accepts custom presets and disables the ones with an end outside the limits', async () => {
      render(
        <Harness
          parts={parts}
          locale="en-US"
          min="2026-06-10"
          max="2026-06-30"
          presets={[
            { id: 'ok', label: 'Ok', value: () => ({ start: '2026-06-12', end: '2026-06-14' }) },
            {
              id: 'early',
              label: 'Early',
              value: () => ({ start: '2026-06-01', end: '2026-06-14' }),
            },
            {
              id: 'late',
              label: 'Late',
              value: () => ({ start: '2026-06-20', end: '2026-07-04' }),
            },
            { id: 'broken', label: 'Broken', value: () => ({ start: 'x', end: 'y' }) },
          ]}
        />
      );
      const dialog = await openCalendar();
      const isDisabled = (label: string) => {
        const button = within(dialog).getByRole('button', { name: label });
        return (
          button.hasAttribute('disabled') ||
          button.getAttribute('aria-disabled') === 'true' ||
          button.hasAttribute('data-disabled')
        );
      };
      expect(isDisabled('Ok')).toBe(false);
      expect(isDisabled('Early')).toBe(true);
      expect(isDisabled('Late')).toBe(true);
      expect(isDisabled('Broken')).toBe(true);
    });

    it('disables a preset with an unavailable day inside, as the calendar cannot pick it', async () => {
      render(
        <Harness parts={parts} locale="en-US" isDateDisabled={(iso) => iso === '2026-06-12'} />
      );
      const dialog = await openCalendar();
      const button = (label: string) => within(dialog).getByRole('button', { name: label });
      const blocked = (label: string) =>
        button(label).hasAttribute('disabled') ||
        button(label).getAttribute('aria-disabled') === 'true' ||
        button(label).hasAttribute('data-disabled');
      // Last 7 days is June 9 to 15, so it crosses June 12. Today does not.
      expect(blocked('Last 7 days')).toBe(true);
      expect(blocked('Today')).toBe(false);
    });

    it('overrides the default preset labels', async () => {
      render(<Harness parts={parts} labels={{ today: 'Hoy', yearToDate: 'Este año' }} />);
      const dialog = await openCalendar();
      const group = within(dialog).getByRole('group', { name: 'Presets' });
      expect(within(group).getByRole('button', { name: 'Hoy' })).toBeTruthy();
      expect(within(group).getByRole('button', { name: 'Este año' })).toBeTruthy();
    });
  });

  describe('half ranges, unavailable days and the draft', () => {
    it.each([
      ['only a start', { start: '2026-06-15', end: null }],
      ['only an end', { start: null, end: '2026-06-15' }],
    ])('needs two clicks to commit when the value has %s', async (_label, defaultValue) => {
      const onValueChange = vi.fn();
      render(
        <Harness
          parts={parts}
          locale="en-US"
          defaultValue={defaultValue}
          onValueChange={onValueChange}
        />
      );
      const dialog = await openCalendar();
      fireEvent.click(day(dialog, /Saturday, June 20, 2026/));
      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog')).toBeTruthy();
      expect(probe().draft).toBe('2026-06-20');
      fireEvent.click(day(dialog, /Monday, June 22, 2026/));
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
        start: '2026-06-20',
        end: '2026-06-22',
      });
    });

    it('exposes the draft after the first click and drops it when the dialog is dismissed', async () => {
      render(<Harness parts={parts} locale="en-US" />);
      const dialog = await openCalendar();
      expect(probe().draft).toBeNull();
      fireEvent.click(day(dialog, /Monday, June 15, 2026/));
      expect(probe().draft).toBe('2026-06-15');
      fireEvent.keyDown(dialog, { key: 'Escape' });
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(probe().draft).toBeNull();
    });

    it('never commits a range across an unavailable day, however far the end is', async () => {
      const onValueChange = vi.fn();
      render(
        <Harness
          parts={parts}
          locale="en-US"
          isDateDisabled={(iso) => iso === '2026-08-03'}
          onValueChange={onValueChange}
        />
      );
      const dialog = await openCalendar();
      fireEvent.click(day(dialog, /Monday, June 15, 2026/));
      for (let month = 0; month < 2; month += 1) {
        fireEvent.click(within(dialog).getAllByRole('button', { name: /next/i })[0]!);
      }
      const target = await within(dialog).findByRole('button', { name: /Tuesday, August 4, 2026/ });
      // Base UI and Radix disable the days past the unavailable one. React Aria only looks near the
      // first click, so it refuses the range and says why.
      expect(isBlocked(dialog, /Tuesday, August 4, 2026/) || name === 'aria').toBe(true);
      fireEvent.click(target);
      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog')).toBeTruthy();
      expect(announced()).toBe(
        name === 'aria'
          ? 'That range includes an unavailable date. Choose the dates again.'
          : 'Start date Monday, June 15, 2026. Choose an end date.'
      );
    });

    it('disables a long custom preset with an unavailable day beyond a year inside it', async () => {
      const presets = [
        {
          id: 'long',
          label: 'Two years',
          value: () => ({ start: '2026-01-01', end: '2028-01-01' }),
        },
        { id: 'huge', label: 'Century', value: () => ({ start: '2000-01-01', end: '2100-01-01' }) },
      ];
      const { unmount } = render(
        <Harness
          parts={parts}
          locale="en-US"
          presets={presets}
          isDateDisabled={(iso) => iso === '2027-10-01'}
        />
      );
      let dialog = await openCalendar();
      const blocked = (label: string) =>
        ['disabled', 'data-disabled'].some((attribute) =>
          within(dialog).getByRole('button', { name: label }).hasAttribute(attribute)
        ) ||
        within(dialog).getByRole('button', { name: label }).getAttribute('aria-disabled') ===
          'true';
      expect(blocked('Two years')).toBe(true);
      expect(blocked('Century')).toBe(true);
      unmount();
      // Without a rule the days between the ends are inside min and max, so nothing is scanned.
      render(<Harness parts={parts} locale="en-US" presets={presets} />);
      dialog = await openCalendar();
      expect(blocked('Two years')).toBe(false);
      expect(blocked('Century')).toBe(false);
    });
  });

  describe('controlled parents and external forms', () => {
    it('takes both inputs and the form back to the range of a parent that declines the update', () => {
      const onValueChange = vi.fn();
      render(
        <form data-slot="form">
          <Harness
            parts={parts}
            locale="en-US"
            startName="a"
            endName="b"
            value={{ start: '2027-01-02', end: '2027-01-09' }}
            onValueChange={onValueChange}
          />
        </form>
      );
      const form = screen.getByTestId('form') as HTMLFormElement;
      type(startInput(), '01/08/2027');
      commitByBlur(startInput());
      // Typing and blur propose the same range, and the parent hears it once.
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
        start: '2027-01-08',
        end: '2027-01-09',
      });
      expect(startInput().value).toBe('01/02/2027');
      expect(probe().value).toEqual({ start: '2027-01-02', end: '2027-01-09' });
      expect(new FormData(form).get('a')).toBe('2027-01-02');
      expect(new FormData(form).get('b')).toBe('2027-01-09');
    });

    it('submits and resets a picker that is outside the form it belongs to', () => {
      render(
        <>
          <form id="outside" data-slot="form" />
          <Harness
            parts={parts}
            locale="en-US"
            form="outside"
            startName="a"
            endName="b"
            defaultValue={{ start: '2026-12-01', end: '2026-12-31' }}
          />
        </>
      );
      const form = screen.getByTestId('form') as HTMLFormElement;
      // The visible inputs share the owner, so Enter submits it and Reset reaches the picker.
      expect(startInput().form).toBe(form);
      expect(endInput().form).toBe(form);
      type(startInput(), '01/01/2027');
      commitByBlur(startInput());
      type(endInput(), '01/10/2027');
      commitByBlur(endInput());
      expect(new FormData(form).get('a')).toBe('2027-01-01');
      expect(new FormData(form).get('b')).toBe('2027-01-10');
      act(() => form.reset());
      expect(startInput().value).toBe('12/01/2026');
      expect(endInput().value).toBe('12/31/2026');
      expect(new FormData(form).get('a')).toBe('2026-12-01');
      expect(new FormData(form).get('b')).toBe('2026-12-31');
    });

    it('commits a date composed with an IME at the end of the composition, in either input', () => {
      const onValueChange = vi.fn();
      render(<Harness parts={parts} locale="en-US" onValueChange={onValueChange} />);
      for (const [input, text, expected] of [
        [startInput(), '06/20/2026', { start: '2026-06-20', end: null }],
        [endInput(), '06/25/2026', { start: '2026-06-20', end: '2026-06-25' }],
      ] as const) {
        act(() => input.focus());
        fireEvent.compositionStart(input);
        fireEvent.change(input, { target: { value: text } });
        fireEvent.compositionEnd(input);
        expect(onValueChange).toHaveBeenLastCalledWith(expected);
      }
      expect(probe().value).toEqual({ start: '2026-06-20', end: '2026-06-25' });
    });
  });

  describe('text direction', () => {
    const dayNamed = (dialog: HTMLElement, text: string) =>
      within(dialog).getByRole('button', { name: new RegExp(text) });

    it('lays the grid out right to left and swaps the arrows when the app asks for it', async () => {
      render(<Harness parts={parts} locale="en-US" dir="rtl" />);
      const dialog = await openCalendar();
      expect(
        screen
          .getByTestId(name === 'aria' ? 'date-range-picker-calendar' : 'calendar')
          .getAttribute('dir')
      ).toBe('rtl');
      const today = dayNamed(dialog, 'Monday, June 15, 2026');
      act(() => today.focus());
      fireEvent.keyDown(today, { key: 'ArrowLeft' });
      await waitFor(() =>
        expect(dayNamed(dialog, 'Tuesday, June 16, 2026').matches(':focus')).toBe(true)
      );
      fireEvent.keyDown(dayNamed(dialog, 'Tuesday, June 16, 2026'), { key: 'ArrowRight' });
      await waitFor(() =>
        expect(dayNamed(dialog, 'Monday, June 15, 2026').matches(':focus')).toBe(true)
      );
    });

    it('keeps the arrows of a left to right calendar', async () => {
      render(<Harness parts={parts} locale="en-US" dir="ltr" />);
      const dialog = await openCalendar();
      const today = dayNamed(dialog, 'Monday, June 15, 2026');
      act(() => today.focus());
      fireEvent.keyDown(today, { key: 'ArrowRight' });
      await waitFor(() =>
        expect(dayNamed(dialog, 'Tuesday, June 16, 2026').matches(':focus')).toBe(true)
      );
    });
  });

  describe('proposals, resets and rules that change', () => {
    const addDaysIso = (iso: string, days: number) => {
      const date = new Date(`${iso}T00:00:00Z`);
      date.setUTCDate(date.getUTCDate() + days);
      return date.toISOString().slice(0, 10);
    };

    it('proposes the same range again only as a new edit', () => {
      const onValueChange = vi.fn();
      render(
        <Harness
          parts={parts}
          locale="en-US"
          value={{ start: '2027-01-02', end: '2027-01-09' }}
          onValueChange={onValueChange}
        />
      );
      for (let attempt = 0; attempt < 2; attempt += 1) {
        type(startInput(), '01/08/2027');
        commitByBlur(startInput());
      }
      expect(onValueChange).toHaveBeenCalledTimes(2);
    });

    it('keeps both texts on the range of a parent that declines a preset, a range, clear or reset', async () => {
      const onValueChange = vi.fn();
      const start = '2027-01-02';
      const end = '2027-01-09';
      render(
        <form data-slot="form">
          <Harness
            parts={parts}
            locale="en-US"
            startName="a"
            endName="b"
            value={{ start, end }}
            defaultValue={{ start: '2026-12-01', end: '2026-12-31' }}
            onValueChange={onValueChange}
            presets={[
              {
                id: 'next',
                label: 'Next week',
                value: () => ({ start: '2027-01-11', end: '2027-01-17' }),
              },
            ]}
          />
        </form>
      );
      const form = screen.getByTestId('form') as HTMLFormElement;
      const expectUnchanged = () => {
        expect(startInput().value).toBe('01/02/2027');
        expect(endInput().value).toBe('01/09/2027');
        expect(probe().value).toEqual({ start, end });
        expect(new FormData(form).get('a')).toBe(start);
        expect(new FormData(form).get('b')).toBe(end);
      };
      let dialog = await openCalendar();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Next week' }));
      expect(onValueChange).toHaveBeenLastCalledWith({ start: '2027-01-11', end: '2027-01-17' });
      expectUnchanged();
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      dialog = await openCalendar();
      fireEvent.click(day(dialog, /Monday, January 18, 2027/));
      fireEvent.click(day(dialog, /Tuesday, January 19, 2027/));
      expect(onValueChange).toHaveBeenLastCalledWith({ start: '2027-01-18', end: '2027-01-19' });
      expectUnchanged();
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      fireEvent.click(screen.getByRole('button', { name: 'Clear dates' }));
      expect(onValueChange).toHaveBeenLastCalledWith({ start: null, end: null });
      expectUnchanged();
      act(() => form.reset());
      // The reset proposes the default, a new proposal, and the declined texts stay on the parent's.
      expect(onValueChange).toHaveBeenLastCalledWith({ start: '2026-12-01', end: '2026-12-31' });
      expectUnchanged();
    });

    it('starts a fresh range after the form resets in the middle of one', async () => {
      const onValueChange = vi.fn();
      render(
        <form data-slot="form">
          <Harness parts={parts} locale="en-US" onValueChange={onValueChange} />
        </form>
      );
      const form = screen.getByTestId('form') as HTMLFormElement;
      const dialog = await openCalendar();
      fireEvent.click(day(dialog, /Monday, June 15, 2026/));
      expect(probe().draft).toBe('2026-06-15');
      act(() => form.reset());
      await waitFor(() => expect(probe().draft).toBeNull());
      // The calendar forgot the click too: this one starts a range, it does not finish the old one.
      fireEvent.click(day(dialog, /Wednesday, June 17, 2026/));
      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog')).toBeTruthy();
      await waitFor(() => expect(probe().draft).toBe('2026-06-17'));
      fireEvent.click(day(dialog, /Thursday, June 18, 2026/));
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
        start: '2026-06-17',
        end: '2026-06-18',
      });
    });

    it('moves the reset to the new form when the form prop changes', () => {
      const props = {
        parts,
        locale: 'en-US',
        startName: 'a',
        endName: 'b',
        defaultValue: { start: '2026-12-01', end: '2026-12-31' },
      };
      const forms = (
        <>
          <form id="outside" data-slot="form" />
          <form id="other" data-slot="other" />
        </>
      );
      const { rerender } = render(
        <>
          {forms}
          <Harness {...props} form="outside" />
        </>
      );
      const other = screen.getByTestId('other') as HTMLFormElement;
      rerender(
        <>
          {forms}
          <Harness {...props} form="other" />
        </>
      );
      expect(startInput().form).toBe(other);
      type(startInput(), '01/01/2027');
      commitByBlur(startInput());
      expect(new FormData(other).get('a')).toBe('2027-01-01');
      act(() => other.reset());
      expect(startInput().value).toBe('12/01/2026');
      expect(new FormData(other).get('a')).toBe('2026-12-01');
      expect(new FormData(other).get('b')).toBe('2026-12-31');
    });

    it('resets the form that owns the picker now, even when its element is replaced or its id changes', () => {
      const props = {
        parts,
        locale: 'en-US',
        startName: 'a',
        endName: 'b',
        form: 'outside',
        defaultValue: { start: '2026-12-01', end: '2026-12-31' },
      };
      const { rerender } = render(
        <>
          <form key="one" id="outside" data-slot="form" />
          <Harness {...props} />
        </>
      );
      // A new element with the same id takes over the picker.
      rerender(
        <>
          <form key="two" id="outside" data-slot="form" />
          <Harness {...props} />
        </>
      );
      let owner = screen.getByTestId('form') as HTMLFormElement;
      expect(startInput().form).toBe(owner);
      type(startInput(), '01/01/2027');
      commitByBlur(startInput());
      expect(new FormData(owner).get('a')).toBe('2027-01-01');
      act(() => owner.reset());
      expect(startInput().value).toBe('12/01/2026');
      expect(new FormData(owner).get('a')).toBe('2026-12-01');
      // Another id moves the owner again.
      rerender(
        <>
          <form key="two" id="outside" data-slot="form" />
          <form key="three" id="third" data-slot="third" />
          <Harness {...props} form="third" />
        </>
      );
      owner = screen.getByTestId('third') as HTMLFormElement;
      type(endInput(), '01/10/2027');
      commitByBlur(endInput());
      expect(new FormData(owner).get('b')).toBe('2027-01-10');
      act(() => owner.reset());
      expect(endInput().value).toBe('12/31/2026');
      expect(new FormData(owner).get('b')).toBe('2026-12-31');
    });

    it('tells react-day-picker to scan for blocked days only when the app passes a rule', () => {
      if (name === 'aria') return;
      const seen: Array<boolean | undefined> = [];
      function Spy() {
        seen.push(useDateRangePickerDayPicker().excludeDisabled);
        return null;
      }
      const { rerender } = render(
        <Harness parts={parts} locale="en-US">
          <Spy />
        </Harness>
      );
      expect(seen.at(-1)).toBe(false);
      rerender(
        <Harness parts={parts} locale="en-US" isDateDisabled={() => false}>
          <Spy />
        </Harness>
      );
      expect(seen.at(-1)).toBe(true);
    });

    it('checks the days again when the isDateDisabled function changes with the calendar open', async () => {
      const onValueChange = vi.fn();
      const blackout = (iso: string) => iso === '2026-06-17';
      type Rule = ((iso: string) => boolean) | undefined;
      const control: { setRule: (rule: Rule) => void } = { setRule: () => {} };
      function Swap() {
        const [rule, setRule] = useState<Rule>(() => blackout);
        useEffect(() => {
          control.setRule = (next) => setRule(() => next);
        }, []);
        return (
          <Harness
            parts={parts}
            locale="en-US"
            isDateDisabled={rule}
            onValueChange={onValueChange}
          />
        );
      }
      render(<Swap />);
      const dialog = await openCalendar();
      fireEvent.click(day(dialog, /Monday, June 15, 2026/));
      // Base UI and Radix disable the days past the blackout, and React Aria does within its reach.
      await waitFor(() => expect(isBlocked(dialog, /Thursday, June 18, 2026/)).toBe(true));
      act(() => control.setRule(undefined));
      await waitFor(() => expect(isBlocked(dialog, /Thursday, June 18, 2026/)).toBe(false));
      // A rule that arrives after the click blocks the days past it, or refuses the range.
      act(() => control.setRule((iso: string) => iso === '2026-06-24'));
      await waitFor(() => expect(isBlocked(dialog, /Thursday, June 25, 2026/)).toBe(true));
      expect(isBlocked(dialog, /Thursday, June 18, 2026/)).toBe(false);
      fireEvent.click(day(dialog, /Thursday, June 18, 2026/));
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
        start: '2026-06-15',
        end: '2026-06-18',
      });
    });

    it('accepts presets up to the cap, counting both ends, and refuses longer ones before the rule runs', async () => {
      const start = '2026-01-01';
      const preset = (days: number) => ({
        id: `p${days}`,
        label: `${days} days`,
        value: () => ({ start, end: addDaysIso(start, days - 1) }),
      });
      const rule = vi.fn(() => false);
      const presets = [preset(3659), preset(3660), preset(3661), preset(3662)];
      render(<Harness parts={parts} locale="en-US" presets={presets} isDateDisabled={rule} />);
      const dialog = await openCalendar();
      const blocked = (label: string) => {
        const button = within(dialog).getByRole('button', { name: label });
        return button.hasAttribute('disabled') || button.getAttribute('aria-disabled') === 'true';
      };
      expect(blocked('3659 days')).toBe(false);
      expect(blocked('3660 days')).toBe(false);
      expect(blocked('3661 days')).toBe(true);
      expect(blocked('3662 days')).toBe(true);
      // Two scans of about 3,660 days, plus the days the calendar draws. The longer ones add no scan.
      expect(rule.mock.calls.length).toBeLessThan(2 * 3660 + 400);
      // An oversize preset does not even reach the rule with its ends.
      expect(rule.mock.calls.flat()).not.toContain(addDaysIso(start, 3660));
      expect(rule.mock.calls.flat()).not.toContain(addDaysIso(start, 3661));
    });

    it('does not run the rule again on a render that changes nothing for the presets', async () => {
      const rule = vi.fn(() => false);
      const presets = [
        {
          id: 'a',
          label: 'Almost ten years',
          value: () => ({ start: '2026-01-01', end: '2035-12-01' }),
        },
        {
          id: 'b',
          label: 'Almost ten years later',
          value: () => ({ start: '2026-02-01', end: '2036-01-01' }),
        },
      ];
      const props = { parts, locale: 'en-US', presets, isDateDisabled: rule } as const;
      const { rerender } = render(<Harness {...props} />);
      await openCalendar();
      const calls = rule.mock.calls.length;
      expect(calls).toBeGreaterThan(3000);
      rerender(<Harness {...props} />);
      rerender(<Harness {...props} />);
      // The calendar asks about its own days again, a scan of a preset is thousands of calls.
      expect(rule.mock.calls.length - calls).toBeLessThan(400);
    });

    it('scans nothing for a preset or a draft when the app passes no rule', async () => {
      const presets = [
        {
          id: 'long',
          label: 'Ten years',
          value: () => ({ start: '2026-01-01', end: '2036-01-01' }),
        },
        { id: 'huge', label: 'Century', value: () => ({ start: '2000-01-01', end: '2100-01-01' }) },
      ];
      const onValueChange = vi.fn();
      const started = performance.now();
      render(
        <Harness parts={parts} locale="en-US" presets={presets} onValueChange={onValueChange} />
      );
      const dialog = await openCalendar();
      const enabled = (label: string) =>
        within(dialog).getByRole('button', { name: label }).getAttribute('aria-disabled') !==
          'true' && !within(dialog).getByRole('button', { name: label }).hasAttribute('disabled');
      expect(enabled('Ten years')).toBe(true);
      expect(enabled('Century')).toBe(true);
      // A draft leaves every other day enabled, near and far.
      fireEvent.click(day(dialog, /Monday, June 15, 2026/));
      expect(isBlocked(dialog, /Tuesday, June 30, 2026/)).toBe(false);
      fireEvent.click(day(dialog, /Tuesday, June 30, 2026/));
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
        start: '2026-06-15',
        end: '2026-06-30',
      });
      expect(performance.now() - started).toBeLessThan(5000);
    });
  });

  describe('page and locale directions', () => {
    it('moves the arrows with the rendered grid on a right to left page', async () => {
      document.documentElement.dir = 'rtl';
      try {
        render(<Harness parts={parts} locale="en-US" />);
        const dialog = await openCalendar();
        const dayNamed = (text: string) =>
          within(dialog).getByRole('button', { name: new RegExp(text) });
        expect(
          screen
            .getByTestId(name === 'aria' ? 'date-range-picker-calendar' : 'calendar')
            .getAttribute('dir')
        ).toBe('rtl');
        const today = dayNamed('Monday, June 15, 2026');
        act(() => today.focus());
        fireEvent.keyDown(today, { key: 'ArrowLeft' });
        await waitFor(() =>
          expect(dayNamed('Tuesday, June 16, 2026').matches(':focus')).toBe(true)
        );
        fireEvent.keyDown(dayNamed('Tuesday, June 16, 2026'), { key: 'ArrowRight' });
        await waitFor(() => expect(dayNamed('Monday, June 15, 2026').matches(':focus')).toBe(true));
      } finally {
        document.documentElement.dir = '';
      }
    });
  });

  describe('server rendering', () => {
    it('renders the texts, no calendar and no clock-dependent markup on the server', () => {
      const html = toHtml(
        <Harness
          parts={parts}
          defaultOpen
          defaultValue={{ start: '2026-12-01', end: '2026-12-31' }}
          locale="es-ES"
        />
      );
      expect(html).toContain('01/12/2026');
      expect(html).toContain('31/12/2026');
      expect(html).not.toContain('role="grid"');
      expect(html).not.toContain('Today');
    });

    it('hydrates an open picker without a hydration warning or console error', async () => {
      const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
      const tree = (
        <Harness
          parts={parts}
          defaultOpen
          defaultValue={{ start: '2026-12-01', end: '2026-12-31' }}
          locale="es-ES"
        />
      );
      const container = document.createElement('div');
      container.innerHTML = toHtml(tree);
      document.body.append(container);
      let root: ReturnType<typeof hydrateRoot> | undefined;
      await act(async () => {
        root = hydrateRoot(container, tree);
      });
      expect((await screen.findAllByRole('grid')).length).toBeGreaterThan(0);
      expect(errors).not.toHaveBeenCalled();
      await act(async () => root?.unmount());
      container.remove();
      errors.mockRestore();
    });
  });
});
