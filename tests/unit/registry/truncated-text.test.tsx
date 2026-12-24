import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef, useRef } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import AriaDefault from '@/app/components/_examples/aria/truncated-text/default';
import AriaDetect from '@/app/components/_examples/aria/truncated-text/detect';
import AriaLinkTooltip from '@/app/components/_examples/aria/truncated-text/link-tooltip';
import AriaShowMore from '@/app/components/_examples/aria/truncated-text/show-more';
import AriaTableCell from '@/app/components/_examples/aria/truncated-text/table-cell';
import BaseDefault from '@/app/components/_examples/base/truncated-text/default';
import BaseDetect from '@/app/components/_examples/base/truncated-text/detect';
import BaseLinkTooltip from '@/app/components/_examples/base/truncated-text/link-tooltip';
import BaseShowMore from '@/app/components/_examples/base/truncated-text/show-more';
import BaseTableCell from '@/app/components/_examples/base/truncated-text/table-cell';
import RadixDefault from '@/app/components/_examples/radix/truncated-text/default';
import RadixDetect from '@/app/components/_examples/radix/truncated-text/detect';
import RadixLinkTooltip from '@/app/components/_examples/radix/truncated-text/link-tooltip';
import RadixShowMore from '@/app/components/_examples/radix/truncated-text/show-more';
import RadixTableCell from '@/app/components/_examples/radix/truncated-text/table-cell';
import {
  TruncatedText,
  TruncatedTextContent,
  useTruncatedText,
} from '@/registry/shared/components/truncated-text';
import { TruncatedTextStatic } from '@/registry/shared/components/truncated-text-static';
import { truncatedTextVariants } from '@/registry/shared/lib/truncated-text-variants';

import type { ComponentType, ReactNode } from 'react';

type Layout = {
  scrollWidth: number;
  clientWidth: number;
  scrollHeight: number;
  clientHeight: number;
};
const fits: Layout = { scrollWidth: 100, clientWidth: 100, scrollHeight: 20, clientHeight: 20 };
const overflowing: Layout = {
  scrollWidth: 300,
  clientWidth: 100,
  scrollHeight: 60,
  clientHeight: 40,
};
let layout: Layout;

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  observed = new Set<Element>();
  disconnected = false;
  constructor(private callback: ResizeObserverCallback) {
    FakeResizeObserver.instances.push(this);
  }
  observe = (element: Element) => {
    this.observed.add(element);
  };
  unobserve = (element: Element) => {
    this.observed.delete(element);
  };
  disconnect = () => {
    this.observed.clear();
    this.disconnected = true;
  };
  trigger() {
    const entries = [...this.observed].map((target) => ({ target }) as ResizeObserverEntry);
    this.callback(entries, this as unknown as ResizeObserver);
  }
}

function resize(next: Layout) {
  layout = next;
  act(() => {
    for (const observer of FakeResizeObserver.instances) observer.trigger();
  });
}

// Server render to a string. A named helper keeps these strings apart from `render` results.
function ssr(node: ReactNode) {
  return renderToString(node);
}

const renders: (boolean | null)[] = [];

function Probe() {
  const { isTruncated } = useTruncatedText();
  renders.push(isTruncated);
  return <output data-testid="state">{String(isTruncated)}</output>;
}

