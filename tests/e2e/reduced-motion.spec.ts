import { expect, test, type Locator, type Page } from '@playwright/test';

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

async function expectUploadMotion(isReduced: boolean, title: Locator, indicator: Locator) {
  if (isReduced) {
    await expect(title).toHaveCSS('animation-name', 'none');
    await expect(indicator).toHaveCSS('transition-property', 'none');
    return;
  }
  await expect(title).not.toHaveCSS('animation-name', 'none');
  await expect(indicator).not.toHaveCSS('transition-property', 'none');
}

async function expectNoMovement(locator: Locator) {
  await expect(locator).toHaveCount(1);
  await expect(locator).toHaveCSS('animation-name', 'none');
  await expect(locator).toHaveCSS('transition-property', 'none');
  const movement = await locator.evaluate((element) =>
    element.getAnimations().flatMap((animation) => {
      const effect = animation.effect;
      if (!(effect instanceof KeyframeEffect)) return [];
      return effect
        .getKeyframes()
        .flatMap((frame) =>
          Object.keys(frame).filter((property) =>
            [
              'transform',
              'translate',
              'scale',
              'width',
              'height',
              'left',
              'right',
              'top',
              'bottom',
            ].includes(property)
          )
        );
    })
  );
  expect(movement).toEqual([]);
}

async function expectAnchored(trigger: Locator, popup: Locator) {
  const triggerBox = (await trigger.boundingBox())!;
  const popupBox = (await popup.boundingBox())!;
  const gap =
    popupBox.y >= triggerBox.y
      ? popupBox.y - (triggerBox.y + triggerBox.height)
      : triggerBox.y - (popupBox.y + popupBox.height);
  expect(gap).toBeGreaterThanOrEqual(-2);
  expect(gap).toBeLessThan(24);
  expect(popupBox.x).toBeLessThan(triggerBox.x + triggerBox.width);
  expect(popupBox.x + popupBox.width).toBeGreaterThan(triggerBox.x);
}

async function openSearch(page: Page, method: 'keyboard' | 'click', search: Locator) {
  if (method === 'keyboard') await page.keyboard.press('Control+k');
  else await search.click();
}

