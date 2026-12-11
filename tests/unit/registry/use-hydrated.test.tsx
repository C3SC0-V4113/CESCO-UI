import { act, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { useHydrated } from '@/registry/shared/hooks/use-hydrated';

const commits: boolean[] = [];

function HydrationStatus() {
  const hydrated = useHydrated();
  useEffect(() => {
    commits.push(hydrated);
  }, [hydrated]);
  return <span>{String(hydrated)}</span>;
}

describe('useHydrated', () => {
  it('returns false on the server', () => {
    expect(renderToString(<HydrationStatus />)).toBe('<span>false</span>');
  });

  it('returns true on the client', () => {
    render(<HydrationStatus />);
    expect(screen.getByText('true')).toBeTruthy();
  });

  it('switches from false to true on hydration without recoverable errors', async () => {
    const container = document.createElement('div');
    container.innerHTML = renderToString(<HydrationStatus />);
    document.body.append(container);
    commits.length = 0;
    const onRecoverableError = vi.fn();

    let root!: ReturnType<typeof hydrateRoot>;
    await act(async () => {
      root = hydrateRoot(container, <HydrationStatus />, {
        onRecoverableError,
      });
    });

    expect(commits).toEqual([false, true]);
    expect(container.textContent).toBe('true');
    expect(onRecoverableError).not.toHaveBeenCalled();

    await act(async () => root.unmount());
    container.remove();
  });
});
