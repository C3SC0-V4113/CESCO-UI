import { cleanup } from '@testing-library/react';
import { afterEach, expect } from 'vitest';

expect.extend({
  toHaveFocus(element: HTMLElement) {
    const focused = element.ownerDocument.activeElement === element;
    return {
      pass: focused,
      message: () =>
        focused ? 'expected element not to have focus' : 'expected element to have focus',
    };
  },
});

declare module 'vitest' {
  interface Assertion<R extends void | Promise<void> = void, T = unknown> {
    toHaveFocus(this: Assertion<R, T>): R;
  }
  interface AsymmetricMatchersContaining {
    toHaveFocus(): unknown;
  }
}

// Testing Library only cleans up on its own when Vitest globals are enabled.
afterEach(() => {
  cleanup();
});
