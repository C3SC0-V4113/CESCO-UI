import { expect, test, type Locator, type Page } from '@playwright/test';

const bases = [
  { id: 'base', label: 'Base UI' },
  { id: 'radix', label: 'Radix' },
  { id: 'aria', label: 'React Aria' },
] as const;

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

async function openExample(page: Page, base: string, example: string) {
  await page.goto(`/components/${base}/date-picker`, { waitUntil: 'domcontentloaded' });
  const section =
    example === 'default' ? page.locator('#preview') : page.locator(`#example-${example}`);
  await expect(section.locator('[data-preview-hydrated]').first()).toHaveAttribute(
    'data-preview-hydrated',
    'true'
  );
  return section;
}

/** The ISO date of the focused day button, read from its accessible name ('' when it is not a day). */
async function focusedDay(page: Page) {
  const label = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '');
  const match = /([A-Z][a-z]+) (\d{1,2}), (\d{4})/.exec(label);
  if (!match) return '';
  const month = String(MONTHS.indexOf(match[1]!) + 1).padStart(2, '0');
  return `${match[3]}-${month}-${match[2]!.padStart(2, '0')}`;
}

async function expectFocusedDay(page: Page, iso: string) {
  await expect.poll(async () => focusedDay(page)).toBe(iso);
}

async function expectFocusInGrid(page: Page) {
  const inGrid = await page.evaluate(
    () => document.activeElement?.closest('[role="grid"]') !== null
  );
  expect(inGrid).toBe(true);
}

async function openByKeyboard(page: Page, trigger: Locator) {
  await trigger.focus();
  await page.keyboard.press('Enter');
}