beforeEach(() => {
  layout = fits;
  FakeResizeObserver.instances = [];
  renders.length = 0;
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  for (const key of Object.keys(fits) as (keyof Layout)[]) {
    vi.spyOn(HTMLElement.prototype, key, 'get').mockImplementation(() => layout[key]);
  }
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('truncated text core', () => {
  it('renders the clamp on the server with no state', () => {
    const view = renderToString(
      <TruncatedText>
        <TruncatedTextContent lines={2}>Long text</TruncatedTextContent>
        <Probe />
      </TruncatedText>
    );
    expect(view).toContain('>null<');
    expect(view).not.toContain('data-truncated');
    expect(view).toContain('line-clamp-2');
    expect(view).toContain('print:line-clamp-none');
    expect(view).not.toMatch(/tabindex|title=|aria-/i);
  });

  it('renders the same server HTML as the simple path', () => {
    const view = ssr(
      <TruncatedTextContent lines={3} width="md">
        Long text
      </TruncatedTextContent>
    );
    expect(view).toBe(
      ssr(
        <TruncatedText>
          <TruncatedTextContent lines={3} width="md">
            Long text
          </TruncatedTextContent>
        </TruncatedText>
      )
    );
  });

  it('hydrates the server HTML without a mismatch and reports the overflow', async () => {
    const tree = (
      <TruncatedText>
        <TruncatedTextContent lines={2}>Long text</TruncatedTextContent>
        <Probe />
      </TruncatedText>
    );
    layout = overflowing;
    const container = document.createElement('div');
    document.body.append(container);
    container.innerHTML = renderToString(tree);
    expect(container.textContent).toContain('null');
    const before = screen.getByText('Long text').className;
    expect(before).toContain('line-clamp-2');
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    renders.length = 0;
    let root!: ReturnType<typeof hydrateRoot>;
    await act(async () => {
      root = hydrateRoot(container, tree);
    });
    expect(error).not.toHaveBeenCalled();
    expect(renders[0]).toBeNull();
    const content = screen.getByText('Long text');
    expect(content.className).toBe(before);
    expect(content.hasAttribute('data-truncated')).toBe(true);
    expect(screen.getByTestId('state').textContent).toBe('true');
    act(() => root.unmount());
    container.remove();
    error.mockRestore();
  });

  it('is null on the first render and settles on the measurement', () => {
    layout = overflowing;
    render(
      <TruncatedText>
        <TruncatedTextContent>Long text</TruncatedTextContent>
        <Probe />
      </TruncatedText>
    );
    expect(renders[0]).toBeNull();
    expect(renders.at(-1)).toBe(true);
  });

  it('keeps the CSS clamp and reports null when ResizeObserver is missing', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    layout = overflowing;
    render(
      <TruncatedText>
        <TruncatedTextContent>Long text</TruncatedTextContent>
        <Probe />
      </TruncatedText>
    );
    expect(screen.getByTestId('state').textContent).toBe('null');
    expect(screen.getByText('Long text').className).toContain('truncate');
    expect(screen.getByText('Long text').hasAttribute('data-truncated')).toBe(false);
  });

  it.each([
    ['fits', fits, 'false', false],
    ['overflows', overflowing, 'true', true],
  ])('reports a single line that %s', (_name, next, text, hasAttribute) => {
    layout = next;
    render(
      <TruncatedText>
        <TruncatedTextContent>Some text</TruncatedTextContent>
        <Probe />
      </TruncatedText>
    );
    expect(screen.getByTestId('state').textContent).toBe(text);
    const content = screen.getByText('Some text');
    expect(content.hasAttribute('data-truncated')).toBe(hasAttribute);
    expect(content.className).toContain('truncate');
    expect(content.className).toContain('print:whitespace-normal');
  });

  it('measures the height of a clamp and counts one pixel of overflow', () => {
    layout = { ...fits, scrollHeight: 41, clientHeight: 40 };
    render(
      <TruncatedText>
        <TruncatedTextContent lines={2}>Some text</TruncatedTextContent>
        <Probe />
      </TruncatedText>
    );
    expect(screen.getByTestId('state').textContent).toBe('true');
    expect(screen.getByText('Some text').className).toContain('line-clamp-2');
  });

  it('counts one pixel of horizontal overflow', () => {
    layout = { ...fits, scrollWidth: 101, clientWidth: 100 };
    render(
      <TruncatedText>
        <TruncatedTextContent>Some text</TruncatedTextContent>
        <Probe />
      </TruncatedText>
    );
    expect(screen.getByTestId('state').textContent).toBe('true');
  });

  it('reports false for lines none and measures again when lines changes', () => {
    layout = overflowing;
    const { rerender } = render(
      <TruncatedText>
        <TruncatedTextContent lines={2}>Some text</TruncatedTextContent>
        <Probe />
      </TruncatedText>
    );
    expect(screen.getByText('Some text').hasAttribute('data-truncated')).toBe(true);
    rerender(
      <TruncatedText>
        <TruncatedTextContent lines="none">Some text</TruncatedTextContent>
        <Probe />
      </TruncatedText>
    );
    expect(screen.getByTestId('state').textContent).toBe('false');
    expect(screen.getByText('Some text').hasAttribute('data-truncated')).toBe(false);
    expect(screen.getByText('Some text').className).not.toContain('line-clamp');
    rerender(
      <TruncatedText>
        <TruncatedTextContent lines={3}>Some text</TruncatedTextContent>
        <Probe />
      </TruncatedText>
    );
    expect(screen.getByTestId('state').textContent).toBe('true');
  });

  it('re-measures when the box is resized and drops the attribute right away', () => {
    layout = overflowing;
    render(
      <TruncatedText>
        <TruncatedTextContent>Some text</TruncatedTextContent>
        <Probe />
      </TruncatedText>
    );
    const content = screen.getByText('Some text');
    expect(content.hasAttribute('data-truncated')).toBe(true);
    resize(fits);
    expect(screen.getByTestId('state').textContent).toBe('false');
    expect(content.hasAttribute('data-truncated')).toBe(false);
    resize(overflowing);
    expect(content.hasAttribute('data-truncated')).toBe(true);
  });

  it('re-measures when the text changes without a resize', async () => {
    render(
      <TruncatedText>
        <TruncatedTextContent>Some text</TruncatedTextContent>
        <Probe />
      </TruncatedText>
    );
    expect(screen.getByTestId('state').textContent).toBe('false');
    layout = overflowing;
    await act(async () => {
      screen.getByText('Some text').textContent = 'Much longer text';
      await Promise.resolve();
      await vi.advanceTimersByTimeAsync(20);
    });
    expect(screen.getByTestId('state').textContent).toBe('true');
  });

  it('re-measures when the fonts finish loading', async () => {
    const listeners = new Map<string, () => void>();
    const fonts = {
      ready: Promise.resolve(),
      addEventListener: (type: string, listener: () => void) => listeners.set(type, listener),
      removeEventListener: (type: string) => listeners.delete(type),
    };
    Object.defineProperty(document, 'fonts', { configurable: true, value: fonts });
    const { unmount } = render(
      <TruncatedText>
        <TruncatedTextContent>Some text</TruncatedTextContent>
        <Probe />
      </TruncatedText>
    );
    layout = overflowing;
    act(() => listeners.get('loadingdone')!());
    expect(screen.getByTestId('state').textContent).toBe('true');
    unmount();
    expect(listeners.size).toBe(0);
    Reflect.deleteProperty(document, 'fonts');
  });

  it('shares one ResizeObserver and cleans everything up on unmount', async () => {
    const cancel = vi.spyOn(window, 'cancelAnimationFrame');
    const { unmount } = render(
      <>
        <TruncatedText>
          <TruncatedTextContent>First</TruncatedTextContent>
        </TruncatedText>
        <TruncatedText>
          <TruncatedTextContent>Second</TruncatedTextContent>
        </TruncatedText>
      </>
    );
    expect(FakeResizeObserver.instances).toHaveLength(1);
    const [observer] = FakeResizeObserver.instances;
    expect(observer!.observed.size).toBe(2);
    // A pending mutation frame is cancelled with the node.
    await act(async () => {
      screen.getByText('First').textContent = 'Changed';
      await Promise.resolve();
    });
    unmount();
    expect(observer!.observed.size).toBe(0);
    expect(observer!.disconnected).toBe(true);
    expect(cancel).toHaveBeenCalled();
  });

  it('observes a replaced node and forgets the old one', () => {
    const { rerender } = render(
      <TruncatedText>
        <TruncatedTextContent key="a">Some text</TruncatedTextContent>
      </TruncatedText>
    );
    const first = [...FakeResizeObserver.instances[0]!.observed][0];
    rerender(
      <TruncatedText>
        <TruncatedTextContent key="b">Some text</TruncatedTextContent>
      </TruncatedText>
    );
    expect(FakeResizeObserver.instances[0]!.observed.has(first!)).toBe(false);
    const observer = FakeResizeObserver.instances.at(-1)!;
    expect(observer.observed.size).toBe(1);
    expect(observer.observed.has(first!)).toBe(false);
  });

  it('forwards native props and the ref, and adds no title, ARIA or tab stop', () => {
    const ref = createRef<HTMLSpanElement>();
    render(
      <TruncatedText>
        <TruncatedTextContent ref={ref} id="note" dir="auto" className="text-muted-foreground">
          Some text
        </TruncatedTextContent>
      </TruncatedText>
    );
    const content = screen.getByText('Some text');
    expect(ref.current).toBe(content);
    expect(content.id).toBe('note');
    expect(content.getAttribute('dir')).toBe('auto');
    expect(content.getAttribute('data-slot')).toBe('truncated-text');
    expect(content.className).toContain('text-muted-foreground');
    for (const attribute of ['title', 'tabindex', 'role', 'aria-label', 'aria-describedby']) {
      expect(content.hasAttribute(attribute)).toBe(false);
    }
  });

  it('keeps width variants and throws when the hook is used outside a root', () => {
    render(
      <TruncatedText>
        <TruncatedTextContent width="sm">Some text</TruncatedTextContent>
      </TruncatedText>
    );
    expect(screen.getByText('Some text').className).toContain('max-w-sm');
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Probe />)).toThrow(
      'useTruncatedText must be used within a TruncatedText.'
    );
    error.mockRestore();
  });

  it('accepts a callback ref', () => {
    const calls: (HTMLSpanElement | null)[] = [];
    function Holder() {
      const seen = useRef(calls);
      return (
        <TruncatedText>
          <TruncatedTextContent ref={(node) => void seen.current.push(node)}>
            Some text
          </TruncatedTextContent>
        </TruncatedText>
      );
    }
    const { unmount } = render(<Holder />);
    expect(calls[0]).toBe(screen.getByText('Some text'));
    unmount();
    expect(calls.at(-1)).toBeNull();
  });
});

