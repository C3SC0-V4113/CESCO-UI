import { expect, test, type Locator, type Page } from '@playwright/test';

type FormCase = {
  library: 'react-hook-form' | 'tanstack-form' | 'formisch';
  component:
    | 'phone-input'
    | 'password-input'
    | 'multi-select'
    | 'label-picker'
    | 'number-field'
    | 'money-field'
    | 'date-picker'
    | 'date-range-picker';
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

const due = {
  component: 'date-picker',
  label: 'Due date',
  output: 'due date submitted (2026-06-15)',
  invalid: async (control: Locator) => control.fill('2030-01-01'),
  invalidMessage: 'Choose a date in 2026 or earlier.',
  fill: async (control: Locator) => control.fill('2026-06-15'),
} as const;

const endInput = (control: Locator) =>
  control.locator('xpath=ancestor::fieldset[1]').getByLabel('End date', { exact: true });

const trip = {
  component: 'date-range-picker',
  label: 'Start date',
  output: 'trip dates submitted (2026-06-15 to 2026-06-20)',
  invalid: async (control: Locator) => {
    await control.fill('2026-06-20');
    await endInput(control).fill('2026-06-10');
  },
  invalidMessage: 'The end date must be on or after the start date.',
  fill: async (control: Locator) => {
    await control.fill('2026-06-15');
    await endInput(control).fill('2026-06-20');
  },
} as const;

const cases: FormCase[] = [
  { library: 'react-hook-form', ...phone },
  { library: 'react-hook-form', ...password },
  { library: 'react-hook-form', ...teams },
  { library: 'react-hook-form', ...labelPicker },
  { library: 'react-hook-form', ...quantity },
  { library: 'react-hook-form', ...amount },
  { library: 'react-hook-form', ...due },
  { library: 'react-hook-form', ...trip },
  { library: 'tanstack-form', ...phone },
  { library: 'tanstack-form', ...password },
  { library: 'tanstack-form', ...teams },
  { library: 'tanstack-form', ...labelPicker },
  { library: 'tanstack-form', ...quantity },
  { library: 'tanstack-form', ...amount },
  { library: 'tanstack-form', ...due },
  { library: 'tanstack-form', ...trip },
  { library: 'formisch', ...phone },
  { library: 'formisch', ...password },
  { library: 'formisch', ...teams },
  { library: 'formisch', ...labelPicker },
  { library: 'formisch', ...quantity },
  { library: 'formisch', ...amount },
  { library: 'formisch', ...due },
  { library: 'formisch', ...trip },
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
  'date-picker',
  'date-range-picker',
  'file-dropzone',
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
    // The dialog has its own form: the form around the picker is not submitted. This is not a timing
    // race. Firefox never shows an outer submit for react-hook-form and formisch, so this check can
    // only fail there for tanstack-form; the unit test and the submit counter in label-picker.spec.ts
    // cover every library and browser. The frames below only let a submit that did happen render.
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

for (const library of ['react-hook-form', 'tanstack-form', 'formisch']) {
  test(`date-picker submits the typed date when Enter submits the form with ${library}`, async ({
    page,
  }) => {
    const example = await openExample(page, `date-picker-${library}`);
    const control = example.getByLabel('Due date', { exact: true });
    await control.click();
    await control.pressSequentially('3/4/2026');
    await page.keyboard.press('Enter');
    await expect(example.getByLabel('Submitted values')).toContainText('2026-03-04');
    await expect(control).toHaveValue('03/04/2026');
  });
}

for (const library of ['react-hook-form', 'tanstack-form', 'formisch']) {
  test(`date-picker submits with one pointer click after the error is fixed with ${library}`, async ({
    page,
  }) => {
    const example = await openExample(page, `date-picker-${library}`);
    const control = example.getByLabel('Due date', { exact: true });
    await example.getByRole('button', { name: 'Submit' }).click();
    await expect(example.getByRole('alert')).toBeVisible();
    await control.click();
    await control.pressSequentially('6/15/2026');
    // The error goes away while typing, before blur, so the button does not move under the click.
    await expect(example.getByRole('alert')).toHaveCount(0);
    await example.getByRole('button', { name: 'Submit' }).click();
    await expect(example.getByLabel('Submitted values')).toContainText('2026-06-15');
  });
}

for (const library of ['react-hook-form', 'tanstack-form', 'formisch']) {
  test(`date-range-picker reports a partial range and the order on both inputs with ${library}`, async ({
    page,
  }) => {
    const example = await openExample(page, `date-range-picker-${library}`);
    const start = example.getByLabel('Start date', { exact: true });
    const end = endInput(start);
    await example.getByRole('button', { name: 'Submit' }).click();
    await expect(example.getByRole('alert')).toContainText('Choose the trip dates.');
    await start.fill('2026-06-15');
    await example.getByRole('button', { name: 'Submit' }).click();
    await expect(example.getByRole('alert')).toContainText('Choose both a start and an end date.');
    for (const input of [start, end]) {
      await expect(input).toHaveAttribute('aria-invalid', 'true');
      const error = example.getByRole('alert');
      expect(await input.getAttribute('aria-describedby')).toContain(
        (await error.getAttribute('id'))!
      );
    }
    await end.fill('2026-06-10');
    await example.getByRole('button', { name: 'Submit' }).click();
    await expect(example.getByRole('alert')).toContainText(
      'The end date must be on or after the start date.'
    );
    await expect(example.getByLabel('Submitted values')).toHaveCount(0);
  });

  test(`date-range-picker submits the typed range when Enter submits the form with ${library}`, async ({
    page,
  }) => {
    const example = await openExample(page, `date-range-picker-${library}`);
    const start = example.getByLabel('Start date', { exact: true });
    const end = endInput(start);
    await start.click();
    await start.pressSequentially('3/4/2026');
    await end.click();
    await end.pressSequentially('3/9/2026');
    await page.keyboard.press('Enter');
    await expect(example.getByLabel('Submitted values')).toContainText('2026-03-04 to 2026-03-09');
    await expect(end).toHaveValue('03/09/2026');
  });

  test(`date-range-picker submits with one pointer click after the error is fixed with ${library}`, async ({
    page,
  }) => {
    const example = await openExample(page, `date-range-picker-${library}`);
    const start = example.getByLabel('Start date', { exact: true });
    const end = endInput(start);
    await example.getByRole('button', { name: 'Submit' }).click();
    await expect(example.getByRole('alert')).toBeVisible();
    await start.click();
    await start.pressSequentially('6/15/2026');
    await end.click();
    await end.pressSequentially('6/20/2026');
    // The error goes away while typing, before blur, so the button does not move under the click.
    await expect(example.getByRole('alert')).toHaveCount(0);
    await example.getByRole('button', { name: 'Submit' }).click();
    await expect(example.getByLabel('Submitted values')).toContainText('2026-06-15 to 2026-06-20');
  });
}

/** Types like an IME: the last `input` arrives before `compositionend`, as in Chromium. */
async function compose(input: Locator, text: string) {
  await input.focus();
  await input.evaluate((element, composed) => {
    const field = element as HTMLInputElement;
    field.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    setValue.call(field, composed);
    field.dispatchEvent(
      new InputEvent('input', { bubbles: true, inputType: 'insertCompositionText', data: composed })
    );
    field.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: composed }));
  }, text);
}