for (const [method, reducedMotion] of [
  ['keyboard', 'reduce'],
  ['click', 'reduce'],
  ['keyboard', 'no-preference'],
  ['click', 'no-preference'],
] as const) {
  test(`search opens instantly by ${method} with ${reducedMotion}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto('/');
    const search = page.getByRole('button', { name: 'Search documentation' });
    await expect(search).toBeEnabled();
    await openSearch(page, method, search);
    const dialog = page.getByRole('dialog', { name: 'Search' });
    const overlay = page.locator('[data-slot="dialog-overlay"]');
    await expect(dialog).toBeVisible();
    await expect(overlay).toHaveCount(1);
    for (const surface of [dialog, overlay]) {
      await expect(surface).toHaveCSS('animation-name', 'none');
      await expect(surface).toHaveCSS('transition-property', 'none');
      expect(await surface.evaluate((element) => element.getAnimations().length)).toBe(0);
    }
    const box = (await dialog.boundingBox())!;
    const viewport = page.viewportSize()!;
    expect(Math.abs(box.x + box.width / 2 - viewport.width / 2)).toBeLessThan(2);
    // The palette sits at one third of the viewport height with no leftover transform.
    expect(Math.abs(box.y - viewport.height / 3)).toBeLessThan(2);
    expect(box.y + box.height).toBeLessThan(viewport.height);
    await expect(dialog).toHaveCSS('transform', 'none');
  });
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('theme dropdown and desktop sidebar do not move', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Toggle theme' }).click();
    const menu = page.locator('[data-slot="dropdown-menu-content"]');
    await expect(menu).toBeVisible();
    await expectNoMovement(menu);
    await page.keyboard.press('Escape');
    const sidebar = page.locator('[data-slot="sidebar"][data-state]');
    await expect(sidebar).toHaveAttribute('data-state', 'expanded');
    await page.keyboard.press('Control+b');
    await expect(sidebar).toHaveAttribute('data-state', 'collapsed');
    await expectNoMovement(page.locator('[data-slot="sidebar-gap"]'));
    await expectNoMovement(page.locator('[data-slot="sidebar-container"]'));
    // Icon-mode resize transitions on real sidebar parts.
    await expectNoMovement(page.locator('[data-slot="sidebar-menu-button"]').first());
  });

  test('tooltip zoom entrance is neutralised', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      const tooltip = document.createElement('div');
      tooltip.dataset.slot = 'tooltip-content';
      tooltip.dataset.open = '';
      tooltip.id = 'injected-tooltip';
      tooltip.className =
        'fixed top-4 left-4 duration-100 data-open:animate-in data-open:zoom-in-95';
      tooltip.textContent = 'Tip';
      document.body.append(tooltip);
    });
    await expect(page.locator('#injected-tooltip')).toHaveCSS('animation-name', 'none');
    await expectNoMovement(page.locator('#injected-tooltip'));
  });

  test('mobile sidebar does not slide', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Toggle Sidebar' }).click();
    const sidebar = page.locator('[data-slot="sidebar"][data-mobile="true"]');
    await expect(sidebar).toBeVisible();
    await expectNoMovement(sidebar);
    await expect(sidebar).toHaveCSS('translate', 'none');
    await expectNoMovement(page.locator('[data-slot="sheet-overlay"]'));
  });

  test('a focused mobile sidebar panel stays still', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Toggle Sidebar' }).click();
    const sidebar = page.locator('[data-slot="sidebar"][data-mobile="true"]');
    await expect(sidebar).toBeVisible();
    await page.keyboard.press('Tab');
    await sidebar.evaluate((element) => (element as HTMLElement).focus());
    await expect(sidebar).toBeFocused();
    await expect(sidebar).toHaveCSS('transition-property', 'none');
    await expect(sidebar).toHaveCSS('translate', 'none');
    await page.keyboard.press('Escape');
    await expect(sidebar).toBeHidden();
  });

  for (const base of ['base', 'radix', 'aria'] as const) {
    test(`${base} date picker dialog does not move and stays anchored to its trigger`, async ({
      page,
    }) => {
      await page.goto(`/components/${base}/date-picker`);
      const preview = page.locator('#preview');
      await expect(preview.locator('[data-preview-hydrated]')).toHaveAttribute(
        'data-preview-hydrated',
        'true'
      );
      const trigger = preview.getByRole('button', { name: 'Choose date' });
      await trigger.click();
      const popup = page.locator('[data-slot="popover-content"]');
      await expect(popup).toBeVisible();
      await expectNoMovement(popup);
      // A modal popover hides the rest of the page from the accessibility tree, so find it by slot.
      await expectAnchored(preview.locator('[data-slot="date-picker-trigger"]'), popup);
    });
  }

  for (const base of ['base', 'radix', 'aria'] as const) {
    test(`${base} date range picker dialog does not move and stays anchored to its trigger`, async ({
      page,
    }) => {
      await page.goto(`/components/${base}/date-range-picker`);
      const preview = page.locator('#preview');
      await expect(preview.locator('[data-preview-hydrated]')).toHaveAttribute(
        'data-preview-hydrated',
        'true'
      );
      await preview.getByRole('button', { name: 'Choose dates' }).click();
      const popup = page.locator('[data-slot="popover-content"]');
      await expect(popup).toBeVisible();
      await expectNoMovement(popup);
      await expectAnchored(preview.locator('[data-slot="date-range-picker-trigger"]'), popup);
    });
  }

  for (const [base, popupSlot] of [
    ['base', 'combobox-content'],
    ['radix', 'combobox-content'],
    ['aria', 'select-content'],
  ] as const) {
    test(`${base} multi-select and country picker popups do not move`, async ({ page }) => {
      await page.goto(`/components/${base}/multi-select`);
      const preview = page.locator('#preview');
      await expect(preview.locator('[data-preview-hydrated]')).toHaveAttribute(
        'data-preview-hydrated',
        'true'
      );
      await preview.getByRole('combobox', { name: 'Teams' }).click();
      const multiPopup = page.locator('[data-slot="multi-select-content"]');
      await expect(multiPopup).toBeVisible();
      await expectNoMovement(multiPopup);
      await expectAnchored(preview.getByRole('combobox', { name: 'Teams' }), multiPopup);
      await page.keyboard.press('Escape');
      await page.goto(`/components/${base}/phone-input`);
      const phone = page.locator('#preview');
      await expect(phone.locator('[data-preview-hydrated]')).toHaveAttribute(
        'data-preview-hydrated',
        'true'
      );
      await phone.locator('[data-slot="phone-country-trigger"]').click();
      const popup = page.locator(`[data-slot="${popupSlot}"]`);
      await expect(popup).toBeVisible();
      await expectNoMovement(popup);
      await expectAnchored(phone.locator('[data-slot="phone-country-trigger"]'), popup);
    });
  }
});

test('other dropdowns retain their normal entrance when motion is allowed', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Toggle theme' }).click();
  const menu = page.locator('[data-slot="dropdown-menu-content"]');
  await expect(menu).toBeVisible();
  await expect(menu).not.toHaveCSS('animation-name', 'none');
});

// Limit: the injected overlay and content live in a portal separate from the search
// palette's own portal. A shared-parent case (both surfaces in one container) is not covered.
test('search override leaves other dialog backdrops animating when motion is allowed', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const search = page.getByRole('button', { name: 'Search documentation' });
  await expect(search).toBeEnabled();
  await search.click();
  await expect(page.getByRole('dialog', { name: 'Search' })).toBeVisible();
  // No other dialog exists in the app, so mount one beside the open search palette.
  await page.evaluate(() => {
    const make = (slot: string) => {
      const element = document.createElement('div');
      element.dataset.slot = slot;
      element.dataset.open = '';
      element.id = slot === 'dialog-overlay' ? 'other-overlay' : 'other-content';
      element.className = 'fixed inset-0 duration-100 data-open:animate-in data-open:fade-in-0';
      return element;
    };
    const portal = document.createElement('div');
    portal.append(make('dialog-overlay'), make('dialog-content'));
    document.body.append(portal);
  });
  const other = page.locator('#other-overlay');
  await expect(other).not.toHaveCSS('animation-name', 'none');
  // The search palette's own backdrop never animates.
  await expect(page.locator('[data-slot="dialog-overlay"]:not(#other-overlay)')).toHaveCSS(
    'animation-name',
    'none'
  );
});

test('tooltip zoom entrance still runs when motion is allowed', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => {
    const tooltip = document.createElement('div');
    tooltip.dataset.slot = 'tooltip-content';
    tooltip.dataset.open = '';
    tooltip.id = 'injected-tooltip';
    tooltip.className = 'fixed top-4 left-4 duration-100 data-open:animate-in data-open:zoom-in-95';
    document.body.append(tooltip);
  });
  await expect(page.locator('#injected-tooltip')).not.toHaveCSS('animation-name', 'none');
});

for (const base of ['base', 'radix', 'aria'] as const) {
  test(`${base} date picker dialog keeps its short entrance when motion is allowed`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(`/components/${base}/date-picker`);
    const preview = page.locator('#preview');
    await expect(preview.locator('[data-preview-hydrated]')).toHaveAttribute(
      'data-preview-hydrated',
      'true'
    );
    await preview.getByRole('button', { name: 'Choose date' }).click();
    const popup = page.locator('[data-slot="popover-content"]');
    await expect(popup).toBeVisible();
    // The shipped popover animation is 100ms, well under the 200ms limit for a popover.
    const longest = await popup.evaluate((element) =>
      Math.max(
        ...getComputedStyle(element)
          .animationDuration.split(',')
          .map((value) => Number.parseFloat(value) * (value.trim().endsWith('ms') ? 1 : 1000))
      )
    );
    expect(longest).toBeLessThanOrEqual(200);
  });
}

for (const base of ['base', 'radix', 'aria'] as const) {
  test(`${base} date range picker dialog keeps its short entrance when motion is allowed`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(`/components/${base}/date-range-picker`);
    const preview = page.locator('#preview');
    await expect(preview.locator('[data-preview-hydrated]')).toHaveAttribute(
      'data-preview-hydrated',
      'true'
    );
    await preview.getByRole('button', { name: 'Choose dates' }).click();
    const popup = page.locator('[data-slot="popover-content"]');
    await expect(popup).toBeVisible();
    const longest = await popup.evaluate((element) =>
      Math.max(
        ...getComputedStyle(element)
          .animationDuration.split(',')
          .map((value) => Number.parseFloat(value) * (value.trim().endsWith('ms') ? 1 : 1000))
      )
    );
    expect(longest).toBeLessThanOrEqual(200);
  });
}

for (const base of ['base', 'radix', 'aria'] as const) {
  test(`${base} rich text editor tooltip does not move with reduced motion and the toolbar has no motion`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/components/${base}/rich-text-editor`);
    const preview = page.locator('#preview');
    await expect(preview.locator('[data-preview-hydrated]')).toHaveAttribute(
      'data-preview-hydrated',
      'true'
    );
    const textbox = preview.getByRole('textbox', { name: 'Notes' });
    await textbox.focus();
    await page.keyboard.press('Shift+Tab');
    const tooltip = page.locator('[data-slot="tooltip-content"]');
    await expect(tooltip).toBeVisible();
    await expectNoMovement(tooltip);
    await expectAnchored(page.locator(':focus'), tooltip);
    await expect(preview.locator('[data-slot="rich-text-editor-shell"]')).toHaveCount(0);
  });

  test(`${base} rich text editor tooltip keeps a short entrance when motion is allowed`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(`/components/${base}/rich-text-editor`);
    const preview = page.locator('#preview');
    await expect(preview.locator('[data-preview-hydrated]')).toHaveAttribute(
      'data-preview-hydrated',
      'true'
    );
    await preview.getByRole('textbox', { name: 'Notes' }).focus();
    await page.keyboard.press('Shift+Tab');
    const tooltip = page.locator('[data-slot="tooltip-content"]');
    await expect(tooltip).toBeVisible();
    const longest = await tooltip.evaluate((element) =>
      Math.max(
        ...getComputedStyle(element)
          .animationDuration.split(',')
          .map((value) => Number.parseFloat(value) * (value.trim().endsWith('ms') ? 1 : 1000))
      )
    );
    expect(longest).toBeLessThanOrEqual(200);
  });

  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    test(`${base} file dropzone ${reducedMotion === 'reduce' ? 'does not animate' : 'keeps the upload shimmer'} with ${reducedMotion}`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      await page.goto(`/components/${base}/file-dropzone`);
      const section = page.locator('#example-upload');
      await expect(section.locator('[data-preview-hydrated]')).toHaveAttribute(
        'data-preview-hydrated',
        'true'
      );
      const area = section.locator('[data-slot="file-dropzone-area"]');
      // The drag state and the list never animate, whatever the preference.
      await dragEvent(area, 'dragenter');
      await expect(area).toHaveAttribute('data-dragging', '');
      await expect(area).toHaveCSS('transition-duration', '0s');
      await expect(area).toHaveCSS('animation-name', 'none');
      await dragEvent(area, 'dragleave');

      const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        section.getByRole('button', { name: 'Browse files' }).click(),
      ]);
      await chooser.setFiles([
        { name: 'slow.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(10, 'a') },
      ]);
      const item = section.locator('[data-slot="file-dropzone-item"]');
      await expect(item).toHaveCount(1);
      await expect(item.locator('[data-slot="attachment"]')).toHaveAttribute(
        'data-state',
        'uploading'
      );
      const title = item.locator('[data-slot="attachment-title"]');
      const indicator = item.locator('[data-slot="progress-indicator"]');
      await expectUploadMotion(reducedMotion === 'reduce', title, indicator);
    });
  }
}