describe('truncated text simple path', () => {
  it('renders the clamp and the width on the server, with no state and no data-truncated', () => {
    const view = renderToString(
      <TruncatedTextContent lines={2} width="sm">
        Long text
      </TruncatedTextContent>
    );
    expect(view).toContain('line-clamp-2');
    expect(view).toContain('max-w-sm');
    expect(view).toContain('data-slot="truncated-text"');
    expect(view).not.toContain('data-truncated');
    expect(view).not.toMatch(/tabindex|title=|aria-/i);
  });

  it('does not throw without a root and mounts no observers', () => {
    layout = overflowing;
    render(<TruncatedTextContent lines={2}>Some text</TruncatedTextContent>);
    const content = screen.getByText('Some text');
    expect(content.className).toContain('line-clamp-2');
    expect(content.hasAttribute('data-truncated')).toBe(false);
    expect(FakeResizeObserver.instances).toHaveLength(0);
  });

  it('forwards the ref and native props', () => {
    const ref = createRef<HTMLSpanElement>();
    render(
      <TruncatedTextContent ref={ref} id="note" className="text-muted-foreground">
        Some text
      </TruncatedTextContent>
    );
    expect(ref.current).toBe(screen.getByText('Some text'));
    expect(ref.current!.id).toBe('note');
    expect(ref.current!.className).toContain('text-muted-foreground');
  });

  it('renders the same classes from the server-safe component and the class helper', () => {
    const view = ssr(<TruncatedTextStatic lines={4}>Text</TruncatedTextStatic>);
    expect(view).toBe(ssr(<TruncatedTextContent lines={4}>Text</TruncatedTextContent>));
    expect(view).toContain(`class="${truncatedTextVariants({ lines: 4 })}"`);
  });
});

