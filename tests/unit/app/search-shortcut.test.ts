import { describe, expect, it } from 'vitest';

import { searchShortcut, searchShortcutHint } from '@/app/_components/search-shortcut';

describe('search shortcuts', () => {
  it.each(['isComposing', 'repeat'] as const)('ignores %s events', (property) => {
    expect(
      searchShortcut(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, [property]: true }))
    ).toBeNull();
  });

  it('ignores prevented events', () => {
    const event = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, cancelable: true });
    event.preventDefault();
    expect(searchShortcut(event)).toBeNull();
  });

  it.each([{ ctrlKey: true }, { metaKey: true }])('recognizes modified K', (modifier) => {
    expect(searchShortcut(new KeyboardEvent('keydown', { key: 'K', ...modifier }))).toBe('toggle');
  });

  it.each(['/', 'k', 'a'])('does not handle unmodified %s', (key) => {
    expect(searchShortcut(new KeyboardEvent('keydown', { key }))).toBeNull();
  });
});

describe('search shortcut hint', () => {
  it.each(['MacIntel', 'MacPPC', 'iPhone', 'iPad', 'iPod'])('uses ⌘K for %s', (platform) => {
    expect(searchShortcutHint(platform)).toBe('⌘K');
  });

  it.each(['Win32', 'Linux x86_64', 'Android', ''])('uses Ctrl K for %s', (platform) => {
    expect(searchShortcutHint(platform)).toBe('Ctrl K');
  });
});
