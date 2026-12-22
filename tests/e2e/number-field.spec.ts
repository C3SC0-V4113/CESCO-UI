import { expect, test, type Locator, type Page } from '@playwright/test';

const bases = [
  { id: 'base', label: 'Base UI' },
  { id: 'radix', label: 'Radix' },
  { id: 'aria', label: 'React Aria' },
] as const;

async function openExample(page: Page, base: string, component: string, example: string) {
  await page.goto(`/components/${base}/${component}`, { waitUntil: 'domcontentloaded' });
  const section = page.locator(`#example-${example}`);
  await expect(section.locator('[data-preview-hydrated]').first()).toHaveAttribute(
    'data-preview-hydrated',
    'true'
  );
  return section;
}

async function paste(input: Locator, text: string) {
  await input.focus();
  await input.evaluate((element, value) => {
    (element as HTMLInputElement).select();
    const data = new DataTransfer();
    data.setData('text/plain', value);
    const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', { value: data });
    element.dispatchEvent(event);
  }, text);
}

for (const base of bases) {
  test.describe(`number field on ${base.label}`, () => {
    test('formats typed currency on blur', async ({ page }) => {
      const section = await openExample(page, base.id, 'number-field', 'currency');
      const input = section.getByLabel('Price', { exact: true });
      await expect(input).toHaveValue('$1,234.50');
      await input.fill('99.5');
      await input.blur();
      await expect(input).toHaveValue('$99.50');
    });

    test('reads Spanish and English paste and rejects unreadable text', async ({ page }) => {
      const section = await openExample(page, base.id, 'number-field', 'currency-es');
      const input = section.getByLabel('Precio', { exact: true });
      await expect(input).toHaveValue(/^12\.345,50\s€$/);
      await paste(input, '1.234,50');
      await input.blur();
      await expect(input).toHaveValue(/^1234,50\s€$/);
      await paste(input, '1,235.50');
      await input.blur();
      await expect(input).toHaveValue(/^1235,50\s€$/);
      await paste(input, '1,23,4.50');
      await expect(section.locator('[data-slot="number-field-live-region"]')).toContainText(
        "Couldn't read pasted number"
      );
      await input.blur();
      await expect(input).toHaveValue(/^1235,50\s€$/);
    });

    test('steps with the keyboard and the buttons', async ({ page }) => {
      const section = await openExample(page, base.id, 'number-field', 'steppers');
      const input = section.getByLabel('Guests', { exact: true });
      await expect(input).toHaveValue('2');
      await input.focus();
      await page.keyboard.press('ArrowUp');
      await expect(input).toHaveValue('3');
      await page.keyboard.press('PageUp');
      await expect(input).toHaveValue('12');
      await section.getByRole('button', { name: 'Fewer guests' }).click();
      await expect(input).toHaveValue('11');
      await page.keyboard.press('Home');
      await expect(input).toHaveValue('1');
      await expect(section.getByRole('button', { name: 'Fewer guests' })).toBeDisabled();
    });

    test('keeps tab order on the input and skips the steppers', async ({ page }) => {
      const section = await openExample(page, base.id, 'number-field', 'steppers');
      const input = section.getByLabel('Guests', { exact: true });
      await input.focus();
      await page.keyboard.press('Tab');
      await expect(section.getByRole('button', { name: 'More guests' })).not.toBeFocused();
    });

    test('keeps an out-of-range value when clamping is off', async ({ page }) => {
      const section = await openExample(page, base.id, 'number-field', 'with-field');
      const input = section.getByLabel('Seats', { exact: true });
      await expect(input).toHaveAttribute('aria-invalid', 'true');
      await input.fill('0.5');
      await input.blur();
      await expect(input).toHaveValue('0.5');
    });
  });

  test(`money field stores cents on ${base.label}`, async ({ page }) => {
    const section = await openExample(page, base.id, 'money-field', 'minor-units');
    const input = section.getByLabel('Total', { exact: true });
    await expect(input).toHaveValue('$1,234.50');
    await expect(section).toContainText('123450 cents');
    await input.fill('0.29');
    await input.blur();
    await expect(input).toHaveValue('$0.29');
    await expect(section).toContainText('29 cents');
    await input.fill('');
    await input.blur();
    await expect(section).toContainText('Stored value: empty');
  });

  test(`money field takes whole amounts on ${base.label}`, async ({ page }) => {
    const section = await openExample(page, base.id, 'money-field', 'whole-amounts');
    const input = section.getByLabel('Budget', { exact: true });
    await expect(input).toHaveValue('$1,500');
    await input.fill('');
    await input.pressSequentially('42.5');
    await expect(input).toHaveValue('425');
    await input.blur();
    await expect(input).toHaveValue('$425');
  });
}