describe('truncated text defaults', () => {
  it('uses the same defaults in the component, the measured path and the class helper', () => {
    const view = ssr(<TruncatedTextStatic>Text</TruncatedTextStatic>);
    expect(view).toContain(`class="${truncatedTextVariants({ lines: 1, width: 'full' })}"`);
    expect(ssr(<TruncatedTextContent>Text</TruncatedTextContent>)).toBe(view);
    expect(
      ssr(
        <TruncatedText>
          <TruncatedTextContent>Text</TruncatedTextContent>
        </TruncatedText>
      )
    ).toBe(view);
  });
});

describe('truncatedTextVariants', () => {
  it('defaults to one line at full width', () => {
    const classes = truncatedTextVariants();
    expect(classes.split(' ')).toEqual(
      expect.arrayContaining(['min-w-0', 'block', 'truncate', 'max-w-full'])
    );
    expect(classes).toBe(truncatedTextVariants({ lines: 1, width: 'full' }));
  });

  it.each([2, 3, 4, 5, 6] as const)('clamps to %i lines and keeps print readable', (lines) => {
    const classes = truncatedTextVariants({ lines });
    expect(classes).toContain(`line-clamp-${lines}`);
    expect(classes).toContain('print:line-clamp-none');
    expect(classes).not.toMatch(/\btruncate\b/);
  });

  it('shows everything for none and leaves the width out for width none', () => {
    const classes = truncatedTextVariants({ lines: 'none', width: 'none' });
    expect(classes).toContain('wrap-anywhere');
    expect(classes).not.toMatch(/line-clamp|truncate|max-w-/);
  });

  it('adds the width and appends the class name last', () => {
    const classes = truncatedTextVariants({ width: 'lg', className: 'text-sm' });
    expect(classes).toContain('max-w-lg');
    expect(classes.endsWith('text-sm')).toBe(true);
  });
});

