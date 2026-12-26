import { expect, test, type Locator, type Page } from '@playwright/test';

type FormCase = {
  library: 'react-hook-form' | 'tanstack-form' | 'formisch';
  component:
    | 'phone-input'
    | 'password-input'
    | 'multi-select'
    | 'label-picker'
    | 'number-field'
    | 'money-field';
  label: string;
  output: string;
  invalid: (control: Locator, page: Page) => Promise<void>;
  invalidMessage: string;
  fill: (control: Locator, page: Page) => Promise<void>;
};

const phone = {
  component: 'phone-input',
  label: 'Phone number',
  output: '+12025550123',
  invalid: async (control: Locator) => control.fill('123'),
  invalidMessage: 'Enter a valid phone number.',
  fill: async (control: Locator) => control.fill('2025550123'),
} as const;
const password = {
  component: 'password-input',
  label: 'Password',
  output: 'password submitted (13 characters)',
  invalid: async (control: Locator) => control.fill('passwordonlyletters'),
  invalidMessage: 'Include at least one number.',
  fill: async (control: Locator) => control.fill('password12345'),
} as const;
const teams = {
  component: 'multi-select',
  label: 'Teams',
  output: 'design',
  invalid: async (control: Locator, page: Page) => {
    await control.click();
    for (const name of ['Design', 'Engineering', 'Support', 'Research']) {
      await page.getByRole('option', { name, exact: true }).click();
    }
    await page.keyboard.press('Escape');
  },
  invalidMessage: 'Select at most three teams.',
  fill: async (control: Locator, page: Page) => {
    await control.click();
    await page.getByRole('option', { name: 'Design', exact: true }).click();
    await page.keyboard.press('Escape');
  },
} as const;

const labelPicker = {
  component: 'label-picker',
  label: 'Labels',
  output: 'bug',
  invalid: async (control: Locator, page: Page) => {
    await control.click();
    for (const name of ['Bug', 'Feature', 'Documentation', 'Chore']) {
      await page.getByRole('option', { name, exact: true }).click();
    }
    await page.keyboard.press('Escape');
  },
  invalidMessage: 'Select at most three labels.',
  fill: async (control: Locator, page: Page) => {
    await control.click();
    await page.getByRole('option', { name: 'Bug', exact: true }).click();
    await page.keyboard.press('Escape');
  },
} as const;

const quantity = {
  component: 'number-field',
  label: 'Quantity',
  output: 'quantity submitted (12)',
  invalid: async (control: Locator) => control.fill('150'),
  invalidMessage: 'Enter at most 99.',
  fill: async (control: Locator) => control.fill('12'),
} as const;
const amount = {
  component: 'money-field',
  label: 'Amount',
  output: 'amount submitted (1234 cents)',
  invalid: async (control: Locator) => control.fill('20000'),
  invalidMessage: 'Enter at most $10,000.00.',
  fill: async (control: Locator) => control.fill('12.34'),
} as const;

const cases: FormCase[] = [
  { library: 'react-hook-form', ...phone },
  { library: 'react-hook-form', ...password },
  { library: 'react-hook-form', ...teams },
  { library: 'react-hook-form', ...labelPicker },
  { library: 'react-hook-form', ...quantity },
  { library: 'react-hook-form', ...amount },
  { library: 'tanstack-form', ...phone },
  { library: 'tanstack-form', ...password },
  { library: 'tanstack-form', ...teams },
  { library: 'tanstack-form', ...labelPicker },
  { library: 'tanstack-form', ...quantity },
  { library: 'tanstack-form', ...amount },
  { library: 'formisch', ...phone },
  { library: 'formisch', ...password },
  { library: 'formisch', ...teams },
  { library: 'formisch', ...labelPicker },
  { library: 'formisch', ...quantity },
  { library: 'formisch', ...amount },
];

function getControl(example: Locator, component: string, label: string) {
  return component === 'multi-select' || component === 'label-picker'
    ? example.getByRole('combobox', { name: label, exact: true })
    : example.getByLabel(label, { exact: true });
}

async function openExample(page: Page, id: string) {
  await page.goto('/forms');
  const example = page.locator(`#example-${id}`);
  await expect(example.locator('[data-preview-hydrated]')).toHaveAttribute(
    'data-preview-hydrated',
    'true'
  );
  return example;
}

test('lists the forms guide in the sidebar', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/forms');

  await expect(page.getByRole('heading', { level: 1, name: 'Forms' })).toBeVisible();
  const link = page
    .getByRole('navigation', { name: 'Guides' })
    .getByRole('link', { name: 'Forms' });
  await expect(link).toHaveAttribute('aria-current', 'page');
});

test('publishes the submission helper that the snippets import', async ({ page }) => {
  await page.goto('/forms');
  const helper = page.locator('#submission-helper');
  await expect(helper.getByRole('heading', { name: 'Submission helper' })).toBeVisible();
  await expect(
    helper.locator('code', { hasText: 'components/submission-result.tsx' })
  ).toBeVisible();
  await expect(helper).toContainText('useSubmissionResult');
  const snippet = page.locator('#example-phone-input-formisch');
  await expect(snippet).toContainText("from '@/components/submission-result'");
  await expect(page.locator('main')).not.toContainText('@/app/forms/_components');
});

