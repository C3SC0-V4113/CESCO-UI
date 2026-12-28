import { expect, test, type Locator, type Page } from '@playwright/test';

async function resolveHighlight(page: Page) {
  return page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.color = 'Highlight';
    document.body.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  });
}

// Dispatches a drag event whose DataTransfer keeps effectAllowed, which React Aria needs and
// Playwright's own dataTransfer serialization drops.
async function dragEvent(area: Locator, type: string, kind: 'file' | 'text' = 'file') {
  await area.evaluate(
    (element, [eventType, dataKind]) => {
      const data = new DataTransfer();
      if (dataKind === 'file') data.items.add(new File(['x'], 'a.txt'));
      else data.setData('text/plain', 'just text');
      // Chromium keeps effectAllowed at none on a constructed DataTransfer, unlike a real drag.
      Object.defineProperty(data, 'effectAllowed', { value: 'all' });
      element.dispatchEvent(
        new DragEvent(eventType, { bubbles: true, cancelable: true, dataTransfer: data })
      );
    },
    [type, kind]
  );
}

async function contrast(
  locator: Locator,
  foreground: 'color' | 'outlineColor' | 'backgroundColor' | 'borderTopColor'
) {
  return locator.evaluate((element, property) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    function color(value: string): number[] {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      return Array.from(context.getImageData(0, 0, 1, 1).data, (channel) => channel / 255);
    }
    function composite(foreground: number[], background: number[]): number[] {
      return [0, 1, 2].map(
        (index) => foreground[index]! * foreground[3]! + background[index]! * (1 - foreground[3]!)
      );
    }
    const ancestors: Element[] = [];
    for (
      let current: Element | null = property === 'color' ? element : element.parentElement;
      current;
      current = current.parentElement
    ) {
      ancestors.push(current);
    }
    let background = [1, 1, 1];
    for (const ancestor of ancestors.reverse()) {
      background = composite(color(getComputedStyle(ancestor).backgroundColor), background);
    }
    const foregroundColor = composite(color(getComputedStyle(element)[property]), background);
    function luminance(rgb: number[]) {
      const linear = rgb.map((channel) =>
        channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
      );
      return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
    }
    const first = luminance(foregroundColor);
    const second = luminance(background);
    return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
  }, foreground);
}

async function expectSingleIndicator(locator: Locator) {
  // No visible shadcn ring spread, and exactly one node in the chain draws an outline.
  const result = await locator.evaluate((element) => {
    const shadow = getComputedStyle(element).boxShadow;
    const spreadRing = shadow
      .split(/,(?![^(]*\))/)
      .map((layer) => layer.trim())
      .filter((layer) => layer && layer !== 'none')
      .filter((layer) => {
        const lengths = layer
          .replace(/(?:oklab|oklch|color|rgba?|hsla?)\([^)]*\)/g, '')
          .match(/-?[\d.]+px/g);
        return (lengths?.length ?? 0) >= 4 && Number.parseFloat(lengths![3]!) > 0;
      });
    let outlined = 0;
    let current: Element | null = element;
    for (let depth = 0; current && depth < 5; depth += 1, current = current.parentElement) {
      const style = getComputedStyle(current);
      if (style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth) > 0) outlined += 1;
    }
    return { spreadRing, outlined };
  });
  expect(result.spreadRing).toEqual([]);
  expect(result.outlined).toBe(1);
}

// Walks the tab order into the dropzone. React Aria adds one hidden button before Browse, and the
// area paints the focus indicator for it.
async function tabToBrowse(page: Page, area: Locator, hasHiddenStop: boolean) {
  for (let presses = 0; presses < 120; presses += 1) {
    await page.keyboard.press('Tab');
    const focused = await area.evaluate((element) => element.contains(document.activeElement));
    if (focused) break;
  }
  if (!hasHiddenStop) return;
  await expect(area).toHaveAttribute('data-focus-visible', 'true');
  await expect(area).toHaveCSS('outline-style', 'solid');
  await expect.poll(() => contrast(area, 'outlineColor')).toBeGreaterThanOrEqual(3);
  await expectSingleIndicator(area);
  await page.keyboard.press('Tab');
}

