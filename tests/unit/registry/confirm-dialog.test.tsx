import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StrictMode, useEffect, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import * as ariaApi from '@/registry/bases/aria/confirm-dialog/confirm-dialog';
import * as baseApi from '@/registry/bases/base/confirm-dialog/confirm-dialog';
import * as radixApi from '@/registry/bases/radix/confirm-dialog/confirm-dialog';

// Every base exports the same component names. Their props differ only in base specific extras.
type Api = typeof baseApi;
const bases = [
  ['base', baseApi],
  ['radix', radixApi],
  ['aria', ariaApi],
] as unknown as (readonly [string, Api])[];

function press(element: HTMLElement) {
  element.focus();
  fireEvent.pointerDown(element, { button: 0 });
  fireEvent.pointerUp(element, { button: 0 });
  fireEvent.click(element);
}

function escape() {
  fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape', code: 'Escape' });
}

// React Aria exposes its own pending state (aria-disabled and data-pending) instead of aria-busy.
function isBusy(element: HTMLElement) {
  return element.getAttribute('aria-busy') === 'true' || element.hasAttribute('data-pending');
}

function deferred<T = void>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve;
    reject = promiseReject;
  });
  return { promise, resolve, reject };
}

function Declarative({
  api,
  onConfirm,
  onOpenChange,
  hasBody = false,
}: {
  api: Api;
  onConfirm?: () => void | boolean | Promise<void | boolean>;
  onOpenChange?: (open: boolean) => void;
  hasBody?: boolean;
}) {
  const {
    ConfirmDialog,
    ConfirmDialogAction,
    ConfirmDialogBody,
    ConfirmDialogCancel,
    ConfirmDialogContent,
    ConfirmDialogDescription,
    ConfirmDialogError,
    ConfirmDialogFooter,
    ConfirmDialogHeader,
    ConfirmDialogTitle,
    ConfirmDialogTrigger,
  } = api;

  return (
    <ConfirmDialog onOpenChange={onOpenChange} pendingLabel="Deleting…">
      <ConfirmDialogTrigger>Delete</ConfirmDialogTrigger>
      <ConfirmDialogContent>
        <ConfirmDialogHeader>
          <ConfirmDialogTitle>Delete item?</ConfirmDialogTitle>
          <ConfirmDialogDescription>This cannot be undone.</ConfirmDialogDescription>
        </ConfirmDialogHeader>
        {hasBody ? (
          <ConfirmDialogBody>
            {({ pending }) => <span>{pending ? 'body pending' : 'body idle'}</span>}
          </ConfirmDialogBody>
        ) : null}
        <ConfirmDialogError />
        <ConfirmDialogFooter>
          <ConfirmDialogCancel>Keep</ConfirmDialogCancel>
          <ConfirmDialogAction variant="destructive" onConfirm={onConfirm}>
            Remove
          </ConfirmDialogAction>
        </ConfirmDialogFooter>
      </ConfirmDialogContent>
    </ConfirmDialog>
  );
}

function openDialog() {
  const trigger = screen.getByRole('button', { name: 'Delete' });
  press(trigger);
  return trigger;
}

const dialogQuery = () => screen.queryByRole('alertdialog');

