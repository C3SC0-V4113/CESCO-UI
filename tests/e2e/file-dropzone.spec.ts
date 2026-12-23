import { expect, test, type Locator, type Page } from '@playwright/test';

const bases = [
  { id: 'base', label: 'Base UI' },
  { id: 'radix', label: 'Radix' },
  { id: 'aria', label: 'React Aria' },
] as const;

const pdf = (name: string, size = 20) => ({
  name,
  mimeType: 'application/pdf',
  buffer: Buffer.alloc(size, 'a'),
});

async function openExample(page: Page, base: string, example: string) {
  await page.goto(`/components/${base}/file-dropzone`, { waitUntil: 'domcontentloaded' });
  const section =
    example === 'default' ? page.locator('#preview') : page.locator(`#example-${example}`);
  await expect(section.locator('[data-preview-hydrated]').first()).toHaveAttribute(
    'data-preview-hydrated',
    'true'
  );
  return section;
}

const files = (section: Locator) => section.locator('[data-slot="file-dropzone-item"]');
const status = (section: Locator) => section.locator('[data-slot="file-dropzone-status"]');

/** Picks files the way a person does: Browse opens the chooser and the person selects files. */
// Walks the tab order from the top of the page to Browse and counts the stops inside the area.
async function tabToBrowse(page: Page, area: Locator, trigger: Locator) {
  let stopsInArea = 0;
  for (let presses = 0; presses < 120; presses += 1) {
    await page.keyboard.press('Tab');
    if (await trigger.evaluate((element) => element === document.activeElement)) break;
    if (await area.evaluate((element) => element.contains(document.activeElement))) {
      stopsInArea += 1;
    }
  }
  return stopsInArea;
}

async function browse(page: Page, section: Locator, ...selection: ReturnType<typeof pdf>[]) {
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    section.getByRole('button', { name: 'Browse files' }).click(),
  ]);
  await chooser.setFiles(selection);
}

