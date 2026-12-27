import { expect, test, type Locator, type Page } from '@playwright/test';

import { auditAccessibility } from './helpers/axe';

/** Waits for a number of rendered frames, which is time the marquee has really run. */
function frames(page: Page, count: number) {
  return page.evaluate(
    (total) =>
      new Promise<void>((resolve) => {
        let left = total;
        const tick = () => (--left <= 0 ? resolve() : requestAnimationFrame(tick));
        requestAnimationFrame(tick);
      }),
    count
  );
}

const bases = ['base', 'radix', 'aria'] as const;
const CYCLE = 40_000;

async function open(page: Page, id: string) {
  await page.goto('/e2e/marquee', { waitUntil: 'domcontentloaded' });
  const section = page.locator(`#fixture-${id}`);
  await expect(section.locator('[data-slot="marquee"][data-enhanced]')).toHaveCount(1);
  return section;
}

/** React hydrated: the positive signal to wait for before asserting that nothing changed. */
async function hydrated(page: Page) {
  await expect(page.locator('[data-slot="e2e-hydrated"][data-hydrated="true"]')).toBeAttached();
}

const track = (section: Locator) => section.locator('[data-slot="marquee-content"]');
const toggle = (section: Locator) => section.locator('[data-slot="marquee-toggle"]');

/** Plays or pauses the one running animation through the Web Animations API, then seeks it. */
function seek(section: Locator, time: number) {
  return track(section).evaluate((element, currentTime) => {
    const animation = element.getAnimations()[0]!;
    animation.pause();
    animation.currentTime = currentTime;
    const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
    return { x: matrix.m41, y: matrix.m42 };
  }, time);
}

function playState(section: Locator) {
  return track(section).evaluate((element) => element.getAnimations()[0]?.playState ?? 'none');
}

function offset(section: Locator) {
  return track(section).evaluate((element) => {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
    return { x: matrix.m41, y: matrix.m42 };
  });
}

/** Every item of the track with its box, in document order, relative to the viewport. */
function boxes(section: Locator) {
  return section.evaluate((root) => {
    const viewport = root.querySelector('[data-slot="marquee-viewport"]')!.getBoundingClientRect();
    return [
      ...root.querySelectorAll('[data-slot="marquee-content"] [data-slot="marquee-item"]'),
    ].map((item) => {
      const rect = item.getBoundingClientRect();
      return {
        text: item.textContent,
        left: rect.left - viewport.left,
        right: rect.right - viewport.left,
        top: rect.top - viewport.top,
        bottom: rect.bottom - viewport.top,
      };
    });
  });
}

/** The space between neighbouring items, including across the boundary between two tiles. */
async function expectEvenSpacing(section: Locator, axis: 'x' | 'y', gap: number) {
  const items = await boxes(section);
  const sorted = [...items].sort((a, b) => (axis === 'x' ? a.left - b.left : a.top - b.top));
  const gaps = sorted
    .slice(1)
    .map((item, index) =>
      axis === 'x' ? item.left - sorted[index]!.right : item.top - sorted[index]!.bottom
    );
  expect(gaps.length).toBeGreaterThan(0);
  for (const value of gaps) expect(Math.abs(value - gap)).toBeLessThan(1);
}