for (const { library, component, label, output, fill, invalid, invalidMessage } of cases) {
  test(`${component} validates and submits with ${library}`, async ({ page }) => {
    const example = await openExample(page, `${component}-${library}`);
    const control = getControl(example, component, label);
    await example.getByRole('button', { name: 'Submit' }).click();
    await expect(control).toHaveAttribute('aria-invalid', 'true');
    await expect(example.getByRole('alert')).toBeVisible();
    await fill(control, page);
    await example.getByRole('button', { name: 'Submit' }).click();
    const submitted = example.getByLabel('Submitted values');
    await expect(submitted).toContainText(output, { ignoreCase: true });
  });

  test(`${component} shows a message for invalid input with ${library}`, async ({ page }) => {
    const example = await openExample(page, `${component}-${library}`);
    const control = getControl(example, component, label);
    await invalid(control, page);
    await example.getByRole('button', { name: 'Submit' }).click();
    await expect(control).toHaveAttribute('aria-invalid', 'true');
    await expect(example.getByRole('alert')).toContainText(invalidMessage);
    await expect(example.getByLabel('Submitted values')).toHaveCount(0);
  });
}

for (const { component, label } of cases.filter(({ library }) => library === 'react-hook-form')) {
  test(`${component} focuses the first invalid control with react-hook-form`, async ({ page }) => {
    const example = await openExample(page, `${component}-react-hook-form`);
    await example.getByRole('button', { name: 'Submit' }).click();
    await expect(example.getByLabel(label, { exact: true })).toBeFocused();
  });
}

for (const { library, component, label, fill } of cases) {
  test(`${component} announces every submit in a stable status region with ${library}`, async ({
    page,
  }) => {
    const example = await openExample(page, `${component}-${library}`);
    const status = example.getByRole('status', { name: 'Form status' });
    await expect(status).toHaveCount(1);
    await expect(status).toHaveText('');
    const control = getControl(example, component, label);
    await fill(control, page);
    const submit = example.getByRole('button', { name: 'Submit' });
    await submit.click();
    await expect(status).toHaveText(/submission 1/);
    await submit.click();
    await expect(status).toHaveText(/submission 2/);
    await expect(status).not.toContainText('password12345');
  });
}

for (const { component, label } of cases.filter(({ library }) => library === 'tanstack-form')) {
  const submitters = {
    pointer: async (page: Page, submit: Locator) => submit.click(),
    keyboard: async (page: Page, submit: Locator) => {
      await submit.focus();
      await page.keyboard.press('Enter');
    },
  };
  for (const mode of ['pointer', 'keyboard'] as const) {
    test(`${component} focuses the first invalid control on ${mode} submit with tanstack-form`, async ({
      page,
    }) => {
      const example = await openExample(page, `${component}-tanstack-form`);
      await submitters[mode](page, example.getByRole('button', { name: 'Submit' }));
      await expect(getControl(example, component, label)).toBeFocused();
    });
  }
}

for (const library of ['react-hook-form', 'tanstack-form', 'formisch']) {
  test(`password-input never displays the submitted password with ${library}`, async ({ page }) => {
    const example = await openExample(page, `password-input-${library}`);
    await example.getByLabel('Password', { exact: true }).fill('password12345');
    await example.getByRole('button', { name: 'Submit' }).click();
    await expect(example.getByLabel('Submitted values')).toBeVisible();
    await expect(example).not.toContainText('password12345');
  });
}

for (const component of [
  'phone-input',
  'password-input',
  'multi-select',
  'label-picker',
  'number-field',
  'money-field',
]) {
  test(`${component} docs link to the forms guide`, async ({ page }) => {
    await page.goto(`/components/base/${component}`);
    await expect(page.locator('[id="form"]')).toHaveCount(1);
    // Wait for hydration so the click is handled by the router instead of racing it. The heaviest
    // docs pages take longer than an assertion timeout on a loaded machine, so give it the budget of
    // the navigation below.
    await expect(page.locator('[data-preview-hydrated="true"]').first()).toBeAttached({
      timeout: 20_000,
    });
    // Wait for the navigation itself: the link is below the fold, so it is not prefetched on load.
    await Promise.all([
      page.waitForURL(/\/forms$/),
      page.getByRole('link', { name: 'Read the Forms guide' }).click(),
    ]);
  });
}

for (const { library } of cases.filter(({ component }) => component === 'label-picker')) {
  test(`label-picker creates a label in the dialog without submitting the form with ${library}`, async ({
    page,
  }) => {
    const example = await openExample(page, `label-picker-${library}`);
    await example.getByRole('button', { name: 'New label' }).click();
    const dialog = page.getByRole('dialog', { name: 'Create label' });
    await dialog.getByRole('textbox', { name: 'Name' }).fill('Perf');
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(example.getByRole('button', { name: 'Remove Perf' })).toBeVisible();
    // The dialog has its own form: the form around the picker is not submitted. A submit shows its
    // values within a few frames, so let 30 frames pass before looking.
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          let frames = 0;
          const tick = () => (++frames >= 30 ? resolve() : requestAnimationFrame(tick));
          tick();
        })
    );
    await expect(example.getByLabel('Submitted values')).toHaveCount(0);
    await example.getByRole('button', { name: 'Submit' }).click();
    await expect(example.getByLabel('Submitted values')).toContainText('label-perf');
  });
}
