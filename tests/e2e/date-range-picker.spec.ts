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
  await page.goto(`/components/${base}/date-range-picker`, { waitUntil: 'domcontentloaded' });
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
  // React Aria prefixes the range ("Selected Range: Monday, March 1 to Friday, March 5, 2027, ..."), so read the last date.
  const match = [...label.matchAll(/([A-Z][a-z]+) (\d{1,2}), (\d{4})/g)].at(-1);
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

const inputsOf = (section: Locator, start = 'Start date', end = 'End date') => ({
  start: section.getByLabel(start, { exact: true }),
  end: section.getByLabel(end, { exact: true }),
});

for (const base of bases) {
  // React Aria moves focus one day on after the start, to show a range is being chosen.
  const afterStart = base.id === 'aria' ? '2026-06-16' : '2026-06-15';
  const stepsToEnd = base.id === 'aria' ? 2 : 3;

  test.describe(`date range picker on ${base.label}`, () => {
    test('follows the APG keyboard flow, moving DOM focus with the arrow keys', async ({
      page,
    }) => {
      const section = await openExample(page, base.id, 'with-field');
      const { start, end } = inputsOf(section, 'Check-in date', 'Check-out date');
      const trigger = section.getByRole('button', { name: 'Choose stay dates' });
      await expect(start).toHaveValue('03/01/2027');
      await expect(end).toHaveValue('03/05/2027');
      await openByKeyboard(page, trigger);
      const dialog = page.getByRole('dialog', { name: 'Choose stay dates' });
      await expect(dialog).toBeVisible();
      // Focus lands on the start day, not on a preset or the first control.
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
      // Escape closes, focus returns to the trigger and the range is untouched.
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      await expect(start).toHaveValue('03/01/2027');
      await expect(end).toHaveValue('03/05/2027');
    });

    test('selects a range by two clicks, closes and returns focus to the trigger', async ({
      page,
    }) => {
      await page.clock.setFixedTime(new Date('2026-06-15T12:00:00'));
      const section = await openExample(page, base.id, 'default');
      const { start, end } = inputsOf(section);
      const trigger = section.getByRole('button', { name: 'Choose dates' });
      await trigger.click();
      const dialog = page.getByRole('dialog', { name: 'Choose dates' });
      await expect(dialog.getByRole('grid')).toHaveCount(2);
      await dialog.getByRole('button', { name: /Monday, June 15, 2026/ }).click();
      // The first click is only a draft. It stays open and nothing reaches the inputs.
      await expect(dialog).toBeVisible();
      await expect(start).toHaveValue('');
      await dialog.getByRole('button', { name: /Thursday, June 18, 2026/ }).click();
      await expect(dialog).toBeHidden();
      await expect(start).toHaveValue('06/15/2026');
      await expect(end).toHaveValue('06/18/2026');
      await expect(trigger).toBeFocused();
      // With a complete range open, a click starts a new one, and an earlier second click swaps.
      await trigger.click();
      await dialog.getByRole('button', { name: /Wednesday, June 24, 2026/ }).click();
      await expect(dialog).toBeVisible();
      await expect(start).toHaveValue('06/15/2026');
      await dialog.getByRole('button', { name: /Tuesday, June 23, 2026/ }).click();
      await expect(dialog).toBeHidden();
      await expect(start).toHaveValue('06/23/2026');
      await expect(end).toHaveValue('06/24/2026');
    });

    test('selects a range with the keyboard', async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-06-15T12:00:00'));
      const section = await openExample(page, base.id, 'default');
      const { start, end } = inputsOf(section);
      const trigger = section.getByRole('button', { name: 'Choose dates' });
      await openByKeyboard(page, trigger);
      const dialog = page.getByRole('dialog', { name: 'Choose dates' });
      await expectFocusedDay(page, '2026-06-15');
      await page.keyboard.press('Enter');
      await expect(dialog).toBeVisible();
      await expectFocusedDay(page, afterStart);
      for (let step = 0; step < stepsToEnd; step += 1) await page.keyboard.press('ArrowRight');
      await expectFocusedDay(page, '2026-06-18');
      await page.keyboard.press('Enter');
      await expect(dialog).toBeHidden();
      await expect(start).toHaveValue('06/15/2026');
      await expect(end).toHaveValue('06/18/2026');
      await expect(trigger).toBeFocused();
    });

    test('discards an unfinished click when the dialog closes', async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-06-15T12:00:00'));
      const section = await openExample(page, base.id, 'default');
      const { start } = inputsOf(section);
      const trigger = section.getByRole('button', { name: 'Choose dates' });
      await trigger.click();
      const dialog = page.getByRole('dialog', { name: 'Choose dates' });
      await dialog.getByRole('button', { name: /Monday, June 15, 2026/ }).click();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      await expect(start).toHaveValue('');
      await trigger.click();
      await expect(dialog.getByRole('gridcell', { selected: true })).toHaveCount(0);
    });

    test('returns focus to the trigger on every way out', async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-06-15T12:00:00'));
      const section = await openExample(page, base.id, 'min-max');
      const { start } = inputsOf(section);
      const trigger = section.getByRole('button', { name: 'Choose dates' });
      const dialog = page.getByRole('dialog', { name: 'Choose dates' });

      // Escape after Alt+ArrowDown from either input.
      for (const input of [start, inputsOf(section).end]) {
        await input.scrollIntoViewIfNeeded();
        await input.focus();
        await page.keyboard.press('Alt+ArrowDown');
        await expect(dialog).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();
      }
      // The Close button.
      await trigger.click();
      await dialog.getByRole('button', { name: 'Close' }).click();
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      // A preset.
      await trigger.click();
      await dialog
        .getByRole('group', { name: 'Presets' })
        .getByRole('button', { name: 'Today' })
        .click();
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      // A completed range.
      await trigger.click();
      await dialog.getByRole('button', { name: /Wednesday, June 17, 2026/ }).click();
      await dialog.getByRole('button', { name: /Thursday, June 18, 2026/ }).click();
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      // A click outside.
      await trigger.click();
      await expect(dialog).toBeVisible();
      await page.mouse.click(2, 2);
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test('keeps focus inside the dialog and leaves the page inert', async ({ page }) => {
      const section = await openExample(page, base.id, 'with-field');
      const trigger = section.getByRole('button', { name: 'Choose stay dates' });
      await openByKeyboard(page, trigger);
      const dialog = page.getByRole('dialog', { name: 'Choose stay dates' });
      await expect(dialog).toBeVisible();
      await expectFocusedDay(page, '2027-03-01');
      for (let step = 0; step < 14; step += 1) {
        await page.keyboard.press('Tab');
        await expect
          .poll(() => dialog.evaluate((element) => element.contains(document.activeElement)), {
            message: `Tab ${step + 1} stays in the dialog`,
          })
          .toBe(true);
      }
      const { start } = inputsOf(section, 'Check-in date', 'Check-out date');
      const hiddenBehind = await start.evaluate(
        (element) => element.closest('[inert], [aria-hidden="true"]') !== null
      );
      expect(hiddenBehind).toBe(true);
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
    });

    test('commits typed start and end, accepts ISO and restores unreadable text', async ({
      page,
    }) => {
      const section = await openExample(page, base.id, 'with-field');
      const { start, end } = inputsOf(section, 'Check-in date', 'Check-out date');
      await start.fill('03/10/2027');
      await end.fill('2027-03-12');
      await page.keyboard.press('Tab');
      await expect(start).toHaveValue('03/10/2027');
      await expect(end).toHaveValue('03/12/2027');
      await expect(section.getByRole('alert')).toHaveCount(0);
      await end.fill('someday');
      await end.blur();
      await expect(end).toHaveValue('03/12/2027');
      await expect(section.locator('[data-slot="date-picker-live-region"]')).toContainText(
        '"someday" is not a date'
      );
    });

    test('reports a partial range and an end before the start on both inputs', async ({ page }) => {
      const section = await openExample(page, base.id, 'with-field');
      const { start, end } = inputsOf(section, 'Check-in date', 'Check-out date');
      await end.fill('');
      await expect(section.getByRole('alert')).toContainText(
        'Choose both a start and an end date.'
      );
      for (const input of [start, end]) {
        await expect(input).toHaveAttribute('aria-invalid', 'true');
        await expect(input).toHaveAccessibleDescription(/Format: 12\/31\/2026[\s\S]*Choose both/);
      }
      // An end before the start is committed as typed and reported, never cleared or swapped.
      await end.fill('02/20/2027');
      await end.blur();
      await expect(end).toHaveValue('02/20/2027');
      await expect(start).toHaveValue('03/01/2027');
      await expect(section.getByRole('alert')).toContainText(
        'The end date must be on or after the start date.'
      );
      for (const input of [start, end]) await expect(input).toHaveAttribute('aria-invalid', 'true');
      // The calendar shows the two in order.
      await section.getByRole('button', { name: 'Choose stay dates' }).click();
      const dialog = page.getByRole('dialog', { name: 'Choose stay dates' });
      // Feb 20 to Mar 1 is ten days. Two months also show the days outside each month, so count at least that.
      await expect
        .poll(() => dialog.getByRole('gridcell', { selected: true }).count())
        .toBeGreaterThanOrEqual(10);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(start).toHaveValue('03/01/2027');
      // Fixing the end clears the error.
      await end.fill('03/05/2027');
      await expect(section.getByRole('alert')).toHaveCount(0);
    });

    test('picks the built-in presets, closes and fills both inputs', async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-06-15T12:00:00'));
      const section = await openExample(page, base.id, 'min-max');
      const { start, end } = inputsOf(section);
      const trigger = section.getByRole('button', { name: 'Choose dates' });
      await trigger.click();
      const dialog = page.getByRole('dialog', { name: 'Choose dates' });
      const presets = dialog.getByRole('group', { name: 'Presets' });
      await expect(presets.getByRole('button')).toHaveText([
        'Today',
        'Yesterday',
        'Last 7 days',
        'Last 30 days',
        'This week',
        'This month',
        'Last month',
        'Year to date',
      ]);
      // Presets that leave the limits or cross an unavailable day are disabled.
      for (const name of [
        'Last 30 days',
        'This week',
        'This month',
        'Last month',
        'Year to date',
      ]) {
        await expect(presets.getByRole('button', { name, exact: true })).toBeDisabled();
      }
      await presets.getByRole('button', { name: 'Last 7 days' }).click();
      await expect(dialog).toBeHidden();
      await expect(start).toHaveValue('06/09/2026');
      await expect(end).toHaveValue('06/15/2026');
      await expect(trigger).toBeFocused();
    });

    test('lists custom presets and applies one', async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-06-15T12:00:00'));
      const section = await openExample(page, base.id, 'presets');
      const { start, end } = inputsOf(section);
      await section.getByRole('button', { name: 'Choose dates' }).click();
      const dialog = page.getByRole('dialog', { name: 'Choose dates' });
      const presets = dialog.getByRole('group', { name: 'Presets' });
      await expect(presets.getByRole('button')).toHaveText([
        'Today',
        'Last 7 days',
        'Next 7 days',
        'Next week',
      ]);
      await presets.getByRole('button', { name: 'Next week' }).click();
      // The week of June 15, 2026 starts on Sunday June 14, so next week is June 21 to 27.
      await expect(start).toHaveValue('06/21/2026');
      await expect(end).toHaveValue('06/27/2026');
    });

    test('disables days outside min and max and never completes a range across an unavailable day', async ({
      page,
    }) => {
      await page.clock.setFixedTime(new Date('2026-06-15T12:00:00'));
      const section = await openExample(page, base.id, 'min-max');
      const { start, end } = inputsOf(section);
      await section.getByRole('button', { name: 'Choose dates' }).click();
      const dialog = page.getByRole('dialog', { name: 'Choose dates' });
      await expect(dialog.getByRole('button', { name: /Friday, June 19, 2026/ })).toBeDisabled();
      await expect(dialog.getByRole('button', { name: /previous/i })).toBeDisabled();
      await dialog.getByRole('button', { name: /Monday, June 15, 2026/ }).click();
      // June 19 is unavailable, so the days past it cannot end the range. They are disabled on every base.
      await expect(dialog.getByRole('button', { name: /Monday, June 22, 2026/ })).toBeDisabled();
      await expect(dialog.getByRole('button', { name: /Thursday, June 18, 2026/ })).toBeEnabled();
      await expect(dialog).toBeVisible();
      await expect(start).toHaveValue('');
      await expect(end).toHaveValue('');
      await dialog.getByRole('button', { name: /Thursday, June 18, 2026/ }).click();
      await expect(dialog).toBeHidden();
      await expect(start).toHaveValue('06/15/2026');
      await expect(end).toHaveValue('06/18/2026');
    });

    test('formats, parses and names the calendar in es-ES', async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-12-15T12:00:00'));
      const section = await openExample(page, base.id, 'locale-es');
      const { start, end } = inputsOf(section, 'Fecha de inicio', 'Fecha de fin');
      await expect(start).toHaveAttribute('placeholder', '31/12/2026');
      await start.fill('28/12/2026');
      await end.fill('31/12/2026');
      await end.blur();
      await expect(start).toHaveValue('28/12/2026');
      await expect(end).toHaveValue('31/12/2026');
      await section.getByRole('button', { name: 'Elegir fechas' }).click();
      const dialog = page.getByRole('dialog', { name: 'Elegir fechas' });
      await expect(dialog).toContainText(/diciembre/i);
      await expect(
        dialog.getByRole('button', { name: /jueves, 31 de diciembre de 2026/ }).first()
      ).toBeVisible();
      await expect(dialog.getByRole('group', { name: 'Atajos' })).toBeVisible();
      await expect(page.locator(':focus')).toHaveAccessibleName(/lunes, 28 de diciembre de 2026/);
      // The week starts on Monday.
      await expect(dialog.locator('th').first()).toHaveText(/^l/i);
      const english = /\b(Monday|December|Today|Previous|Next month|Last|This|Year)\b/;
      expect(await dialog.innerText()).not.toMatch(english);
    });

    test('shows two months from md and one below it', async ({ page }) => {
      const section = await openExample(page, base.id, 'default');
      await section.getByRole('button', { name: 'Choose dates' }).click();
      const dialog = page.getByRole('dialog', { name: 'Choose dates' });
      await expect(dialog.getByRole('grid')).toHaveCount(2);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await page.setViewportSize({ width: 600, height: 800 });
      await section.getByRole('button', { name: 'Choose dates' }).click();
      await expect(dialog.getByRole('grid')).toHaveCount(1);
    });

    test('submits the ISO dates of a native form and resets them', async ({ page }) => {
      const section = await openExample(page, base.id, 'form');
      const { start, end } = inputsOf(section);
      const status = section.locator('p[role="status"]');
      await section.getByRole('button', { name: 'Submit' }).click();
      await expect(status).toHaveText('Submitted trip-start = 2026-12-28, trip-end = 2027-01-04');
      await start.fill('01/02/2027');
      await end.fill('01/09/2027');
      // Enter commits the text and then submits the form.
      await page.keyboard.press('Enter');
      await expect(status).toHaveText('Submitted trip-start = 2027-01-02, trip-end = 2027-01-09');
      await section.getByRole('button', { name: 'Reset' }).click();
      await expect(start).toHaveValue('12/28/2026');
      await expect(end).toHaveValue('01/04/2027');
      await section.getByRole('button', { name: 'Clear dates' }).click();
      await expect(start).toBeFocused();
      await section.getByRole('button', { name: 'Submit' }).click();
      await expect(status).toHaveText('Submitted trip-start = , trip-end = ');
    });

    test('loads without console errors or hydration warnings', async ({ page }) => {
      const problems: string[] = [];
      page.on('console', (message) => {
        if (['error', 'warning'].includes(message.type())) problems.push(message.text());
      });
      page.on('pageerror', (error) => problems.push(error.message));
      const section = await openExample(page, base.id, 'default');
      await section.getByRole('button', { name: 'Choose dates' }).click();
      await expect(page.getByRole('dialog', { name: 'Choose dates' })).toBeVisible();
      expect(problems.filter((text) => !/Download the React DevTools/.test(text))).toEqual([]);
    });

    test.describe('on a touch screen', () => {
      test.use({ hasTouch: true });

      test('reflows at 320px with one month, wrapping presets and no horizontal scroll', async ({
        page,
      }) => {
        await page.setViewportSize({ width: 320, height: 700 });
        await page.goto(`/e2e/date-range-picker/${base.id}`);
        const { start } = inputsOf(page.locator('main'));
        await expect(start).toBeVisible();
        // The shipped pointer-coarse rule applies, so no forced size here.
        await expect
          .poll(() => page.evaluate(() => window.matchMedia('(pointer: coarse)').matches))
          .toBe(true);
        await page.getByRole('button', { name: 'Choose dates' }).click();
        const dialog = page.getByRole('dialog', { name: 'Choose dates' });
        await expect(dialog).toBeVisible();
        await expect(dialog.getByRole('grid')).toHaveCount(1);
        const presets = dialog.getByRole('group', { name: 'Presets' });
        await expect(presets.getByRole('button')).toHaveCount(8);
        const metrics = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
        // Measure in one pass, so the popover entrance cannot move the boxes between reads.
        const layout = await dialog.evaluate((element) => {
          const box = element.getBoundingClientRect();
          const rect = (node: Element) => {
            const { x, y, width } = node.getBoundingClientRect();
            return { x, y, right: x + width };
          };
          return {
            box: { x: box.x, right: box.right },
            presets: [...element.querySelectorAll('[data-slot="date-range-picker-preset"]')].map(
              rect
            ),
            days: [
              ...element.querySelectorAll('[role="grid"] button, [role="grid"] [role="button"]'),
            ]
              .filter((node) => node.getBoundingClientRect().width > 0)
              .map(rect),
          };
        });
        expect(layout.box.x).toBeGreaterThanOrEqual(0);
        expect(layout.box.right).toBeLessThanOrEqual(320);
        for (const target of [layout.days.at(0)!, layout.days.at(-1)!]) {
          expect(target.x).toBeGreaterThanOrEqual(layout.box.x - 1);
          expect(target.right).toBeLessThanOrEqual(layout.box.right + 1);
        }
        // Presets wrap into rows instead of overflowing, and every one stays inside the dialog.
        for (const { x, right } of layout.presets) {
          expect(x).toBeGreaterThanOrEqual(layout.box.x - 1);
          expect(right).toBeLessThanOrEqual(layout.box.right + 1);
        }
        expect(new Set(layout.presets.map(({ y }) => Math.round(y))).size).toBeGreaterThan(1);
        // Coarse-pointer day cells are 40px, or less only to fit seven columns.
        const days = dialog.getByRole('grid').getByRole('button');
        const cell = (await days.nth(10).boundingBox())!;
        expect(cell.width).toBeGreaterThanOrEqual(34);
      });
    });

    test('names the trigger, the dialog and the inputs', async ({ page }) => {
      const section = await openExample(page, base.id, 'default');
      const trigger = section.getByRole('button', { name: 'Choose dates' });
      await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
      await expect(section.getByLabel('Start date', { exact: true })).toBeVisible();
      await expect(section.getByLabel('End date', { exact: true })).toBeVisible();
      await expect(section.getByRole('group', { name: 'Trip dates' })).toBeVisible();
      await trigger.click();
      await expect(page.getByRole('dialog', { name: 'Choose dates' })).toBeVisible();
      await expect(page.locator('[data-slot="popover-content"]')).toHaveCount(1);
    });
  });
}

