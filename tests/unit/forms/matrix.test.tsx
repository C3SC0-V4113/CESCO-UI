import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import * as AriaDate from '@/registry/bases/aria/date-picker/date-picker';
import * as AriaLabel from '@/registry/bases/aria/label-picker/label-picker';
import * as AriaMoney from '@/registry/bases/aria/money-field/money-field';
import * as AriaMulti from '@/registry/bases/aria/multi-select/multi-select';
import * as AriaNumber from '@/registry/bases/aria/number-field/number-field';
import * as AriaPassword from '@/registry/bases/aria/password-input/password-input';
import * as AriaPhone from '@/registry/bases/aria/phone-input/phone-input';
import * as BaseDate from '@/registry/bases/base/date-picker/date-picker';
import * as BaseLabel from '@/registry/bases/base/label-picker/label-picker';
import * as BaseMoney from '@/registry/bases/base/money-field/money-field';
import * as BaseMulti from '@/registry/bases/base/multi-select/multi-select';
import * as BaseNumber from '@/registry/bases/base/number-field/number-field';
import * as BasePassword from '@/registry/bases/base/password-input/password-input';
import * as BasePhone from '@/registry/bases/base/phone-input/phone-input';
import * as RadixDate from '@/registry/bases/radix/date-picker/date-picker';
import * as RadixLabel from '@/registry/bases/radix/label-picker/label-picker';
import * as RadixMoney from '@/registry/bases/radix/money-field/money-field';
import * as RadixMulti from '@/registry/bases/radix/multi-select/multi-select';
import * as RadixNumber from '@/registry/bases/radix/number-field/number-field';
import * as RadixPassword from '@/registry/bases/radix/password-input/password-input';
import * as RadixPhone from '@/registry/bases/radix/phone-input/phone-input';

const libraries = {
  'react-hook-form': {
    phone: () => import('@/app/forms/_examples/react-hook-form/phone-input'),
    password: () => import('@/app/forms/_examples/react-hook-form/password-input'),
    teams: () => import('@/app/forms/_examples/react-hook-form/multi-select'),
    labels: () => import('@/app/forms/_examples/react-hook-form/label-picker'),
    number: () => import('@/app/forms/_examples/react-hook-form/number-field'),
    money: () => import('@/app/forms/_examples/react-hook-form/money-field'),
    date: () => import('@/app/forms/_examples/react-hook-form/date-picker'),
  },
  'tanstack-form': {
    phone: () => import('@/app/forms/_examples/tanstack-form/phone-input'),
    password: () => import('@/app/forms/_examples/tanstack-form/password-input'),
    teams: () => import('@/app/forms/_examples/tanstack-form/multi-select'),
    labels: () => import('@/app/forms/_examples/tanstack-form/label-picker'),
    number: () => import('@/app/forms/_examples/tanstack-form/number-field'),
    money: () => import('@/app/forms/_examples/tanstack-form/money-field'),
    date: () => import('@/app/forms/_examples/tanstack-form/date-picker'),
  },
  formisch: {
    phone: () => import('@/app/forms/_examples/formisch/phone-input'),
    password: () => import('@/app/forms/_examples/formisch/password-input'),
    teams: () => import('@/app/forms/_examples/formisch/multi-select'),
    labels: () => import('@/app/forms/_examples/formisch/label-picker'),
    number: () => import('@/app/forms/_examples/formisch/number-field'),
    money: () => import('@/app/forms/_examples/formisch/money-field'),
    date: () => import('@/app/forms/_examples/formisch/date-picker'),
  },
};

const cases = Object.entries(libraries).flatMap(([library, components]) =>
  Object.entries(components).map(([component, load]) => ({ library, component, load }))
);

async function verifyReset(nativeForm: HTMLFormElement, onReset: ReturnType<typeof vi.fn>) {
  expect(onReset).not.toHaveBeenCalled();
  expect(new FormData(nativeForm).getAll('teams')).toEqual(['design']);
  act(() => nativeForm.reset());
  await waitFor(() => expect(new FormData(nativeForm).getAll('teams')).toEqual([]));
}

