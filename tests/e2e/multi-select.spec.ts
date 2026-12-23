import { expect, test } from '@playwright/test';

import type { Locator, Page } from '@playwright/test';

const bases = [
  { id: 'base', label: 'Base UI' },
  { id: 'radix', label: 'Radix' },
  { id: 'aria', label: 'React Aria' },
] as const;

async function waitForHydration(page: Page) {
  await expect(page.locator('[data-e2e-hydrated="true"]')).toBeVisible();
}

async function selectByKeyboard(page: Page, input: Locator, query: string, optionName: string) {
  await input.focus();
  await input.press('Control+A');
  await input.pressSequentially(query);
  const option = page.getByRole('option', { name: optionName });
  await expect(option).toBeVisible();
  await input.press('ArrowDown');
  await input.press('Enter');
}

async function selectByClick(page: Page, input: Locator, query: string, optionName: string) {
  await input.fill(query);
  await input.press('ArrowDown');
  await page.getByRole('option', { name: optionName }).click();
  await input.fill('');
}

async function selectForResponsiveCheck(
  page: Page,
  input: Locator,
  baseId: string,
  query: string,
  optionName: string
) {
  if (baseId !== 'base') {
    await selectByClick(page, input, query, optionName);
  } else {
    await selectByKeyboard(page, input, query, optionName);
  }
}

async function waitForExample(page: Page, id: string) {
  const example = page.locator(`#${id}`);
  await expect(example.locator('[data-preview-hydrated]')).toHaveAttribute(
    'data-preview-hydrated',
    'true'
  );
  return example;
}

function borderColor(locator: Locator) {
  return locator.evaluate((element) => getComputedStyle(element).borderTopColor);
}

const allTeams = ['Design', 'Engineering', 'Support', 'Research'];

async function expectActiveDescendantValid(page: Page, input: Locator, expectedName?: string) {
  // Active option restoration runs in a timer, so wait for it when a name is expected.
  if (expectedName) await expect(input).toHaveAttribute('aria-activedescendant', /.+/);
  const id = await input.getAttribute('aria-activedescendant');
  if (id === null || id === '') {
    expect(expectedName, 'expected an active option').toBeUndefined();
    return;
  }
  const active = page.locator(`[id="${id}"]`);
  await expect(active).toHaveCount(1);
  await expect(active).not.toHaveAttribute('aria-disabled', 'true');
  await expect(active).not.toHaveAttribute('data-disabled', 'true');
  if (expectedName) await expect(active).toHaveAccessibleName(expectedName);
}

async function ensureActiveOption(page: Page, input: Locator) {
  if (!(await input.getAttribute('aria-activedescendant'))) await input.press('ArrowDown');
  await expect(input).toHaveAttribute('aria-activedescendant', /.+/);
  const id = await input.getAttribute('aria-activedescendant');
  const active = page.getByRole('listbox').locator(`[id="${id}"]`);
  await expect(active).toHaveCount(1);
  await expect(active).toHaveAttribute('role', 'option');
  await expect(active).not.toHaveAttribute('aria-disabled', 'true');
  await expect(active).not.toHaveAttribute('data-disabled', 'true');
  return id;
}

async function optionStates(options: Locator) {
  return options.evaluateAll((elements) =>
    elements.map((element) => ({
      id: element.id,
      selected: element.getAttribute('aria-selected') === 'true',
    }))
  );
}

async function expectListStillOpenAndUnfiltered(page: Page, input: Locator, presentation: string) {
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('');
  await expect(page.getByRole('listbox')).toBeVisible();
  if (presentation === 'chips') await expect(input).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('listbox').getByRole('option')).toHaveText(allTeams);
}

async function expectAfterSelection(
  page: Page,
  input: Locator,
  baseId: string,
  presentation: string
) {
  if (baseId !== 'aria' && presentation === 'chips') {
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('');
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await expect(input).not.toHaveAttribute('aria-activedescendant', /.+/);
    await input.press('ArrowDown');
    await expect(page.getByRole('listbox')).toBeVisible();
    await expect(page.getByRole('listbox').getByRole('option')).toHaveText(allTeams);
    const active = await input.getAttribute('aria-activedescendant');
    if (active) {
      const option = page.getByRole('listbox').locator(`[id="${active}"]`);
      await expect(option).toHaveAttribute('role', 'option');
      await expect(option).not.toHaveAttribute('aria-disabled', 'true');
      await expect(option).not.toHaveAttribute('data-disabled', 'true');
    }
  } else {
    await expectListStillOpenAndUnfiltered(page, input, presentation);
  }
}

function searchInput(page: Page, baseId: string, example: Locator, presentation: string) {
  return presentation === 'chips'
    ? example.locator('[data-slot="multi-select-input"]')
    : page.getByRole(baseId === 'aria' ? 'searchbox' : 'combobox', { name: 'Search teams' });
}

async function openControl(example: Locator, presentation: string) {
  await example
    .locator(
      presentation === 'chips'
        ? '[data-slot="multi-select-input"]'
        : '[data-slot="multi-select-trigger"]'
    )
    .click();
}