/**
 * Where the focused element is inside its grid, with the width of its cell. It is relative to the
 * grid, so the popover entrance does not change it, and it does not depend on the locale's digits.
 */
async function focusPosition(page: Page) {
  return page.evaluate(() => {
    const element = document.activeElement!;
    const origin = element.closest('[role="grid"]')!.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    return { x: box.x - origin.x, y: Math.round(box.y - origin.y), width: box.width };
  });
}

/** Adds days to an ISO date. */
function shiftIso(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Records the arrow keydowns the document sees, with whether the browser sent them. */
async function recordArrows(page: Page) {
  await page.evaluate(() => {
    const seen: Array<{ key: string; trusted: boolean }> = [];
    (window as unknown as { __arrows: typeof seen }).__arrows = seen;
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key.startsWith('Arrow')) seen.push({ key: event.key, trusted: event.isTrusted });
      },
      true
    );
  });
}

async function readArrows(page: Page) {
  return page.evaluate(
    () => (window as unknown as { __arrows: Array<{ key: string; trusted: boolean }> }).__arrows
  );
}

for (const base of bases) {
  test.describe(`date range picker directions on ${base.label}`, () => {
    test('the arrows follow a right to left page with an English locale', async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-06-17T12:00:00'));
      const section = await openExample(page, base.id, 'default');
      await page.evaluate(() => {
        document.documentElement.dir = 'rtl';
      });
      await section.getByRole('button', { name: 'Choose dates' }).click();
      await expect(page.getByRole('dialog', { name: 'Choose dates' })).toBeVisible();
      await expectFocusInGrid(page);
      const start = (await focusedDay(page))!;
      await recordArrows(page);
      // In a right to left grid the next day is on the left.
      await page.keyboard.press('ArrowLeft');
      await expectFocusedDay(page, shiftIso(start, 1));
      await page.keyboard.press('ArrowRight');
      await expectFocusedDay(page, start);
      // The document saw the two presses and nothing else.
      expect(await readArrows(page)).toEqual([
        { key: 'ArrowLeft', trusted: true },
        { key: 'ArrowRight', trusted: true },
      ]);
    });

    test.describe('with an Arabic locale on a left to right page', () => {
      test.use({ locale: 'ar-EG' });

      test('the arrows follow the rendered grid, not the locale', async ({ page }) => {
        await page.clock.setFixedTime(new Date('2026-06-17T12:00:00'));
        const section = await openExample(page, base.id, 'default');
        await section.locator('button[aria-haspopup="dialog"]').click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await expectFocusInGrid(page);
        const start = await focusPosition(page);
        await recordArrows(page);
        // Exactly the next cell on the same row, one cell width to the right, then back.
        await page.keyboard.press('ArrowRight');
        await expect
          .poll(async () => {
            const now = await focusPosition(page);
            return {
              dy: Math.abs(now.y - start.y) < 12 ? 0 : now.y - start.y,
              dx: Math.round((now.x - start.x) / start.width),
            };
          })
          .toEqual({ dy: 0, dx: 1 });
        await page.keyboard.press('ArrowLeft');
        await expect
          .poll(async () => {
            const now = await focusPosition(page);
            return {
              dy: Math.abs(now.y - start.y) < 12 ? 0 : now.y - start.y,
              dx: Math.round((now.x - start.x) / start.width),
            };
          })
          .toEqual({ dy: 0, dx: 0 });
        expect(await readArrows(page)).toEqual([
          { key: 'ArrowRight', trusted: true },
          { key: 'ArrowLeft', trusted: true },
        ]);
      });
    });

    test('a blocked day holds the focus in a draft and one arrow leads back', async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-06-15T12:00:00'));
      const section = await openExample(page, base.id, 'min-max');
      await page.evaluate(() => {
        document.documentElement.dir = 'rtl';
      });
      await section.getByRole('button', { name: 'Choose dates' }).click();
      await expect(page.getByRole('dialog', { name: 'Choose dates' })).toBeVisible();
      await expectFocusedDay(page, '2026-06-15');
      // The first Enter picks the start. June 19 is unavailable.
      await page.keyboard.press('Enter');
      // React Aria moves on to the next day after the start, the others stay on it.
      const anchored = (await focusedDay(page))!;
      await recordArrows(page);
      const ladder: string[] = [];
      for (let day = shiftIso(anchored, 1); day <= '2026-06-18'; day = shiftIso(day, 1)) {
        await page.keyboard.press('ArrowLeft');
        await expectFocusedDay(page, day);
        ladder.push(day);
      }
      expect(ladder.at(-1)).toBe('2026-06-18');
      // Past the blocked day the draft clamps: two more presses leave the focus on June 18.
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowLeft');
      await expectFocusedDay(page, '2026-06-18');
      // One arrow the other way is exactly one day back.
      await page.keyboard.press('ArrowRight');
      await expectFocusedDay(page, '2026-06-17');
      const arrows = await readArrows(page);
      expect(arrows).toHaveLength(ladder.length + 3);
      expect(arrows.every((arrow) => arrow.trusted)).toBe(true);
    });
  });
}