const labels = {
  phone: 'Phone number',
  password: 'Password',
  teams: 'Teams',
  labels: 'Labels',
  number: 'Quantity',
  money: 'Amount',
  date: 'Due date',
} as const;
const requiredMessages = {
  phone: 'Phone number is required.',
  password: 'Use at least 12 characters.',
  teams: 'Select at least one team.',
  labels: 'Select at least one label.',
  number: 'Quantity is required.',
  money: 'Amount is required.',
  date: 'Due date is required.',
} as const;
const validInputs = {
  phone: '2025550123',
  password: 'password12345',
  number: '12',
  money: '12.34',
  date: '2026-06-15',
};
const invalidInputs = {
  phone: '1',
  password: '1',
  number: '150',
  money: '20000',
  date: '2030-01-01',
};
type TextComponent = keyof typeof validInputs;
type Component = keyof typeof labels;
const pickers = {
  teams: { option: 'Design', value: 'design' },
  labels: { option: 'Bug', value: 'bug' },
} as const;
const isPicker = (component: string): component is keyof typeof pickers =>
  Object.hasOwn(pickers, component);

describe.each([
  ['base', BasePhone, BasePassword, BaseMulti, BaseNumber, BaseMoney, BaseLabel, BaseDate],
  ['radix', RadixPhone, RadixPassword, RadixMulti, RadixNumber, RadixMoney, RadixLabel, RadixDate],
  ['aria', AriaPhone, AriaPassword, AriaMulti, AriaNumber, AriaMoney, AriaLabel, AriaDate],
] as const)('%s base', (base, phone, password, multi, number, money, labelPicker, date) => {
  describe.each(cases)('$library $component', ({ library, component, load }) => {
    it('validates and submits the controlled value', async () => {
      vi.resetModules();
      vi.doMock('@/registry/bases/base/phone-input/phone-input', () => phone);
      vi.doMock('@/registry/bases/base/password-input/password-input', () => password);
      vi.doMock('@/registry/bases/base/multi-select/multi-select', () => multi);
      vi.doMock('@/registry/bases/base/number-field/number-field', () => number);
      vi.doMock('@/registry/bases/base/money-field/money-field', () => money);
      vi.doMock('@/registry/bases/base/label-picker/label-picker', () => labelPicker);
      vi.doMock('@/registry/bases/base/date-picker/date-picker', () => date);
      const Example = (await load()).default;
      render(<Example />);
      const label = labels[component as Component];
      const control = isPicker(component)
        ? screen.getByRole('combobox', { name: label })
        : screen.getByLabelText(label, { exact: true });
      const submit = screen.getByRole('button', { name: 'Submit' }) as HTMLButtonElement;
      const nativeForm = submit.form!;
      const onReset = vi.fn();
      nativeForm.addEventListener('reset', onReset);
      const status = screen.getByRole('status', { name: 'Form status' });
      expect(status.textContent).toBe('');
      fireEvent.click(submit);
      await waitFor(() => expect(control.getAttribute('aria-invalid')).toBe('true'));
      expect(status.textContent).toBe('');
      const error = screen.getByRole('alert', { hidden: true });
      expect(control.getAttribute('aria-describedby')?.split(' ')).toContain(error.id);
      expect(error.textContent).toContain(requiredMessages[component as Component]);
      expect(screen.queryByLabelText('Submitted values')).toBeNull();
      expect(onReset).not.toHaveBeenCalled();
      if (isPicker(component)) {
        const { option } = pickers[component];
        act(() => control.focus());
        if (base === 'aria') {
          fireEvent.change(control, { target: { value: option } });
        } else {
          fireEvent.input(control, { target: { value: option }, inputType: 'insertText' });
        }
        fireEvent.click(await screen.findByRole('option', { name: option }));
        fireEvent.keyDown(control, { key: 'Escape' });
      } else {
        fireEvent.change(control, { target: { value: validInputs[component as TextComponent] } });
        // Aria commits on blur.
        fireEvent.blur(control);
      }
      fireEvent.click(submit);
      const plainText = {
        password: 'Password submitted (13 characters)',
        number: 'Quantity submitted (12)',
        money: 'Amount submitted (1234 cents)',
        date: 'Due date submitted (2026-06-15)',
      };
      await waitFor(() => {
        const result = screen.getByLabelText('Submitted values').textContent!;
        const actual = component in plainText ? result : JSON.parse(result);
        const expected =
          component === 'phone'
            ? { phone: '+12025550123' }
            : isPicker(component)
              ? { [component]: [pickers[component].value] }
              : plainText[component as keyof typeof plainText];
        expect(actual).toEqual(expected);
      });
      expect(status.isConnected).toBe(true);
      expect(status.textContent).toContain('submission 1');
      expect(status.textContent).not.toContain('password12345');
      fireEvent.click(submit);
      await waitFor(() => expect(status.textContent).toContain('submission 2'));
      expect(within(status).queryByLabelText('Submitted values')).toBeNull();
      if (library === 'tanstack-form' && component === 'teams') {
        await verifyReset(nativeForm, onReset);
      }
    });
  });
});