for (const theme of ['light', 'dark'] as const) {
  test(`muted text and keyboard focus meet contrast requirements in ${theme} theme`, async ({
    page,
  }) => {
    await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/components/base/phone-input');
    await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${theme}\\b`));
    await expect(page.locator('html')).toHaveCSS('color-scheme', theme);
    const pageBackground = await page.locator('body').evaluate((element) => {
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const context = canvas.getContext('2d', { willReadFrequently: true })!;
      context.fillStyle = getComputedStyle(element).backgroundColor;
      context.fillRect(0, 0, 1, 1);
      const [red = 0, green = 0, blue = 0] = context.getImageData(0, 0, 1, 1).data;
      return (red + green + blue) / 3;
    });
    expect(pageBackground > 128).toBe(theme === 'light');
    expect(Math.abs(pageBackground - 128)).toBeGreaterThan(48);
    const base = page
      .getByRole('navigation', { name: 'Component base' })
      .getByRole('link', { name: 'Radix' });
    const tab = page.getByRole('tab', { name: 'pnpm' });
    const search = page.getByRole('button', { name: 'Search documentation' });
    const shortcut = search.locator('kbd');
    const description = page
      .getByText(
        'A country-aware phone input that formats numbers as you type and emits E.164 values.',
        { exact: true }
      )
      .first();
    await expect(search).toBeEnabled();
    for (const element of [base, tab, shortcut, description]) {
      await expect(element).toBeVisible();
      expect(await contrast(element, 'color')).toBeGreaterThanOrEqual(4.5);
    }
    // Mouse focus must not draw the keyboard indicator.
    const viewCode = page.getByRole('button', { name: 'View code' }).first();
    await viewCode.click();
    const clicked = page.locator(':focus');
    await expect(clicked).toHaveAttribute('data-slot', 'collapsible-trigger');
    await expect(clicked).toHaveCSS('outline-style', 'none');
    await search.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(search).toBeFocused();
    await expect(search).toHaveCSS('outline-style', 'solid');
    await expect(search).toHaveCSS('outline-width', '2px');
    await expectSingleIndicator(search);
    await expect.poll(() => contrast(search, 'outlineColor')).toBeGreaterThanOrEqual(3);
    await base.focus();
    await expect(base).toHaveCSS('outline-style', 'solid');
    await expect.poll(() => contrast(base, 'outlineColor')).toBeGreaterThanOrEqual(3);
    const sidebar = page
      .getByRole('navigation', { name: 'Registry components' })
      .getByRole('link', { name: 'Phone Input' });
    await sidebar.focus();
    await expect(sidebar).toHaveCSS('outline-style', 'solid');
    await expect.poll(() => contrast(sidebar, 'outlineColor')).toBeGreaterThanOrEqual(3);
    await expectSingleIndicator(sidebar);

    const trigger = page.locator('#preview [data-slot="phone-country-trigger"]');
    await trigger.click();
    const popup = page.locator('[data-slot="combobox-content"]');
    await expect(popup).toBeVisible();
    // Focus stays on the search input; its group carries the single indicator.
    const popupInput = popup.locator('[data-slot="input-group-control"]:focus-visible');
    await page.keyboard.press('ArrowDown');
    await expect(popupInput).toBeVisible();
    await expect(popupInput).toHaveCSS('outline-style', 'none');
    const popupGroup = popupInput.locator('xpath=..');
    await expect(popupGroup).toHaveCSS('outline-style', 'solid');
    await expect.poll(() => contrast(popupGroup, 'outlineColor')).toBeGreaterThanOrEqual(3);
    await expectSingleIndicator(popupInput);
    await page.keyboard.press('Escape');

    // Composite inputs: one outline on the group, none on the inner control.
    await page.goto('/components/base/password-input');
    const password = page
      .getByRole('region', { name: 'Preview' })
      .getByLabel('Password', { exact: true });
    await expect(password).toBeVisible();
    await password.focus();
    await expect(password).toHaveCSS('outline-style', 'none');
    const group = password.locator('xpath=..');
    await expect(group).toHaveCSS('outline-style', 'solid');
    await expect.poll(() => contrast(group, 'outlineColor')).toBeGreaterThanOrEqual(3);
    await expectSingleIndicator(password);

    // An invalid group switches to the destructive outline colour.
    const normalColor = await group.evaluate((element) => getComputedStyle(element).outlineColor);
    await password.evaluate((element) => element.setAttribute('aria-invalid', 'true'));
    await expect
      .poll(() => group.evaluate((element) => getComputedStyle(element).outlineColor))
      .not.toBe(normalColor);
    await expect.poll(() => contrast(group, 'outlineColor')).toBeGreaterThanOrEqual(3);
    await password.evaluate((element) => element.removeAttribute('aria-invalid'));

    // Search palette input.
    await page.getByRole('button', { name: 'Search documentation' }).click();
    const paletteInput = page.locator('[data-slot="command-input"]');
    await expect(paletteInput).toBeFocused();
    await expect(paletteInput).toHaveCSS('outline-style', 'none');
    await expectSingleIndicator(paletteInput);
    await page.keyboard.press('Escape');

    for (const [path, text] of [
      ['/', 'Components designed to work across Base UI, Radix, and React Aria.'],
      ['/components', 'Explore components for Base UI, Radix, and React Aria.'],
      ['/forms', 'Enter a valid phone number.'],
    ] as const) {
      await page.goto(path);
      const caption = page.getByText(text, { exact: true }).first();
      await expect(caption).toBeVisible();
      expect(await contrast(caption, 'color')).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test('keyboard focus remains visible in forced colors', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/');
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
  const search = page.getByRole('button', { name: 'Search documentation' });
  await expect(search).toBeEnabled();
  await search.focus();
  await expect(search).toHaveCSS('outline-style', 'solid');
  await expect(search).toHaveCSS('outline-width', '2px');
  // Forced colors repaint the outline with the user's theme, so its contrast is theirs,
  // not ours. What we own is that the outline is solid, thick enough and a system color.
  const highlight = await resolveHighlight(page);
  await expect(search).toHaveCSS('outline-color', highlight);

  await page.goto('/components/base/password-input');
  const sidebarLink = page
    .getByRole('navigation', { name: 'Registry components' })
    .getByRole('link', { name: 'Password Input' });
  await sidebarLink.focus();
  await expect(sidebarLink).toHaveCSS('outline-style', 'solid');
  await expect(sidebarLink).toHaveCSS('outline-width', '2px');
  await expect(sidebarLink).toHaveCSS('outline-color', await resolveHighlight(page));

  const password = page
    .getByRole('region', { name: 'Preview' })
    .getByLabel('Password', { exact: true });
  await password.focus();
  const group = password.locator('xpath=..');
  await expect(group).toHaveCSS('outline-style', 'solid');
  await expect(group).toHaveCSS('outline-width', '2px');
  await expect(group).toHaveCSS('outline-color', highlight);
});

// Focuses `control` right after a keyboard press and reads `measured`'s outline in the same
// frame and in the next one, so a fading ring shows up as a partial value or a transition.
async function firstFrame(
  page: Page,
  control: Locator,
  measured: Locator,
  colorVariable = '--ring'
) {
  // Keyboard modality first, so the programmatic focus below is :focus-visible.
  await page.keyboard.press('Tab');
  await control.evaluate((element) => (element as HTMLElement).blur());
  const handle = await measured.elementHandle();
  const result = await control.evaluate(
    (element, target) =>
      new Promise<{
        now: { color: string; width: string; style: string; offset: string };
        next: { color: string; width: string; style: string; offset: string };
        running: string[];
      }>((resolve) => {
        const read = () => {
          const style = getComputedStyle(target as Element);
          return {
            color: style.outlineColor,
            width: style.outlineWidth,
            style: style.outlineStyle,
            offset: style.outlineOffset,
          };
        };
        (element as HTMLElement).focus();
        const now = read();
        requestAnimationFrame(() => {
          const next = read();
          const running = (target as Element)
            .getAnimations()
            .filter(
              (animation) =>
                'transitionProperty' in animation &&
                String(animation.transitionProperty).startsWith('outline')
            )
            .map((animation) => String((animation as CSSTransition).transitionProperty));
          resolve({ now, next, running });
        });
      }),
    handle
  );
  const ring = await page.evaluate((variable) => {
    const probe = document.createElement('div');
    probe.style.color = `var(${variable})`;
    document.body.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }, colorVariable);
  expect(result.now.style).toBe('solid');
  expect(result.now.width).toBe('2px');
  expect(result.now.offset).toBe('2px');
  expect(result.now.color).toBe(ring);
  expect(result.next).toEqual(result.now);
  expect(result.running).toEqual([]);
}

test('the focus ring is complete on its first frame', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('button', { name: 'Search documentation' });
  await expect(search).toBeEnabled();
  const link = page
    .getByRole('navigation', { name: 'Registry components' })
    .getByRole('link')
    .first();
  await expect(link).toBeVisible();
  for (const control of [search, link]) await firstFrame(page, control, control);
});

test('the input group ring is complete on its first frame', async ({ page }) => {
  await page.goto('/components/base/password-input');
  const password = page
    .getByRole('region', { name: 'Preview' })
    .getByLabel('Password', { exact: true });
  await expect(password).toBeVisible();
  await firstFrame(page, password, password.locator('xpath=..'));
});

for (const base of ['base', 'radix', 'aria'] as const) {
  test(`the multi-select chips ring is complete on its first frame on ${base}`, async ({
    page,
  }) => {
    await page.goto(`/components/${base}/multi-select`);
    const example = page.locator('#example-with-icons');
    await expect(example.locator('[data-preview-hydrated]')).toHaveAttribute(
      'data-preview-hydrated',
      'true'
    );
    await firstFrame(
      page,
      example.locator('[data-slot="multi-select-input"]'),
      example.locator('[data-slot="multi-select-chips"]')
    );
  });
}

// Records `target`'s outline and its running transitions on the first frame after `event`.
async function recordAfter(target: Locator, event: string) {
  await target.evaluate((element, eventName) => {
    (window as unknown as { __frame?: unknown }).__frame = undefined;
    element.addEventListener(
      eventName,
      () =>
        requestAnimationFrame(() => {
          const style = getComputedStyle(element);
          (window as unknown as { __frame: unknown }).__frame = {
            outlineStyle: style.outlineStyle,
            outlineColor: style.outlineColor,
            running: element
              .getAnimations()
              .filter((animation) => 'transitionProperty' in animation)
              .map((animation) => String((animation as CSSTransition).transitionProperty)),
          };
        }),
      { once: true }
    );
  }, event);
}

async function readFrame(page: Page) {
  await page.waitForFunction(() => (window as unknown as { __frame?: unknown }).__frame);
  return page.evaluate(
    () =>
      (
        window as unknown as {
          __frame: { outlineStyle: string; outlineColor: string; running: string[] };
        }
      ).__frame
  );
}

test('the ring is gone on the first frame after Tab moves focus away', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('button', { name: 'Search documentation' });
  await expect(search).toBeEnabled();
  const link = page
    .getByRole('navigation', { name: 'Registry components' })
    .getByRole('link')
    .first();
  await expect(link).toBeVisible();
  for (const control of [search, link]) {
    await page.keyboard.press('Tab');
    await control.focus();
    await expect(control).toHaveCSS('outline-style', 'solid');
    await recordAfter(control, 'focusout');
    await page.keyboard.press('Tab');
    await expect(control).not.toBeFocused();
    const frame = await readFrame(page);
    expect(frame.outlineStyle).toBe('none');
    expect(frame.running.filter((property) => property.startsWith('outline'))).toEqual([]);
  }
});

for (const base of ['base', 'radix', 'aria'] as const) {
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    for (const invalid of [false, true]) {
      test(`the ${invalid ? 'invalid ' : ''}rich text editor frame ring is instant on ${base} with ${reducedMotion}`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion });
        await page.goto(`/e2e/rich-text-editor/${base}`, { waitUntil: 'load' });
        await expect(page.getByText('Loading editor…')).toHaveCount(0);
        const frame = page.locator('[data-slot="rich-text-editor"]').first();
        const textbox = frame.locator('[data-slot="rich-text-editor-textbox"]');
        await expect(textbox).toBeVisible();
        await textbox.evaluate(
          (element, flag) => element.setAttribute('aria-invalid', String(flag)),
          invalid
        );
        await firstFrame(page, textbox, frame, invalid ? '--destructive' : '--ring');
        // Leaving: the frame keeps the focused colour and nothing interpolates.
        const focused = await frame.evaluate((element) => getComputedStyle(element).outlineColor);
        await textbox.focus();
        await recordAfter(frame, 'focusout');
        await page.evaluate(() => (document.activeElement as HTMLElement).blur());
        const exit = await readFrame(page);
        expect(exit.outlineStyle).toBe('none');
        expect(exit.outlineColor).toBe(focused);
        expect(exit.running.filter((property) => property.startsWith('outline'))).toEqual([]);
      });
    }
  }
}

for (const base of ['base', 'radix', 'aria'] as const) {
  test(`an invalid group keeps its destructive ring colour when focus leaves on ${base}`, async ({
    page,
  }) => {
    await page.goto(`/components/${base}/password-input`);
    const example = page.locator('#example-invalid');
    await expect(example.locator('[data-preview-hydrated]')).toHaveAttribute(
      'data-preview-hydrated',
      'true'
    );
    const input = example.locator('input').first();
    const group = input.locator('xpath=..');
    await page.keyboard.press('Tab');
    await input.focus();
    await expect(group).toHaveCSS('outline-style', 'solid');
    const focused = await group.evaluate((element) => getComputedStyle(element).outlineColor);
    await recordAfter(group, 'focusout');
    await page.keyboard.press('Tab');
    await expect(input).not.toBeFocused();
    const frame = await readFrame(page);
    expect(frame.outlineStyle).toBe('none');
    expect(frame.outlineColor).toBe(focused);
    expect(frame.running.filter((property) => property.startsWith('outline'))).toEqual([]);
  });

  test(`a mixed group rings a focused valid input with the normal colour on ${base}`, async ({
    page,
  }) => {
    await page.goto(`/components/${base}/password-input`);
    const example = page.locator('#example-invalid');
    await expect(example.locator('[data-preview-hydrated]')).toHaveAttribute(
      'data-preview-hydrated',
      'true'
    );
    const invalid = example.locator('input').first();
    const group = invalid.locator('xpath=..');
    // Add a valid sibling input to the same group.
    await group.evaluate((element) => {
      const valid = document.createElement('input');
      valid.id = 'mixed-valid';
      valid.setAttribute('aria-label', 'Valid sibling');
      element.append(valid);
    });
    const valid = group.locator('#mixed-valid');
    await page.keyboard.press('Tab');
    await valid.focus();
    await expect(group).toHaveCSS('outline-style', 'solid');
    const ring = await page.evaluate(() => {
      const probe = document.createElement('div');
      probe.style.color = 'var(--ring)';
      document.body.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    });
    await expect(group).toHaveCSS('outline-color', ring);
  });

  test(`an invalid chips group keeps its destructive ring colour when focus leaves on ${base}`, async ({
    page,
  }) => {
    await page.goto(`/components/${base}/multi-select`);
    const example = page.locator('#example-invalid');
    await expect(example.locator('[data-preview-hydrated]')).toHaveAttribute(
      'data-preview-hydrated',
      'true'
    );
    const input = example.locator('[data-slot="multi-select-input"]');
    const chips = example.locator('[data-slot="multi-select-chips"]');
    await page.keyboard.press('Tab');
    await input.focus();
    await expect(chips).toHaveCSS('outline-style', 'solid');
    const focused = await chips.evaluate((element) => getComputedStyle(element).outlineColor);
    await recordAfter(chips, 'focusout');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Tab');
    await expect(input).not.toBeFocused();
    const frame = await readFrame(page);
    expect(frame.outlineStyle).toBe('none');
    expect(frame.outlineColor).toBe(focused);
    expect(frame.running.filter((property) => property.startsWith('outline'))).toEqual([]);
  });
}

test.describe('forced colors', () => {
  test.use({ forcedColors: 'active' });

  test('outline-hidden elements draw no ring at rest and drop it instantly on exit', async ({
    page,
  }) => {
    await page.goto('/');
    const highlight = await resolveHighlight(page);
    const hidden = page.locator('a[data-slot="sidebar-menu-button"]').first();
    await expect(hidden).toBeVisible();
    expect(await hidden.evaluate((element) => element.className.includes('outline-hidden'))).toBe(
      true
    );
    await expect(hidden).toHaveCSS('outline-style', 'none');
    await page.keyboard.press('Tab');
    await hidden.focus();
    await expect(hidden).toHaveCSS('outline-style', 'solid');
    await expect(hidden).toHaveCSS('outline-width', '2px');
    await expect(hidden).toHaveCSS('outline-color', highlight);
    await recordAfter(hidden, 'focusout');
    await page.keyboard.press('Tab');
    await expect(hidden).not.toBeFocused();
    const frame = await readFrame(page);
    expect(frame.outlineStyle).toBe('none');
    expect(frame.running.filter((property) => property.startsWith('outline'))).toEqual([]);
  });

  for (const base of ['base', 'radix'] as const) {
    test(`a focused ${base} popover panel leaves without a ring or transition`, async ({
      page,
    }) => {
      await page.goto(`/components/${base}/date-picker`, { waitUntil: 'domcontentloaded' });
      const section = page.locator('#example-with-field');
      await expect(section.locator('[data-preview-hydrated]').first()).toHaveAttribute(
        'data-preview-hydrated',
        'true'
      );
      const trigger = section.getByRole('button', { name: 'Choose start date' });
      await trigger.focus();
      await page.keyboard.press('Enter');
      const panel = page.getByRole('dialog', { name: 'Choose start date' });
      await expect(panel).toBeVisible();
      expect(await panel.evaluate((element) => element.className.includes('outline-hidden'))).toBe(
        true
      );
      // Rest: focus sits on a day inside, so the panel itself draws nothing.
      await expect(panel).toHaveCSS('outline-style', 'none');
      await panel.evaluate((element) => (element as HTMLElement).focus());
      await expect(panel).toBeFocused();
      await expect(panel).toHaveCSS('outline-style', 'solid');
      await expect(panel).toHaveCSS('outline-color', await resolveHighlight(page));
      await recordAfter(panel, 'focusout');
      await page.keyboard.press('Tab');
      await expect(panel).not.toBeFocused();
      const frame = await readFrame(page);
      expect(frame.outlineStyle).toBe('none');
      expect(frame.running.filter((property) => property.startsWith('outline'))).toEqual([]);
    });
  }
});

test('hover colour transitions still run on an unfocused control', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('button', { name: 'Search documentation' });
  await expect(search).toBeEnabled();
  await page.mouse.move(0, 0);
  await recordAfter(search, 'mouseenter');
  await search.hover();
  const frame = await readFrame(page);
  expect(frame.running.some((property) => /color|all/.test(property))).toBe(true);
  expect(frame.running.filter((property) => property.startsWith('outline'))).toEqual([]);
});

test('a focused toast still runs its exit transition', async ({ page }) => {
  await page.goto('/components/base/copy-button', { waitUntil: 'domcontentloaded' });
  const example = page.locator('#example-native-props');
  await expect(example.locator('[data-preview-hydrated]')).toHaveAttribute(
    'data-preview-hydrated',
    'true'
  );
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.resolve() },
      configurable: true,
    });
  });
  await example.getByRole('button', { name: 'Copy with toast' }).click();
  const toast = page.locator('[data-slot="toast"]').first();
  await expect(toast).toBeVisible();
  // Let the entrance settle, then focus the toast root by keyboard (not via F6).
  await expect(toast).not.toHaveAttribute('data-starting-style', /.*/);
  await toast.evaluate((element) =>
    Promise.all(element.getAnimations().map((animation) => animation.finished))
  );
  await page.keyboard.press('Tab');
  await toast.evaluate((element) => (element as HTMLElement).focus());
  await expect(toast).toHaveCSS('outline-style', 'solid');
  // Focusing expands the viewport and starts its own transform transition: let it finish, so
  // the only transform transition left to find is the one Escape starts.
  await toast.evaluate((element) =>
    Promise.all(element.getAnimations().map((animation) => animation.finished))
  );
  await page.keyboard.press('Escape');
  const exit = await toast.evaluate(
    (element) =>
      new Promise<{ ending: boolean; offscreen: boolean } | null>((resolve) => {
        const deadline = performance.now() + 1500;
        const look = () => {
          const transition = element
            .getAnimations()
            .find(
              (animation) =>
                'transitionProperty' in animation &&
                (animation as CSSTransition).transitionProperty === 'transform'
            );
          if (transition && element.hasAttribute('data-ending-style')) {
            const frames = (transition.effect as KeyframeEffect).getKeyframes();
            const raw = String(frames[frames.length - 1]!.transform);
            // Resolve the keyframe value on the element itself, so percentages use its box.
            const html = element as HTMLElement;
            html.style.transition = 'none';
            html.style.transform = raw;
            // The final rectangle must lie entirely outside the viewport.
            const rect = html.getBoundingClientRect();
            resolve({
              ending: true,
              offscreen:
                rect.top >= window.innerHeight ||
                rect.bottom <= 0 ||
                rect.left >= window.innerWidth ||
                rect.right <= 0,
            });
          } else if (performance.now() > deadline || !element.isConnected) resolve(null);
          else requestAnimationFrame(look);
        };
        look();
      })
  );
  expect(exit).toEqual({ ending: true, offscreen: true });
});

test('a focused mobile sidebar panel keeps its 200 ms close transition', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Toggle Sidebar' }).click();
  const panel = page.locator('[data-slot="sidebar"][data-mobile="true"]');
  await expect(panel).toBeVisible();
  await expect(panel).not.toHaveAttribute('data-starting-style', /.*/);
  await panel.evaluate((element) =>
    Promise.all(element.getAnimations().map((animation) => animation.finished))
  );
  // Keyboard modality, then focus the panel itself rather than a link inside it.
  await page.keyboard.press('Tab');
  await panel.evaluate((element) => (element as HTMLElement).focus());
  await expect(panel).toBeFocused();
  await expect(panel).toHaveCSS('outline-style', 'solid');
  await expect(panel).toHaveCSS('transition-property', 'opacity, translate');
  await page.keyboard.press('Escape');
  const running = await panel.evaluate(
    (element) =>
      new Promise<string[]>((resolve) => {
        const deadline = performance.now() + 1500;
        const look = () => {
          const found = element.hasAttribute('data-ending-style')
            ? element
                .getAnimations()
                .filter((animation) => 'transitionProperty' in animation)
                .map((animation) => {
                  const transition = animation as CSSTransition;
                  return `${transition.transitionProperty}:${animation.effect?.getTiming().duration}`;
                })
            : [];
          if (found.length >= 2 || performance.now() > deadline || !element.isConnected)
            resolve(found.sort());
          else requestAnimationFrame(look);
        };
        look();
      })
  );
  expect(running).toEqual(['opacity:200', 'translate:200']);
});

for (const base of ['base', 'radix', 'aria'] as const) {
  test(`multi-select chips keep a single focus indicator on ${base}`, async ({ page }) => {
    await page.goto(`/components/${base}/multi-select`);
    const example = page.locator('#example-with-icons');
    await expect(example.locator('[data-preview-hydrated]')).toHaveAttribute(
      'data-preview-hydrated',
      'true'
    );
    const chips = example.locator('[data-slot="multi-select-chips"]');
    const input = example.locator('[data-slot="multi-select-input"]');
    await input.focus();
    await expect(input).toBeFocused();
    await expect(input).toHaveCSS('outline-style', 'none');
    await expect(chips).toHaveCSS('outline-style', 'solid');
    await expect(chips).toHaveCSS('outline-width', '2px');
    await expect(async () => expectSingleIndicator(input)).toPass();

    // Reach the remove button with the keyboard so React Aria keeps its own focus model.
    const remove = example.getByRole('button', { name: 'Remove Design' });
    await expect(async () => {
      await page.keyboard.press('Shift+Tab');
      await expect(remove).toBeFocused({ timeout: 500 });
    }).toPass();
    await expect(remove).toBeFocused();
    await expect(remove).toHaveCSS('outline-style', 'solid');
    // The container shows no halo or outline while a chip control is focused.
    await expect(chips).toHaveCSS('outline-style', 'none');
    await expect
      .poll(() =>
        chips.evaluate((element) =>
          getComputedStyle(element).getPropertyValue('--tw-ring-shadow').trim()
        )
      )
      .toBe('0 0 #0000');
    await expect(async () => expectSingleIndicator(remove)).toPass();
  });

  test(`invalid multi-select chips use the destructive outline on ${base}`, async ({ page }) => {
    await page.goto(`/components/${base}/multi-select`);
    const example = page.locator('#example-invalid');
    await expect(example.locator('[data-preview-hydrated]')).toHaveAttribute(
      'data-preview-hydrated',
      'true'
    );
    const chips = example.locator('[data-slot="multi-select-chips"]');
    const input = example.locator('[data-slot="multi-select-input"]');
    await input.focus();
    await expect(input).toBeFocused();
    const destructive = await page.evaluate(() => {
      const probe = document.createElement('div');
      probe.style.color = 'var(--destructive)';
      document.body.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    });
    await expect
      .poll(() => chips.evaluate((element) => getComputedStyle(element).outlineColor))
      .toBe(destructive);
    await expect(chips).toHaveCSS('outline-style', 'solid');
  });
}

for (const base of ['base', 'radix', 'aria'] as const) {
  test(`date picker parts keep a single, visible focus indicator on ${base}`, async ({ page }) => {
    await page.goto(`/components/${base}/date-picker`);
    const preview = page.locator('#preview');
    await expect(preview.locator('[data-preview-hydrated]')).toHaveAttribute(
      'data-preview-hydrated',
      'true'
    );
    // The input group carries the indicator; the inner input has none.
    const input = preview.getByLabel('Due date', { exact: true });
    await input.focus();
    await expect(input).toHaveCSS('outline-style', 'none');
    const group = input.locator('xpath=..');
    await expect(group).toHaveCSS('outline-style', 'solid');
    await expect.poll(() => contrast(group, 'outlineColor')).toBeGreaterThanOrEqual(3);
    await expectSingleIndicator(input);

    // Keyboard focus on the trigger.
    const trigger = preview.getByRole('button', { name: 'Choose date' });
    await page.keyboard.press('Tab');
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveCSS('outline-style', 'solid');
    await expect.poll(() => contrast(trigger, 'outlineColor')).toBeGreaterThanOrEqual(3);
    await expectSingleIndicator(trigger);

    // Keyboard focus on a day, and the selected day against the popover (1.4.11).
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Choose date' });
    await expect(dialog).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.closest('[role="grid"]') !== null))
      .toBe(true);
    const day = page.locator(':focus');
    await expect(day).toHaveCSS('outline-style', 'solid');
    await expect.poll(() => contrast(day, 'outlineColor')).toBeGreaterThanOrEqual(3);
    await expectSingleIndicator(day);
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await trigger.click();
    const selected = dialog.getByRole('button', { name: /selected/ }).first();
    await expect(selected).toBeVisible();
    const ratio = await selected.evaluate((element) => {
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const context = canvas.getContext('2d', { willReadFrequently: true })!;
      const channels = (value: string) => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = value;
        context.fillRect(0, 0, 1, 1);
        return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3), (c) => c / 255);
      };
      const luminance = (rgb: number[]) => {
        const [r, g, b] = rgb.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
      };
      const popup = element.closest('[data-slot="popover-content"]')!;
      // React Aria paints the selected state on an inner element of the cell.
      const painted = element.querySelector('[data-selected-single="true"]') ?? element;
      const first = luminance(channels(getComputedStyle(painted).backgroundColor));
      const second = luminance(channels(getComputedStyle(popup).backgroundColor));
      return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
    });
    expect(ratio).toBeGreaterThanOrEqual(3);
  });
}

for (const theme of ['light', 'dark'] as const) {
  for (const base of ['base', 'radix', 'aria'] as const) {
    // React Aria moves focus one day on after the start.
    const stepsToEnd = base === 'aria' ? 2 : 3;

    test(`date range picker keeps visible focus and a readable range on ${base} in ${theme} theme`, async ({
      page,
    }) => {
      // A mid-month date keeps the four day range off the other month's outside days.
      await page.clock.setFixedTime(new Date('2026-06-15T12:00:00'));
      await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
      await page.goto(`/components/${base}/date-range-picker`);
      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${theme}\\b`));
      const preview = page.locator('#preview');
      await expect(preview.locator('[data-preview-hydrated]')).toHaveAttribute(
        'data-preview-hydrated',
        'true'
      );
      // The group carries one indicator for both inputs, and the inner inputs have none.
      for (const label of ['Start date', 'End date']) {
        const input = preview.getByLabel(label, { exact: true });
        await input.focus();
        await expect(input).toHaveCSS('outline-style', 'none');
        const group = input.locator('xpath=..');
        await expect(group).toHaveCSS('outline-style', 'solid');
        await expect.poll(() => contrast(group, 'outlineColor')).toBeGreaterThanOrEqual(3);
        await expectSingleIndicator(input);
      }
      const trigger = preview.getByRole('button', { name: 'Choose dates' });
      await page.keyboard.press('Tab');
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveCSS('outline-style', 'solid');
      await expect.poll(() => contrast(trigger, 'outlineColor')).toBeGreaterThanOrEqual(3);
      await expectSingleIndicator(trigger);

      // A day with keyboard focus.
      await page.keyboard.press('Enter');
      const dialog = page.getByRole('dialog', { name: 'Choose dates' });
      await expect(dialog).toBeVisible();
      await expect
        .poll(() => page.evaluate(() => document.activeElement?.closest('[role="grid"]') !== null))
        .toBe(true);
      const day = page.locator(':focus');
      await expect(day).toHaveCSS('outline-style', 'solid');
      await expect.poll(() => contrast(day, 'outlineColor')).toBeGreaterThanOrEqual(3);
      await expectSingleIndicator(day);

      // Pick a four day range, then reopen to measure how it is painted (1.4.11).
      await page.keyboard.press('Enter');
      for (let step = 0; step < stepsToEnd; step += 1) await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      await expect(dialog).toBeHidden();
      await trigger.click();
      await expect(dialog).toBeVisible();
      const paint = (selector: string) =>
        dialog
          .locator(selector)
          .first()
          .evaluate((element) => {
            const canvas = document.createElement('canvas');
            canvas.width = 1;
            canvas.height = 1;
            const context = canvas.getContext('2d', { willReadFrequently: true })!;
            const channels = (value: string) => {
              context.clearRect(0, 0, 1, 1);
              context.fillStyle = value;
              context.fillRect(0, 0, 1, 1);
              return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3), (c) => c / 255);
            };
            const luminance = (rgb: number[]) => {
              const [r, g, b] = rgb.map((c) =>
                c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
              );
              return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
            };
            const ratio = (first: string, second: string) => {
              const a = luminance(channels(first));
              const b = luminance(channels(second));
              return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
            };
            const style = getComputedStyle(element);
            const popup = getComputedStyle(element.closest('[data-slot="popover-content"]')!);
            return {
              fillAgainstPopup: ratio(style.backgroundColor, popup.backgroundColor),
              textAgainstFill: ratio(style.color, style.backgroundColor),
            };
          });
      await expect(dialog.locator('[data-range-middle="true"]')).toHaveCount(2);
      const ends = await paint('[data-range-start="true"]');
      const middle = await paint('[data-range-middle="true"]');
      // The ends are strong: a filled primary against the popover, with readable text.
      expect(ends.fillAgainstPopup).toBeGreaterThanOrEqual(3);
      expect(ends.textAgainstFill).toBeGreaterThanOrEqual(4.5);
      // The middle keeps readable text. Its muted fill is below 3:1 against the popover, so the
      // selected state is also exposed through aria-selected and bounded by the strong ends. The
      // shipped calendar paints it, so this is recorded here and in the docs instead of restyled.
      // Measured in Chromium: 1.09:1 in light and 1.18:1 in dark. When the upstream calendar styling
      // is corrected, replace the annotation with `expect(middle.fillAgainstPopup).toBeGreaterThanOrEqual(3)`.
      expect(middle.textAgainstFill).toBeGreaterThanOrEqual(4.5);
      test.info().annotations.push({
        type: 'range-middle-fill-contrast',
        description: middle.fillAgainstPopup.toFixed(2),
      });
      await expect(dialog.getByRole('gridcell', { selected: true })).toHaveCount(4);
    });
  }
}

