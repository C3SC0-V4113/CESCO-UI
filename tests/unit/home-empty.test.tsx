import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import Home from '@/app/page';

vi.mock('@/app/registry', () => ({ components: [] }));

describe('Home page empty state', () => {
  it('offers a link to browse components', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<Home />);

    expect(screen.getByRole('link', { name: 'Browse components' }).getAttribute('href')).toBe('/');
    expect(consoleError).not.toHaveBeenCalled();
  });
});