for (const base of bases) {
  test.describe(`${base.label} file dropzone`, () => {
    test('adds files through the chooser and announces the batch', async ({ page }) => {
      const section = await openExample(page, base.id, 'default');
      await browse(page, section, pdf('a.pdf'), pdf('b.pdf'));
      await expect(files(section)).toHaveCount(2);
      await expect(files(section).first()).toContainText('a.pdf');
      await expect(section.getByRole('list', { name: 'Selected files' })).toBeVisible();
      await expect(status(section)).toHaveText('2 files added: a.pdf, b.pdf');
      // The same file can be chosen again after it was removed.
      await section.getByRole('button', { name: 'Remove a.pdf' }).click();
      await expect(status(section)).toHaveText('a.pdf removed, 1 file remaining');
      await expect(section.getByRole('button', { name: 'Remove b.pdf' })).toBeFocused();
      await browse(page, section, pdf('a.pdf'));
      await expect(files(section)).toHaveCount(2);
    });

    test('reaches Browse by keyboard and opens the chooser with Enter and Space', async ({
      page,
    }) => {
      const section = await openExample(page, base.id, 'default');
      const trigger = section.getByRole('button', { name: 'Browse files' });
      const area = section.locator('[data-slot="file-dropzone-area"]');
      // Walk the tab order from the top of the page. React Aria adds one labelled, visually hidden
      // button before Browse, and no other base adds a stop.
      const stopsInArea = await tabToBrowse(page, area, trigger);
      await expect(trigger).toBeFocused();
      expect(stopsInArea).toBe(base.id === 'aria' ? 1 : 0);
      const [first] = await Promise.all([
        page.waitForEvent('filechooser'),
        page.keyboard.press('Enter'),
      ]);
      await first.setFiles([pdf('keyboard.pdf')]);
      await expect(files(section)).toHaveCount(1);
      await expect(trigger).toBeFocused();
      const [second] = await Promise.all([
        page.waitForEvent('filechooser'),
        page.keyboard.press('Space'),
      ]);
      await second.setFiles([pdf('space.pdf')]);
      await expect(files(section)).toHaveCount(2);
    });

    test('shows the drag state only for file drags and adds a dropped file', async ({ page }) => {
      const section = await openExample(page, base.id, 'default');
      const area = section.locator('[data-slot="file-dropzone-area"]');
      const dragData = (kind: 'file' | 'text') =>
        page.evaluateHandle((type) => {
          const transfer = new DataTransfer();
          if (type === 'file') transfer.items.add(new File(['hello'], 'dropped.txt'));
          else transfer.setData('text/plain', 'just text');
          transfer.effectAllowed = 'all';
          return transfer;
        }, kind);
      await area.dispatchEvent('dragenter', { dataTransfer: await dragData('text') });
      await area.dispatchEvent('dragover', { dataTransfer: await dragData('text') });
      await expect(area).not.toHaveAttribute('data-dragging');
      const transfer = await dragData('file');
      await area.dispatchEvent('dragenter', { dataTransfer: transfer });
      await area.dispatchEvent('dragover', { dataTransfer: transfer });
      await expect(area).toHaveAttribute('data-dragging', '');
      await expect(area.getByText('Drop to add files')).toBeVisible();
      await expect(status(section)).toHaveText('');
      await area.dispatchEvent('dragleave', { dataTransfer: transfer });
      await expect(area).not.toHaveAttribute('data-dragging');
      await area.drop({ files: [pdf('dropped.pdf')] });
      await expect(files(section)).toHaveCount(1);
      await expect(files(section)).toContainText('dropped.pdf');
      await expect(area).not.toHaveAttribute('data-dragging');
    });

    test('rejects by type, size and count with visible text and one announcement', async ({
      page,
    }) => {
      const section = await openExample(page, base.id, 'limits');
      await browse(
        page,
        section,
        pdf('ok.pdf'),
        { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') },
        pdf('big.pdf', 2_100_000)
      );
      await expect(files(section)).toHaveCount(1);
      const errors = section.locator('[data-slot="file-dropzone-errors"]');
      await expect(errors).toContainText('notes.txt was not added: the file type is not allowed');
      await expect(errors).toContainText('big.pdf was not added: the file is larger than 2 MB');
      await expect(status(section)).toContainText('ok.pdf added. notes.txt was not added');
      const trigger = section.getByRole('button', { name: 'Browse files' });
      await expect(trigger).toHaveAttribute(
        'aria-describedby',
        new RegExp(String.raw`${await errors.getAttribute('id')}`)
      );
      // The text stays until the next change.
      await section.getByRole('button', { name: 'Remove ok.pdf' }).click();
      await expect(errors).toHaveCount(0);
    });

    test('submits natively as multipart data and restores the default on reset', async ({
      page,
    }) => {
      const section = await openExample(page, base.id, 'form');
      await browse(page, section, pdf('one.pdf', 5), pdf('two.pdf', 7));
      await expect(files(section)).toHaveCount(2);
      const body = await section.locator('form').evaluate(async (form) => {
        const request = new Request('http://localhost/upload', {
          method: 'POST',
          body: new FormData(form as HTMLFormElement),
        });
        return request.text();
      });
      expect(body).toContain('name="attachments"; filename="one.pdf"');
      expect(body).toContain('name="attachments"; filename="two.pdf"');
      expect(body).toContain('aaaaa');
      await section.getByRole('button', { name: 'Submit' }).click();
      await expect(section.getByRole('status').filter({ hasText: 'Submitted' })).toHaveText(
        'Submitted: one.pdf, two.pdf'
      );
      await section.getByRole('button', { name: 'Reset' }).click();
      await expect(files(section)).toHaveCount(0);
      await section.getByRole('button', { name: 'Submit' }).click();
      await expect(section.getByRole('status').filter({ hasText: 'Submitted' })).toHaveText(
        'Submitted: no files'
      );
    });

    test('ignores paste and drops on a disabled dropzone', async ({ page }) => {
      await page.goto(`/e2e/file-dropzone/${base.id}`);
      const area = page.locator('[data-slot="file-dropzone-area"]').first();
      const trigger = area.getByRole('button', { name: 'Browse files' });
      await expect(trigger).toBeEnabled();
      // Focus whatever takes paste in this base, then paste a file.
      await page.keyboard.press('Tab');
      await page.evaluate(() => {
        const transfer = new DataTransfer();
        transfer.items.add(new File(['x'], 'shot.png', { type: 'image/png' }));
        const target = document.activeElement ?? document.body;
        target.dispatchEvent(
          new ClipboardEvent('paste', { clipboardData: transfer, bubbles: true, cancelable: true })
        );
      });
      await expect(page.locator('[data-slot="file-dropzone-item"]')).toHaveCount(0);

      const disabled = page.getByRole('group', { name: 'Disabled upload' });
      await expect(disabled.getByRole('button', { name: 'Browse files' })).toBeDisabled();
      await disabled.drop({ files: [pdf('nope.pdf')] });
      await expect(page.locator('[data-slot="file-dropzone-item"]')).toHaveCount(0);
      // The page did not navigate to the dropped file.
      await expect(page).toHaveURL(new RegExp(`/e2e/file-dropzone/${base.id}$`));
    });

    test('reflows at 320px with a long file name', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 700 });
      await page.goto(`/e2e/file-dropzone/${base.id}`);
      const trigger = page.getByRole('button', { name: 'Browse files' }).first();
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), trigger.click()]);
      await chooser.setFiles([pdf(`${'very-long-file-name-'.repeat(8)}.pdf`)]);
      await expect(page.locator('[data-slot="file-dropzone-item"]')).toHaveCount(1);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow).toBeLessThanOrEqual(0);
      const box = (await trigger.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(24);
    });

    test('keeps a visible outline for the active state in forced colors', async ({
      page,
      browserName,
    }) => {
      test.fixme(browserName === 'webkit', 'WebKit does not emulate forced colors.');
      await page.emulateMedia({ forcedColors: 'active' });
      await page.goto(`/e2e/file-dropzone/${base.id}`);
      const area = page.locator('[data-slot="file-dropzone-area"]').first();
      const transfer = await page.evaluateHandle(() => {
        const data = new DataTransfer();
        data.items.add(new File(['x'], 'a.txt'));
        data.effectAllowed = 'all';
        return data;
      });
      await area.dispatchEvent('dragenter', { dataTransfer: transfer });
      await expect(area).toHaveAttribute('data-dragging', '');
      await expect(area).toHaveCSS('border-top-style', 'solid');
      await expect(area).toHaveCSS('outline-style', 'solid');
    });
  });
}