test.describe('with motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('moves with CSS, hides every copy and keeps one exposed list', async ({ page }) => {
    const section = await open(page, 'default');
    expect(await playState(section)).toBe('running');
    const name = await track(section).evaluate(
      (e) => (e.getAnimations()[0] as CSSAnimation).animationName
    );
    expect(name).toBe('cesco-marquee-x');
    await expect(track(section)).toHaveCSS('animation-timing-function', 'linear');
    await expect(track(section)).toHaveCSS('animation-iteration-count', 'infinite');
    const clones = section.locator('[data-slot="marquee-clone"]');
    expect(await clones.count()).toBeGreaterThanOrEqual(1);
    for (const clone of await clones.all()) {
      await expect(clone).toHaveAttribute('aria-hidden', 'true');
      await expect(clone).toHaveAttribute('inert', '');
      await expect(clone).toBeVisible();
    }
    await expect(section.getByRole('list')).toHaveCount(1);
    await expect(section.getByRole('listitem')).toHaveCount(7);
    // The probes are never visible.
    await expect(section.locator('[data-slot="marquee-probe"]')).toBeHidden();
  });

  test('a visible, named, keyboard-operable control pauses and resumes (WCAG 2.2.2)', async ({
    page,
  }) => {
    const section = await open(page, 'default');
    const button = section.getByRole('button', { name: 'Pause marquee' });
    await expect(button).toBeVisible();
    await button.click();
    await expect(section.getByRole('button', { name: 'Play marquee' })).toBeVisible();
    await expect.poll(() => playState(section)).toBe('paused');
    // Let the frame that applied the pause settle, then nothing moves.
    await frames(page, 3);
    const before = await offset(section);
    await frames(page, 30);
    expect(await offset(section)).toEqual(before);
    // Resume continues the same animation from a known point well into the cycle.
    await track(section).evaluate((element) => {
      const animation = element.getAnimations()[0]!;
      animation.currentTime = 12_000;
      (window as unknown as { __kept: Animation }).__kept = animation;
    });
    await toggle(section).click();
    await expect(toggle(section)).toHaveAccessibleName('Pause marquee');
    await expect.poll(() => playState(section)).toBe('running');
    const resumed = await track(section).evaluate((element) => {
      const animation = element.getAnimations()[0]!;
      return {
        same: animation === (window as unknown as { __kept: Animation }).__kept,
        time: animation.currentTime as number,
      };
    });
    expect(resumed.same).toBe(true);
    // Never restarted: it carries on from 12 s, not from 0.
    expect(resumed.time).toBeGreaterThanOrEqual(12_000);
    expect(resumed.time).toBeLessThan(12_000 + 10_000);
  });

  test('works from the keyboard and keeps focus on the same button', async ({ page }) => {
    const section = await open(page, 'default');
    await toggle(section).focus();
    await expect(toggle(section)).toBeFocused();
    await page.keyboard.press('Space');
    await expect(toggle(section)).toHaveAccessibleName('Play marquee');
    await expect(toggle(section)).toBeFocused();
    expect(await playState(section)).toBe('paused');
    await page.keyboard.press('Enter');
    await expect(toggle(section)).toHaveAccessibleName('Pause marquee');
    await expect(toggle(section)).toBeFocused();
    expect(await playState(section)).toBe('running');
  });

  test('tabbing never lands in a copy, and a button outside the copies is the positive control', async ({
    page,
  }) => {
    const section = await open(page, 'default');
    // The control button sits in the real list, which is neither inert nor hidden. The trap button
    // sits in a copy. Same markup, different place.
    await section.evaluate((root) => {
      const make = (id: string) => {
        const control = document.createElement('button');
        control.type = 'button';
        control.id = id;
        control.textContent = id;
        return control;
      };
      root.querySelector('[data-slot="marquee-list"]')!.append(make('control-link'));
      root.querySelector('[data-slot="marquee-clone"]')!.append(make('trap-link'));
    });
    // A direct focus attempt works on the control and is refused on the trap.
    await page.evaluate(() => document.getElementById('control-link')!.focus());
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('control-link');
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await page.evaluate(() => document.getElementById('trap-link')!.focus());
    expect(await page.evaluate(() => document.activeElement?.id)).not.toBe('trap-link');
    // Walking the page with Tab reaches the control, and never the trap.
    await page.locator('body').click({ position: { x: 1, y: 1 } });
    const visited: string[] = [];
    for (let index = 0; index < 40; index += 1) {
      await page.keyboard.press('Tab');
      visited.push(await page.evaluate(() => document.activeElement?.id ?? ''));
    }
    expect(visited).toContain('control-link');
    expect(visited).not.toContain('trap-link');
  });

  test('pauses on hover only when asked, and never clears the user pause', async ({ page }) => {
    const section = await open(page, 'hover');
    const viewport = section.locator('[data-slot="marquee-viewport"]');
    await viewport.hover();
    await expect.poll(() => playState(section)).toBe('paused');
    await page.mouse.move(0, 0);
    await expect.poll(() => playState(section)).toBe('running');
    await toggle(section).click();
    await expect.poll(() => playState(section)).toBe('paused');
    await viewport.hover();
    await page.mouse.move(0, 0);
    expect(await playState(section)).toBe('paused');
    await expect(toggle(section)).toHaveAccessibleName('Play marquee');
    // Without pauseOnHover the hover does nothing.
    const plain = await open(page, 'default');
    await plain.locator('[data-slot="marquee-viewport"]').hover();
    expect(await playState(plain)).toBe('running');
  });

  test('never moves without a toggle', async ({ page }) => {
    await page.goto('/e2e/marquee', { waitUntil: 'domcontentloaded' });
    const section = page.locator('#fixture-no-toggle');
    await expect(section.locator('[data-slot="marquee"]')).toBeVisible();
    await hydrated(page);
    await frames(page, 20);
    await expect(section.locator('[data-slot="marquee"][data-enhanced]')).toHaveCount(0);
    await expect(section.locator('[data-slot="marquee-clone"]')).toHaveCount(0);
    await expect(track(section)).toHaveCSS('animation-name', 'none');
  });

  test('fades the edges while it moves, not while paused or in forced colors', async ({ page }) => {
    const section = await open(page, 'default');
    const viewport = section.locator('[data-slot="marquee-viewport"]');
    const mask = () =>
      viewport.evaluate((element) => {
        const style = getComputedStyle(element);
        return style.maskImage || style.getPropertyValue('-webkit-mask-image') || 'none';
      });
    expect(await mask()).toContain('linear-gradient');
    await toggle(section).click();
    await expect.poll(mask).toBe('none');
    await toggle(section).click();
    await expect.poll(mask).toContain('linear-gradient');
    await page.emulateMedia({ forcedColors: 'active' });
    await expect.poll(mask).toBe('none');
  });

  const directions = [
    ['default', 'x', -1],
    ['end', 'x', 1],
    ['rtl', 'x', 1],
    ['rtl-end', 'x', -1],
    ['vertical', 'y', -1],
    ['vertical-end', 'y', 1],
  ] as const;
  for (const [id, axis, sign] of directions) {
    test(`${id} moves ${sign < 0 ? 'toward the start' : 'toward the end'} on the ${axis} axis`, async ({
      page,
    }) => {
      const section = await open(page, id);
      const first = await seek(section, 5_000);
      const second = await seek(section, 10_000);
      expect(Math.sign(second[axis] - first[axis])).toBe(sign);
      const name = await track(section).evaluate(
        (e) => (e.getAnimations()[0] as CSSAnimation).animationName
      );
      expect(name).toBe(axis === 'x' ? 'cesco-marquee-x' : 'cesco-marquee-y');
    });
  }

  for (const [id, axis, gap] of [
    ['default', 'x', 16],
    ['end', 'x', 16],
    ['rtl', 'x', 16],
    ['rtl-end', 'x', 16],
    ['vertical', 'y', 16],
    ['vertical-end', 'y', 16],
  ] as const) {
    for (const width of [1280, 390]) {
      test(`${id} closes the loop without a seam at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        const section = await open(page, id);
        await expectEvenSpacing(section, axis, gap);
        // Just before the end of a cycle and at the start of the next one show the same items
        // in the same places.
        await seek(section, CYCLE - 1);
        const before = await visible(section);
        await seek(section, CYCLE + 1);
        const after = await visible(section);
        expect(before.length).toBeGreaterThan(0);
        expect(after.map((item) => item.text)).toEqual(before.map((item) => item.text));
        for (const [index, item] of before.entries()) {
          expect(Math.abs(item.position - after[index]!.position)).toBeLessThan(1.5);
        }
        // The first and last tile meet with the same gap as the items inside one tile.
        await seek(section, CYCLE - 1);
        await expectEvenSpacing(section, axis, gap);
        // At any moment of the cycle the track covers the whole viewport, edge to edge.
        for (const time of [0, 7_000, 13_000, 20_000, 27_000, 33_000, CYCLE - 1]) {
          await seek(section, time);
          await expectCovered(section, axis, gap);
        }
      });
    }
  }

  test('resizing adds copies without restarting the motion or the pause', async ({ page }) => {
    await page.setViewportSize({ width: 700, height: 900 });
    const section = await open(page, 'default');
    await track(section).evaluate((element) => {
      (window as unknown as { __track: unknown; __animation: unknown }).__track = element;
      (window as unknown as { __animation: unknown }).__animation = element.getAnimations()[0];
    });
    const clones = section.locator('[data-slot="marquee-clone"]');
    const narrow = await clones.count();
    await frames(page, 20);
    const time = () =>
      page.evaluate(
        () =>
          ((window as unknown as { __animation: Animation }).__animation.currentTime as number) ?? 0
      );
    const before = await time();
    await page.setViewportSize({ width: 1600, height: 900 });
    await expect.poll(() => clones.count()).toBeGreaterThan(narrow);
    const same = await page.evaluate(() => {
      const w = window as unknown as { __track: Element; __animation: Animation };
      return {
        track:
          document.querySelector('#fixture-default [data-slot="marquee-content"]') === w.__track,
        animation: w.__track.getAnimations()[0] === w.__animation,
      };
    });
    expect(same).toEqual({ track: true, animation: true });
    expect(await time()).toBeGreaterThanOrEqual(before);
    await expectEvenSpacing(section, 'x', 16);
    // A paused marquee stays paused while it is resized.
    await toggle(section).click();
    await expect.poll(() => playState(section)).toBe('paused');
    const wide = await clones.count();
    await page.setViewportSize({ width: 500, height: 900 });
    await expect.poll(() => clones.count()).toBeLessThan(wide);
    expect(await playState(section)).toBe('paused');
    await expect(toggle(section)).toHaveAccessibleName('Play marquee');
  });

  test('keeps a focused toggle, unavailable, when reduced motion turns on', async ({ page }) => {
    const section = await open(page, 'default');
    await toggle(section).focus();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(toggle(section)).toBeFocused();
    await expect(toggle(section)).toHaveAttribute('aria-disabled', 'true');
    await expect(track(section)).toHaveCSS('animation-name', 'none');
    await page.keyboard.press('Space');
    await expect(toggle(section)).toHaveAccessibleName('Pause marquee');
    await page.locator('body').click({ position: { x: 1, y: 1 } });
    await expect(toggle(section)).toHaveCount(0);
  });

  test('is a static list in print', async ({ page }) => {
    const section = await open(page, 'default');
    await page.emulateMedia({ media: 'print' });
    await expect(track(section)).toHaveCSS('animation-name', 'none');
    await expect(section.locator('[data-slot="marquee-clone"]').first()).toBeHidden();
    await expect(toggle(section)).toBeHidden();
    await expect(section.locator('[data-slot="marquee-viewport"]')).not.toHaveCSS(
      'mask-image',
      /gradient/
    );
  });
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('is a static, fully visible, wrapped list with no button before and after hydration', async ({
    page,
  }) => {
    await page.goto('/e2e/marquee', { waitUntil: 'load' });
    const section = page.locator('#fixture-default');
    await hydrated(page);
    await expect(section.locator('[data-slot="marquee"][data-enhanced]')).toHaveCount(0);
    await expect(toggle(section)).toHaveCount(0);
    await expect(track(section)).toHaveCSS('animation-name', 'none');
    expect(await track(section).evaluate((e) => e.getAnimations().length)).toBe(0);
    await expect(section.locator('[data-slot="marquee-clone"]')).toHaveCount(0);
    await expect(section.getByRole('listitem')).toHaveCount(7);
    for (const item of await section.getByRole('listitem').all()) await expect(item).toBeVisible();
    const fits = await section.locator('[data-slot="marquee-viewport"]').evaluate((element) => ({
      overflow: element.scrollWidth <= element.clientWidth,
    }));
    expect(fits.overflow).toBe(true);
    await expect(section.locator('[data-slot="marquee-viewport"]')).not.toHaveCSS(
      'mask-image',
      /gradient/
    );
  });

  test('a narrow viewport wraps instead of scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto('/e2e/marquee');
    const section = page.locator('#fixture-default');
    await expect(section.getByRole('listitem').first()).toBeVisible();
    const boxes = await section
      .getByRole('listitem')
      .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().right));
    for (const right of boxes) expect(right).toBeLessThanOrEqual(390);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390
    );
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('shows the whole list, no clones, no button and no motion', async ({ page }) => {
    await page.goto('/e2e/marquee');
    const section = page.locator('#fixture-default');
    await expect(section.getByRole('listitem')).toHaveCount(7);
    for (const item of await section.getByRole('listitem').all()) await expect(item).toBeVisible();
    await expect(section.locator('[data-slot="marquee-clone"]')).toHaveCount(0);
    await expect(section.locator('[data-slot="marquee-toggle"]')).toHaveCount(0);
    await expect(track(section)).toHaveCSS('animation-name', 'none');
    // The text is in the document once: no inert measuring copy either.
    await expect(section.locator('ul')).toHaveCount(1);
    await expect(section.locator('[data-slot="marquee-probe"]')).toHaveCount(0);
  });
});

test('shows the static list until hydration, then starts the motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/_next/static/**/*.js', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/e2e/marquee', { waitUntil: 'commit' });
  const section = page.locator('#fixture-default');
  await expect(section.locator('[data-slot="marquee-list"]')).toBeVisible();
  await expect(section.locator('[data-slot="marquee-clone"]')).toHaveCount(0);
  await expect(toggle(section)).toHaveCount(0);
  await expect(track(section)).toHaveCSS('animation-name', 'none');
  release();
  await expect(section.locator('[data-slot="marquee"][data-enhanced]')).toHaveCount(1);
  await expect(toggle(section)).toBeVisible();
});

for (const base of bases) {
  test.describe(`marquee docs on ${base}`, () => {
    test.use({ reducedMotion: 'no-preference' });

    test('moves, pauses and resumes from the preview', async ({ page }) => {
      await page.goto(`/components/${base}/marquee`, { waitUntil: 'domcontentloaded' });
      const preview = page.locator('#preview');
      await expect(preview.locator('[data-preview-hydrated]')).toHaveAttribute(
        'data-preview-hydrated',
        'true'
      );
      await expect(preview.locator('[data-slot="marquee"][data-enhanced]')).toHaveCount(1);
      await preview.getByRole('button', { name: 'Pause marquee' }).click();
      await expect(preview.getByRole('button', { name: 'Play marquee' })).toBeVisible();
      await expect(preview.locator('[data-slot="marquee"]')).toHaveAttribute('data-paused', '');
      await expect.poll(() => playState(preview)).toBe('paused');
      await preview.getByRole('button', { name: 'Play marquee' }).click();
      await expect(preview.locator('[data-slot="marquee"]')).not.toHaveAttribute('data-paused');
      await expect.poll(() => playState(preview)).toBe('running');
    });

    test('the vertical example moves on the block axis', async ({ page }) => {
      await page.goto(`/components/${base}/marquee`, { waitUntil: 'domcontentloaded' });
      const example = page.locator('#example-vertical');
      await expect(example.locator('[data-slot="marquee"][data-enhanced]')).toHaveCount(1);
      const first = await seek(example, 5_000);
      const second = await seek(example, 10_000);
      expect(second.y).toBeGreaterThan(first.y);
      expect(second.x).toBe(first.x);
    });
  });
}

async function visible(section: Locator) {
  return section.evaluate((root) => {
    const viewport = root.querySelector('[data-slot="marquee-viewport"]')!.getBoundingClientRect();
    const vertical = root.querySelector('[data-orientation="vertical"]') !== null;
    return [...root.querySelectorAll('[data-slot="marquee-content"] [data-slot="marquee-item"]')]
      .map((item) => {
        const rect = item.getBoundingClientRect();
        return {
          text: item.textContent,
          position: vertical ? rect.top - viewport.top : rect.left - viewport.left,
          start: vertical ? rect.top : rect.left,
          end: vertical ? rect.bottom : rect.right,
          limit: vertical ? [viewport.top, viewport.bottom] : [viewport.left, viewport.right],
        };
      })
      .filter((item) => item.end > item.limit[0]! && item.start < item.limit[1]!)
      .sort((a, b) => a.position - b.position)
      .map(({ text, position }) => ({ text, position }));
  });
}

/** The track covers the viewport edge to edge: no blank strip at either end. */
async function expectCovered(section: Locator, axis: 'x' | 'y', gap: number) {
  const { port, items } = await section.evaluate((root, vertical) => {
    const viewport = root.querySelector('[data-slot="marquee-viewport"]')!.getBoundingClientRect();
    const rects = [
      ...root.querySelectorAll('[data-slot="marquee-content"] [data-slot="marquee-item"]'),
    ].map((item) => item.getBoundingClientRect());
    return {
      port: vertical ? [viewport.top, viewport.bottom] : [viewport.left, viewport.right],
      items: rects.map((rect) => (vertical ? [rect.top, rect.bottom] : [rect.left, rect.right])),
    };
  }, axis === 'y');
  const start = Math.min(...items.map(([from]) => from!));
  const end = Math.max(...items.map(([, to]) => to!));
  // Items are separated by the gap, and the last one is followed by one.
  expect(start).toBeLessThanOrEqual(port[0]! + 1);
  expect(end + gap).toBeGreaterThanOrEqual(port[1]! - 1);
}

test.describe('the pause control is required', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('a toggle inside the viewport never starts the motion', async ({ page }) => {
    await page.goto('/e2e/marquee', { waitUntil: 'domcontentloaded' });
    const section = page.locator('#fixture-toggle-inside');
    await expect(section.locator('[data-slot="marquee-viewport"]')).toBeVisible();
    await hydrated(page);
    await frames(page, 20);
    await expect(section.locator('[data-slot="marquee"][data-enhanced]')).toHaveCount(0);
    await expect(track(section)).toHaveCSS('animation-name', 'none');
    await expect(section.locator('[data-slot="marquee-clone"]')).toHaveCount(0);
    await expect(toggle(section)).toHaveCount(0);
  });

  test('a controlled marquee without onPausedChange stays static', async ({ page }) => {
    await page.goto('/e2e/marquee', { waitUntil: 'domcontentloaded' });
    const section = page.locator('#fixture-controlled');
    await expect(section.locator('[data-slot="marquee-viewport"]')).toBeVisible();
    await hydrated(page);
    await frames(page, 20);
    await expect(section.locator('[data-slot="marquee"][data-enhanced]')).toHaveCount(0);
    await expect(track(section)).toHaveCSS('animation-name', 'none');
    await expect(toggle(section)).toHaveCount(0);
  });

  test('more than 20 items stay one static list with no measuring copy', async ({ page }) => {
    await page.goto('/e2e/marquee', { waitUntil: 'domcontentloaded' });
    const section = page.locator('#fixture-many');
    await expect(section.getByRole('listitem')).toHaveCount(21);
    await hydrated(page);
    await frames(page, 20);
    await expect(section.locator('[data-slot="marquee"][data-enhanced]')).toHaveCount(0);
    await expect(section.locator('ul')).toHaveCount(1);
    await expect(toggle(section)).toHaveCount(0);
  });

  test('an inner root without a toggle keeps its static fallback inside an enhanced one', async ({
    page,
  }) => {
    await page.goto('/e2e/marquee', { waitUntil: 'domcontentloaded' });
    const section = page.locator('#fixture-nested');
    await expect(section.locator('[data-slot="marquee"][data-enhanced]')).toHaveCount(1);
    const inner = section.locator('#inner');
    await expect(inner.locator('[data-slot="marquee-content"]')).toHaveCSS(
      'animation-name',
      'none'
    );
    await expect(inner.locator('[data-slot="marquee-content"]')).not.toHaveCSS('display', 'flex');
    await expect(inner.locator('[data-slot="marquee-clone"]')).toHaveCount(0);
    expect(
      await inner.locator('[data-slot="marquee-content"]').evaluate((e) => e.getAnimations().length)
    ).toBe(0);
    // And the outer root does not take the inner one's state: pausing it leaves the inner alone.
    await section.getByRole('button', { name: 'Pause marquee' }).click();
    await expect(inner.locator('[data-slot="marquee-content"]')).not.toHaveAttribute('data-paused');
  });

  test('keeps a focused toggle, unavailable, when the viewport needs too many copies', async ({
    page,
  }) => {
    const section = await open(page, 'default');
    // Ten tiles of marquee is past the limit of eight copies, plus the page around it.
    const tile = await section
      .locator('[data-slot="marquee-probe"]')
      .evaluate((element) => element.getBoundingClientRect().width);
    const offset = await page.evaluate(
      (extent) => window.innerWidth - document.querySelector(extent)!.getBoundingClientRect().width,
      '#fixture-default [data-slot="marquee-extent"]'
    );
    await toggle(section).focus();
    await page.setViewportSize({ width: Math.ceil(tile * 10 + offset), height: 900 });
    await expect(section.locator('[data-slot="marquee"][data-enhanced]')).toHaveCount(0);
    await expect(toggle(section)).toBeFocused();
    await expect(toggle(section)).toHaveAttribute('aria-disabled', 'true');
    await page.keyboard.press('Tab');
    await expect(toggle(section)).toHaveCount(0);
  });

  test('settles at every width around the copy limit instead of flickering', async ({ page }) => {
    // Eleven resizes of a very wide page, each watched for 30 frames.
    test.slow();
    const section = await open(page, 'default');
    const tile = await section
      .locator('[data-slot="marquee-probe"]')
      .evaluate((element) => element.getBoundingClientRect().width);
    // The copies are counted against the marquee's own width, not the window's, so the page
    // around it is measured first. The sweep covers the band just under the limit where the
    // moving row used to leak into the layout and flip the count, plus a width far past it.
    const offset = await page.evaluate(
      (extent) => window.innerWidth - document.querySelector(extent)!.getBoundingClientRect().width,
      '#fixture-default [data-slot="marquee-extent"]'
    );
    const widths = [0, 60, 120, 180, 240, 300].map((k) => Math.floor(tile * 8 + offset - k));
    for (const width of [...widths, 6000]) {
      await page.setViewportSize({ width, height: 900 });
      await frames(page, 10);
      const flips = await page.evaluate(
        (count) =>
          new Promise<number>((resolve) => {
            const content = document.querySelector(
              '#fixture-default [data-slot="marquee-content"]'
            )!;
            let changes = 0;
            const observer = new MutationObserver((records) => (changes += records.length));
            observer.observe(content, { attributes: true, attributeFilter: ['data-enhanced'] });
            let left = count;
            const tick = () => {
              if (--left > 0) return requestAnimationFrame(tick);
              observer.disconnect();
              resolve(changes);
            };
            requestAnimationFrame(tick);
          }),
        30
      );
      expect(flips).toBe(0);
    }
  });
});

test.describe('a container that shrinks to fit', () => {
  test.use({ reducedMotion: 'no-preference' });

  for (const [id, width] of [
    ['fit-content', 1280],
    ['flex-item', 1280],
    ['fit-content', 700],
    ['flex-item', 700],
    ['fit-content', 390],
    ['flex-item', 390],
  ] as const) {
    test(`${id} keeps a readable static list at ${width}px instead of a moving sliver`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/e2e/marquee', { waitUntil: 'domcontentloaded' });
      const section = page.locator(`#fixture-${id}`);
      await hydrated(page);
      await frames(page, 20);
      const content = section.locator('[data-slot="marquee-content"]');
      const flips = await content.evaluate(
        (element) =>
          new Promise<number>((resolve) => {
            let changes = 0;
            const observer = new MutationObserver((records) => (changes += records.length));
            observer.observe(element, { attributes: true, attributeFilter: ['data-enhanced'] });
            setTimeout(() => {
              observer.disconnect();
              resolve(changes);
            }, 500);
          })
      );
      expect(flips).toBe(0);
      await expect(section.locator('[data-slot="marquee"][data-enhanced]')).toHaveCount(0);
      await expect(section.locator('[data-slot="marquee-clone"]')).toHaveCount(0);
      await expect(toggle(section)).toHaveCount(0);
      // The static list is readable: it has a width, every item sits inside it, in few rows.
      const viewport = section.locator('[data-slot="marquee-viewport"]');
      const view = await viewport.boundingBox();
      expect(view!.width).toBeGreaterThan(100);
      await expect(section.getByRole('listitem')).toHaveCount(7);
      const items = await section.getByRole('listitem').all();
      const tops = new Set<number>();
      for (const item of items) {
        const box = (await item.boundingBox())!;
        expect(box.width).toBeGreaterThan(0);
        expect(box.x).toBeGreaterThanOrEqual(view!.x - 1);
        expect(box.x + box.width).toBeLessThanOrEqual(view!.x + view!.width + 1);
        tops.add(Math.round(box.y));
      }
      expect(tops.size).toBeLessThanOrEqual(4);
    });
  }
});