for (const base of bases) {
  test.describe(`Multi Select on ${base.label}`, () => {
    for (const presentation of ['chips', 'trigger'] as const) {
      test(`click opens the full list in ${presentation} presentation`, async ({ page }) => {
        await page.goto(`/components/${base.id}/multi-select`);
        const example = await waitForExample(
          page,
          presentation === 'chips' ? 'preview' : 'example-trigger'
        );
        const control = example.locator(
          presentation === 'chips'
            ? '[data-slot="multi-select-input"]'
            : '[data-slot="multi-select-trigger"]'
        );
        await control.click();
        const list = page.getByRole('listbox');
        await expect(list.getByRole('option')).toHaveText([
          'Design',
          'Engineering',
          'Support',
          'Research',
        ]);
      });
    }

    test('opens from the chips area and supports keyboard dismissal', async ({ page }) => {
      await page.goto(`/components/${base.id}/multi-select`);
      const example = await waitForExample(page, 'preview');
      const input = example.locator('[data-slot="multi-select-input"]');
      const chips = example.locator('[data-slot="multi-select-chips"]');
      await expect(page.getByRole('listbox')).toHaveCount(0);
      const box = await chips.boundingBox();
      await chips.click({ position: { x: 3, y: box!.height / 2 } });
      await expect(page.getByRole('listbox')).toBeVisible();
      await expect(input).toBeFocused();
      await input.press('Escape');
      await expect(page.getByRole('listbox')).toHaveCount(0);
      await expect(input).toBeFocused();
      await input.press('ArrowDown');
      await expect(page.getByRole('listbox')).toBeVisible();
      await input.press('Tab');
      await expect(page.getByRole('listbox')).toHaveCount(0);
      await expect(input).not.toBeFocused();
    });

    for (const presentation of ['chips', 'trigger'] as const) {
      const exampleId = presentation === 'chips' ? 'preview' : 'example-trigger';
      const activeName = base.id === 'aria' ? 'Support' : undefined;
      const liveRegion = (example: Locator) =>
        example.locator('[data-slot="multi-select-live-region"]');

      test(`clears the search after a click selection in ${presentation} presentation`, async ({
        page,
      }) => {
        await page.goto(`/components/${base.id}/multi-select`);
        const example = await waitForExample(page, exampleId);
        await openControl(example, presentation);
        const input = searchInput(page, base.id, example, presentation);
        await input.pressSequentially('eng');
        await expect(page.getByRole('listbox').getByRole('option')).toHaveText(['Engineering']);
        await page.getByRole('option', { name: 'Engineering' }).click();
        await expectAfterSelection(page, input, base.id, presentation);
        await expect(page.getByRole('option', { name: 'Engineering' })).toHaveAttribute(
          'aria-selected',
          'true'
        );
        await expect(liveRegion(example)).toHaveText('Engineering selected, 1 selected');
        await expect(liveRegion(example)).not.toHaveAttribute('aria-hidden', 'true');
        expect(
          await liveRegion(example).evaluate((node) =>
            node.closest('[aria-hidden="true"], [inert]')
          )
        ).toBeNull();
        await expectActiveDescendantValid(page, input);

        await input.pressSequentially('eng');
        await page.getByRole('option', { name: 'Engineering' }).click();
        await expectAfterSelection(page, input, base.id, presentation);
        await expect(liveRegion(example)).toHaveText('Engineering removed, 0 selected');
      });

      test(`clears the search after an Enter selection in ${presentation} presentation`, async ({
        page,
      }) => {
        await page.goto(`/components/${base.id}/multi-select`);
        const example = await waitForExample(page, exampleId);
        await openControl(example, presentation);
        const input = searchInput(page, base.id, example, presentation);
        await input.pressSequentially('sup');
        await expect(page.getByRole('listbox').getByRole('option')).toHaveText(['Support']);
        await input.press('ArrowDown');
        await input.press('Enter');
        await expectAfterSelection(page, input, base.id, presentation);
        await expect(liveRegion(example)).toHaveText('Support selected, 1 selected');
        await expectActiveDescendantValid(page, input, activeName);
        await input.press('ArrowDown');
        await input.press('Enter');
        await expect(input).toBeFocused();
        await expect(input).toHaveValue('');
        await expect(page.getByRole('listbox')).toBeVisible();
      });
    }

    if (base.id === 'aria') {
      test('a second Enter toggles the option named by aria-activedescendant in the trigger', async ({
        page,
      }) => {
        await page.goto(`/components/${base.id}/multi-select`);
        const example = await waitForExample(page, 'example-trigger');
        await example.locator('[data-slot="multi-select-trigger"]').click();
        const input = searchInput(page, base.id, example, 'trigger');
        const live = example.locator('[data-slot="multi-select-live-region"]');
        await input.pressSequentially('sup');
        await input.press('ArrowDown');
        await input.press('Enter');
        await expect(input).toHaveValue('');
        await expect(live).toHaveText('Support selected, 1 selected');
        await expectActiveDescendantValid(page, input, 'Support');
        await input.press('Enter');
        await expect(live).toHaveText('Support removed, 0 selected');
        await expect(page.getByRole('option', { name: 'Support' })).toHaveAttribute(
          'aria-selected',
          'false'
        );
        await expectActiveDescendantValid(page, input, 'Support');
        await input.press('Enter');
        await expect(live).toHaveText('Support selected, 1 selected');
        await expect(page.getByRole('option', { name: 'Support' })).toHaveAttribute(
          'aria-selected',
          'true'
        );
      });
    }

    if (base.id !== 'aria') {
      test('Enter toggles the active option after reopening', async ({ page }) => {
        await page.goto(`/components/${base.id}/multi-select`);
        const example = await waitForExample(page, 'preview');
        const input = example.locator('[data-slot="multi-select-input"]');
        await input.click();
        await input.pressSequentially('sup');
        await input.press('ArrowDown');
        await input.press('Enter');
        await expectAfterSelection(page, input, base.id, 'chips');
        const activeId = await ensureActiveOption(page, input);
        const options = page.getByRole('listbox').getByRole('option');
        const before = await optionStates(options);
        await input.press('Enter');
        // An unfiltered selection leaves the list open; close it with Escape, then reopen.
        await expect(page.locator(`[id="${activeId}"]`)).toHaveAttribute(
          'aria-selected',
          String(!before.find((option) => option.id === activeId)!.selected)
        );
        await input.press('Escape');
        await expect(input).toHaveAttribute('aria-expanded', 'false');
        await input.press('ArrowDown');
        await expect(page.getByRole('listbox')).toBeVisible();
        const after = await optionStates(options);
        expect(after).toEqual(
          before.map((option) => ({
            ...option,
            selected: option.id === activeId ? !option.selected : option.selected,
          }))
        );
      });

      test('does not keep a disabled active option when selection reaches the limit', async ({
        page,
      }) => {
        await page.goto(`/components/${base.id}/multi-select`);
        const example = await waitForExample(page, 'example-max-selected');
        const input = example.locator('[data-slot="multi-select-input"]');
        await input.click();
        await input.pressSequentially('design');
        await input.press('ArrowDown');
        await input.press('Enter');
        await expect(input).toHaveAttribute('aria-expanded', 'false');
        await input.press('ArrowDown');
        await input.pressSequentially('eng');
        await input.press('ArrowDown');
        await input.press('Enter');
        await expect(page.getByRole('listbox')).toHaveCount(0);
        await expect(input).toBeFocused();
      });
    }

    test.describe('touch selection', () => {
      test.use({ hasTouch: true });

      test('keeps focus and clears the search after tapping an option', async ({
        page,
        browserName,
      }) => {
        // Minimal repro: tap the filtered option after tapping and typing in the input.
        // WebKit automation leaves the query unchanged; verify the same tap in real Safari.
        test.fixme(
          browserName === 'webkit' && base.id !== 'aria',
          'Automated WebKit leaves the typed query unchanged after the option tap; real Safari needs verification.'
        );
        await page.goto(`/components/${base.id}/multi-select`);
        const example = await waitForExample(page, 'preview');
        const input = example.locator('[data-slot="multi-select-input"]');
        await input.tap();
        await input.pressSequentially('eng');
        await page.getByRole('option', { name: 'Engineering' }).tap();
        await expect(input).toBeFocused();
        await expect(input).toHaveValue('');
        await expectAfterSelection(page, input, base.id, 'chips');
        await expect(page.getByRole('option', { name: 'Engineering' })).toHaveAttribute(
          'aria-selected',
          'true'
        );
      });
    });

    test('keeps the search with keepSearchOnSelect', async ({ page }) => {
      await page.goto(`/components/${base.id}/multi-select`);
      const example = await waitForExample(page, 'example-keep-search');
      const input = example.locator('[data-slot="multi-select-input"]');
      await input.click();
      await input.pressSequentially('e');
      const filtered = page.getByRole('listbox').getByRole('option');
      const count = await filtered.count();
      await page.getByRole('option', { name: 'Engineering' }).click();
      await expect(input).toHaveValue('e');
      await expect(input).toBeFocused();
      await expect(filtered).toHaveCount(count);
      await expect(page.getByRole('listbox')).toBeVisible();
      await page.getByRole('option', { name: 'Engineering' }).click();
      await expect(input).toHaveValue('e');
    });

    test('shows the destructive border when invalid in trigger and chips modes', async ({
      page,
    }) => {
      await page.goto(`/components/${base.id}/multi-select`, { waitUntil: 'domcontentloaded' });
      const validTrigger = (await waitForExample(page, 'example-trigger')).locator(
        '[data-slot="multi-select-trigger"]'
      );
      const invalidTrigger = (await waitForExample(page, 'example-invalid-trigger')).locator(
        '[data-slot="multi-select-trigger"]'
      );
      const validChips = (await waitForExample(page, 'preview')).locator(
        '[data-slot="multi-select-chips"]'
      );
      const invalidChips = (await waitForExample(page, 'example-invalid')).locator(
        '[data-slot="multi-select-chips"]'
      );
      const destructive = await page.evaluate(() => {
        const probe = document.createElement('div');
        probe.style.borderTop = '1px solid var(--destructive)';
        document.body.appendChild(probe);
        const color = getComputedStyle(probe).borderTopColor;
        probe.remove();
        return color;
      });

      await expect.poll(() => borderColor(invalidTrigger)).toBe(destructive);
      await expect.poll(() => borderColor(invalidChips)).toBe(destructive);
      expect(await borderColor(validTrigger)).not.toBe(destructive);
      expect(await borderColor(validChips)).not.toBe(destructive);
    });

    for (const theme of ['light', 'dark'] as const) {
      test(`shows a destructive focus outline on the invalid trigger in ${theme} theme`, async ({
        page,
      }) => {
        await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
        await page.goto(`/components/${base.id}/multi-select`, { waitUntil: 'domcontentloaded' });
        await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${theme}\\b`));
        const example = await waitForExample(page, 'example-invalid-trigger');
        const trigger = example.locator('[data-slot="multi-select-trigger"]');
        const invalidAttribute = {
          base: 'aria-invalid',
          radix: 'aria-invalid',
          aria: 'data-invalid',
        };
        await expect(trigger).toHaveAttribute(invalidAttribute[base.id], 'true');
        await expect(trigger).toHaveAttribute('aria-describedby', /.+/);
        const destructive = await page.evaluate(() => {
          const probe = document.createElement('div');
          probe.style.outline = '2px solid var(--destructive)';
          document.body.appendChild(probe);
          const color = getComputedStyle(probe).outlineColor;
          probe.remove();
          return color;
        });
        const outline = () =>
          trigger.evaluate((node) => {
            const style = getComputedStyle(node);
            return {
              color: style.outlineColor,
              style: style.outlineStyle,
              width: style.outlineWidth,
            };
          });
        const resting = await outline();
        await trigger.focus();
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Tab');
        await expect(trigger).toBeFocused();
        await expect.poll(outline).toMatchObject({ color: destructive, style: 'solid' });
        expect(resting.style === 'none' || resting.width === '0px').toBe(true);
      });
    }

    test('shows the icons example in the documentation', async ({ page }) => {
      await page.goto(`/components/${base.id}/multi-select`);
      const example = page.locator('#example-with-icons');
      await expect(example.getByRole('heading', { name: 'With icons' })).toBeVisible();
      await expect(example.getByRole('button', { name: 'Remove Design' })).toBeVisible();
      await expect(
        example.locator('[data-slot="multi-select-chip-list"] span svg[aria-hidden="true"]')
      ).toBeVisible();
    });

    test('supports keyboard selection, Backspace removal, and native form submission', async ({
      page,
    }) => {
      await page.goto('/e2e/multi-select');
      await waitForHydration(page);
      const fixture = page.getByTestId(`${base.id}-fixture`);
      const form = fixture.getByRole('form', { name: `${base.label} teams form` });
      const input = fixture.getByRole('combobox', { name: 'Teams', exact: true });
      const values = form.locator('select[name="teams"] option:checked');

      await selectByKeyboard(page, input, 'Design Systems', 'Design Systems and Product Strategy');
      await expect(values).toHaveText(['']);
      await expect(values).toHaveAttribute('value', 'design');
      await form.evaluate((element) => (element as HTMLFormElement).requestSubmit());
      await expect(fixture.getByLabel(`${base.label} submitted teams`)).toHaveText(
        JSON.stringify(['design'])
      );

      await input.fill('');
      await input.press('Backspace');
      await expect(values).toHaveCount(0);
    });

    test('restores defaultValue in form data when reset and submit run in the same tick', async ({
      page,
    }) => {
      await page.goto('/e2e/multi-select');
      await waitForHydration(page);
      const fixture = page.getByTestId(`${base.id}-fixture`);
      const form = fixture.getByRole('form', { name: `${base.label} reset form` });
      const input = fixture.getByRole('combobox', { name: 'Squads', exact: true });
      await waitForHydration(page);

      await selectForResponsiveCheck(
        page,
        input,
        base.id,
        'Engineering',
        'Engineering Productivity and Developer Tools'
      );
      const chips = form.locator('[data-slot="combobox-chip"]');
      await expect(chips).toHaveCount(2);
      await form.evaluate((element) => {
        const target = element as HTMLFormElement;
        target.reset();
        target.requestSubmit();
      });
      await expect(fixture.getByLabel(`${base.label} submitted squads`)).toHaveText(
        JSON.stringify(['support'])
      );
      await expect(chips).toHaveCount(1);
      await expect(chips).toContainText(['Customer Support']);
    });

    test('restores defaultValue in form data from a native reset button', async ({ page }) => {
      await page.goto('/e2e/multi-select');
      await waitForHydration(page);
      const fixture = page.getByTestId(`${base.id}-fixture`);
      const form = fixture.getByRole('form', { name: `${base.label} reset form` });
      const input = fixture.getByRole('combobox', { name: 'Squads', exact: true });
      await waitForHydration(page);

      await selectForResponsiveCheck(
        page,
        input,
        base.id,
        'Engineering',
        'Engineering Productivity and Developer Tools'
      );
      await input.press('Escape');
      await form.getByRole('button', { name: 'Reset squads' }).click();
      await form.getByRole('button', { name: 'Submit squads' }).click();
      await expect(fixture.getByLabel(`${base.label} submitted squads`)).toHaveText(
        JSON.stringify(['support'])
      );
      await expect(form.locator('[data-slot="combobox-chip"]')).toHaveCount(1);
    });

    test('keeps a custom summary within the mobile viewport', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto('/e2e/multi-select');
      await waitForHydration(page);
      const container = page.getByTestId(`${base.id}-custom-container`);
      const trigger = container.locator('[data-slot="multi-select-trigger"]');
      const [containerBox, triggerBox] = await Promise.all([
        container.boundingBox(),
        trigger.boundingBox(),
      ]);
      expect(containerBox).not.toBeNull();
      expect(triggerBox).not.toBeNull();
      expect(triggerBox!.width).toBeLessThanOrEqual(containerBox!.width);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth
        )
      ).toBe(true);
    });

    test('returns focus to its summary trigger when the popup closes', async ({ page }) => {
      await page.goto('/e2e/multi-select');
      await waitForHydration(page);
      const fixture = page.getByTestId(`${base.id}-fixture`);
      const trigger = fixture.getByRole(base.id === 'aria' ? 'button' : 'combobox', {
        name: `${base.label} summary`,
      });

      await trigger.focus();
      await trigger.press('Enter');
      const search = page.getByRole(base.id === 'aria' ? 'searchbox' : 'combobox', {
        name: `${base.label} search`,
      });
      await expect(search).toBeFocused();
      await search.press('Escape');
      await expect(trigger).toBeFocused();
    });

    test('wraps chips and truncates long labels at a narrow viewport', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto('/e2e/multi-select');
      await waitForHydration(page);
      const fixture = page.getByTestId(`${base.id}-fixture`);
      const input = fixture.getByRole('combobox', { name: 'Teams', exact: true });
      await waitForHydration(page);

      await selectForResponsiveCheck(
        page,
        input,
        base.id,
        'Design Systems',
        'Design Systems and Product Strategy'
      );
      await selectForResponsiveCheck(
        page,
        input,
        base.id,
        'Engineering Productivity',
        'Engineering Productivity and Developer Tools'
      );
      await selectForResponsiveCheck(
        page,
        input,
        base.id,
        'Customer Support',
        'Customer Support and Success Operations'
      );

      const teamsForm = fixture.getByRole('form', { name: `${base.label} teams form` });
      const chips = teamsForm.locator('[data-slot="combobox-chip"]');
      const control = teamsForm.locator('[data-slot="multi-select-chips"]');
      await expect(chips).toHaveCount(3);
      const controlBounds = await control.boundingBox();
      expect(controlBounds).not.toBeNull();
      const chipBounds = await Promise.all((await chips.all()).map((chip) => chip.boundingBox()));
      for (const bounds of chipBounds) {
        expect(bounds).not.toBeNull();
        expect(bounds!.width).toBeLessThanOrEqual(controlBounds!.width);
      }
      const positions = await chips.evaluateAll((items) =>
        items.map((item) => {
          const bounds = item.getBoundingClientRect();
          return { top: bounds.top, width: bounds.width };
        })
      );
      expect(positions.some((item) => item.top > positions[0]!.top)).toBe(true);
      expect(positions.some((item) => item.width > 0)).toBe(true);
      await expect(chips.last().locator('span.truncate')).toHaveCSS('text-overflow', 'ellipsis');
    });

    test('keeps the selection behavior free of browser console errors', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });

      await page.goto('/e2e/multi-select');
      await waitForHydration(page);
      const fixture = page.getByTestId(`${base.id}-fixture`);
      const values = fixture.locator('select[name="teams"] option:checked');
      const input = fixture.getByRole('combobox', { name: 'Teams', exact: true });
      await selectByKeyboard(
        page,
        input,
        'Engineering',
        'Engineering Productivity and Developer Tools'
      );
      await expect(values).toHaveAttribute('value', 'engineering');
      expect(errors).toEqual([]);
    });
  });
}

test('React Aria stays closed on programmatic focus and reopens on input click', async ({
  page,
}) => {
  await page.goto('/components/aria/multi-select');
  const example = await waitForExample(page, 'preview');
  const input = example.locator('[data-slot="multi-select-input"]');
  await input.focus();
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await input.click();
  await expect(page.getByRole('listbox')).toBeVisible();
  await input.press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(input).toBeFocused();
  await input.click();
  await expect(page.getByRole('listbox')).toBeVisible();
});

test('React Aria ignores disabled inputs and other interactive descendants', async ({ page }) => {
  await page.goto('/components/aria/multi-select');
  const example = await waitForExample(page, 'preview');
  const chips = example.locator('[data-slot="multi-select-chips"]');
  const input = example.locator('[data-slot="multi-select-input"]');
  await input.evaluate((element: HTMLInputElement) => {
    element.disabled = true;
  });
  const box = await chips.boundingBox();
  await chips.click({ position: { x: 3, y: box!.height / 2 } });
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await input.evaluate((element: HTMLInputElement) => {
    element.disabled = false;
  });
  await chips.evaluate((element) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Other action';
    element.append(button);
  });
  const button = example.getByRole('button', { name: 'Other action' });
  await button.click();
  await expect(button).toBeFocused();
  await expect(page.getByRole('listbox')).toHaveCount(0);
});

test('React Aria removes a chip without opening the list', async ({ page }) => {
  await page.goto('/components/aria/multi-select');
  const example = await waitForExample(page, 'example-with-icons');
  await example.getByRole('button', { name: 'Remove Design' }).click();
  await expect(example.getByRole('button', { name: 'Remove Design' })).toHaveCount(0);
  await expect(page.getByRole('listbox')).toHaveCount(0);
});

test.describe('React Aria touch', () => {
  test.use({ hasTouch: true });

  test('opens on a tap but not a cancelled touch', async ({ page }) => {
    await page.goto('/components/aria/multi-select');
    const example = await waitForExample(page, 'preview');
    const chips = example.locator('[data-slot="multi-select-chips"]');
    await chips.dispatchEvent('pointerdown', { pointerType: 'touch', pointerId: 1, button: 0 });
    await expect(page.getByRole('listbox')).toHaveCount(0);
    await chips.dispatchEvent('pointercancel', { pointerType: 'touch', pointerId: 1 });
    await expect(page.getByRole('listbox')).toHaveCount(0);
    const box = await chips.boundingBox();
    await chips.tap({ position: { x: 3, y: box!.height / 2 } });
    await expect(page.getByRole('listbox')).toBeVisible();
    await expect(example.locator('[data-slot="multi-select-input"]')).toBeFocused();
  });
});

// Base UI closes the list when focus leaves the input to a chip button and then resets the text.
test.describe('React Aria search text', () => {
  test('keeps the search when removing a chip', async ({ page }) => {
    await page.goto('/components/aria/multi-select');
    const example = await waitForExample(page, 'example-with-icons');
    const input = example.locator('[data-slot="multi-select-input"]');
    await input.click();
    await input.pressSequentially('zz');
    await example.locator('[data-slot="combobox-chip-remove"]').first().click();
    await expect(example.locator('[data-slot="combobox-chip-remove"]')).toHaveCount(0);
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('zz');
    // Pressing Remove leaves focus in the input, so the list is still open.
    await expect(input).toHaveAttribute('aria-expanded', 'true');
  });

  test('keeps focus in the input and the list open when the chip label is pressed', async ({
    page,
  }) => {
    await page.goto('/components/aria/multi-select');
    const example = await waitForExample(page, 'example-with-icons');
    const input = example.locator('[data-slot="multi-select-input"]');
    // React Aria closes its popover on any scroll: put the whole field on screen first.
    await example.evaluate((element) => element.scrollIntoView({ block: 'start' }));
    await input.click();
    await expect(input).toHaveAttribute('aria-expanded', 'true');
    await example.locator('[data-slot="combobox-chip"] > span').first().click();
    await expect(input).toBeFocused();
    await expect(input).toHaveAttribute('aria-expanded', 'true');
  });
});

for (const base of bases) {
  test.describe(`${base.label} creatable, async and free tags`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/e2e/multi-select');
      await waitForHydration(page);
    });

    test('creates with the keyboard, tags with Enter and comma, and submits plain values', async ({
      page,
    }) => {
      const input = page.getByRole('combobox', { name: `${base.label} tags` });
      await input.click();
      await input.pressSequentially('Plum');
      const create = page.getByRole('option', { name: 'Create "Plum"' });
      await expect(create).toBeVisible();
      await input.press('ArrowDown');
      await expect(input).toHaveAttribute(
        'aria-activedescendant',
        (await create.getAttribute('id'))!
      );
      await input.press('Enter');
      await expect(
        page.getByRole('button', { name: 'Remove Plum', includeHidden: true })
      ).toBeVisible();
      await input.pressSequentially('free');
      await input.press('Enter');
      await input.pressSequentially('comma,');
      await expect(
        page.getByRole('button', { name: 'Remove free', includeHidden: true })
      ).toBeVisible();
      await expect(
        page.getByRole('button', { name: 'Remove comma', includeHidden: true })
      ).toBeVisible();
      await input.press('Escape');
      await page.getByRole('button', { name: `Submit ${base.label} tags` }).click();
      await expect(page.getByLabel(`${base.label} submitted tags`)).toHaveText(
        '["id-plum","free","comma"]'
      );
    });

    test('creates with a click and Escape does not create', async ({ page }) => {
      const input = page.getByRole('combobox', { name: `${base.label} tags` });
      await input.click();
      await input.pressSequentially('Kiwi');
      await input.press('ArrowDown');
      await input.press('Escape');
      await expect(
        page.getByRole('button', { name: 'Remove Kiwi', includeHidden: true })
      ).toHaveCount(0);
      // Closing the list may discard the typed text, so set it again.
      await input.fill('Kiwi');
      await page.getByRole('option', { name: 'Create "Kiwi"' }).click();
      await expect(
        page.getByRole('button', { name: 'Remove Kiwi', includeHidden: true })
      ).toBeVisible();
    });

    test('shows loading, then consumer results, without a No results flash', async ({ page }) => {
      const input = page.getByRole('combobox', { name: `${base.label} remote` });
      await input.click();
      await input.pressSequentially('sup');
      await expect(page.locator('[data-slot="multi-select-loading"]')).toBeVisible();
      await expect(page.locator('[data-slot="multi-select-empty"]')).toHaveCount(0);
      await expect(page.getByRole('option', { name: 'Support' })).toBeVisible();
      await expect(page.locator('[data-slot="multi-select-loading"]')).toHaveCount(0);
    });
  });
}

for (const base of bases) {
  test(`composed async example loads results through MultiSelectRoot on ${base.label}`, async ({
    page,
  }) => {
    await page.goto(`/components/${base.id}/multi-select`, { waitUntil: 'domcontentloaded' });
    const example = await waitForExample(page, 'example-composed-async');
    const input = example.getByRole('combobox', { name: 'Teams', exact: true });

    await input.click();
    await input.pressSequentially('sup');

    await expect(page.locator('[data-slot="multi-select-loading"]')).toBeVisible();
    await expect(page.getByRole('option', { name: 'Support' })).toBeVisible();
    await expect(page.locator('[data-slot="multi-select-loading"]')).toHaveCount(0);
  });
}

for (const base of bases) {
  test.describe(`${base.label} bulk selection`, () => {
    const removeButtons = (example: Locator) =>
      example.getByRole('button', { name: /^Remove /, includeHidden: true });
    const live = (example: Locator) => example.locator('[data-slot="multi-select-live-region"]');
    // React Aria closes its popover on any scroll. Playwright scrolls a target into view before a
    // click, so a click on an option that is partly off screen closes the list. Put the input at
    // the top of the viewport first, so the list is fully on screen, and drive the follow-up steps
    // with the keyboard. The list is never reopened here: a real close would fail the test.
    async function openFromTop(input: Locator) {
      await input.evaluate((element) => element.scrollIntoView({ block: 'start' }));
      await input.click();
      await input.press('ArrowDown');
    }
    // Moves the active descendant to the named option with the arrow keys.
    async function activate(page: Page, input: Locator, name: string | RegExp) {
      const option = page.getByRole('option', { name });
      await expect(option).toBeVisible();
      const id = (await option.getAttribute('id'))!;
      // The list may reopen on any option and does not wrap, so go down, then up.
      for (const key of ['ArrowDown', 'ArrowUp']) {
        for (let step = 0; step < 8; step += 1) {
          if ((await input.getAttribute('aria-activedescendant')) === id) return;
          await input.press(key);
        }
      }
      await expect(input).toHaveAttribute('aria-activedescendant', id);
    }

    test('selects and deselects all with the mouse and announces once', async ({ page }) => {
      await page.goto(`/components/${base.id}/multi-select`);
      const example = await waitForExample(page, 'example-select-all');
      const input = example.getByRole('combobox', { name: 'Teams' });
      await openFromTop(input);
      await page.getByRole('option', { name: 'Select all' }).click();
      // Legal is disabled, so four of five options are selected; the chip list shows three.
      await expect(removeButtons(example)).toHaveCount(3);
      await expect(live(example)).toHaveText('4 selected');
      await activate(page, input, /^Deselect all/);
      await input.press('Enter');
      await expect(removeButtons(example)).toHaveCount(0);
      await expect(live(example)).toHaveText('0 selected');
    });

    test('selects all from the keyboard and only what the search leaves visible', async ({
      page,
    }) => {
      await page.goto(`/components/${base.id}/multi-select`);
      const example = await waitForExample(page, 'example-select-all');
      const input = example.getByRole('combobox', { name: 'Teams' });
      await input.evaluate((element) => element.scrollIntoView({ block: 'start' }));
      await input.click();
      await input.pressSequentially('su');
      await expect(page.getByRole('option', { name: 'Support' })).toBeVisible();
      await expect(page.getByRole('option', { name: 'Design' })).toBeHidden();
      await activate(page, input, 'Select all');
      await input.press('Enter');
      await expect(removeButtons(example)).toHaveCount(1);
      await expect(input).toHaveValue('su');
      await expect(page.getByRole('option', { name: /^Deselect all/ })).toBeVisible();
    });

    test('lands on Select all again after the list closes and reopens', async ({ page }) => {
      await page.goto(`/components/${base.id}/multi-select`);
      const example = await waitForExample(page, 'example-select-all');
      const input = example.getByRole('combobox', { name: 'Teams' });
      await openFromTop(input);
      const all = page.getByRole('option', { name: 'Select all' });
      await expect(all).toBeVisible();
      await input.press('Escape');
      await expect(page.getByRole('listbox')).toBeHidden();
      await input.press('ArrowDown');
      await expect(all).toBeVisible();
      await expect(input).toHaveAttribute('aria-activedescendant', (await all.getAttribute('id'))!);
    });

    test('Clear removes everything', async ({ page }) => {
      await page.goto(`/components/${base.id}/multi-select`);
      const example = await waitForExample(page, 'example-select-all');
      const input = example.getByRole('combobox', { name: 'Teams' });
      await openFromTop(input);
      await page.getByRole('option', { name: 'Select all' }).click();
      await expect(removeButtons(example)).toHaveCount(3);
      await page.keyboard.press('Escape');
      await example.getByRole('button', { name: 'Clear selection' }).click();
      await expect(removeButtons(example)).toHaveCount(0);
    });

    test('toggles a group through none, some and all', async ({ page }) => {
      await page.goto(`/components/${base.id}/multi-select`);
      const example = await waitForExample(page, 'example-group-select');
      const input = example.getByRole('combobox', { name: 'Skills' });
      await openFromTop(input);
      const creative = page.getByRole('option', { name: /Select Creative/ });
      await expect(creative).toHaveAttribute('data-state', 'none');
      await creative.click();
      await expect(removeButtons(example)).toHaveCount(2);
      await expect(page.getByRole('option', { name: /Deselect Creative/ })).toHaveAttribute(
        'data-state',
        'all'
      );
      await activate(page, input, 'Writing');
      await input.press('Enter');
      const partial = page.getByRole('option', { name: /Select Creative/ });
      await expect(partial).toHaveAttribute('data-state', 'some');
      await expect(partial).toContainText('1 of 2 selected');
      await expect(page.getByRole('option', { name: /Select Engineering/ })).toHaveAttribute(
        'data-state',
        'none'
      );
      await activate(page, input, /Select Engineering/);
      await input.press('Enter');
      // Infrastructure is disabled: only Frontend and Backend join Design.
      await expect(removeButtons(example)).toHaveCount(3);
      await expect(page.getByRole('option', { name: /Deselect Engineering/ })).toHaveAttribute(
        'data-state',
        'all'
      );
    });
  });
}

for (const base of bases) {
  test.describe(`${base.label} infinite scroll and virtualization`, () => {
    const removeButtons = (example: Locator) =>
      example.getByRole('button', { name: /^Remove /, includeHidden: true });
    // React Aria keeps focus in the input with the list open; Base UI and Radix close the list and
    // move focus to the next chip's Remove button.
    const afterRemove = (example: Locator, input: Locator) =>
      base.id === 'aria'
        ? { focused: input, expanded: 'true' }
        : {
            focused: example.getByRole('button', { name: 'Remove Person 00002' }),
            expanded: 'false',
          };
    // `chipsOnScreen` scrolls the whole field into view, so Playwright has no reason to scroll
    // again when it clicks a chip with the list open.
    async function openList(page: Page, chipsOnScreen?: boolean) {
      await page.goto(`/components/${base.id}/multi-select`);
      const example = await waitForExample(page, 'example-infinite-virtual');
      const input = example.getByRole('combobox', { name: 'People' });
      // React Aria closes its popover on a page scroll, so start with the list fully on screen.
      await (chipsOnScreen ? example : input).evaluate((element) =>
        element.scrollIntoView({ block: 'start' })
      );
      await input.click();
      await input.press('ArrowDown');
      await expect(page.getByRole('option', { name: 'Person 00001' })).toBeVisible();
      return { example, input };
    }
    // Scrolls the list that owns the scrollbar to its end.
    const scrollToEnd = (page: Page) =>
      page.evaluate(() => {
        const scroller =
          document.querySelector('[data-slot="multi-select-virtual-scroller"]') ??
          document.querySelector('[role="listbox"]');
        if (scroller) scroller.scrollTop = scroller.scrollHeight;
      });
    const optionCount = (page: Page) => page.getByRole('option').count();
    const activeLabel = async (input: Locator) => {
      const id = await input.getAttribute('aria-activedescendant');
      if (!id) return null;
      return input
        .page()
        .locator(`[id="${id}"]`)
        .textContent({ timeout: 1000 })
        .catch(() => null);
    };

    test('renders a bounded number of options and loads the next page on scroll', async ({
      page,
    }) => {
      await openList(page);
      expect(await optionCount(page)).toBeLessThan(100);
      await scrollToEnd(page);
      // The page arrives below the old end: scroll again to render it.
      await expect(page.getByRole('option', { name: 'Person 00050' })).toBeAttached();
      await expect(async () => {
        await scrollToEnd(page);
        await expect(page.getByRole('option', { name: 'Person 00100' })).toBeAttached({
          timeout: 1000,
        });
      }).toPass({ timeout: 15_000 });
      expect(await optionCount(page)).toBeLessThan(100);
    });

    test('keeps aria-activedescendant on a rendered option and never moves backwards', async ({
      page,
    }) => {
      const { input } = await openList(page);
      const seen: number[] = [];
      // Pressing past the loaded rows waits for the next page, so poll the key press itself.
      await expect
        .poll(
          async () => {
            await input.press('ArrowDown');
            const id = await input.getAttribute('aria-activedescendant');
            const option = page.locator(`[id="${id}"]`);
            seen.push(Number(await option.getAttribute('aria-posinset', { timeout: 1000 })));
            return (await option.textContent())?.trim();
          },
          { timeout: 60_000, intervals: [30] }
        )
        .toBe('Person 00075');
      // Row 1 is Select all: the active row only ever moves down the list.
      expect(seen.every((position, index) => index === 0 || position >= seen[index - 1]!)).toBe(
        true
      );
      expect(await optionCount(page)).toBeLessThan(100);
      const posinset = await page
        .getByRole('option', { name: 'Person 00075' })
        .getAttribute('aria-posinset');
      expect(Number(posinset)).toBeGreaterThan(50);
    });

    test('keeps the highlighted row mounted when the list is scrolled away from it', async ({
      page,
    }) => {
      const { input } = await openList(page);
      await input.press('ArrowDown');
      await input.press('ArrowDown');
      await expect(input).toHaveAttribute('aria-activedescendant', /.+/);
      const activeId = (await input.getAttribute('aria-activedescendant')) ?? '';
      await page.evaluate(() => {
        const scroller =
          document.querySelector('[data-slot="multi-select-virtual-scroller"]') ??
          document.querySelector('[role="listbox"]');
        if (scroller) scroller.scrollTop = 600;
      });
      await expect(page.getByRole('option', { name: 'Person 00018' })).toBeAttached();
      await expect(page.locator(`[id="${activeId}"]`)).toBeAttached();
      await expect(input).toHaveAttribute('aria-activedescendant', activeId);
    });

    test('keeps the loading row inside a short popup', async ({ page }) => {
      await page.setViewportSize({ width: 1000, height: 300 });
      await openList(page);
      const loading = page.locator('[data-slot="multi-select-loading-more"]');
      await expect(async () => {
        await scrollToEnd(page);
        await expect(loading).toBeVisible({ timeout: 500 });
      }).toPass({ timeout: 15_000 });
      const clipped = await loading.evaluate((row) => {
        const popup = row.closest('[data-slot="multi-select-content"]')!;
        return row.getBoundingClientRect().bottom - popup.getBoundingClientRect().bottom;
      });
      expect(clipped).toBeLessThanOrEqual(1);
    });

    for (const spacing of ['0.25rem', '4px']) {
      test(`follows a larger default text size while open (spacing ${spacing})`, async ({
        page,
      }) => {
        await openList(page);
        await page.evaluate((unit) => {
          document.documentElement.style.setProperty('--spacing', unit);
          document.documentElement.style.fontSize = '32px';
        }, spacing);
        // Two neighbouring rows are one scaled row apart: 32px at 16px text, 64px at 32px.
        await expect
          .poll(
            () =>
              page.getByRole('option').evaluateAll((rows) => {
                const [first, second] = rows.map((row) => row.getBoundingClientRect().top);
                return Math.round(second! - first!);
              }),
            { timeout: 10_000 }
          )
          .toBe(64);
      });
    }

    test('leaves no focusable control inside the hidden field while the list is open', async ({
      page,
    }) => {
      const { example, input } = await openList(page);
      await page.getByRole('option', { name: 'Select all' }).click();
      await expect(removeButtons(example)).toHaveCount(3);
      // The field is hidden while the list is open, so nothing focusable may sit under aria-hidden.
      // React Aria applies aria-hidden in an effect after the list opens, so poll for it.
      await expect
        .poll(() =>
          removeButtons(example)
            .first()
            .evaluate((button) => button.closest('[aria-hidden="true"]') !== null)
        )
        .toBe(true);
      // The rule axe calls aria-hidden-focus: nothing tabbable under aria-hidden content.
      const offenders = await example.evaluate((root) =>
        [
          ...root.querySelectorAll<HTMLElement>(
            '[data-slot^="multi-select-"] *, [aria-hidden="true"] *'
          ),
        ]
          .filter(
            (element) =>
              element.closest('[aria-hidden="true"]') !== null &&
              (element.closest('[data-slot^="multi-select-"]') !== null ||
                element.dataset.slot === 'combobox-chip-remove') &&
              element.matches('button, input, select, textarea, a[href], [tabindex]') &&
              element.tabIndex >= 0 &&
              !(element as HTMLButtonElement).disabled
          )
          .map((element) => element.getAttribute('data-slot') ?? element.tagName)
      );
      expect(offenders).toEqual([]);
      // After the list closes the chips are reachable and removable again.
      await page.keyboard.press('Escape');
      await expect(page.getByRole('listbox')).toBeHidden();
      const remove = removeButtons(example).first();
      const name = (await remove.getAttribute('aria-label'))!;
      await expect(remove).not.toHaveAttribute('tabindex', '-1');
      await remove.click();
      await expect(example.getByRole('button', { name, includeHidden: true })).toHaveCount(0);
      await expect(input).toBeVisible();
    });

    test('removes a chip by its name after Select all and keeps focus where it belongs', async ({
      page,
    }) => {
      const { example, input } = await openList(page, true);
      await page.getByRole('option', { name: 'Select all' }).click();
      // Only three chips show, so removing one moves the next value in: check by name and badge.
      await expect(example.getByText('+47', { exact: true })).toBeVisible();
      await removeButtons(example).first().click();
      await expect(
        example.getByRole('button', { name: 'Remove Person 00001', includeHidden: true })
      ).toHaveCount(0);
      await expect(example.getByText('+46', { exact: true })).toBeVisible();
      const { focused, expanded } = afterRemove(example, input);
      await expect(focused).toBeFocused();
      await expect(input).toHaveAttribute('aria-expanded', expanded);
      expect(await focused.evaluate((el) => el.closest('[aria-hidden="true"]') === null)).toBe(
        true
      );
    });

    test('the popup honors reduced motion without the site override', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/components/${base.id}/multi-select`);
      const example = await waitForExample(page, 'example-infinite-virtual');
      // Drop every reduced-motion rule the docs site adds: only the installed item remains.
      await page.evaluate(() => {
        for (const sheet of document.styleSheets) {
          for (let index = sheet.cssRules.length - 1; index >= 0; index -= 1) {
            const rule = sheet.cssRules[index];
            if (
              rule instanceof CSSMediaRule &&
              rule.conditionText.includes('prefers-reduced-motion')
            )
              sheet.deleteRule(index);
          }
        }
      });
      const input = example.getByRole('combobox', { name: 'People' });
      await input.evaluate((element) => element.scrollIntoView({ block: 'start' }));
      await input.click();
      await input.press('ArrowDown');
      const popup = page.locator('[data-slot="multi-select-content"]');
      await expect(popup).toBeVisible();
      await expect(popup).toHaveCSS('animation-name', 'none');
      await expect(popup).toHaveCSS('transition-property', 'none');
    });

    test('keeps the list open on PageDown and End', async ({ page }) => {
      const { input } = await openList(page);
      for (let step = 0; step < 12; step += 1) await input.press('ArrowDown');
      await input.press('PageDown');
      await input.press('End');
      await expect(input).toHaveAttribute('aria-expanded', 'true');
      await expect(page.getByRole('listbox')).toBeVisible();
      expect(await optionCount(page)).toBeLessThan(100);
    });

    test('reaches Retry with the keyboard after a failed page and loads it again', async ({
      page,
    }) => {
      const { input } = await openList(page);
      // The third page fails once: keep pressing ArrowDown until the Retry row is active.
      await expect
        .poll(
          async () => {
            await input.press('ArrowDown');
            return activeLabel(input).then((label) => label?.trim());
          },
          { timeout: 90_000, intervals: [30] }
        )
        .toBe('Retry');
      await input.press('Enter');
      await expect(page.getByRole('option', { name: 'Retry' })).toBeHidden();
      await expect
        .poll(
          async () => {
            await input.press('ArrowDown');
            return activeLabel(input).then((label) => label?.trim());
          },
          { timeout: 60_000, intervals: [30] }
        )
        .toBe('Person 00120');
      expect(await optionCount(page)).toBeLessThan(100);
    });

    test('selects options, Select all counts loaded ones, and chips keep their labels', async ({
      page,
    }) => {
      const { example, input } = await openList(page);
      await page.getByRole('option', { name: 'Select all' }).click();
      // Only the first page is loaded: 50 options, none of the other 9,950.
      await expect(example.locator('[data-slot="multi-select-live-region"]')).toHaveText(
        '50 selected'
      );
      await expect(removeButtons(example)).toHaveCount(3);
      await page.keyboard.press('Escape');
      await example.getByRole('button', { name: 'Clear selection' }).click();
      await expect(removeButtons(example)).toHaveCount(0);
      // Pick one option from a search, then search for something else: the chip keeps its label.
      await input.click();
      await input.fill('Person 00900');
      await expect(page.getByRole('option', { name: 'Person 00900' })).toBeVisible();
      await page.getByRole('option', { name: 'Person 00900' }).click();
      await expect(
        example.getByRole('button', { name: 'Remove Person 00900', includeHidden: true })
      ).toBeAttached();
      await input.fill('Person 0123');
      await expect(page.getByRole('option', { name: 'Person 01230' })).toBeVisible();
      await expect(
        example.getByRole('button', { name: 'Remove Person 00900', includeHidden: true })
      ).toBeAttached();
    });
  });
}

