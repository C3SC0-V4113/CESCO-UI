import { render, screen } from '@testing-library/react';
import { renderToString as serializeToHtml } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SearchCommand } from '@/app/_components/search-command';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('next-themes', () => ({ useTheme: () => ({ setTheme: vi.fn() }) }));

function mockPlatform(platform: string) {
  vi.spyOn(window.navigator, 'platform', 'get').mockReturnValue(platform);
}

describe('SearchCommand shortcut hint', () => {
  afterEach(() => vi.restoreAllMocks());

  it('renders no hint before hydration', () => {
    mockPlatform('MacIntel');
    const markup = serializeToHtml(<SearchCommand />);
    expect(markup).not.toContain('⌘K');
    expect(markup).not.toContain('Ctrl K');
  });

  it('shows ⌘K on a Mac platform after hydration', () => {
    mockPlatform('MacIntel');
    render(<SearchCommand />);
    expect(screen.getByText('⌘K')).toBeTruthy();
  });

  it('shows Ctrl K on other platforms after hydration', () => {
    mockPlatform('Win32');
    render(<SearchCommand />);
    expect(screen.getByText('Ctrl K')).toBeTruthy();
  });
});