test.describe('a container that changes size', () => {
  test.use({ reducedMotion: 'no-preference' });

  // Every width step of a window drag must leave these alone: no strip that moves for a frame and
  // no Pause button that mounts and vanishes.
  for (const [id, start] of [
    ['fit-content', 1280],
    ['fit-content', 700],
    ['flex-item', 700],
    ['fit-content', 390],
    ['flex-item', 390],
    ['fit-root', 1280],
  ] as const) {
    test(`window width steps never flash the control on ${id} at ${start}px`, async ({ page }) => {
      await page.setViewportSize({ width: start, height: 900 });
      await page.goto('/e2e/marquee', { waitUntil: 'domcontentloaded' });
      const section = page.locator(`#fixture-${id}`);
      await hydrated(page);
      await frames(page, 20);
      await section.evaluate((root) => {
        const counts = { flips: 0, mounts: 0 };
        (window as unknown as { __counts: typeof counts }).__counts = counts;
        new MutationObserver((records) => {
          for (const record of records) {
            if (record.type === 'attributes') counts.flips += 1;
            else counts.mounts += record.addedNodes.length;
          }
        }).observe(root, {
          attributes: true,
          attributeFilter: ['data-enhanced'],
          childList: true,
          subtree: true,
        });
      });
      for (const width of [start - 10, start - 20, start - 30, start - 40, start - 50]) {
        await page.setViewportSize({ width, height: 900 });
        await frames(page, 10);
      }
      const counts = await page.evaluate(
        () => (window as unknown as { __counts: { flips: number; mounts: number } }).__counts
      );
      expect(counts.flips).toBe(0);
      expect(counts.mounts).toBe(0);
    });
  }

  test('a container shrunk below one item and grown back moves again', async ({ page }) => {
    const section = await open(page, 'default');
    await section.evaluate((root) => {
      root.style.width = '60px';
    });
    await expect(section.locator('[data-slot="marquee"][data-enhanced]')).toHaveCount(0);
    await expect(section.locator('[data-slot="marquee-clone"]')).toHaveCount(0);
    // No window resize, only the container: the motion comes back by itself.
    await section.evaluate((root) => {
      root.style.width = '';
    });
    await expect(section.locator('[data-slot="marquee"][data-enhanced]')).toHaveCount(1);
    await expect.poll(() => playState(section)).toBe('running');
    await expect(toggle(section)).toBeVisible();
  });
});

