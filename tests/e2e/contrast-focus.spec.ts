import { expect, test, type Locator } from '@playwright/test';

async function contrast(locator: Locator, foreground: 'color' | 'outlineColor' | 'borderTopColor') {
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
      let current: Element | null = property !== 'color' ? element.parentElement : element;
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
  await expect.poll(() => contrast(search, 'outlineColor')).toBeGreaterThanOrEqual(3);

  await page.goto('/components/base/password-input');
  const sidebarLink = page
    .getByRole('navigation', { name: 'Registry components' })
    .getByRole('link', { name: 'Password Input' });
  await sidebarLink.focus();
  await expect(sidebarLink).toHaveCSS('outline-style', 'solid');
  await expect(sidebarLink).toHaveCSS('outline-width', '2px');

  const password = page
    .getByRole('region', { name: 'Preview' })
    .getByLabel('Password', { exact: true });
  await password.focus();
  const group = password.locator('xpath=..');
  await expect(group).toHaveCSS('outline-style', 'solid');
  await expect(group).toHaveCSS('outline-width', '2px');
  const highlight = await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.color = 'Highlight';
    document.body.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  });
  await expect(group).toHaveCSS('outline-color', highlight);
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