const compositions: [
  string,
  {
    Default: ComponentType;
    Detect: ComponentType;
    ShowMore: ComponentType;
    Link: ComponentType;
    Cell: ComponentType;
  },
][] = [
  [
    'base',
    {
      Default: BaseDefault,
      Detect: BaseDetect,
      ShowMore: BaseShowMore,
      Link: BaseLinkTooltip,
      Cell: BaseTableCell,
    },
  ],
  [
    'radix',
    {
      Default: RadixDefault,
      Detect: RadixDetect,
      ShowMore: RadixShowMore,
      Link: RadixLinkTooltip,
      Cell: RadixTableCell,
    },
  ],
  [
    'aria',
    {
      Default: AriaDefault,
      Detect: AriaDetect,
      ShowMore: AriaShowMore,
      Link: AriaLinkTooltip,
      Cell: AriaTableCell,
    },
  ],
];

describe.each(compositions)(
  '%s truncated text examples',
  (_base, { Default, Detect, ShowMore, Link, Cell }) => {
    it('renders the default example clamped on the server, with no state', () => {
      const view = ssr(<Default />);
      expect(view).toContain('truncate');
      expect(view).toContain('line-clamp-3');
      expect(view).not.toContain('data-truncated');
      expect(view).not.toMatch(/Truncated:/);
    });

    it('mounts no observers for the default example, even when the text overflows', () => {
      layout = overflowing;
      render(<Default />);
      const texts = [
        screen.getByText(/Quarterly invoice for hosting/),
        screen.getByText(/The workspace was migrated/),
      ];
      for (const text of texts) {
        expect(text.getAttribute('data-slot')).toBe('truncated-text');
        expect(text.hasAttribute('data-truncated')).toBe(false);
      }
      expect(FakeResizeObserver.instances).toHaveLength(0);
    });

    it('reports not measured on the server and the overflow in the browser', () => {
      expect(ssr(<Detect />)).toContain('Truncated: <!-- -->not measured yet');
      layout = overflowing;
      render(<Detect />);
      expect(screen.getAllByText('Truncated: yes')).toHaveLength(3);
      for (const text of [
        screen.getByText(/Quarterly invoice for hosting/),
        screen.getByText('Hosting invoice'),
        screen.getByText(/The workspace was migrated/),
      ]) {
        expect(text.hasAttribute('data-truncated')).toBe(true);
      }
    });

    const showMoreText = /Billing is handled by your workspace owner/;

    it('shows no button until the text is cut off', () => {
      render(<ShowMore />);
      expect(screen.queryByRole('button')).toBeNull();
    });

    it('keeps the button while expanded or focused and hides it after focus leaves', () => {
      layout = overflowing;
      render(<ShowMore />);
      const button = screen.getByRole('button', { name: 'Full description for Billing' });
      const content = screen.getByText(showMoreText);
      expect(button.getAttribute('type')).toBe('button');
      expect(button.getAttribute('aria-expanded')).toBe('false');
      expect(button.getAttribute('aria-controls')).toBe(content.id);
      expect(content.className).toContain('line-clamp-2');

      button.focus();
      fireEvent.click(button);
      expect(button.getAttribute('aria-expanded')).toBe('true');
      expect(screen.getByRole('button', { name: 'Full description for Billing' })).toBe(button);
      expect(content.className).not.toContain('line-clamp');
      expect(content.hasAttribute('data-truncated')).toBe(false);

      // The overflow disappears while the button is focused: it stays.
      layout = fits;
      fireEvent.click(button);
      resize(fits);
      expect(button.getAttribute('aria-expanded')).toBe('false');
      expect(content.hasAttribute('data-truncated')).toBe(false);
      expect(button.matches(':focus')).toBe(true);
      expect(screen.queryByRole('button')).toBe(button);

      act(() => button.blur());
      expect(screen.queryByRole('button')).toBeNull();
    });

    it('shows the button again when the text overflows after a resize', () => {
      render(<ShowMore />);
      expect(screen.queryByRole('button')).toBeNull();
      resize(overflowing);
      expect(screen.getByRole('button', { name: 'Full description for Billing' })).toBeTruthy();
    });

    it('opens the full text of a table cell from a named button, only when it is cut off', () => {
      layout = overflowing;
      const { unmount } = render(<Cell />);
      expect(screen.getByRole('button', { name: 'Full note for Ana Torres' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Full note for Marta Ruiz' })).toBeTruthy();
      unmount();
      layout = fits;
      render(<Cell />);
      expect(screen.queryByRole('button')).toBeNull();
    });

    it('keeps the cell button while focused or open, and hides it after both end', () => {
      layout = overflowing;
      render(<Cell />);
      const name = 'Full note for Ana Torres';
      const button = screen.getByRole('button', { name });
      act(() => button.focus());
      fireEvent.click(button);
      expect(screen.getAllByText(/Asked to move the renewal/).length).toBeGreaterThan(0);

      resize(fits);
      expect(screen.getByRole('button', { name })).toBe(button);
      expect(button.matches(':focus')).toBe(true);
      expect(screen.getAllByText(/Asked to move the renewal/).length).toBeGreaterThan(0);
      // The short row never had a button.
      expect(screen.queryByRole('button', { name: /Luis Vega/ })).toBeNull();

      fireEvent.click(button);
      expect(screen.getByRole('button', { name })).toBe(button);
      act(() => button.blur());
      expect(screen.queryByRole('button', { name })).toBeNull();
    });

    it('hides the cell button in print', () => {
      layout = overflowing;
      render(<Cell />);
      const button = screen.getByRole('button', { name: 'Full note for Ana Torres' });
      expect(button.matches('[class~="print:hidden"] *')).toBe(true);
    });

    it('puts the tooltip on a link with its own name and no extra tab stop', () => {
      render(<Link />);
      const link = screen.getByRole('link', { name: 'Ana Torres, Team plan, renewal pending' });
      expect(link.getAttribute('href')).toBe('https://example.com/customers/ana-torres');
      const text = within(link).getByText('Ana Torres, Team plan, renewal pending');
      expect(text.hasAttribute('tabindex')).toBe(false);
      expect(text.hasAttribute('title')).toBe(false);
      expect(link.className).not.toBe('');
    });
  }
);