test.describe('direction follows the real row', () => {
  test.use({ reducedMotion: 'no-preference' });

  for (const [id, sign] of [
    ['rtl-auto', 1],
    ['rtl-nested', -1],
    ['rtl-content-css', 1],
    ['rtl-content-dir', 1],
  ] as const) {
    test(`${id} moves ${sign > 0 ? 'right' : 'left'} and never uncovers the viewport`, async ({
      page,
    }) => {
      const section = await open(page, id);
      const first = await seek(section, 5_000);
      const second = await seek(section, 10_000);
      expect(Math.sign(second.x - first.x)).toBe(sign);
      for (const time of [0, 9_000, 21_000, 31_000, CYCLE - 1]) {
        await seek(section, time);
        await expectCovered(section, 'x', 16);
      }
    });
  }
});

test.describe('touch', () => {
  test.use({ reducedMotion: 'no-preference', hasTouch: true });

  test('a tap on the toggle pauses and resumes', async ({ page }) => {
    const section = await open(page, 'default');
    await toggle(section).tap();
    await expect.poll(() => playState(section)).toBe('paused');
    await expect(toggle(section)).toHaveAccessibleName('Play marquee');
    await toggle(section).tap();
    await expect.poll(() => playState(section)).toBe('running');
  });
});

test.describe('accessibility tree', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('exposes one list of seven items and no copies', async ({ page }) => {
    const section = await open(page, 'default');
    await expect(section.locator('[data-slot="marquee-content"]')).toMatchAriaSnapshot(`
      - list:
        - listitem: Invoices
        - listitem: Payments
        - listitem: Subscriptions
        - listitem: Refunds
        - listitem: Reports
        - listitem: Webhooks
        - listitem: Exports
    `);
    await expect(section.getByRole('list')).toHaveCount(1);
  });

  test('has no axe violations', async ({ page }) => {
    const section = await open(page, 'default');
    expect(await auditAccessibility(page, { include: ['#fixture-default'] })).toEqual([]);
    await expect(section.getByRole('button', { name: 'Pause marquee' })).toBeVisible();
  });
});

