import { expect, test, type Page } from '@playwright/test';

// React Aria Button exposes its pending state as data-pending (and aria-disabled) instead of aria-busy.
const bases = [
  { id: 'base', label: 'Base UI', busyAttribute: 'aria-busy' },
  { id: 'radix', label: 'Radix', busyAttribute: 'aria-busy' },
  { id: 'aria', label: 'React Aria', busyAttribute: 'data-pending' },
] as const;

async function openExample(page: Page, base: string, example: string) {
  await page.goto(`/components/${base}/confirm-dialog`, { waitUntil: 'domcontentloaded' });
  const section = page.locator(`#example-${example}`);
  await expect(section.locator('[data-preview-hydrated]')).toHaveAttribute(
    'data-preview-hydrated',
    'true'
  );
  return section;
}

for (const base of bases) {
  const { busyAttribute } = base;

  test.describe(`confirm dialog on ${base.label}`, () => {
    test('opens from the keyboard, closes on Escape, and returns focus to the trigger', async ({
      page,
      browserName,
    }) => {
      // Upstream issue pending. The vendored aria-nova `duration-100` (transition-property: all)
      // makes WebKit start and cancel CSS transitions with an AbortError when React Aria removes
      // its pre-enter inline styles. React Aria 1.22.1 `useAnimation` awaits
      // `Promise.all(getAnimations().map((a) => a.finished)).catch(() => {})`, so `onEnd` never
      // runs and an Escape within ~100ms of opening leaves the overlay mounted. A `data-entering`
      // that never clears is cosmetic on its own. Escape after the enter animation works.
      test.fixme(
        base.id === 'aria' && browserName === 'webkit',
        'WebKit cancels React Aria enter transitions (adobe/react-spectrum#10772, tracked in #42), so an early Escape leaves the overlay mounted'
      );
      await page.goto(`/components/${base.id}/confirm-dialog`, { waitUntil: 'domcontentloaded' });
      const preview = page.getByRole('region', { name: 'Preview' });
      await expect(preview.locator('[data-preview-hydrated]')).toHaveAttribute(
        'data-preview-hydrated',
        'true'
      );
      const trigger = preview.getByRole('button', { name: 'Publish changes' });
      await trigger.focus();
      await page.keyboard.press('Enter');

      const dialog = page.getByRole('alertdialog', { name: 'Publish changes?' });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByText('Your changes become visible')).toBeVisible();

      // Wait until focus has moved into the dialog before sending keys.
      await expect(page.locator('[role="alertdialog"]:focus-within')).toHaveCount(1);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test('locks while pending, shows the error inline, retries, and restores focus', async ({
      page,
    }) => {
      const section = await openExample(page, base.id, 'async-error');
      const trigger = section.getByRole('button', { name: 'Archive project' });
      await trigger.focus();
      await page.keyboard.press('Enter');

      const dialog = page.getByRole('alertdialog', { name: 'Archive this project?' });
      await expect(dialog).toBeVisible();
      const action = dialog.getByRole('button', { name: 'Archive', exact: true });
      await page.keyboard.press('Tab');
      await expect(dialog.locator(':focus')).toHaveCount(1);
      await action.focus();

      await page.keyboard.press('Enter');
      await expect(action).toHaveAttribute(busyAttribute, 'true');
      await expect(action).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeVisible();
      await dialog.getByRole('button', { name: 'Cancel' }).focus();
      await page.keyboard.press('Enter');
      await expect(dialog).toBeVisible();
      await action.focus();

      const error = dialog.getByRole('alert');
      await expect(error).toHaveText('The server could not archive this project.');
      await expect(dialog).toBeVisible();
      await expect(action).not.toHaveAttribute(busyAttribute, 'true');
      await expect(action).toBeFocused();

      await page.keyboard.press('Enter');
      await expect(action).toHaveAttribute(busyAttribute, 'true');
      await expect(dialog).toBeHidden();
      await expect(
        section.getByRole('status').filter({ hasText: 'Project archived.' })
      ).toBeVisible();
      await expect(trigger).toBeFocused();
    });

    test('useConfirm resolves and restores focus to the caller', async ({ page }) => {
      const section = await openExample(page, base.id, 'use-confirm');
      const ask = section.getByRole('button', { name: 'Remove member' });
      await ask.click();

      const dialog = page.getByRole('alertdialog', { name: 'Remove Maria from the team?' });
      await expect(dialog).toBeVisible();
      await dialog.getByRole('button', { name: 'Remove', exact: true }).click();
      await expect(dialog).toBeHidden();
      await expect(
        section.getByRole('status').filter({ hasText: 'Maria was removed.' })
      ).toBeVisible();
      await expect(ask).toBeFocused();

      await ask.click();
      await expect(dialog).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(
        section.getByRole('status').filter({ hasText: 'Nothing changed.' })
      ).toBeVisible();
      await expect(ask).toBeFocused();
    });

    test('validates the reason field and keeps the dialog open', async ({ page }) => {
      const section = await openExample(page, base.id, 'reason');
      await section.getByRole('button', { name: 'Reject request' }).click();

      const dialog = page.getByRole('alertdialog', { name: 'Reject this request?' });
      await dialog.getByRole('button', { name: 'Reject', exact: true }).click();
      await expect(dialog.getByText('Enter a reason to continue.')).toBeVisible();
      await expect(dialog.getByLabel('Reason')).toBeFocused();

      await dialog.getByLabel('Reason').fill('Incomplete documents');
      await dialog.getByRole('button', { name: 'Reject', exact: true }).click();
      await expect(dialog).toBeHidden();
      await expect(
        section.getByRole('status').filter({ hasText: 'Request rejected: Incomplete documents' })
      ).toBeVisible();
    });

    test('renders Spanish labels', async ({ page }) => {
      const section = await openExample(page, base.id, 'spanish');
      await section.getByRole('button', { name: 'Eliminar cuenta' }).click();

      const dialog = page.getByRole('alertdialog', { name: '¿Eliminar la cuenta?' });
      await expect(dialog.getByRole('button', { name: 'Cancelar' })).toBeVisible();
      await dialog.getByRole('button', { name: 'Eliminar', exact: true }).click();
      await expect(dialog.getByRole('alert')).toHaveText(
        'No se pudo completar la acción. Inténtalo de nuevo.'
      );
    });
  });
}