for (const library of ['react-hook-form', 'tanstack-form', 'formisch']) {
  test(`date-range-picker submits with one pointer click after dates composed with an IME with ${library}`, async ({
    page,
  }) => {
    const example = await openExample(page, `date-range-picker-${library}`);
    const start = example.getByLabel('Start date', { exact: true });
    const end = endInput(start);
    await example.getByRole('button', { name: 'Submit' }).click();
    await expect(example.getByRole('alert')).toBeVisible();
    await compose(start, '6/15/2026');
    await compose(end, '6/20/2026');
    // The range reaches the form when each composition ends, so the error is gone before blur.
    await expect(example.getByRole('alert')).toHaveCount(0);
    await example.getByRole('button', { name: 'Submit' }).click();
    await expect(example.getByLabel('Submitted values')).toContainText('2026-06-15 to 2026-06-20');
  });
}

for (const library of ['react-hook-form', 'tanstack-form', 'formisch']) {
  test(`file-dropzone reports an empty value, focuses Browse and submits files with ${library}`, async ({
    page,
  }) => {
    const example = await openExample(page, `file-dropzone-${library}`);
    const browse = example.getByRole('button', { name: 'Browse files' });
    await example.getByRole('button', { name: 'Submit' }).click();
    await expect(example.getByRole('alert')).toContainText('Attach at least one file.');
    await expect(browse).toHaveAttribute('aria-invalid', 'true');
    await expect(browse).toBeFocused();
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), browse.click()]);
    await chooser.setFiles([
      { name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('a') },
      { name: 'b.pdf', mimeType: 'application/pdf', buffer: Buffer.from('b') },
    ]);
    await expect(example.getByRole('list', { name: 'Selected files' })).toBeVisible();
    await expect(example.getByRole('alert')).toHaveCount(0);
    await example.getByRole('button', { name: 'Submit' }).click();
    await expect(example.getByLabel('Submitted values')).toContainText('Submitted a.pdf, b.pdf');
  });
}