test.describe('direction changes while it runs', () => {
  test.use({ reducedMotion: 'no-preference' });

  const flips = {
    'live-css': (section: Locator) =>
      section.evaluate((element) => {
        element.style.direction = 'rtl';
      }),
    'live-auto': (section: Locator) =>
      section.locator('[data-slot="marquee-list"] li').evaluateAll((nodes) => {
        const words = [
          'الفواتير',
          'المدفوعات',
          'الاشتراكات',
          'التقارير',
          'التصدير',
          'الخطافات',
          'الإعدادات',
        ];
        nodes.forEach((node, index) => (node.textContent = words[index] ?? 'التقارير'));
      }),
  };

  for (const [id, flip] of Object.entries(flips)) {
    test(`${id} follows the flip: it reverses and never uncovers the viewport`, async ({
      page,
    }) => {
      const section = await open(page, id);
      await expect(track(section)).toHaveAttribute('data-inline-direction', 'ltr');
      const before = await seek(section, 5_000);
      const later = await seek(section, 10_000);
      expect(Math.sign(later.x - before.x)).toBe(-1);
      await flip(section);
      await expect(track(section)).toHaveAttribute('data-inline-direction', 'rtl');
      const first = await seek(section, 5_000);
      const second = await seek(section, 10_000);
      expect(Math.sign(second.x - first.x)).toBe(1);
      for (const time of [0, 9_000, 21_000, 31_000, 39_000, CYCLE - 1]) {
        await seek(section, time);
        await expectCovered(section, 'x', 16);
      }
    });
  }
});

