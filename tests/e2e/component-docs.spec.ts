import { expect, test } from '@playwright/test';

const bases = [
  { id: 'base', label: 'Base UI' },
  { id: 'radix', label: 'Radix' },
  { id: 'aria', label: 'React Aria' },
] as const;

const pages = [
  {
    name: 'number-field',
    title: 'Number Field',
    input: '#number-default',
    example: '#example-steppers',
    codeMarker: '@/components/number-field',
    apiRow: 'NumberFieldGroup',
    examples: [
      'Min, max and step',
      'Currency',
      'Currency in es-ES',
      'Percent',
      'Units',
      'Steppers',
      'With Field',
    ],
  },
  {
    name: 'money-field',
    title: 'Money Field',
    input: '#money-default',
    example: '#example-minor-units',
    codeMarker: '@/components/money-field',
    apiRow: 'valueUnit',
    examples: ['Minor units', 'Whole amounts', 'With Field'],
  },
  {
    name: 'label-picker',
    title: 'Label Picker',
    input: '#preview [data-slot="multi-select-input"]',
    example: '#example-creatable',
    codeMarker: '@/components/label-picker',
    apiRow: 'LabelSwatch color',
    examples: ['Creatable'],
  },
  {
    name: 'copy-button',
    title: 'Copy Button',
    input: '#preview [data-slot="copy-button"]',
    example: '#example-icon-only',
    codeMarker: '@/components/copy-button',
    apiRow: 'Button attributes',
    examples: ['Icon only', 'With text', 'Custom labels', 'Native button props', 'Animation'],
  },
  {
    name: 'password-input',
    title: 'Password Input',
    input: '#password-default',
    example: '#example-disabled',
    codeMarker: '@/components/password-input',
    apiRow: 'InputGroupInput attributes',
    examples: ['Disabled', 'Invalid', 'Custom labels', 'With Field'],
  },
  {
    name: 'phone-input',
    title: 'Phone Input',
    input: '#phone-default',
    example: '#example-restricted-countries',
    codeMarker: '@/components/phone-input',
    apiRow: 'PhoneInputRoot children',
    examples: [
      'Default country',
      'Disabled',
      'Invalid',
      'Restricted countries',
      'Pinned countries',
      'Spanish locale',
      'With Field',
      'Without country picker',
      'Composition',
    ],
  },
  {
    name: 'truncated-text',
    title: 'Truncated Text',
    input: '#preview [data-slot="truncated-text"]',
    example: '#example-show-more',
    codeMarker: '@/components/truncated-text',
    apiRow: 'truncatedTextVariants',
    examples: ['Detect truncation', 'Show more', 'Table cell', 'Link with a tooltip'],
  },
  {
    name: 'date-picker',
    title: 'Date Picker',
    input: '#due-date',
    example: '#example-presets',
    codeMarker: '@/components/date-picker',
    apiRow: 'DatePickerGroup',
    examples: [
      'With Field',
      'Presets',
      'Min, max and unavailable dates',
      'Locale es-ES',
      'Native form',
    ],
  },
  {
    name: 'date-range-picker',
    title: 'Date Range Picker',
    input: '#preview [data-slot="date-range-picker"]',
    example: '#example-presets',
    codeMarker: '@/components/date-range-picker',
    apiRow: 'DateRangePickerGroup',
    examples: [
      'With Field',
      'Presets',
      'Min, max and unavailable dates',
      'Locale es-ES',
      'Two months',
      'Native form',
    ],
  },
  {
    name: 'rich-text-editor',
    title: 'Rich Text Editor',
    input: '#preview [data-slot="rich-text-editor"]',
    example: '#example-form',
    codeMarker: '@/components/rich-text-editor',
    apiRow: 'RichTextEditorInput',
    examples: ['Native form'],
  },
  {
    name: 'file-dropzone',
    title: 'File Dropzone',
    input: '#preview [data-slot="file-dropzone-trigger"]',
    example: '#example-limits',
    codeMarker: '@/components/file-dropzone',
    apiRow: 'FileDropzoneArea',
    examples: ['Types, size and count', 'Upload progress', 'Native form', 'Spanish labels'],
  },
] as const;

