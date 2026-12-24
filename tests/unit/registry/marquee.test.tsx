import { act, configure, fireEvent, render, screen, within } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import registry from '@/registry.json';

import type * as MarqueeNamespace from '@/registry/shared/components/marquee';

type MarqueeModule = typeof MarqueeNamespace;

configure({ testIdAttribute: 'data-slot' });

const bases = ['base', 'radix', 'aria'] as const;
const buttons = {
  base: () => import('@/registry/bases/base/ui/button'),
  radix: () => import('@/registry/bases/radix/ui/button'),
  aria: () => import('@/registry/bases/aria/ui/button'),
};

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

// Sizes of the out-of-flow probes on the active axis: the tile and the clipping port.
let tile = 300;
let port = 1000;
let reducedMotion = false;
let vertical = false;
let rtl = false;
let itemWidth = 0;
let parentWidth = 500;
const mediaListeners = new Set<() => void>();

function resize(next: { tile?: number; port?: number }) {
  tile = next.tile ?? tile;
  port = next.port ?? port;
  act(() => {
    for (const observer of FakeResizeObserver.instances) observer.trigger();
  });
}

function setReducedMotion(value: boolean) {
  reducedMotion = value;
  act(() => {
    for (const listener of mediaListeners) listener();
  });
}

function rect(size: number, vertical: boolean) {
  return {
    width: vertical ? 100 : size,
    height: vertical ? size : 100,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect;
}

beforeEach(() => {
  tile = 300;
  port = 1000;
  reducedMotion = false;
  vertical = false;
  rtl = false;
  itemWidth = 0;
  parentWidth = 500;
  mediaListeners.clear();
  FakeResizeObserver.instances = [];
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  if (!('inert' in HTMLElement.prototype)) {
    Object.defineProperty(HTMLElement.prototype, 'inert', { configurable: true, value: false });
  }
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      get matches() {
        return query.includes('reduce') && reducedMotion;
      },
      media: query,
      addEventListener: (_: string, listener: () => void) => mediaListeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => mediaListeners.delete(listener),
    }))
  );
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => parentWidth);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement
  ) {
    const slot = this.getAttribute('data-slot');
    if (slot === 'marquee-item') return rect(itemWidth, false);
    if (slot === 'marquee-probe') return rect(tile, vertical);
    if (slot === 'marquee-extent') return rect(port, vertical);
    // The mark is the row's inline start: its left edge, or its right edge in RTL.
    if (slot === 'marquee-content') return { ...rect(port * 3, false), left: 0 };
    if (slot === 'marquee-direction') return { ...rect(1, false), left: rtl ? port * 3 - 1 : 0 };
    return rect(0, vertical);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const items = ['One', 'Two', 'Three'];

describe.each(bases)('marquee on the %s button', (base) => {
  let marquee: MarqueeModule;

  beforeEach(async () => {
    vi.resetModules();
    vi.doMock('@/components/ui/button', buttons[base]);
    marquee = await import('@/registry/shared/components/marquee');
  });

  afterEach(() => {
    vi.doUnmock('@/components/ui/button');
  });

  function Tree({
    rootProps,
    viewportProps,
    hasToggle = true,
    list = items,
    toggleProps,
  }: {
    rootProps?: Record<string, unknown>;
    viewportProps?: Record<string, unknown>;
    hasToggle?: boolean;
    list?: readonly string[];
    toggleProps?: Record<string, unknown>;
  }) {
    const { MarqueeRoot, MarqueeViewport, MarqueeContent, MarqueeToggle } = marquee;
    return (
      <MarqueeRoot aria-label="Highlights" {...rootProps}>
        <MarqueeViewport {...viewportProps}>
          <MarqueeContent items={list} />
        </MarqueeViewport>
        {hasToggle ? <MarqueeToggle {...toggleProps} /> : null}
      </MarqueeRoot>
    );
  }

  const root = () => screen.getByTestId('marquee');
  const clones = () => screen.queryAllByTestId('marquee-clone');
  const attribute = (slot: string, name: string) => screen.getByTestId(slot).getAttribute(name);
  const toggleButton = () => screen.queryByRole('button', { name: /marquee/ });

  it('renders one static list with no clones, no mask and no button on the server', () => {
    const view = renderToString(<Tree viewportProps={{ shouldFade: true }} />);
    expect(view).not.toContain('data-enhanced');
    expect(view).not.toContain('data-slot="marquee-clone"');
    expect(view).not.toContain('data-slot="marquee-toggle"');
    expect(view).not.toContain('data-tiles');
    expect(view).toContain('data-slot="marquee-list"');
    // The text is rendered once: no measuring copy on the server either.
    expect(view).not.toContain('data-slot="marquee-probe"');
    expect(view).not.toContain('data-slot="marquee-extent"');
    expect(view.match(/<ul/g)).toHaveLength(1);
  });

  it('hydrates the server HTML without a mismatch and then starts the motion', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    container.innerHTML = renderToString(<Tree />);
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let reactRoot!: ReturnType<typeof hydrateRoot>;
    await act(async () => {
      reactRoot = hydrateRoot(container, <Tree />);
    });
    expect(error).not.toHaveBeenCalled();
    expect(within(container).getByTestId('marquee').hasAttribute('data-enhanced')).toBe(true);
    expect(within(container).getByTestId('marquee-toggle')).toBeTruthy();
    act(() => reactRoot.unmount());
    container.remove();
  });

  it('adds enough hidden clones to cover the port by one tile', () => {
    render(<Tree />);
    // Port 1000 over a 300 tile needs 4 clones, so the track is 1500 longer than the port.
    expect(root().hasAttribute('data-enhanced')).toBe(true);
    expect(clones()).toHaveLength(4);
    expect(attribute('marquee-content', 'data-tiles')).toBe('5');
  });

  it.each([
    [250, 1000, 4],
    [333.3, 1000, 4],
    [1500, 1000, 1],
    [1003, 1000, 1],
    [125, 1000, 8],
  ])('uses ceil(port / tile) clones for a %s tile in a %s port', (size, viewport, expected) => {
    tile = size;
    port = viewport;
    render(<Tree />);
    expect(clones()).toHaveLength(expected);
  });

  it('goes back to the static list when the moving viewport collapses, until its parent changes size', () => {
    // A parent that shrinks to fit: the port is wide while static and collapses once it moves.
    tile = 1000;
    port = 800;
    itemWidth = 120;
    render(<Tree />);
    expect(root().hasAttribute('data-enhanced')).toBe(true);
    resize({ port: 28 });
    expect(root().hasAttribute('data-enhanced')).toBe(false);
    expect(clones()).toHaveLength(0);
    // The parent is wide again now that nothing moves, which must not start the motion again.
    resize({ port: 800 });
    expect(root().hasAttribute('data-enhanced')).toBe(false);
    // Neither does a window resize, or a parent that moved by a pixel or less.
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    parentWidth = 501;
    resize({});
    expect(root().hasAttribute('data-enhanced')).toBe(false);
    // A parent that really changed size tries again.
    parentWidth = 900;
    resize({});
    expect(root().hasAttribute('data-enhanced')).toBe(true);
  });

  it('stays static, without latching, when the first measure is already narrower than an item', () => {
    tile = 1000;
    port = 28;
    itemWidth = 120;
    render(<Tree />);
    expect(root().hasAttribute('data-enhanced')).toBe(false);
    resize({ port: 800 });
    expect(root().hasAttribute('data-enhanced')).toBe(true);
  });

  it('keeps the static list when more than eight clones or more than 20 items are needed', () => {
    tile = 100;
    const { unmount } = render(<Tree />);
    expect(root().hasAttribute('data-enhanced')).toBe(false);
    expect(clones()).toHaveLength(0);
    expect(toggleButton()).toBeNull();
    unmount();
    tile = 300;
    const many = Array.from({ length: 21 }, (_, index) => `Item ${index}`);
    render(<Tree list={many} />);
    expect(root().hasAttribute('data-enhanced')).toBe(false);
    expect(screen.getAllByRole('listitem')).toHaveLength(21);
    // Over budget, the text is rendered once: no measuring copy either.
    expect(screen.queryByTestId('marquee-probe')).toBeNull();
    expect(screen.getAllByTestId('marquee-list')).toHaveLength(1);
  });

  it('keeps the static list for an unmeasurable layout and for no items', () => {
    tile = 0;
    const { unmount } = render(<Tree />);
    expect(root().hasAttribute('data-enhanced')).toBe(false);
    unmount();
    tile = 300;
    render(<Tree list={[]} />);
    expect(root().hasAttribute('data-enhanced')).toBe(false);
  });

  it('never moves without a mounted toggle', () => {
    render(<Tree hasToggle={false} />);
    expect(root().hasAttribute('data-enhanced')).toBe(false);
    expect(clones()).toHaveLength(0);
  });

  it('hides every copy from assistive technology and from the tab order', () => {
    render(<Tree />);
    expect(clones().length).toBeGreaterThan(0);
    for (const clone of clones()) {
      expect(clone.getAttribute('aria-hidden')).toBe('true');
      expect(clone.hasAttribute('inert')).toBe(true);
    }
    const probe = screen.getByTestId('marquee-probe');
    expect(probe.getAttribute('aria-hidden')).toBe('true');
    expect(probe.hasAttribute('inert')).toBe(true);
    // One list is exposed, once per item.
    expect(screen.getAllByRole('list')).toHaveLength(1);
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('adds and removes clones when the viewport or the tile resizes, without remounting', () => {
    render(<Tree />);
    const track = screen.getByTestId('marquee-content');
    expect(clones()).toHaveLength(4);
    resize({ port: 2000 });
    expect(clones()).toHaveLength(7);
    expect(screen.getByTestId('marquee-content')).toBe(track);
    resize({ port: 500 });
    expect(clones()).toHaveLength(2);
    resize({ tile: 50 });
    expect(root().hasAttribute('data-enhanced')).toBe(false);
    resize({ tile: 300 });
    expect(root().hasAttribute('data-enhanced')).toBe(true);
  });

  it('disconnects the observer when it unmounts', () => {
    const { unmount } = render(<Tree />);
    const observers = FakeResizeObserver.instances;
    expect(observers.length).toBeGreaterThan(0);
    unmount();
    expect(observers.every((observer) => observer.disconnected)).toBe(true);
  });

  it('reads the vertical size on the block axis', () => {
    vertical = true;
    render(<Tree rootProps={{ orientation: 'vertical' }} viewportProps={{ size: 'lg' }} />);
    expect(root().getAttribute('data-orientation')).toBe('vertical');
    expect(clones()).toHaveLength(4);
    expect(attribute('marquee-viewport', 'data-size')).toBe('lg');
  });

  it('labels the toggle with the next action and swaps the label on click', () => {
    render(<Tree />);
    const button = screen.getByRole('button', { name: 'Pause marquee' });
    expect(button.getAttribute('type')).toBe('button');
    expect(button.hasAttribute('aria-pressed')).toBe(false);
    expect(root().hasAttribute('data-paused')).toBe(false);
    fireEvent.click(button);
    expect(root().hasAttribute('data-paused')).toBe(true);
    expect(screen.getByRole('button', { name: 'Play marquee' })).toBe(button);
    fireEvent.click(button);
    expect(root().hasAttribute('data-paused')).toBe(false);
  });

  it('overrides the English labels', () => {
    render(<Tree toggleProps={{ pauseLabel: 'Detener', playLabel: 'Reanudar' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Detener' }));
    expect(screen.getByRole('button', { name: 'Reanudar' })).toBeTruthy();
  });

  it('starts paused with isDefaultPaused', () => {
    render(<Tree rootProps={{ isDefaultPaused: true }} />);
    expect(root().hasAttribute('data-paused')).toBe(true);
    expect(screen.getByRole('button', { name: 'Play marquee' })).toBeTruthy();
  });

  it('requests changes of a controlled pause state through onPausedChange', () => {
    const onPausedChange = vi.fn();
    const { rerender } = render(<Tree rootProps={{ isPaused: false, onPausedChange }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Pause marquee' }));
    expect(onPausedChange).toHaveBeenCalledWith(true);
    // Controlled: the state does not change until the parent says so.
    expect(root().hasAttribute('data-paused')).toBe(false);
    rerender(<Tree rootProps={{ isPaused: true, onPausedChange }} />);
    expect(root().hasAttribute('data-paused')).toBe(true);
  });

  it('exposes the pause state and actions through useMarquee', () => {
    const { MarqueeRoot, MarqueeViewport, MarqueeContent, MarqueeToggle, useMarquee } = marquee;
    function Status() {
      const { isPaused, isReducedMotion, pause, play, toggle } = useMarquee();
      return (
        <>
          <output>{`${isPaused}/${isReducedMotion}`}</output>
          <button type="button" onClick={pause}>
            stop
          </button>
          <button type="button" onClick={play}>
            go
          </button>
          <button type="button" onClick={toggle}>
            flip
          </button>
        </>
      );
    }
    render(
      <MarqueeRoot>
        <MarqueeViewport>
          <MarqueeContent items={items} />
        </MarqueeViewport>
        <MarqueeToggle />
        <Status />
      </MarqueeRoot>
    );
    expect(screen.getByRole('status').textContent).toBe('false/false');
    fireEvent.click(screen.getByText('stop'));
    expect(screen.getByRole('status').textContent).toBe('true/false');
    fireEvent.click(screen.getByText('go'));
    expect(screen.getByRole('status').textContent).toBe('false/false');
    fireEvent.click(screen.getByText('flip'));
    expect(screen.getByRole('status').textContent).toBe('true/false');
  });

  it('throws outside a root', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    function Outside() {
      marquee.useMarquee();
      return null;
    }
    expect(() => render(<Outside />)).toThrow('useMarquee must be used within a MarqueeRoot.');
    expect(() => render(<marquee.MarqueeToggle />)).toThrow(
      'MarqueeToggle must be used within a MarqueeRoot.'
    );
    error.mockRestore();
  });

  it('marks the parts and the options with data attributes', () => {
    render(
      <Tree
        rootProps={{ direction: 'end', shouldPauseOnHover: true, gap: 'lg' }}
        viewportProps={{ shouldFade: true }}
      />
    );
    expect(root().getAttribute('data-direction')).toBe('end');
    expect(root().hasAttribute('data-pause-on-hover')).toBe(true);
    expect(root().className).toContain('--cesco-marquee-gap');
    expect(screen.getByTestId('marquee-viewport').hasAttribute('data-fade')).toBe(true);
    for (const slot of [
      'marquee',
      'marquee-viewport',
      'marquee-content',
      'marquee-list',
      'marquee-item',
      'marquee-clone',
      'marquee-probe',
      'marquee-extent',
      'marquee-toggle',
    ]) {
      expect(screen.queryAllByTestId(slot).length > 0).toBe(true);
    }
  });

  it('leaves the options off by default', () => {
    render(<Tree />);
    expect(root().getAttribute('data-direction')).toBe('start');
    expect(root().getAttribute('data-orientation')).toBe('horizontal');
    expect(root().hasAttribute('data-pause-on-hover')).toBe(false);
    expect(screen.getByTestId('marquee-viewport').hasAttribute('data-fade')).toBe(false);
  });

  it('gives the real list an explicit role, since list-style none drops it in Safari', () => {
    render(<Tree />);
    expect(screen.getByTestId('marquee-list').getAttribute('role')).toBe('list');
  });

  it('measures the real direction of the row and exposes it on the track', () => {
    const { unmount } = render(<Tree />);
    expect(screen.getByTestId('marquee-content').getAttribute('data-inline-direction')).toBe('ltr');
    unmount();
    rtl = true;
    render(<Tree />);
    expect(screen.getByTestId('marquee-content').getAttribute('data-inline-direction')).toBe('rtl');
  });

  it('puts the state on each part, so one root never styles another', () => {
    render(
      <Tree rootProps={{ direction: 'end', shouldPauseOnHover: true, isDefaultPaused: true }} />
    );
    for (const slot of ['marquee-viewport', 'marquee-content']) {
      const part = screen.getByTestId(slot);
      expect(part.hasAttribute('data-enhanced')).toBe(true);
      expect(part.hasAttribute('data-paused')).toBe(true);
    }
    expect(screen.getByTestId('marquee-content').getAttribute('data-direction')).toBe('end');
    expect(screen.getByTestId('marquee-viewport').hasAttribute('data-pause-on-hover')).toBe(true);
  });

  it('never moves with the toggle inside the viewport, where it is clipped with the content', () => {
    const { MarqueeRoot, MarqueeViewport, MarqueeContent, MarqueeToggle } = marquee;
    render(
      <MarqueeRoot>
        <MarqueeViewport>
          <MarqueeContent items={items} />
          <MarqueeToggle />
        </MarqueeViewport>
      </MarqueeRoot>
    );
    expect(root().hasAttribute('data-enhanced')).toBe(false);
    expect(clones()).toHaveLength(0);
    expect(toggleButton()).toBeNull();
  });

  it('stays static when the state is controlled without onPausedChange', () => {
    const { rerender } = render(<Tree rootProps={{ isPaused: false }} />);
    expect(root().hasAttribute('data-enhanced')).toBe(false);
    expect(toggleButton()).toBeNull();
    rerender(<Tree rootProps={{ isPaused: false, onPausedChange: vi.fn() }} />);
    expect(root().hasAttribute('data-enhanced')).toBe(true);
    expect(toggleButton()).not.toBeNull();
  });

  it('removes the toggle when reduced motion is on and reports it', () => {
    reducedMotion = true;
    render(<Tree />);
    expect(toggleButton()).toBeNull();
  });

  it('keeps a focused toggle, unavailable and inert, until it blurs', () => {
    const onPausedChange = vi.fn();
    render(<Tree rootProps={{ onPausedChange }} />);
    const button = screen.getByRole('button', { name: 'Pause marquee' });
    act(() => button.focus());
    expect(button).toHaveFocus();
    setReducedMotion(true);
    const kept = screen.getByRole('button', { name: 'Pause marquee' });
    expect(kept).toBe(button);
    expect(kept).toHaveFocus();
    expect(kept.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(kept);
    expect(onPausedChange).not.toHaveBeenCalled();
    act(() => kept.blur());
    expect(toggleButton()).toBeNull();
    setReducedMotion(false);
    expect(toggleButton()).not.toBeNull();
  });

  it('reports reduced motion from the hook and keeps the user pause separate', () => {
    const { MarqueeRoot, MarqueeToggle, MarqueeViewport, MarqueeContent, useMarquee } = marquee;
    function Status() {
      const { isReducedMotion, isPaused, play } = useMarquee();
      return (
        <>
          <output>{`${isPaused}/${isReducedMotion}`}</output>
          <button type="button" onClick={play}>
            go
          </button>
        </>
      );
    }
    reducedMotion = true;
    render(
      <MarqueeRoot isDefaultPaused>
        <MarqueeViewport>
          <MarqueeContent items={items} />
        </MarqueeViewport>
        <MarqueeToggle />
        <Status />
      </MarqueeRoot>
    );
    expect(screen.getByRole('status').textContent).toBe('true/true');
    fireEvent.click(screen.getByText('go'));
    // play() records the intent, but cannot start the motion.
    expect(screen.getByRole('status').textContent).toBe('false/true');
    expect(root().hasAttribute('data-enhanced')).toBe(true);
    expect(toggleButton()).toBeNull();
  });
});

describe('marquee registry item', () => {
  const item = registry.items.find(({ name }) => name === 'marquee')!;

  it('is a shared-only item with no per-base file', () => {
    expect(item.files.some((file) => file.path.includes('{base}'))).toBe(false);
    expect(item.files.map((file) => file.path)).toEqual(['registry/shared/components/marquee.tsx']);
    expect(item.dependencies).toContain('cn');
    expect(item.registryDependencies).toEqual(['button', '@cesco/use-media-query']);
  });

  it('ships the keyframes, the motion rules and the same CSS as the site', async () => {
    const { readFileSync } = await import('node:fs');
    const css = (item as unknown as { css: Record<string, unknown> }).css;
    expect(Object.keys(css)).toContain('@keyframes cesco-marquee-x');
    expect(Object.keys(css)).toContain('@keyframes cesco-marquee-y');
    const toCss = (rules: Record<string, unknown>): string =>
      Object.entries(rules)
        .map(([key, value]) => {
          const entries = Object.entries(value as Record<string, unknown>);
          const body = entries.every(([, v]) => typeof v === 'string')
            ? entries.map(([property, v]) => `${property}:${v};`).join('')
            : toCss(value as Record<string, unknown>);
          return `${key}{${body}}`;
        })
        .join('');
    const normalize = (text: string) =>
      text
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replaceAll('"', "'")
        .replace(/\s+/g, '')
        .replaceAll(';}', '}');
    const globals = readFileSync('app/globals.css', 'utf8');
    const block = globals.slice(
      globals.indexOf('/* marquee:'),
      globals.indexOf('/* end marquee */')
    );
    expect(normalize(block)).toBe(normalize(toCss(css)));
    // The motion only runs when the browser allows it and prints are static.
    const motion = css['@media screen and (prefers-reduced-motion: no-preference)'] as Record<
      string,
      unknown
    >;
    const rules = Object.keys(motion).join('\n');
    expect(rules).toContain('data-enhanced');
    expect(rules).toContain('data-inline-direction');
    // Every rule is scoped to the part that owns the state, never to a root ancestor.
    expect(rules).not.toMatch(/\[data-slot="marquee"\]/);
    // The keyframes only ever animate transform, and nothing promotes layers by hand.
    for (const name of ['@keyframes cesco-marquee-x', '@keyframes cesco-marquee-y']) {
      const frames = css[name] as Record<string, Record<string, string>>;
      expect(Object.keys(frames).sort()).toEqual(['from', 'to']);
      for (const step of Object.values(frames)) expect(Object.keys(step)).toEqual(['transform']);
    }
    expect(JSON.stringify(css)).not.toContain('will-change');
  });
});
