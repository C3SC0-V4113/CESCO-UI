import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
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

describe.each([
  ['base', BasePhone, BasePassword, BaseMulti],
  ['radix', RadixPhone, RadixPassword, RadixMulti],
  ['aria', AriaPhone, AriaPassword, AriaMulti],
] as const)('%s base', (base, phone, password, multi) => {
  describe.each(cases)('$library $component', ({ component, load }) => {
    it('validates and submits the controlled value', async () => {
      vi.resetModules();
      vi.doMock('@/registry/bases/base/phone-input/phone-input', () => phone);
      vi.doMock('@/registry/bases/base/password-input/password-input', () => password);
      vi.doMock('@/registry/bases/base/multi-select/multi-select', () => multi);
      const Example = (await load()).default;
      render(<Example />);
      const label =
        component === 'phone' ? 'Phone number' : component === 'password' ? 'Password' : 'Teams';
      const control = screen.getByLabelText(label, { exact: true });
      const submit = screen.getByRole('button', { name: 'Submit' });
      fireEvent.click(submit);
      await waitFor(() => expect(control.getAttribute('aria-invalid')).toBe('true'));
      expect(screen.getByRole('alert', { hidden: true })).toBeTruthy();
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
      await waitFor(() =>
        expect(screen.getByLabelText('Submitted values').textContent).toContain(
          component === 'phone'
            ? '+12025550123'
            : component === 'password'
              ? '13 characters'
              : 'design'
        )
      );
    });
  });
});