describe.each(cases.filter(({ library }) => library === 'tanstack-form'))(
  'tanstack-form $component focus',
  ({ component, load }) => {
    it('focuses the first invalid field after an invalid submit', async () => {
      vi.resetModules();
      const Example = (await load()).default;
      render(<Example />);
      const control = isPicker(component)
        ? screen.getByRole('combobox', { name: labels[component] })
        : screen.getByLabelText(labels[component as TextComponent], { exact: true });
      fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
      await waitFor(() => expect(control).toHaveFocus());
    });
  }
);

describe.each(cases.filter(({ component }) => !isPicker(component)))(
  '$library $component stale success',
  ({ component, load }) => {
    it('clears the success message after an invalid submit', async () => {
      vi.resetModules();
      const Example = (await load()).default;
      render(<Example />);
      const control = screen.getByLabelText(labels[component as TextComponent], { exact: true });
      const status = screen.getByRole('status', { name: 'Form status' });
      const submit = screen.getByRole('button', { name: 'Submit' });
      fireEvent.change(control, { target: { value: validInputs[component as TextComponent] } });
      fireEvent.blur(control);
      fireEvent.click(submit);
      await waitFor(() => expect(status.textContent).toContain('submission 1'));
      fireEvent.change(control, { target: { value: invalidInputs[component as TextComponent] } });
      fireEvent.blur(control);
      fireEvent.click(submit);
      await waitFor(() => expect(status.textContent).toBe(''));
      expect(screen.queryByLabelText('Submitted values')).toBeNull();
    });
  }
);

describe.each(cases.filter(({ component }) => isPicker(component)))(
  '$library $component stale success',
  ({ component, load }) => {
    it('clears the success message after an invalid submit', async () => {
      vi.resetModules();
      vi.doUnmock('@/registry/bases/base/multi-select/multi-select');
      vi.doUnmock('@/registry/bases/base/label-picker/label-picker');
      const Example = (await load()).default;
      render(<Example />);
      const { option } = pickers[component as keyof typeof pickers];
      const control = screen.getByRole('combobox', { name: labels[component as Component] });
      const status = screen.getByRole('status', { name: 'Form status' });
      const submit = screen.getByRole('button', { name: 'Submit' });
      act(() => control.focus());
      fireEvent.input(control, { target: { value: option }, inputType: 'insertText' });
      fireEvent.click(await screen.findByRole('option', { name: option }));
      fireEvent.keyDown(control, { key: 'Escape' });
      fireEvent.click(submit);
      await waitFor(() => expect(status.textContent).toContain('submission 1'));
      fireEvent.click(screen.getByRole('button', { name: `Remove ${option}` }));
      fireEvent.click(submit);
      await waitFor(() => expect(status.textContent).toBe(''));
      expect(screen.queryByLabelText('Submitted values')).toBeNull();
    });
  }
);
