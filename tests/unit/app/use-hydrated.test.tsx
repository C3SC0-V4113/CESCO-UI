import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { useHydrated } from '@/hooks/use-hydrated';

function HydrationStatus() {
  return <span>{String(useHydrated())}</span>;
}

describe('useHydrated', () => {
  it('returns false on the server', () => {
    expect(renderToString(<HydrationStatus />)).toBe('<span>false</span>');
  });

  it('returns true on the client', () => {
    render(<HydrationStatus />);
    expect(screen.getByText('true')).toBeTruthy();
  });
});