for (const component of pages) {
  for (const base of bases) {
    test(`${component.title} docs render for ${base.label}`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`/components/${base.id}/${component.name}`, {
        waitUntil: 'domcontentloaded',
      });

      await expect(page.getByRole('heading', { name: component.title, level: 1 })).toBeVisible();
      await expect(page).toHaveURL(`/components/${base.id}/${component.name}`);
      await expect(
        page.getByRole('navigation', { name: 'Component base' }).getByRole('link', {
          name: base.label,
        })
      ).toHaveAttribute('aria-current', 'page');
      await expect(page.locator(component.input).first()).toBeVisible();

      const toc = page.getByRole('navigation', { name: 'On this page' });
      for (const link of await toc.getByRole('link').all()) {
        const target = await link.getAttribute('href');
        expect(target).toMatch(/^#/);
        await expect(page.locator(target!)).toHaveCount(1);
      }
      const ids = await page
        .locator('[id]')
        .evaluateAll((elements) => elements.map((element) => element.id));
      expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);

      await toc.getByRole('link', { name: 'Installation' }).click();
      await expect(page).toHaveURL(/#installation$/);
      await expect(toc.getByRole('link', { name: 'Installation' })).toHaveAttribute(
        'aria-current',
        'location'
      );

      const packageCommands = [
        ['npm', `npx shadcn@latest add @cesco/${component.name}`],
        ['pnpm', `pnpm dlx shadcn@latest add @cesco/${component.name}`],
        ['yarn', `yarn dlx shadcn@latest add @cesco/${component.name}`],
        ['bun', `bunx --bun shadcn@latest add @cesco/${component.name}`],
      ] as const;
      for (const [manager, command] of packageCommands) {
        await page.getByRole('tab', { name: manager, exact: true }).click();
        await expect(
          page.locator(
            `#installation [data-slot="code-block-content"][aria-label="${manager} install command"]`
          )
        ).toContainText(command);
      }

      for (const title of component.examples) {
        await expect(
          page.getByRole('heading', { name: title, exact: true, level: 3 })
        ).toBeVisible();
      }
      const example = page.locator(component.example);
      await expect(example.getByRole('heading', { level: 3 })).toBeVisible();
      const card = example.locator('[data-slot="example-showcase"]');
      const viewCode = example.getByRole('button', { name: 'View code' });
      const codePanel = example.locator('[data-slot="collapsible-content"]');
      const code = example.locator('[data-slot="code-block-content"]');
      const copyButton = example.locator('[data-slot="code-block-copy-button"]');
      await expect(viewCode).toHaveAttribute('aria-expanded', 'false');
      await expect(codePanel).toHaveAttribute('inert', '');
      await code.focus();
      await expect(code).not.toBeFocused();
      await copyButton.focus();
      await expect(copyButton).not.toBeFocused();
      await viewCode.focus();
      await expect(viewCode).toBeFocused();
      const triggerBox = await viewCode.boundingBox();
      const cardBox = await card.boundingBox();
      expect(triggerBox).not.toBeNull();
      expect(cardBox).not.toBeNull();
      expect(triggerBox!.x - 3).toBeGreaterThanOrEqual(cardBox!.x);
      expect(triggerBox!.y - 3).toBeGreaterThanOrEqual(cardBox!.y);
      expect(triggerBox!.x + triggerBox!.width + 3).toBeLessThanOrEqual(
        cardBox!.x + cardBox!.width
      );
      expect(triggerBox!.y + triggerBox!.height + 3).toBeLessThanOrEqual(
        cardBox!.y + cardBox!.height
      );
      await page.keyboard.press('Enter');
      const hideCode = example.getByRole('button', { name: 'Hide code' });
      await expect(hideCode).toHaveAttribute('aria-expanded', 'true');
      await expect(codePanel).not.toHaveAttribute('inert', '');
      await expect(code).toBeVisible();
      await expect(code).toContainText(component.codeMarker);
      await page.keyboard.press('Space');
      await expect(example.getByRole('button', { name: 'View code' })).toHaveAttribute(
        'aria-expanded',
        'false'
      );

      await page.getByRole('row', { name: new RegExp(component.apiRow) }).waitFor();
      await page.locator('#usage').evaluate((element) => {
        window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - 100);
      });
      await expect(toc.getByRole('link', { name: 'Usage', exact: true })).toHaveAttribute(
        'aria-current',
        'location'
      );
      await expect(toc.getByRole('link', { name: 'Installation' })).not.toHaveAttribute(
        'aria-current',
        'location'
      );
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 2));
      const tocBox = await toc.boundingBox();
      const headerBox = await page.locator('header').first().boundingBox();
      expect(tocBox).not.toBeNull();
      expect(headerBox).not.toBeNull();
      expect(tocBox!.y).toBeGreaterThanOrEqual(headerBox!.y + headerBox!.height);
      expect(tocBox!.y + tocBox!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await expect(toc.getByRole('link', { name: 'API reference' })).toHaveAttribute(
        'aria-current',
        'location'
      );
    });
  }
}