test('the vertical bound is dropped in print and the list is whole', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const section = await open(page, 'vertical');
  const viewport = section.locator('[data-slot="marquee-viewport"]');
  const bounded = await viewport.evaluate((element) => element.getBoundingClientRect().height);
  await page.emulateMedia({ media: 'print' });
  await expect(track(section)).toHaveCSS('animation-name', 'none');
  const printed = await viewport.evaluate((element) => ({
    height: element.getBoundingClientRect().height,
    scroll: element.scrollHeight,
    client: element.clientHeight,
  }));
  expect(printed.scroll).toBeLessThanOrEqual(printed.client);
  expect(printed.height).not.toBe(bounded);
  await expect(section.locator('[data-slot="marquee-clone"]').first()).toBeHidden();
});

test('reduced motion before hydration shows the whole list and no button, and keeps it after', async ({
  browser,
}) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/_next/static/**/*.js', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/e2e/marquee', { waitUntil: 'commit' });
  const section = page.locator('#fixture-default');
  await expect(section.getByRole('listitem')).toHaveCount(7);
  for (const item of await section.getByRole('listitem').all()) await expect(item).toBeVisible();
  await expect(toggle(section)).toHaveCount(0);
  await expect(track(section)).toHaveCSS('animation-name', 'none');
  release();
  await hydrated(page);
  await frames(page, 20);
  await expect(toggle(section)).toHaveCount(0);
  await expect(section.locator('[data-slot="marquee-clone"]')).toHaveCount(0);
  await expect(track(section)).toHaveCSS('animation-name', 'none');
  await context.close();
});