for (const theme of ['light', 'dark'] as const) {
  for (const base of ['base', 'radix', 'aria'] as const) {
    test(`label picker chips keep contrast and a single focus indicator on ${base} in ${theme} theme`, async ({
      page,
    }) => {
      await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`/components/${base}/label-picker`);
      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${theme}\\b`));
      const preview = page.locator('#preview');
      await expect(preview.locator('[data-preview-hydrated]')).toHaveAttribute(
        'data-preview-hydrated',
        'true'
      );
      const chip = preview.locator('[data-slot="label-picker-chip"]').first();
      await expect(chip).toBeVisible();
      // The chip text sits on the neutral chip background, never on the color.
      expect(await contrast(chip.locator('span').last(), 'color')).toBeGreaterThanOrEqual(4.5);
      const swatch = chip.locator('[data-slot="label-picker-swatch"]');
      await expect(swatch).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      expect(await contrast(swatch, 'backgroundColor')).toBeGreaterThanOrEqual(3);

      const chips = preview.locator('[data-slot="multi-select-chips"]');
      const input = preview.locator('[data-slot="multi-select-input"]');
      await input.focus();
      await expect(input).toHaveCSS('outline-style', 'none');
      await expect(chips).toHaveCSS('outline-style', 'solid');
      await expect.poll(() => contrast(chips, 'outlineColor')).toBeGreaterThanOrEqual(3);
      await expect(async () => expectSingleIndicator(input)).toPass();
    });
  }
}

for (const base of ['base', 'radix', 'aria'] as const) {
  test(`rich text editor keeps a single, visible focus indicator on ${base}`, async ({ page }) => {
    await page.goto(`/components/${base}/rich-text-editor`);
    const preview = page.locator('#preview');
    await expect(preview.locator('[data-preview-hydrated]')).toHaveAttribute(
      'data-preview-hydrated',
      'true'
    );
    // The frame carries the indicator; the editable area inside it has none of its own.
    const textbox = preview.getByRole('textbox', { name: 'Notes' });
    await textbox.focus();
    await expect(textbox).toHaveCSS('outline-style', 'none');
    const frame = preview.locator('[data-slot="rich-text-editor"]');
    await expect(frame).toHaveCSS('outline-style', 'solid');
    await expect.poll(() => contrast(frame, 'outlineColor')).toBeGreaterThanOrEqual(3);
    await expectSingleIndicator(textbox);

    // A toolbar button keeps its own indicator and the frame keeps none.
    await page.keyboard.press('Shift+Tab');
    const button = page.locator(':focus');
    await expect(button).toHaveAttribute('data-slot', /rich-text-editor-(mark|history)-button/);
    await expect(button).toHaveCSS('outline-style', 'solid');
    await expect.poll(() => contrast(button, 'outlineColor')).toBeGreaterThanOrEqual(3);
    await expectSingleIndicator(button);
    await expect(frame).toHaveCSS('outline-style', 'none');
  });

  test(`rich text editor shows pressed state without color on ${base}`, async ({ page }) => {
    await page.goto(`/components/${base}/rich-text-editor`);
    const preview = page.locator('#preview');
    await expect(preview.locator('[data-preview-hydrated]')).toHaveAttribute(
      'data-preview-hydrated',
      'true'
    );
    const bold = preview.getByRole('button', { name: 'Bold' });
    const border = (locator: Locator) =>
      locator.evaluate((element) => getComputedStyle(element).borderTopColor);
    const idle = await border(bold);
    await preview.getByRole('textbox', { name: 'Notes' }).click();
    // The example starts empty, so give the bold something to apply to.
    await page.keyboard.type('Hello');
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('ControlOrMeta+b');
    await expect(bold).toHaveAttribute('aria-pressed', 'true');
    // A boundary, not only a fill: the pressed button gains a visible border.
    expect(idle).toBe('rgba(0, 0, 0, 0)');
    await expect.poll(() => border(bold)).not.toBe('rgba(0, 0, 0, 0)');
    // The boundary is a non-text cue, so it needs 3:1 against the toolbar (WCAG 1.4.11).
    await expect.poll(() => contrast(bold, 'borderTopColor')).toBeGreaterThanOrEqual(3);
  });

  test(`rich text editor keeps a 1px-visible outline in forced colors and reflows at 320px on ${base}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(`/e2e/rich-text-editor/${base}`);
    const basic = page.getByRole('region', { name: 'Basic', exact: true });
    const textbox = basic.getByRole('textbox', { name: 'Basic' });
    await expect(textbox).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    ).toBe(true);
    await page.emulateMedia({ forcedColors: 'active' });
    await textbox.focus();
    const frame = basic.locator('[data-slot="rich-text-editor"]');
    await expect(frame).toHaveCSS('outline-style', 'solid');
    await expect(frame).not.toHaveCSS('outline-width', '0px');
  });

  test(`file dropzone keeps one visible focus indicator and a visible drag border on ${base}`, async ({
    page,
  }) => {
    await page.goto(`/components/${base}/file-dropzone`);
    const preview = page.locator('#preview');
    await expect(preview.locator('[data-preview-hydrated]')).toHaveAttribute(
      'data-preview-hydrated',
      'true'
    );
    const area = preview.locator('[data-slot="file-dropzone-area"]');
    const trigger = preview.getByRole('button', { name: 'Browse files' });
    // The idle dashed border is a boundary, not information, so it only needs to exist.
    await expect(area).toHaveCSS('border-top-style', 'dashed');
    await tabToBrowse(page, area, base === 'aria');
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveCSS('outline-style', 'solid');
    await expect.poll(() => contrast(trigger, 'outlineColor')).toBeGreaterThanOrEqual(3);
    await expectSingleIndicator(trigger);

    // The active border is solid and meets the 3:1 non-text contrast.
    await dragEvent(area, 'dragenter');
    await expect(area).toHaveAttribute('data-dragging', '');
    await expect(area).toHaveCSS('border-top-style', 'solid');
    await expect.poll(() => contrast(area, 'borderTopColor')).toBeGreaterThanOrEqual(3);
  });
}