for (const base of bases) {
  test(`phone input composed examples work on ${base.label}`, async ({ page }) => {
    await page.goto(`/components/${base.id}/phone-input`, { waitUntil: 'domcontentloaded' });

    const fixedCountry = page.locator('#example-without-country-picker');
    await expect(fixedCountry.locator('[data-preview-hydrated]')).toHaveAttribute(
      'data-preview-hydrated',
      'true'
    );
    const fixedInput = fixedCountry.getByRole('textbox', { name: 'Phone number' });
    await fixedInput.fill('74920123');
    await expect(fixedInput).toHaveValue('7492 0123');
    await expect(fixedCountry.getByText('E.164: +50374920123')).toBeVisible();
    await expect(fixedCountry.locator('[data-slot="phone-country-trigger"]')).toHaveCount(0);
    await fixedInput.fill('+1 415 555 2671');
    await expect(fixedInput).toHaveValue('+1 415 555 2671');
    await expect(fixedCountry.getByText('E.164: +14155552671')).toBeVisible();

    const composition = page.locator('#example-composition');
    await expect(composition.locator('[data-preview-hydrated]')).toHaveAttribute(
      'data-preview-hydrated',
      'true'
    );
    const composedInput = composition.getByRole('textbox', { name: 'Phone number' });
    const countryTrigger = composition.locator('[data-slot="phone-country-trigger"]');
    await expect(composedInput).toBeVisible();
    await expect(countryTrigger).toContainText('+503');
    await composedInput.fill('+1 415 555 2671');
    await expect(composedInput).toHaveValue('(415) 555-2671');
    await expect(countryTrigger).toContainText('+1');
  });
}

test('legacy component URLs permanently redirect to the Base UI route', async ({ request }) => {
  for (const name of ['password-input', 'phone-input']) {
    const response = await request.get(`/components/${name}`, { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe(`/components/base/${name}`);
  }
});

test.describe('unknown component routes', () => {
  for (const path of [
    '/components/base/does-not-exist',
    '/components/nobase/multi-select',
    '/components/base/multi-select/extra',
  ]) {
    test(`${path} returns 404 with the not-found page`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);
      await expect(page.getByRole('heading', { name: 'Component not found' })).toBeVisible();
    });
  }

  test('a valid component page still returns 200', async ({ page }) => {
    const response = await page.goto('/components/radix/phone-input');
    expect(response?.status()).toBe(200);
  });
});