for (const base of bases) {
  test.describe(`date picker on ${base.label}`, () => {
    test('follows the APG keyboard flow, moving DOM focus with the arrow keys', async ({
      page,
    }) => {
      const section = await openExample(page, base.id, 'with-field');
      const input = section.getByLabel('Start date', { exact: true });
      const trigger = section.getByRole('button', { name: 'Choose start date' });
      await expect(input).toHaveValue('03/01/2027');
      await openByKeyboard(page, trigger);
      const dialog = page.getByRole('dialog', { name: 'Choose start date' });
      await expect(dialog).toBeVisible();
      // Focus lands on the selected day, not on a preset or the first control.
      await expectFocusedDay(page, '2027-03-01');
      await expectFocusInGrid(page);
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      await expectFocusedDay(page, '2027-03-03');
      await expectFocusInGrid(page);
      await page.keyboard.press('ArrowDown');
      await expectFocusedDay(page, '2027-03-10');
      await page.keyboard.press('ArrowLeft');
      await expectFocusedDay(page, '2027-03-09');
      await page.keyboard.press('ArrowUp');
      await expectFocusedDay(page, '2027-03-02');
      await page.keyboard.press('PageDown');
      await expectFocusedDay(page, '2027-04-02');
      await page.keyboard.press('PageUp');
      await expectFocusedDay(page, '2027-03-02');
      await page.keyboard.press('Shift+PageDown');
      await expectFocusedDay(page, '2028-03-02');
      await page.keyboard.press('Shift+PageUp');
      await expectFocusedDay(page, '2027-03-02');
      // Home and End go to the start and end of the week (Sunday to Saturday in en-US) on every base.
      await page.keyboard.press('Home');
      await expectFocusedDay(page, '2027-02-28');
      await page.keyboard.press('End');
      await expectFocusedDay(page, '2027-03-06');
      // Escape closes and focus returns to the trigger, with the value untouched.
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      await expect(input).toHaveValue('03/01/2027');
      // Enter chooses the focused day.
      await page.keyboard.press('Enter');
      await expectFocusedDay(page, '2027-03-01');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await expect(dialog).toBeHidden();
      await expect(input).toHaveValue('03/08/2027');
      await expect(trigger).toBeFocused();
    });

    test('keeps focus inside the dialog and leaves the page inert', async ({ page }) => {
      const section = await openExample(page, base.id, 'with-field');
      const trigger = section.getByRole('button', { name: 'Choose start date' });
      await openByKeyboard(page, trigger);
      const dialog = page.getByRole('dialog', { name: 'Choose start date' });
      await expect(dialog).toBeVisible();
      await expectFocusedDay(page, '2027-03-01');
      for (let step = 0; step < 14; step += 1) {
        await page.keyboard.press('Tab');
        // Focus guards can hold focus for a frame, so wait for it to be back in the dialog.
        await expect
          .poll(() => dialog.evaluate((element) => element.contains(document.activeElement)), {
            message: `Tab ${step + 1} stays in the dialog`,
          })
          .toBe(true);
      }
      // The page behind the dialog is inert or hidden from assistive technology.
      const input = section.getByLabel('Start date', { exact: true });
      const hiddenBehind = await input.evaluate(
        (element) => element.closest('[inert], [aria-hidden="true"]') !== null
      );
      expect(hiddenBehind).toBe(true);
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
    });

    test('opens with Alt+ArrowDown from the input and closes with the Close button', async ({
      page,
    }) => {
      const section = await openExample(page, base.id, 'with-field');
      const input = section.getByLabel('Start date', { exact: true });
      // Scroll first: a scroll that starts while the modal opens leaves WebKit with a stale position.
      await input.scrollIntoViewIfNeeded();
      await input.focus();
      await page.keyboard.press('Alt+ArrowDown');
      const dialog = page.getByRole('dialog', { name: 'Choose start date' });
      await expect(dialog).toBeVisible();
      // The trigger had focus before the dialog opened, so every way out returns there.
      await expectFocusedDay(page, '2027-03-01');
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(section.getByRole('button', { name: 'Choose start date' })).toBeFocused();
      await input.focus();
      await page.keyboard.press('Alt+ArrowDown');
      await expect(dialog).toBeVisible();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      await expect(dialog).toBeHidden();
      await expect(input).toHaveValue('03/02/2027');
      await expect(section.getByRole('button', { name: 'Choose start date' })).toBeFocused();
      await input.focus();
      await page.keyboard.press('Alt+ArrowDown');
      await dialog.getByRole('button', { name: 'Close' }).click();
      await expect(dialog).toBeHidden();
    });

    test('commits typed text, accepts ISO and restores unreadable text', async ({ page }) => {
      const section = await openExample(page, base.id, 'with-field');
      const input = section.getByLabel('Start date', { exact: true });
      await input.fill('12/31/2026');
      await page.keyboard.press('Tab');
      await expect(input).toHaveValue('12/31/2026');
      await expect(section.getByRole('alert')).toHaveCount(0);
      await input.fill('2026-02-03');
      await input.blur();
      await expect(input).toHaveValue('02/03/2026');
      await input.fill('someday');
      await input.blur();
      await expect(input).toHaveValue('02/03/2026');
      await expect(section.locator('[data-slot="date-picker-live-region"]')).toContainText(
        '"someday" is not a date'
      );
      // A date after the limit is committed as typed, and the field reports it.
      await input.fill('01/05/2027');
      await input.blur();
      await expect(input).toHaveValue('01/05/2027');
      await expect(input).toHaveAttribute('aria-invalid', 'true');
      await expect(section.getByRole('alert')).toContainText('Choose a date in 2026 or earlier.');
      await input.fill('');
      await input.blur();
      await expect(input).toHaveValue('');
    });

    test('types, tabs to the trigger and opens the calendar on the typed day', async ({ page }) => {
      const section = await openExample(page, base.id, 'with-field');
      const input = section.getByLabel('Start date', { exact: true });
      await input.click();
      await input.fill('06/15/2026');
      await page.keyboard.press('Tab');
      await expect(input).toHaveValue('06/15/2026');
      // Clear appears once there is a value, so the trigger is the second stop.
      await page.keyboard.press('Tab');
      await expect(section.getByRole('button', { name: 'Choose start date' })).toBeFocused();
      await page.keyboard.press('Enter');
      await expectFocusedDay(page, '2026-06-15');
    });

    test('clears and returns focus to the input', async ({ page }) => {
      const section = await openExample(page, base.id, 'with-field');
      const input = section.getByLabel('Start date', { exact: true });
      await section.getByRole('button', { name: 'Clear date' }).click();
      await expect(input).toHaveValue('');
      await expect(input).toBeFocused();
      await expect(section.getByRole('button', { name: 'Clear date' })).toHaveCount(0);
    });

    test('picks a preset, closes and fills the input', async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-06-15T12:00:00'));
      const section = await openExample(page, base.id, 'presets');
      const input = section.getByLabel('Review date', { exact: true });
      const trigger = section.getByRole('button', { name: 'Choose date' });
      await trigger.click();
      const dialog = page.getByRole('dialog', { name: 'Choose date' });
      const presets = dialog.getByRole('group', { name: 'Presets' });
      await expect(presets.getByRole('button')).toHaveText([
        'Today',
        'Tomorrow',
        'Next week',
        'In 30 days',
      ]);
      await presets.getByRole('button', { name: 'Tomorrow' }).click();
      await expect(dialog).toBeHidden();
      await expect(input).toHaveValue('06/16/2026');
      await expect(trigger).toBeFocused();
      await trigger.click();
      await dialog.getByRole('button', { name: 'Next week' }).click();
      // Sunday-based week of June 15, 2026 starts on June 14, so next week starts on June 21.
      await expect(input).toHaveValue('06/21/2026');
      await trigger.click();
      await dialog.getByRole('button', { name: 'In 30 days' }).click();
      await expect(input).toHaveValue('07/15/2026');
    });

    test('presets are reachable by keyboard after the calendar and focus does not land on them', async ({
      page,
    }) => {
      await page.clock.setFixedTime(new Date('2026-06-15T12:00:00'));
      const section = await openExample(page, base.id, 'presets');
      await openByKeyboard(page, section.getByRole('button', { name: 'Choose date' }));
      await expectFocusedDay(page, '2026-06-15');
      // The presets come first in the DOM, before the month navigation and the grid.
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Shift+Tab');
      await expect(page.getByRole('button', { name: 'In 30 days' })).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(section.getByLabel('Review date', { exact: true })).toHaveValue('07/15/2026');
    });

    test('disables days and presets outside min, max and unavailable dates', async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-06-15T12:00:00'));
      const section = await openExample(page, base.id, 'min-max');
      const input = section.getByLabel('Delivery date', { exact: true });
      await section.getByRole('button', { name: 'Choose date' }).click();
      const dialog = page.getByRole('dialog', { name: 'Choose date' });
      await expect(dialog.getByRole('button', { name: /Saturday, June 20, 2026/ })).toBeDisabled();
      await expect(dialog.getByRole('button', { name: /Monday, June 15, 2026/ })).toBeEnabled();
      await expect(dialog.getByRole('button', { name: /previous/i })).toBeDisabled();
      await expect(
        dialog.getByRole('group', { name: 'Presets' }).getByRole('button', { name: 'Today' })
      ).toBeEnabled();
      await dialog.getByRole('button', { name: /Wednesday, June 17, 2026/ }).click();
      await expect(input).toHaveValue('06/17/2026');
    });

    test('formats, parses and names the calendar in es-ES', async ({ page }) => {
      const section = await openExample(page, base.id, 'locale-es');
      const input = section.getByLabel('Fecha de entrega', { exact: true });
      await expect(input).toHaveAttribute('placeholder', '31/12/2026');
      await input.fill('31/12/2026');
      await input.blur();
      await expect(input).toHaveValue('31/12/2026');
      await section.getByRole('button', { name: 'Elegir fecha' }).click();
      const dialog = page.getByRole('dialog', { name: 'Elegir fecha' });
      await expect(dialog).toContainText(/diciembre/i);
      await expect(
        dialog.getByRole('button', { name: /jueves, 31 de diciembre de 2026/ })
      ).toBeVisible();
      await expect(dialog.getByRole('group', { name: 'Atajos' })).toBeVisible();
      await expect(page.locator(':focus')).toHaveAccessibleName(/jueves, 31 de diciembre de 2026/);
      // The week starts on Monday.
      await expect(dialog.locator('th').first()).toHaveText(/^l/i);
      const english = /\b(Monday|December|Today|Previous|Next month)\b/;
      expect(await dialog.innerText()).not.toMatch(english);
    });

    test('submits the ISO value of a native form and resets it', async ({ page }) => {
      const section = await openExample(page, base.id, 'form');
      const input = section.getByLabel('Due date', { exact: true });
      await section.getByRole('button', { name: 'Submit' }).click();
      await expect(section.locator('p[role="status"]')).toHaveText('Submitted due = 2026-12-31');
      await input.fill('01/02/2027');
      // Enter commits the text and then submits the form.
      await page.keyboard.press('Enter');
      await expect(section.locator('p[role="status"]')).toHaveText('Submitted due = 2027-01-02');
      await section.getByRole('button', { name: 'Reset' }).click();
      await expect(input).toHaveValue('12/31/2026');
      await section.getByRole('button', { name: 'Clear date' }).click();
      await section.getByRole('button', { name: 'Submit' }).click();
      await expect(section.locator('p[role="status"]')).toHaveText('Submitted due = (empty)');
    });

    test.describe('on a touch screen', () => {
      test.use({ hasTouch: true });

      test('reflows at 320px with coarse-pointer day cells and no horizontal scroll', async ({
        page,
      }) => {
        await page.setViewportSize({ width: 320, height: 700 });
        await page.goto(`/e2e/date-picker/${base.id}`);
        await expect(page.getByLabel('Review date', { exact: true })).toBeVisible();
        // The shipped pointer-coarse rule applies, so no forced size here.
        await expect
          .poll(() => page.evaluate(() => window.matchMedia('(pointer: coarse)').matches))
          .toBe(true);
        await page.getByRole('button', { name: 'Choose date' }).click();
        const dialog = page.getByRole('dialog', { name: 'Choose date' });
        await expect(dialog).toBeVisible();
        await expect(dialog.getByRole('group', { name: 'Presets' })).toBeVisible();
        const metrics = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
        const box = (await dialog.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(320);
        const days = dialog.getByRole('grid').getByRole('button');
        for (const target of [days.first(), days.last()]) {
          const dayBox = (await target.boundingBox())!;
          expect(dayBox.x).toBeGreaterThanOrEqual(box.x);
          expect(dayBox.x + dayBox.width).toBeLessThanOrEqual(box.x + box.width + 1);
        }
        // Presets wrap instead of overflowing.
        const presets = dialog.getByRole('group', { name: 'Presets' });
        const presetsBox = (await presets.boundingBox())!;
        expect(presetsBox.x + presetsBox.width).toBeLessThanOrEqual(box.x + box.width + 1);
      });
    });

    test('has the right trigger name and dialog roles', async ({ page }) => {
      const section = await openExample(page, base.id, 'default');
      const trigger = section.getByRole('button', { name: 'Choose date' });
      await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
      await trigger.click();
      await expect(page.getByRole('dialog', { name: 'Choose date' })).toBeVisible();
      await expect(page.locator('[data-slot="popover-content"]')).toHaveCount(1);
    });
  });
}
