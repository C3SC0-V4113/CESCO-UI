import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import * as AriaMulti from '@/registry/bases/aria/multi-select/multi-select';
import * as AriaPassword from '@/registry/bases/aria/password-input/password-input';
import * as AriaPhone from '@/registry/bases/aria/phone-input/phone-input';
import * as BaseMulti from '@/registry/bases/base/multi-select/multi-select';
import * as BasePassword from '@/registry/bases/base/password-input/password-input';
import * as BasePhone from '@/registry/bases/base/phone-input/phone-input';
import * as RadixMulti from '@/registry/bases/radix/multi-select/multi-select';
import * as RadixPassword from '@/registry/bases/radix/password-input/password-input';
import * as RadixPhone from '@/registry/bases/radix/phone-input/phone-input';

const libraries = {
  'react-hook-form': {
    phone: () => import('@/app/forms/_examples/react-hook-form/phone-input'),
    password: () => import('@/app/forms/_examples/react-hook-form/password-input'),
    teams: () => import('@/app/forms/_examples/react-hook-form/multi-select'),
  },
  'tanstack-form': {
    phone: () => import('@/app/forms/_examples/tanstack-form/phone-input'),
    password: () => import('@/app/forms/_examples/tanstack-form/password-input'),
    teams: () => import('@/app/forms/_examples/tanstack-form/multi-select'),
  },
  formisch: {
    phone: () => import('@/app/forms/_examples/formisch/phone-input'),
    password: () => import('@/app/forms/_examples/formisch/password-input'),
    teams: () => import('@/app/forms/_examples/formisch/multi-select'),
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

describe.each([
  ['base', BasePhone, BasePassword, BaseMulti],
  ['radix', RadixPhone, RadixPassword, RadixMulti],
  ['aria', AriaPhone, AriaPassword, AriaMulti],
] as const)('%s base', (base, phone, password, multi) => {
  describe.each(cases)('$library $component', ({ library, component, load }) => {
    it('validates and submits the controlled value', async () => {
      vi.resetModules();
      vi.doMock('@/registry/bases/base/phone-input/phone-input', () => phone);
      vi.doMock('@/registry/bases/base/password-input/password-input', () => password);
      vi.doMock('@/registry/bases/base/multi-select/multi-select', () => multi);
      const Example = (await load()).default;
      render(<Example />);
      const label =
        component === 'phone' ? 'Phone number' : component === 'password' ? 'Password' : 'Teams';
      const control =
        component === 'teams'
          ? screen.getByRole('combobox', { name: 'Teams' })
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
      expect(error.textContent).toContain(
        component === 'phone'
          ? 'Phone number is required.'
          : component === 'password'
            ? 'Use at least 12 characters.'
            : 'Select at least one team.'
      );
      expect(screen.queryByLabelText('Submitted values')).toBeNull();
      expect(onReset).not.toHaveBeenCalled();
      if (component === 'teams') {
        act(() => control.focus());
        if (base === 'aria') {
          fireEvent.change(control, { target: { value: 'Design' } });
        } else {
          fireEvent.input(control, { target: { value: 'Design' }, inputType: 'insertText' });
        }
        fireEvent.click(await screen.findByRole('option', { name: 'Design' }));
        fireEvent.keyDown(control, { key: 'Escape' });
      } else {
        fireEvent.change(control, {
          target: { value: component === 'phone' ? '2025550123' : 'password12345' },
        });
      }
      fireEvent.click(submit);
      await waitFor(() => {
        const result = screen.getByLabelText('Submitted values').textContent!;
        const actual = component === 'password' ? result : JSON.parse(result);
        const expected =
          component === 'phone'
            ? { phone: '+12025550123' }
            : component === 'teams'
              ? { teams: ['design'] }
              : 'Password submitted (13 characters)';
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
      const control =
        component === 'teams'
          ? screen.getByRole('combobox', { name: 'Teams' })
          : screen.getByLabelText(component === 'phone' ? 'Phone number' : 'Password', {
              exact: true,
            });
      fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
      await waitFor(() => expect(control).toHaveFocus());
    });
  }
);

describe.each(cases.filter(({ component }) => component !== 'teams'))(
  '$library $component stale success',
  ({ component, load }) => {
    it('clears the success message after an invalid submit', async () => {
      vi.resetModules();
      const Example = (await load()).default;
      render(<Example />);
      const control = screen.getByLabelText(component === 'phone' ? 'Phone number' : 'Password', {
        exact: true,
      });
      const status = screen.getByRole('status', { name: 'Form status' });
      const submit = screen.getByRole('button', { name: 'Submit' });
      fireEvent.change(control, {
        target: { value: component === 'phone' ? '2025550123' : 'password12345' },
      });
      fireEvent.click(submit);
      await waitFor(() => expect(status.textContent).toContain('submission 1'));
      fireEvent.change(control, { target: { value: '1' } });
      fireEvent.click(submit);
      await waitFor(() => expect(status.textContent).toBe(''));
      expect(screen.queryByLabelText('Submitted values')).toBeNull();
    });
  }
);

describe.each(cases.filter(({ component }) => component === 'teams'))(
  '$library teams stale success',
  ({ load }) => {
    it('clears the success message after an invalid submit', async () => {
      vi.resetModules();
      vi.doUnmock('@/registry/bases/base/multi-select/multi-select');
      const Example = (await load()).default;
      render(<Example />);
      const control = screen.getByRole('combobox', { name: 'Teams' });
      const status = screen.getByRole('status', { name: 'Form status' });
      const submit = screen.getByRole('button', { name: 'Submit' });
      act(() => control.focus());
      fireEvent.input(control, { target: { value: 'Design' }, inputType: 'insertText' });
      fireEvent.click(await screen.findByRole('option', { name: 'Design' }));
      fireEvent.keyDown(control, { key: 'Escape' });
      fireEvent.click(submit);
      await waitFor(() => expect(status.textContent).toContain('submission 1'));
      fireEvent.click(screen.getByRole('button', { name: 'Remove Design' }));
      fireEvent.click(submit);
      await waitFor(() => expect(status.textContent).toBe(''));
      expect(screen.queryByLabelText('Submitted values')).toBeNull();
    });
  }
);
