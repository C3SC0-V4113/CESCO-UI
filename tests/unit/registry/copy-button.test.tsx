import { act, configure, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CopyButton as AriaCopyButton } from '@/registry/bases/aria/copy-button/copy-button';
import { CopyButton as BaseCopyButton } from '@/registry/bases/base/copy-button/copy-button';
import { CopyButton as RadixCopyButton } from '@/registry/bases/radix/copy-button/copy-button';

configure({ testIdAttribute: 'data-slot' });

const bases = [
  ['base', BaseCopyButton],
  ['radix', RadixCopyButton],
  ['aria', AriaCopyButton],
] as const;

function mockClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
}

async function press(name: string) {
  fireEvent.click(screen.getByRole('button', { name }));
  await act(async () => {
    await Promise.resolve();
  });
}

const status = () => screen.getByTestId('copy-button-status');
const icons = () => screen.getAllByTestId('copy-button-icon');

describe.each(bases)('%s copy button', (_base, CopyButton) => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('copies the value, swaps the icon and announces success', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    mockClipboard(writeText);
    const onCopy = vi.fn();
    render(<CopyButton value="secret" onCopy={onCopy} />);

    expect(status().textContent).toBe('');
    expect(status().getAttribute('aria-live')).toBe('polite');
    expect(screen.getByRole('button', { name: 'Copy' }).getAttribute('data-state')).toBe('idle');

    await press('Copy');

    expect(writeText).toHaveBeenCalledWith('secret');
    expect(onCopy).toHaveBeenCalledWith('secret');
    expect(status().textContent).toBe('Copied');
    expect(screen.getByRole('button', { name: 'Copy' }).getAttribute('data-state')).toBe('copied');
    expect(icons()[1].className).toContain('opacity-100');
    expect(icons()[0].className).toContain('opacity-0');
  });

  it('resolves a function value, including an async one', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    mockClipboard(writeText);
    render(<CopyButton value={async () => 'later'} />);

    await press('Copy');

    expect(writeText).toHaveBeenCalledWith('later');
  });

  it('shows the failed state and calls onError when the clipboard rejects', async () => {
    const error = new Error('denied');
    mockClipboard(vi.fn().mockRejectedValue(error));
    const onCopy = vi.fn();
    const onError = vi.fn();
    render(<CopyButton value="secret" onCopy={onCopy} onError={onError} />);

    await press('Copy');

    expect(onError).toHaveBeenCalledWith(error);
    expect(onCopy).not.toHaveBeenCalled();
    expect(status().textContent).toBe('Copy failed');
    expect(screen.getByRole('button', { name: 'Copy' }).getAttribute('data-state')).toBe('failed');
    expect(icons()[2].className).toContain('opacity-100');
  });

  it('fails when the clipboard API is missing or the value function throws', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    const onError = vi.fn();
    const { rerender } = render(<CopyButton value="secret" onError={onError} />);
    await press('Copy');
    expect(onError).toHaveBeenCalledTimes(1);
    expect(status().textContent).toBe('Copy failed');

    mockClipboard(vi.fn().mockResolvedValue(undefined));
    rerender(
      <CopyButton
        value={() => {
          throw new Error('no value');
        }}
        onError={onError}
      />
    );
    await press('Copy');
    expect(onError).toHaveBeenCalledTimes(2);
  });

  it('returns to idle after the timeout and restarts it on a repeat copy', async () => {
    mockClipboard(vi.fn().mockResolvedValue(undefined));
    render(<CopyButton value="secret" timeout={1000} />);

    await press('Copy');
    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(status().textContent).toBe('Copied');

    await press('Copy');
    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(status().textContent).toBe('Copied');

    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(status().textContent).toBe('');
    expect(screen.getByRole('button', { name: 'Copy' }).getAttribute('data-state')).toBe('idle');
  });

  it('keeps the button enabled and focused while copied', async () => {
    mockClipboard(vi.fn().mockResolvedValue(undefined));
    render(<CopyButton value="secret" />);
    const button = screen.getByRole('button', { name: 'Copy' });
    button.focus();

    await press('Copy');

    expect(button.hasAttribute('disabled')).toBe(false);
    expect(button.getAttribute('aria-disabled')).not.toBe('true');
    expect(button).toHaveFocus();
  });

  it('clears the timer on unmount', async () => {
    mockClipboard(vi.fn().mockResolvedValue(undefined));
    const { unmount } = render(<CopyButton value="secret" />);
    await press('Copy');

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });

  it('does not update state when unmounted before the copy settles', async () => {
    let resolve!: () => void;
    mockClipboard(() => new Promise<void>((done) => (resolve = done)));
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onCopy = vi.fn();
    const { unmount } = render(<CopyButton value="secret" onCopy={onCopy} />);
    await press('Copy');
    unmount();
    await act(async () => resolve());

    expect(vi.getTimerCount()).toBe(0);
    expect(onCopy).toHaveBeenCalledWith('secret');
    expect(error).not.toHaveBeenCalled();
  });

  it('overrides the accessible name and announcements through labels', async () => {
    mockClipboard(vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('x')));
    render(
      <CopyButton
        value="secret"
        labels={{ copy: 'Copiar', copied: 'Copiado', failed: 'Error al copiar' }}
      />
    );

    await press('Copiar');
    expect(status().textContent).toBe('Copiado');

    await press('Copiar');
    expect(status().textContent).toBe('Error al copiar');
  });

  it('keeps the other default labels when only one is overridden', async () => {
    mockClipboard(vi.fn().mockResolvedValue(undefined));
    render(<CopyButton value="secret" labels={{ copy: 'Copy key' }} />);

    await press('Copy key');

    expect(status().textContent).toBe('Copied');
  });

  it('uses visible children as the name and a default size that fits them', () => {
    render(<CopyButton value="secret">Copy link</CopyButton>);

    const button = screen.getByRole('button', { name: 'Copy link' });
    expect(button.getAttribute('aria-label')).toBeNull();
    expect(button.getAttribute('data-size') ?? 'default').toBe('default');
  });

  it('accepts custom icons', () => {
    render(
      <CopyButton
        value="secret"
        icon={<svg data-slot="idle" />}
        copiedIcon={<svg data-slot="done" />}
        failedIcon={<svg data-slot="bad" />}
      />
    );

    expect(screen.getAllByTestId('idle')).toHaveLength(1);
    expect(screen.getAllByTestId('done')).toHaveLength(1);
    expect(screen.getAllByTestId('bad')).toHaveLength(1);
  });

  it('marks parts with data-slot and hides the icons from assistive tech', () => {
    render(<CopyButton value="secret" className="w-64" />);

    const button = screen.getByRole('button', { name: 'Copy' });
    expect(button.getAttribute('data-slot')).toBe('copy-button');
    expect(button.className).toContain('w-64');
    expect(button.getAttribute('type')).toBe('button');
    expect(screen.getByTestId('copy-button-icons').getAttribute('aria-hidden')).toBe('true');
  });

  it('swaps with a motion-reduce-aware transition for auto', () => {
    render(<CopyButton value="secret" animation="auto" />);

    for (const icon of icons()) {
      expect(icon.className).toContain('duration-300');
      expect(icon.className).toContain('motion-reduce:transition-none');
    }
  });

  it('swaps with a transition that ignores reduced motion for always', () => {
    render(<CopyButton value="secret" animation="always" />);

    for (const icon of icons()) {
      expect(icon.className).toContain('duration-300');
      expect(icon.className).not.toContain('motion-reduce');
    }
  });

  it('never transitions for none', () => {
    render(<CopyButton value="secret" animation="none" />);

    for (const icon of icons()) {
      expect(icon.className).toContain('transition-none');
      expect(icon.className).not.toContain('duration-300');
    }
  });

  it('animates with auto by default', () => {
    render(<CopyButton value="secret" />);

    expect(icons()[0].className).toContain('motion-reduce:transition-none');
  });
});