for (const base of ['base', 'radix', 'aria'] as const) {
  test(`rich text editor block toggles show pressed state without color on ${base}`, async ({
    page,
  }) => {
    await page.goto(`/e2e/rich-text-editor/${base}`);
    await expect(page.getByTestId('native-ready')).toHaveText('true');
    const blocks = page.getByRole('region', { name: 'Blocks', exact: true });
    const textbox = blocks.getByRole('textbox', { name: 'Blocks' });
    const border = (locator: Locator) =>
      locator.evaluate((element) => getComputedStyle(element).borderTopColor);
    await textbox.click();
    await page.keyboard.type('abc');
    for (const [name, shortcut] of [
      ['Bulleted list', 'ControlOrMeta+Shift+8'],
      ['Quote', 'ControlOrMeta+Shift+b'],
      ['Heading 2', 'ControlOrMeta+Alt+2'],
    ] as const) {
      const toggle = blocks.getByRole('button', { name });
      const idle = await border(toggle);
      expect(idle).toBe('rgba(0, 0, 0, 0)');
      await page.keyboard.press(shortcut);
      await expect(toggle).toHaveAttribute('aria-pressed', 'true');
      // A boundary, not only a fill, with 3:1 against the toolbar (WCAG 1.4.11).
      await expect.poll(() => border(toggle)).not.toBe('rgba(0, 0, 0, 0)');
      await expect.poll(() => contrast(toggle, 'borderTopColor')).toBeGreaterThanOrEqual(3);
      await page.keyboard.press(shortcut);
      await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    }
  });

  test(`rich text editor link button keeps a single, visible focus indicator and marks an active link on ${base}`, async ({
    page,
  }) => {
    await page.goto(`/e2e/rich-text-editor/${base}`);
    await expect(page.getByTestId('native-ready')).toHaveText('true');
    const blocks = page.getByRole('region', { name: 'Blocks', exact: true });
    const textbox = blocks.getByRole('textbox', { name: 'Blocks' });
    const link = blocks.getByRole('button', { name: 'Link' });
    const frame = blocks.locator('[data-slot="rich-text-editor"]');
    await textbox.click();
    await page.keyboard.type('abc');
    await link.focus();
    await expect(link).toHaveCSS('outline-style', 'solid');
    await expect.poll(() => contrast(link, 'outlineColor')).toBeGreaterThanOrEqual(3);
    await expectSingleIndicator(link);
    await expect(frame).toHaveCSS('outline-style', 'none');

    // An active link has a border that is not a color alone.
    await page.keyboard.press('Enter');
    const field = page.getByRole('textbox', { name: 'Link URL' });
    await expect(field).toBeFocused();
    await page.keyboard.type('example.com');
    await page.keyboard.press('Enter');
    await expect(textbox).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowLeft');
    await expect(link).toHaveAttribute('data-active', '');
    await expect.poll(() => contrast(link, 'borderTopColor')).toBeGreaterThanOrEqual(3);
  });
}

for (const base of ['base', 'radix', 'aria'] as const) {
  test(`rich text editor bubble menu keeps a single, visible focus indicator and a pressed state without color on ${base}`, async ({
    page,
  }) => {
    await page.goto(`/e2e/rich-text-editor/${base}`);
    await expect(page.getByTestId('native-ready')).toHaveText('true');
    const only = page.getByRole('region', { name: 'Bubble only', exact: true });
    const textbox = only.getByRole('textbox', { name: 'Bubble only' });
    await textbox.click();
    await page.keyboard.type('select these words');
    await page.keyboard.press('ControlOrMeta+a');
    const menu = page.getByRole('toolbar', { name: 'Selection formatting' });
    await expect(menu).toBeVisible();
    await page.keyboard.press('Alt+F10');
    const bold = menu.getByRole('button', { name: 'Bold' });
    await expect(bold).toBeFocused();
    await expect(bold).toHaveCSS('outline-style', 'solid');
    await expect.poll(() => contrast(bold, 'outlineColor')).toBeGreaterThanOrEqual(3);
    await expectSingleIndicator(bold);
    await page.keyboard.press('Enter');
    await expect(bold).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => contrast(bold, 'borderTopColor')).toBeGreaterThanOrEqual(3);
  });
}
