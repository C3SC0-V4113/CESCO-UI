import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import * as AriaRange from '@/registry/bases/aria/date-range-picker/date-range-picker';
import * as BaseRange from '@/registry/bases/base/date-range-picker/date-range-picker';
import * as RadixRange from '@/registry/bases/radix/date-range-picker/date-range-picker';

const libraries = {
  'react-hook-form': () => import('@/app/forms/_examples/react-hook-form/date-range-picker'),
  'tanstack-form': () => import('@/app/forms/_examples/tanstack-form/date-range-picker'),
  formisch: () => import('@/app/forms/_examples/formisch/date-range-picker'),
};

const messages = {
  empty: 'Choose the trip dates.',
  partial: 'Choose both a start and an end date.',
  order: 'The end date must be on or after the start date.',
  late: 'Choose dates in 2026 or earlier.',
};

describe.each([
  ['base', BaseRange],
  ['radix', RadixRange],
  ['aria', AriaRange],
] as const)('%s date range picker in forms', (_base, range) => {
  describe.each(Object.entries(libraries))('%s', (_library, load) => {
    async function setup() {
      vi.resetModules();
      vi.doMock('@/registry/bases/base/date-range-picker/date-range-picker', () => range);
      const Example = (await load()).default;
      render(<Example />);
      return {
        start: screen.getByLabelText('Start date', { exact: true }) as HTMLInputElement,
        end: screen.getByLabelText('End date', { exact: true }) as HTMLInputElement,
        submit: screen.getByRole('button', { name: 'Submit' }),
      };
    }
    const error = () => screen.getByRole('alert', { hidden: true });

    it('reports an empty range, a partial range and a wrong order on both inputs', async () => {
      const { start, end, submit } = await setup();
      fireEvent.click(submit);
      await waitFor(() => expect(error().textContent).toContain(messages.empty));
      const id = error().id;
      for (const input of [start, end]) {
        expect(input.getAttribute('aria-invalid')).toBe('true');
        expect(input.getAttribute('aria-describedby')?.split(' ')).toContain(id);
      }
      fireEvent.change(start, { target: { value: '2026-06-20' } });
      fireEvent.click(submit);
      await waitFor(() => expect(error().textContent).toContain(messages.partial));
      fireEvent.change(end, { target: { value: '2026-06-10' } });
      fireEvent.click(submit);
      await waitFor(() => expect(error().textContent).toContain(messages.order));
      fireEvent.change(end, { target: { value: '2027-01-01' } });
      fireEvent.click(submit);
      await waitFor(() => expect(error().textContent).toContain(messages.late));
      expect(screen.queryByLabelText('Submitted values')).toBeNull();
    });

    it('submits a valid range and the hidden inputs carry both ISO dates', async () => {
      const { start, end, submit } = await setup();
      fireEvent.change(start, { target: { value: '2026-06-15' } });
      fireEvent.change(end, { target: { value: '2026-06-20' } });
      const form = (submit as HTMLButtonElement).form!;
      expect(new FormData(form).get('trip-start')).toBe('2026-06-15');
      expect(new FormData(form).get('trip-end')).toBe('2026-06-20');
      fireEvent.click(submit);
      await waitFor(() =>
        expect(screen.getByLabelText('Submitted values').textContent).toBe(
          'Trip dates submitted (2026-06-15 to 2026-06-20)'
        )
      );
    });
  });
});