describe.each(bases)('%s confirm dialog', (base, api) => {
  it('links the dialog to its description', async () => {
    render(<Declarative api={api} />);
    openDialog();

    const dialog = await screen.findByRole('alertdialog');
    const description = screen.getByText('This cannot be undone.');
    expect(description.id).toBeTruthy();
    expect(dialog.getAttribute('aria-describedby')).toBe(description.id);
  });

  it('keeps an action disabled by the caller disabled', async () => {
    render(
      <api.ConfirmDialog defaultOpen>
        <api.ConfirmDialogContent>
          <api.ConfirmDialogTitle>Title</api.ConfirmDialogTitle>
          <api.ConfirmDialogAction
            {...(base === 'aria' ? { isDisabled: true } : { disabled: true })}
          >
            Go
          </api.ConfirmDialogAction>
        </api.ConfirmDialogContent>
      </api.ConfirmDialog>
    );

    const action = await screen.findByRole('button', { name: 'Go' });
    expect(
      (action as HTMLButtonElement).disabled || action.getAttribute('aria-disabled') === 'true'
    ).toBe(true);
  });

  it('opens from the trigger and names the dialog', async () => {
    render(<Declarative api={api} />);
    openDialog();

    const dialog = await screen.findByRole('alertdialog');
    expect(
      dialog.getAttribute('aria-labelledby') ?? dialog.getAttribute('aria-label')
    ).toBeTruthy();
    expect(screen.getByText('This cannot be undone.')).toBeTruthy();
  });

  it('closes on cancel and returns focus to the trigger', async () => {
    render(<Declarative api={api} />);
    const trigger = openDialog();
    await screen.findByRole('alertdialog');

    press(screen.getByRole('button', { name: 'Keep' }));
    await waitFor(() => expect(dialogQuery()).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('closes after a successful action and returns focus to the trigger', async () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    render(<Declarative api={api} onConfirm={onConfirm} onOpenChange={onOpenChange} />);
    const trigger = openDialog();
    await screen.findByRole('alertdialog');

    press(screen.getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(dialogQuery()).toBeNull());
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('locks the dialog while onConfirm is pending and keeps focus on the action', async () => {
    const pendingConfirm = deferred();
    render(<Declarative api={api} onConfirm={() => pendingConfirm.promise} hasBody />);
    openDialog();
    await screen.findByRole('alertdialog');

    const action = screen.getByRole('button', { name: 'Remove' });
    press(action);

    await waitFor(() => expect(isBusy(action)).toBe(true));
    expect(action).toHaveFocus();
    expect(screen.getByRole('status').textContent).toBe('Deleting…');
    expect(screen.getByText('body pending')).toBeTruthy();

    escape();
    press(screen.getByRole('button', { name: 'Keep' }));
    expect(dialogQuery()).not.toBeNull();

    await act(async () => pendingConfirm.resolve());
    await waitFor(() => expect(dialogQuery()).toBeNull());
  });

  it('runs onConfirm once when the action is pressed again while pending', async () => {
    const pendingConfirm = deferred();
    const onConfirm = vi.fn(() => pendingConfirm.promise);
    render(<Declarative api={api} onConfirm={onConfirm} />);
    openDialog();
    await screen.findByRole('alertdialog');

    const action = screen.getByRole('button', { name: 'Remove' });
    press(action);
    press(action);
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await act(async () => pendingConfirm.resolve());
    await waitFor(() => expect(dialogQuery()).toBeNull());
  });

  it('shows a rejection inline, stays open, unlocks, and succeeds on retry', async () => {
    const onConfirm = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error('Server said no'))
      .mockResolvedValueOnce(undefined);
    render(<Declarative api={api} onConfirm={onConfirm} />);
    openDialog();
    await screen.findByRole('alertdialog');

    const action = screen.getByRole('button', { name: 'Remove' });
    press(action);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Server said no');
    expect(dialogQuery()).not.toBeNull();
    await waitFor(() => expect(isBusy(action)).toBe(false));

    press(action);
    await waitFor(() => expect(dialogQuery()).toBeNull());
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });

  it('stays open without an error when onConfirm returns false', async () => {
    render(<Declarative api={api} onConfirm={() => false} />);
    openDialog();
    await screen.findByRole('alertdialog');

    press(screen.getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(isBusy(screen.getByRole('button', { name: 'Remove' }))).toBe(false));
    expect(dialogQuery()).not.toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('closes on Escape when idle', async () => {
    render(<Declarative api={api} />);
    openDialog();
    await screen.findByRole('alertdialog');

    escape();
    await waitFor(() => expect(dialogQuery()).toBeNull());
  });

  it('does not throw when the dialog unmounts while pending', async () => {
    const pendingConfirm = deferred();
    const { unmount } = render(<Declarative api={api} onConfirm={() => pendingConfirm.promise} />);
    openDialog();
    await screen.findByRole('alertdialog');
    press(screen.getByRole('button', { name: 'Remove' }));

    unmount();
    await act(async () => pendingConfirm.resolve());
    expect(dialogQuery()).toBeNull();
  });

  it('throws a clear error when a part is used outside ConfirmDialog', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<api.ConfirmDialogError />)).toThrow(/inside <ConfirmDialog>/);
    error.mockRestore();
  });
});

function ConfirmHarness({
  api,
  results,
  options,
}: {
  api: Api;
  results: (boolean | string)[];
  options?: Parameters<ReturnType<Api['useConfirm']>['confirm']>[0][];
}) {
  const { confirm, dialog } = api.useConfirm();
  const [label, setLabel] = useState('');
  const requests = options ?? [{ title: 'Delete item?' }];

  async function ask() {
    await Promise.all(
      requests.map(async (request, index) => {
        const confirmed = await confirm(request);
        results.push(confirmed);
        setLabel(`done ${index}`);
      })
    );
  }

  return (
    <>
      <button type="button" onClick={() => void ask()}>
        Ask
      </button>
      <output>{label}</output>
      {dialog}
    </>
  );
}

describe.each(bases)('%s useConfirm', (_base, api) => {
  it('resolves true after the action succeeds and returns focus to the caller', async () => {
    const results: (boolean | string)[] = [];
    render(
      <ConfirmHarness
        api={api}
        results={results}
        options={[{ title: 'Delete item?', confirmLabel: 'Yes, delete', cancelLabel: 'No' }]}
      />
    );
    const ask = screen.getByRole('button', { name: 'Ask' });
    press(ask);
    await screen.findByRole('alertdialog');

    press(screen.getByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(results).toEqual([true]));
    await waitFor(() => expect(dialogQuery()).toBeNull());
    await waitFor(() => expect(ask).toHaveFocus());
  });

  it('resolves false on cancel and on Escape', async () => {
    const results: (boolean | string)[] = [];
    render(<ConfirmHarness api={api} results={results} />);
    const ask = screen.getByRole('button', { name: 'Ask' });

    press(ask);
    await screen.findByRole('alertdialog');
    press(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(results).toEqual([false]));
    await waitFor(() => expect(dialogQuery()).toBeNull());

    press(ask);
    await screen.findByRole('alertdialog');
    escape();
    await waitFor(() => expect(results).toEqual([false, false]));
  });

  it('keeps the dialog open and resolves nothing while onConfirm rejects, then resolves on cancel', async () => {
    const results: (boolean | string)[] = [];
    render(
      <ConfirmHarness
        api={api}
        results={results}
        options={[{ title: 'Delete item?', onConfirm: () => Promise.reject(new Error('Nope')) }]}
      />
    );
    press(screen.getByRole('button', { name: 'Ask' }));
    await screen.findByRole('alertdialog');

    press(screen.getByRole('button', { name: 'Confirm' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Nope');
    expect(results).toEqual([]);

    press(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(results).toEqual([false]));
  });

  it('renders the description and a body function with the pending state', async () => {
    const pendingConfirm = deferred();
    render(
      <ConfirmHarness
        api={api}
        results={[]}
        options={[
          {
            title: 'Delete item?',
            description: 'Gone for good.',
            body: ({ pending }) => <p>{pending ? 'Deleting' : 'Ready'}</p>,
            onConfirm: () => pendingConfirm.promise,
          },
        ]}
      />
    );
    press(screen.getByRole('button', { name: 'Ask' }));
    await screen.findByRole('alertdialog');
    expect(screen.getByText('Gone for good.')).toBeTruthy();
    expect(screen.getByText('Ready')).toBeTruthy();

    press(screen.getByRole('button', { name: 'Confirm' }));
    expect(await screen.findByText('Deleting')).toBeTruthy();
    await act(async () => pendingConfirm.resolve());
    await waitFor(() => expect(dialogQuery()).toBeNull());
  });

  it('queues concurrent confirm calls and resolves them in order', async () => {
    const results: (boolean | string)[] = [];
    render(
      <ConfirmHarness
        api={api}
        results={results}
        options={[{ title: 'First question' }, { title: 'Second question' }]}
      />
    );
    press(screen.getByRole('button', { name: 'Ask' }));

    expect(await screen.findByText('First question')).toBeTruthy();
    expect(screen.queryByText('Second question')).toBeNull();
    expect(results).toEqual([]);

    press(screen.getByRole('button', { name: 'Confirm' }));
    expect(await screen.findByText('Second question')).toBeTruthy();
    expect(results).toEqual([true]);

    press(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(results).toEqual([true, false]));
    await waitFor(() => expect(dialogQuery()).toBeNull());
  });

  it('resolves pending and queued requests with false when the host unmounts', async () => {
    const results: (boolean | string)[] = [];
    const { unmount } = render(
      <ConfirmHarness
        api={api}
        results={results}
        options={[{ title: 'First question' }, { title: 'Second question' }]}
      />
    );
    press(screen.getByRole('button', { name: 'Ask' }));
    await screen.findByText('First question');

    unmount();
    await waitFor(() => expect(results).toEqual([false, false]));
  });

  it('applies defaults from the hook to missing labels', async () => {
    function Defaults() {
      const { confirm, dialog } = api.useConfirm({ confirmLabel: 'Sí', cancelLabel: 'No' });
      return (
        <>
          <button type="button" onClick={() => void confirm({ title: '¿Seguro?' })}>
            Ask
          </button>
          {dialog}
        </>
      );
    }
    render(<Defaults />);
    press(screen.getByRole('button', { name: 'Ask' }));
    await screen.findByRole('alertdialog');

    expect(screen.getByRole('button', { name: 'Sí' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'No' })).toBeTruthy();
  });
});

describe.each(bases)('%s useConfirm edge cases', (_base, api) => {
  it('does not show the busy state without onConfirm or with a synchronous one', async () => {
    const results: (boolean | string)[] = [];
    render(
      <ConfirmHarness
        api={api}
        results={results}
        options={[{ title: 'Stay open?', onConfirm: () => false }]}
      />
    );
    press(screen.getByRole('button', { name: 'Ask' }));
    await screen.findByRole('alertdialog');

    const action = screen.getByRole('button', { name: 'Confirm' });
    press(action);
    expect(isBusy(action)).toBe(false);
    expect(screen.getByRole('alertdialog')).not.toBeNull();
    expect(results).toEqual([]);
  });

  it('warns once in development when confirm() is called without a rendered dialog', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    function NoHost() {
      const { confirm } = api.useConfirm();
      return (
        <button type="button" onClick={() => void confirm({ title: 'Nobody sees this' })}>
          Ask
        </button>
      );
    }
    render(<NoHost />);
    press(screen.getByRole('button', { name: 'Ask' }));
    press(screen.getByRole('button', { name: 'Ask' }));

    await waitFor(() => expect(warn).toHaveBeenCalledTimes(1));
    expect(String(warn.mock.calls[0]?.[0])).toContain('no dialog is rendered');
    expect(dialogQuery()).toBeNull();
  });

  it('resolves false when the component unmounts in the same batch as confirm()', async () => {
    let ask: ((options: { title: string }) => Promise<boolean>) | undefined;
    function Capture() {
      const { confirm, dialog } = api.useConfirm();
      ask = confirm;
      return dialog;
    }
    const { unmount } = render(<Capture />);

    let answer: Promise<boolean> | undefined;
    act(() => {
      answer = ask?.({ title: 'Never committed' });
      unmount();
    });

    await expect(answer).resolves.toBe(false);
  });

  it('resolves false when confirm() is called after the component unmounted', async () => {
    let ask: ((options: { title: string }) => Promise<boolean>) | undefined;
    function Capture() {
      const { confirm, dialog } = api.useConfirm();
      ask = confirm;
      return dialog;
    }
    const { unmount } = render(<Capture />);
    unmount();

    await expect(ask?.({ title: 'Too late' })).resolves.toBe(false);
  });
});

describe.each(bases)('%s StrictMode', (_base, api) => {
  it('keeps a confirm() from a child mount effect pending until answered', async () => {
    const results: boolean[] = [];
    function Startup() {
      const { confirm } = api.useConfirmContext();
      useEffect(() => {
        void confirm({ title: 'Restore draft?' }).then((value) => results.push(value));
      }, [confirm]);
      return null;
    }
    render(
      <StrictMode>
        <api.ConfirmProvider>
          <Startup />
        </api.ConfirmProvider>
      </StrictMode>
    );

    expect(await screen.findByText('Restore draft?')).toBeTruthy();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(results).toEqual([]);
    expect(dialogQuery()).not.toBeNull();

    press(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(results).toEqual([true]));

    // StrictMode runs the child's mount effect twice, so a second request was queued. It is
    // shown next, in order, and still pending until answered.
    expect(await screen.findByText('Restore draft?')).toBeTruthy();
    press(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(results).toEqual([true, false]));
  });

  it('keeps plain useConfirm working', async () => {
    const results: (boolean | string)[] = [];
    render(
      <StrictMode>
        <ConfirmHarness api={api} results={results} />
      </StrictMode>
    );
    press(screen.getByRole('button', { name: 'Ask' }));
    await screen.findByRole('alertdialog');
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(results).toEqual([]);

    press(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(results).toEqual([true]));
  });
});

describe.each(bases)('%s ConfirmProvider', (_base, api) => {
  function Consumer({ results }: { results: boolean[] }) {
    const { confirm } = api.useConfirmContext();
    async function signOut() {
      results.push(await confirm({ title: 'Sign out?' }));
    }
    return (
      <button type="button" onClick={() => void signOut()}>
        Sign out
      </button>
    );
  }

  it('lets any descendant await confirm()', async () => {
    const results: boolean[] = [];
    render(
      <api.ConfirmProvider cancelLabel="Stay">
        <Consumer results={results} />
      </api.ConfirmProvider>
    );
    press(screen.getByRole('button', { name: 'Sign out' }));
    await screen.findByRole('alertdialog');

    press(screen.getByRole('button', { name: 'Stay' }));
    await waitFor(() => expect(results).toEqual([false]));
  });

  it('shows a confirm() made from a child mount effect', async () => {
    const results: boolean[] = [];
    function Startup() {
      const { confirm } = api.useConfirmContext();
      useEffect(() => {
        void confirm({ title: 'Restore draft?' }).then((value) => results.push(value));
      }, [confirm]);
      return null;
    }
    render(
      <api.ConfirmProvider>
        <Startup />
      </api.ConfirmProvider>
    );

    expect(await screen.findByText('Restore draft?')).toBeTruthy();
    press(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(results).toEqual([false]));
  });

  it('throws without a provider', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Consumer results={[]} />)).toThrow(/inside <ConfirmProvider>/);
    error.mockRestore();
  });
});