for (const base of ['base', 'radix', 'aria'] as const) {
  test(`${base} rich text editor link popover does not move with reduced motion and stays anchored`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/e2e/rich-text-editor/${base}`);
    await expect(page.getByTestId('native-ready')).toHaveText('true');
    const blocks = page.getByRole('region', { name: 'Blocks', exact: true });
    await blocks.getByRole('textbox', { name: 'Blocks' }).click();
    const trigger = blocks.getByRole('button', { name: 'Link' });
    await trigger.click();
    const popup = page.locator('[data-slot="popover-content"]');
    await expect(popup).toBeVisible();
    await expectNoMovement(popup);
    // A modal popover hides the rest of the page from the accessibility tree, so find it by slot.
    await expectAnchored(blocks.locator('[data-slot="rich-text-editor-link"]'), popup);
  });

  test(`${base} rich text editor link popover keeps a short entrance when motion is allowed`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(`/e2e/rich-text-editor/${base}`);
    await expect(page.getByTestId('native-ready')).toHaveText('true');
    const blocks = page.getByRole('region', { name: 'Blocks', exact: true });
    await blocks.getByRole('textbox', { name: 'Blocks' }).click();
    await blocks.getByRole('button', { name: 'Link' }).click();
    const popup = page.locator('[data-slot="popover-content"]');
    await expect(popup).toBeVisible();
    const longest = await popup.evaluate((element) =>
      Math.max(
        ...getComputedStyle(element)
          .animationDuration.split(',')
          .map((value) => Number.parseFloat(value) * (value.trim().endsWith('ms') ? 1 : 1000))
      )
    );
    expect(longest).toBeLessThanOrEqual(200);
    // The toolbar buttons and the block toggles never animate their state.
    const heading = blocks.getByRole('button', { name: 'Heading 1' });
    await expect(heading).toHaveCSS('animation-name', 'none');
  });
}

for (const base of ['base', 'radix', 'aria'] as const) {
  test(`${base} rich text editor bubble menu does not move with reduced motion`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/e2e/rich-text-editor/${base}`);
    await expect(page.getByTestId('native-ready')).toHaveText('true');
    const only = page.getByRole('region', { name: 'Bubble only', exact: true });
    await only.getByRole('textbox', { name: 'Bubble only' }).click();
    await page.keyboard.type('select these words');
    await page.keyboard.press('ControlOrMeta+a');
    const menu = page.getByRole('toolbar', { name: 'Selection formatting' });
    await expect(menu).toBeVisible();
    await expectNoMovement(menu);
  });

  test(`${base} rich text editor bubble menu keeps a short entrance when motion is allowed`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(`/e2e/rich-text-editor/${base}`);
    await expect(page.getByTestId('native-ready')).toHaveText('true');
    const only = page.getByRole('region', { name: 'Bubble only', exact: true });
    await only.getByRole('textbox', { name: 'Bubble only' }).click();
    await page.keyboard.type('select these words');
    await page.keyboard.press('ControlOrMeta+a');
    const menu = page.getByRole('toolbar', { name: 'Selection formatting' });
    await expect(menu).toBeVisible();
    const longest = await menu.evaluate((element) =>
      Math.max(
        ...getComputedStyle(element)
          .animationDuration.split(',')
          .map((value) => Number.parseFloat(value) * (value.trim().endsWith('ms') ? 1 : 1000))
      )
    );
    expect(longest).toBeGreaterThan(0);
    expect(longest).toBeLessThanOrEqual(200);
    // Typing never animates the menu: it is not re-created while the selection changes.
    await expect(menu.getByRole('button', { name: 'Bold' })).toHaveCSS('animation-name', 'none');
  });
}
