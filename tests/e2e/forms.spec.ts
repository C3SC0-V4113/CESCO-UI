import { expect, test, type Locator, type Page } from '@playwright/test';

type FormCase = {
  library: 'react-hook-form' | 'tanstack-form';
  component: 'phone-input' | 'password-input' | 'multi-select';
  label: string;
  output: string;
  fill: (control: Locator, page: Page) => Promise<void>;
};

const phone = {
  component: 'phone-input',
  label: 'Phone number',
  output: '+12025550123',
  fill: async (control: Locator) => control.fill('2025550123'),
} as const;
const password = {
  component: 'password-input',
  label: 'Password',
  output: 'password12345',
  fill: async (control: Locator) => control.fill('password12345'),
} as const;
const teams = {
  component: 'multi-select',
  label: 'Teams',
  output: 'design',
  fill: async (control: Locator, page: Page) => {
    await control.click();
    await page.getByRole('option', { name: 'Design', exact: true }).click();
    await page.keyboard.press('Escape');
  },
} as const;

const cases: FormCase[] = [
  { library: 'react-hook-form', ...phone },
  { library: 'react-hook-form', ...password },
  { library: 'react-hook-form', ...teams },
  { library: 'tanstack-form', ...phone },
  { library: 'tanstack-form', ...password },
];

test('lists the forms guide in the sidebar', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/forms');

  await expect(page.getByRole('heading', { level: 1, name: 'Forms' })).toBeVisible();
  const link = page
    .getByRole('navigation', { name: 'Guides' })
    .getByRole('link', { name: 'Forms' });
  await expect(link).toHaveAttribute('aria-current', 'page');
});

for (const { library, component, label, output, fill } of cases) {
  test(`${component} validates and submits with ${library}`, async ({ page }) => {
    await page.goto('/forms');
    const example = page.locator(`#example-${component}-${library}`);
    const control = example.getByLabel(label, { exact: true });
    await example.getByRole('button', { name: 'Submit' }).click();
    await expect(control).toHaveAttribute('aria-invalid', 'true');
    await expect(example.getByRole('alert')).toBeVisible();
    await fill(control, page);
    await example.getByRole('button', { name: 'Submit' }).click();
    await expect(example.getByLabel('Submitted values')).toContainText(output);
  });
}

test('component docs link to the forms guide', async ({ page }) => {
  await page.goto('/components/base/phone-input');
  await page.getByRole('link', { name: 'Read the Forms guide' }).click();
  await expect(page).toHaveURL(/\/forms$/);
});