test.describe('layout details of the moving marquee', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('keeps the logical axes under a vertical writing mode', async ({ page }) => {
    await page.goto('/e2e/marquee', { waitUntil: 'domcontentloaded' });
    const section = page.locator('#fixture-vertical-rl');
    await expect(section.locator('[data-slot="marquee"][data-enhanced]')).toHaveCount(1);
    const sizes = await section.evaluate((root) => {
      const style = (slot: string) =>
        getComputedStyle(root.querySelector(`[data-slot="${slot}"]`)!);
      const list = style('marquee-list');
      const viewport = root
        .querySelector('[data-slot="marquee-viewport"]')!
        .getBoundingClientRect();
      return {
        // In vertical-rl the block axis is horizontal: the block end is the left side.
        blockEnd: list.paddingLeft,
        inlineEnd: list.paddingBottom,
        viewportWidth: viewport.width,
        viewportHeight: viewport.height,
        contentDisplay: style('marquee-content').display,
      };
    });
    // `sm` is 8rem along the block axis, and the trailing gap is the block-end padding.
    expect(sizes.viewportWidth).toBeCloseTo(128, 0);
    expect(sizes.blockEnd).toBe('16px');
    expect(sizes.inlineEnd).toBe('0px');
    expect(sizes.contentDisplay).toBe('flex');
  });

  test('never exposes a tile count that disagrees with the copies', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const section = await open(page, 'default');
    await page.evaluate(() => {
      const content = document.querySelector<HTMLElement>(
        '#fixture-default [data-slot="marquee-content"]'
      )!;
      const w = window as unknown as { __mismatches: string[]; __seen: Set<string> };
      w.__mismatches = [];
      w.__seen = new Set();
      const check = () => {
        const tiles = content.style.getPropertyValue('--cesco-marquee-tiles');
        const clones = content.querySelectorAll('[data-slot="marquee-clone"]').length;
        w.__seen.add(`${tiles}:${clones}`);
        if (content.hasAttribute('data-enhanced') && tiles !== String(clones + 1)) {
          w.__mismatches.push(`${tiles}:${clones}`);
        }
      };
      new MutationObserver(check).observe(content, {
        attributes: true,
        childList: true,
        subtree: true,
      });
    });
    for (const width of [500, 950, 600, 1280, 700, 1100]) {
      await page.setViewportSize({ width, height: 900 });
      await frames(page, 6);
    }
    const result = await page.evaluate(() => {
      const w = window as unknown as { __mismatches: string[]; __seen: Set<string> };
      return { mismatches: w.__mismatches, seen: w.__seen.size };
    });
    expect(result.seen).toBeGreaterThan(1);
    expect(result.mismatches).toEqual([]);
    await expect(toggle(section)).toHaveCount(1);
  });

  test('hovering an outer viewport pauses only a nested track that opts in', async ({ page }) => {
    await page.goto('/e2e/marquee', { waitUntil: 'domcontentloaded' });
    const section = page.locator('#fixture-nested-hover');
    await expect(section.locator('[data-slot="marquee"][data-enhanced]')).toHaveCount(1);
    const inner = section.locator('#inner-hover');
    // The inner root has no toggle, so it never enhances by itself: force the state its parts
    // would have, to see which selectors match it.
    await inner.evaluate((root) => {
      for (const slot of ['marquee-viewport', 'marquee-content']) {
        root.querySelector(`[data-slot="${slot}"]`)!.setAttribute('data-enhanced', '');
      }
    });
    const innerContent = inner.locator('[data-slot="marquee-content"]');
    const state = () =>
      innerContent.evaluate((element) => getComputedStyle(element).animationPlayState);
    await expect.poll(state).toBe('running');
    await section
      .locator('[data-slot="marquee-viewport"]')
      .first()
      .hover({
        position: { x: 4, y: 4 },
      });
    await expect(track(section).first()).toHaveCSS('animation-play-state', 'paused');
    expect(await state()).toBe('running');
    await inner
      .locator('[data-slot="marquee-viewport"]')
      .evaluate((element) => element.setAttribute('data-pause-on-hover', ''));
    await inner.locator('[data-slot="marquee-viewport"]').hover();
    await expect.poll(state).toBe('paused');
  });

  test('follows a direction change that lands in the same update as the toggle', async ({
    page,
  }) => {
    await page.goto('/e2e/marquee', { waitUntil: 'domcontentloaded' });
    await hydrated(page);
    const section = page.locator('#fixture-switch');
    // Measured and static: there is no toggle yet.
    await expect(section.locator('[data-slot="marquee-probe"]')).toBeAttached();
    await expect(section.locator('[data-slot="marquee"][data-enhanced]')).toHaveCount(0);
    await section.getByRole('button', { name: 'Switch' }).click();
    await expect(section.locator('[data-slot="marquee"][data-enhanced]')).toHaveCount(1);
    await expect(track(section)).toHaveAttribute('data-inline-direction', 'rtl');
    // Right to left content moves toward the end, so to the right.
    const moved = await seek(section, 10_000);
    expect(moved.x).toBeGreaterThan(0);
  });

  test('follows a direction change made on the track itself', async ({ page }) => {
    const section = await open(page, 'default');
    const content = track(section);
    await expect(content).toHaveAttribute('data-inline-direction', 'ltr');
    await content.evaluate((element) => element.setAttribute('dir', 'rtl'));
    await expect(content).toHaveAttribute('data-inline-direction', 'rtl');
    expect((await seek(section, 10_000)).x).toBeGreaterThan(0);
    await content.evaluate((element) => element.removeAttribute('dir'));
    await expect(content).toHaveAttribute('data-inline-direction', 'ltr');
    // A style on the track is watched too, next to the tile count the component writes there.
    await content.evaluate((element) => element.style.setProperty('direction', 'rtl'));
    await expect(content).toHaveAttribute('data-inline-direction', 'rtl');
    await page.setViewportSize({ width: 700, height: 900 });
    await frames(page, 6);
    await expect(content).toHaveAttribute('data-inline-direction', 'rtl');
    expect(
      await content.evaluate((element) => element.style.getPropertyValue('--cesco-marquee-tiles'))
    ).toBe(String((await section.locator('[data-slot="marquee-clone"]').count()) + 1));
  });
});