for (const base of bases) {
  for (const list of ['plain', 'virtual'] as const) {
    test.describe(`${base.label} paged trigger select, ${list} list`, () => {
      const listScroller = (page: Page) =>
        page.evaluate(() => {
          const scroller =
            document.querySelector('[data-slot="multi-select-virtual-scroller"]') ??
            document.querySelector('[role="listbox"]');
          if (scroller) scroller.scrollTop = scroller.scrollHeight;
        });
      // Feedback is useless when the popup clips it: it must end inside the popup.
      const insidePopup = (row: Locator) =>
        row.evaluate((element) => {
          const popup = element
            .closest('[data-slot="multi-select-content"]')!
            .getBoundingClientRect();
          const box = element.getBoundingClientRect();
          return box.top >= popup.top - 1 && box.bottom <= popup.bottom + 1;
        });

      test('keeps loading, the failure and a keyboard Retry inside a short popup', async ({
        page,
      }) => {
        await page.setViewportSize({ width: 640, height: 260 });
        await page.goto('/e2e/multi-select-paging');
        await waitForHydration(page);
        await page.locator(`#${base.id}-${list} [data-slot="multi-select-trigger"]`).click();
        const search = page.getByLabel('Search options', { exact: true });
        await expect(search).toBeVisible();
        const loading = page.locator('[data-slot="multi-select-loading-more"]');
        await expect(async () => {
          await listScroller(page);
          await expect(loading).toBeVisible({ timeout: 500 });
        }).toPass({ timeout: 15_000 });
        await expect.poll(() => insidePopup(loading)).toBe(true);
        // The first continuation fails.
        const failure = page.locator('[data-slot="multi-select-load-error"]');
        await expect(failure).toBeVisible();
        await expect.poll(() => insidePopup(failure)).toBe(true);
        // The keyboard reaches Retry: the row exists and becomes the active one.
        await search.focus();
        await expect
          .poll(
            async () => {
              await search.press('ArrowDown');
              const id = await search.getAttribute('aria-activedescendant');
              return (await page.locator(`[id="${id}"]`).textContent({ timeout: 1000 }))?.trim();
            },
            { timeout: 30_000, intervals: [30] }
          )
          .toBe('Retry');
        await search.press('Enter');
        await expect(page.getByRole('option', { name: 'Retry' })).toBeHidden();
        await expect(loading).toBeVisible();
        await expect.poll(() => insidePopup(loading)).toBe(true);
        await expect(page.getByRole('option', { name: 'Option 21' })).toBeAttached({
          timeout: 15_000,
        });
      });
    });
  }
}
