import { describe, expect, it } from 'vitest';

import { isEditableTarget } from '@/app/_components/search-shortcut';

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
