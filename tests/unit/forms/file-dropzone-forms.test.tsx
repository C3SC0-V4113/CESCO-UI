import { act, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import * as AriaDropzone from '@/registry/bases/aria/file-dropzone/file-dropzone';
import * as BaseDropzone from '@/registry/bases/base/file-dropzone/file-dropzone';
import * as RadixDropzone from '@/registry/bases/radix/file-dropzone/file-dropzone';

const libraries = {
  'react-hook-form': () => import('@/app/forms/_examples/react-hook-form/file-dropzone'),
  'tanstack-form': () => import('@/app/forms/_examples/tanstack-form/file-dropzone'),
  formisch: () => import('@/app/forms/_examples/formisch/file-dropzone'),
};

const file = (name: string) => new File(['x'], name, { type: 'application/pdf' });
// The file chooser is hidden and unnamed, so it is captured when the Browse button opens it.
const chooser = () => {
  const spy = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
  try {
    fireEvent.click(screen.getByTestId('file-dropzone-trigger'));
    return spy.mock.contexts[0] as HTMLInputElement;
  } finally {
    spy.mockRestore();
  }
};
const choose = (...files: File[]) => fireEvent.change(chooser(), { target: { files } });

beforeAll(() => configure({ testIdAttribute: 'data-slot' }));
afterAll(() => configure({ testIdAttribute: 'data-testid' }));

describe.each([
  ['base', BaseDropzone],
  ['radix', RadixDropzone],
  ['aria', AriaDropzone],
] as const)('%s base', (_base, dropzone) => {
  describe.each(Object.entries(libraries))('%s file dropzone', (_library, load) => {
    async function setup() {
      vi.resetModules();
      vi.doMock('@/registry/bases/base/file-dropzone/file-dropzone', () => dropzone);
      const Example = (await load()).default;
      render(<Example />);
      const browse = screen.getByRole('button', { name: 'Browse files' });
      const submit = screen.getByRole('button', { name: 'Submit' }) as HTMLButtonElement;
      return { browse, submit, nativeForm: submit.form! };
    }

    it('reports an empty value as invalid, focuses Browse, and links the error', async () => {
      const { browse, submit } = await setup();
      fireEvent.click(submit);
      await waitFor(() => expect(browse.getAttribute('aria-invalid')).toBe('true'));
      const error = screen.getByRole('alert', { hidden: true });
      expect(error.textContent).toContain('Attach at least one file.');
      expect(browse.getAttribute('aria-describedby')?.split(' ')).toContain(error.id);
      await waitFor(() => expect(browse).toHaveFocus());
      expect(screen.queryByLabelText('Submitted values')).toBeNull();
    });

    it('submits the actual File array', async () => {
      const { browse, submit } = await setup();
      choose(file('a.pdf'), file('b.pdf'));
      expect(screen.getAllByRole('listitem')).toHaveLength(2);
      fireEvent.click(submit);
      await waitFor(() =>
        expect(screen.getByLabelText('Submitted values').textContent).toBe('Submitted a.pdf, b.pdf')
      );
      expect(browse.getAttribute('aria-invalid')).not.toBe('true');
    });

    it('rejects more than three files without touching the form value', async () => {
      const { submit } = await setup();
      choose(file('a.pdf'), file('b.pdf'), file('c.pdf'), file('d.pdf'));
      expect(
        within(screen.getByRole('list', { name: 'Selected files' })).getAllByRole('listitem')
      ).toHaveLength(3);
      expect(screen.getByTestId('file-dropzone-errors').textContent).toContain(
        'd.pdf was not added'
      );
      fireEvent.click(submit);
      await waitFor(() =>
        expect(screen.getByLabelText('Submitted values').textContent).toBe(
          'Submitted a.pdf, b.pdf, c.pdf'
        )
      );
    });

    it('empties the list and the value on a form reset', async () => {
      const { submit, nativeForm } = await setup();
      choose(file('a.pdf'));
      expect(screen.getAllByRole('listitem')).toHaveLength(1);
      act(() => nativeForm.reset());
      await waitFor(() => expect(screen.queryAllByRole('listitem')).toHaveLength(0));
      fireEvent.click(submit);
      await waitFor(() =>
        expect(screen.getByRole('alert', { hidden: true }).textContent).toContain(
          'Attach at least one file.'
        )
      );
    });
  });
});
