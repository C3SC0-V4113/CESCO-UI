import { describe, expect, it } from 'vitest';

import { isEditableTarget, searchShortcut } from '@/app/_components/search-shortcut';

describe('search shortcut editable target guard', () => {
  it.each(['input', 'textarea', 'select'])('ignores %s controls', (tag) => {
    expect(isEditableTarget(document.createElement(tag))).toBe(true);
  });

  it('ignores descendants of editable content', () => {
    const editor = document.createElement('div');
    editor.setAttribute('contenteditable', 'true');
    const child = document.createElement('span');
    editor.append(child);
    expect(isEditableTarget(child)).toBe(true);
  });

  it('allows ordinary elements and non-elements', () => {
    expect(isEditableTarget(document.createElement('button'))).toBe(false);
    expect(isEditableTarget(document)).toBe(false);
  });
});

describe('search shortcuts', () => {
  it.each(['isComposing', 'repeat'] as const)('ignores %s events', (property) => {
    for (const key of ['/', 'k']) {
      expect(
        searchShortcut(
          new KeyboardEvent('keydown', { key, ctrlKey: key === 'k', [property]: true })
        )
      ).toBeNull();
    }
  });

  it('ignores already prevented events', () => {
    const event = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, cancelable: true });
    event.preventDefault();
    expect(searchShortcut(event)).toBeNull();
  });

  it.each(['altKey', 'ctrlKey', 'metaKey', 'shiftKey'] as const)(
    'ignores slash with %s',
    (modifier) => {
      expect(
        searchShortcut(new KeyboardEvent('keydown', { key: '/', [modifier]: true }))
      ).toBeNull();
    }
  );

  it('recognizes unmodified slash and control or command K', () => {
    expect(searchShortcut(new KeyboardEvent('keydown', { key: '/' }))).toBe('open');
    expect(searchShortcut(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))).toBe(
      'toggle'
    );
    expect(searchShortcut(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))).toBe(
      'toggle'
    );
  });
});
