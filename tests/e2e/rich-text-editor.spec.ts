import { expect, test, type Locator, type Page } from '@playwright/test';

const bases = [
  { id: 'base', label: 'Base UI' },
  { id: 'radix', label: 'Radix' },
  { id: 'aria', label: 'React Aria' },
] as const;

async function openScenarios(page: Page, base: string) {
  await page.goto(`/e2e/rich-text-editor/${base}`, { waitUntil: 'load' });
  // Every editor is ready once its shell has been replaced by the editable area.
  await expect(page.getByText('Loading editor…')).toHaveCount(0);
  await expect(page.getByTestId('native-ready')).toHaveText('true');
}

// Lets time pass, for a test that must show something did not happen.
function settle(page: Page, milliseconds: number) {
  return page.evaluate(
    (delay) => new Promise<void>((resolve) => setTimeout(resolve, delay)),
    milliseconds
  );
}

// Lets animation frames pass, the unit the focus handoff of the bubble menu is decided in.
function frames(page: Page, count: number) {
  return page.evaluate(
    (total) =>
      new Promise<void>((resolve) => {
        const step = (left: number) =>
          left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1));
        step(total);
      }),
    count
  );
}

const bubbleFrame = (page: Page) =>
  page.locator('[data-slot="rich-text-editor-bubble-menu-frame"]');

// The menu has settled when its frame has the same box, within half a pixel, on consecutive
// animation frames. The component carries no test-only marker, so this reads the layout itself.
// Two frames is enough once the menu is placed. After an edit the plugin repositions once its
// 100 ms debounce has passed, so that wait also holds the box for 150 ms, whatever the refresh rate.
const BUBBLE_DEBOUNCE_MS = 150;
async function expectBubbleSettled(page: Page, minimumMs = 0) {
  await expect
    .poll(
      () =>
        bubbleFrame(page).evaluate(
          (element, minimum) =>
            new Promise<boolean>((resolve) => {
              const read = () => {
                const { x, y, width, height } = element.getBoundingClientRect();
                return [x, y, width, height];
              };
              const first = read();
              const started = performance.now();
              const step = (frames: number) =>
                requestAnimationFrame(() => {
                  const now = read();
                  if (!first.every((value, index) => Math.abs(value - now[index]!) <= 0.5)) {
                    resolve(false);
                  } else if (frames <= 1 && performance.now() - started >= minimum) {
                    resolve(true);
                  } else {
                    step(frames - 1);
                  }
                });
              step(2);
            }),
          minimumMs
        ),
      { message: 'the bubble frame keeps one position across consecutive animation frames' }
    )
    .toBe(true);
}

// Fills an empty editor by typing and selects everything, the way a person starts the menu.
async function selectAllText(page: Page, textbox: Locator, text = 'alpha beta gamma') {
  if ((await textbox.innerText()).trim() === '') await page.keyboard.type(text);
  await page.keyboard.press('ControlOrMeta+a');
}

function section(page: Page, name: string) {
  return page.getByRole('region', { name, exact: true });
}

async function paste(target: Locator, data: Record<string, string>) {
  await target.evaluate((element, entries) => {
    const transfer = new DataTransfer();
    for (const [type, value] of Object.entries(entries)) transfer.setData(type, value);
    const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', { value: transfer });
    element.dispatchEvent(event);
  }, data);
}

for (const base of bases) {
  test.describe(`rich text editor on ${base.label}`, () => {
    test('types, applies formats with shortcuts and reports pressed state', async ({ page }) => {
      await openScenarios(page, base.id);
      const basic = section(page, 'Basic');
      const textbox = basic.getByRole('textbox', { name: 'Basic' });
      await expect(textbox).toHaveAttribute('aria-multiline', 'true');
      await textbox.click();
      await page.keyboard.type('Hello world');
      await expect(textbox).toHaveText('Hello world');
      await expect(basic.getByTestId('basic-value')).toHaveText('<p>Hello world</p>');

      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.press('ControlOrMeta+b');
      await expect(textbox.locator('strong')).toHaveText('Hello world');
      await expect(basic.getByRole('button', { name: 'Bold' })).toHaveAttribute(
        'aria-pressed',
        'true'
      );
      await expect(basic.getByRole('button', { name: 'Italic' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );
      await page.keyboard.press('ControlOrMeta+i');
      await page.keyboard.press('ControlOrMeta+u');
      await page.keyboard.press('ControlOrMeta+Shift+s');
      for (const tag of ['strong', 'em', 'u', 's']) {
        await expect(textbox.locator(tag)).toHaveText('Hello world');
      }
      for (const name of ['Bold', 'Italic', 'Underline', 'Strikethrough']) {
        await expect(basic.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
      }
      await page.keyboard.press('ControlOrMeta+b');
      await expect(textbox.locator('strong')).toHaveCount(0);
      await expect(basic.getByRole('button', { name: 'Bold' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );
      // Code excludes the other formats, so it replaces them instead of stacking.
      await page.keyboard.press('ControlOrMeta+e');
      await expect(textbox.locator('code')).toHaveText('Hello world');
      await expect(basic.getByRole('button', { name: 'Code' })).toHaveAttribute(
        'aria-pressed',
        'true'
      );
    });

    test('moves through the toolbar with one tab stop and arrow keys', async ({ page }) => {
      await openScenarios(page, base.id);
      const basic = section(page, 'Basic');
      const toolbar = basic.getByRole('toolbar', { name: 'Text formatting' });
      const textbox = basic.getByRole('textbox', { name: 'Basic' });
      await basic.getByRole('button', { name: 'Before basic' }).focus();
      await page.keyboard.press('Tab');
      await expect(toolbar.getByRole('button', { name: 'Bold' })).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(toolbar.getByRole('button', { name: 'Italic' })).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(toolbar.getByRole('button', { name: 'Underline' })).toBeFocused();
      await page.keyboard.press('ArrowLeft');
      await expect(toolbar.getByRole('button', { name: 'Italic' })).toBeFocused();
      // A single tab stop: Tab leaves the toolbar for the text, not the next button.
      await page.keyboard.press('Tab');
      await expect(textbox).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(basic.getByRole('button', { name: 'After basic' })).toBeFocused();
      // Undo and Redo have nothing to do, so the arrows skip them.
      await toolbar.getByRole('button', { name: 'Code' }).focus();
      await page.keyboard.press('ArrowRight');
      await expect(toolbar.getByRole('button', { name: /^(Undo|Redo)$/ })).toHaveCount(2);
      await expect(toolbar.locator(':focus')).toHaveCount(1);
      await expect(toolbar.locator(':focus')).not.toHaveAccessibleName(/^(Undo|Redo)$/);
    });

    test('keeps focus and selection on the toolbar, and Escape returns to the text', async ({
      page,
    }) => {
      await openScenarios(page, base.id);
      const basic = section(page, 'Basic');
      const textbox = basic.getByRole('textbox', { name: 'Basic' });
      await textbox.click();
      await page.keyboard.type('Select me');
      await page.keyboard.press('ControlOrMeta+a');
      const bold = basic.getByRole('button', { name: 'Bold' });
      await bold.focus();
      await page.keyboard.press('Enter');
      await expect(bold).toBeFocused();
      await expect(textbox.locator('strong')).toHaveText('Select me');
      await expect(bold).toHaveAttribute('aria-pressed', 'true');
      // The same selection is still there for the next action.
      await page.keyboard.press('Space');
      await expect(textbox.locator('strong')).toHaveCount(0);
      await expect(bold).toBeFocused();
      await page.keyboard.press('Space');
      await expect(textbox.locator('strong')).toHaveText('Select me');
      await page.keyboard.press('Escape');
      await expect(textbox).toBeFocused();
      await page.keyboard.type('!');
      await expect(textbox).toHaveText('!');
    });

    test('undoes and redoes, and hands focus to the text when history runs out', async ({
      page,
    }) => {
      await openScenarios(page, base.id);
      const basic = section(page, 'Basic');
      const textbox = basic.getByRole('textbox', { name: 'Basic' });
      const undo = basic.getByRole('button', { name: 'Undo' });
      const redo = basic.getByRole('button', { name: 'Redo' });
      await expect(undo).toBeDisabled();
      await textbox.click();
      await page.keyboard.type('abc');
      await expect(undo).toBeEnabled();
      await page.keyboard.press('ControlOrMeta+z');
      await expect(basic.getByTestId('basic-value')).toHaveText('');
      await expect(redo).toBeEnabled();
      await page.keyboard.press('ControlOrMeta+Shift+z');
      await expect(textbox).toHaveText('abc');
      await undo.focus();
      await page.keyboard.press('Enter');
      await expect(textbox).toHaveText('');
      await expect(undo).toBeDisabled();
      await expect(textbox).toBeFocused();
      await redo.click();
      await expect(textbox).toHaveText('abc');
    });

    test('renders no button and ignores the shortcut for a feature that is off', async ({
      page,
    }) => {
      await openScenarios(page, base.id);
      const paste = section(page, 'Paste');
      await expect(paste.getByRole('button', { name: 'Bold' })).toHaveCount(1);
      await expect(paste.getByRole('button', { name: 'Italic' })).toHaveCount(0);
      const textbox = paste.getByRole('textbox', { name: 'Paste' });
      await textbox.click();
      await page.keyboard.type('ab');
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.press('ControlOrMeta+i');
      await page.keyboard.press('ControlOrMeta+z');
      await expect(textbox.locator('em')).toHaveCount(0);
      await expect(textbox).toHaveText('ab');
      await page.keyboard.press('ControlOrMeta+b');
      await expect(textbox.locator('strong')).toHaveText('ab');
    });

    test('keeps the caret when a controlled value echoes and applies an external value', async ({
      page,
    }) => {
      await openScenarios(page, base.id);
      const echo = section(page, 'Echo');
      const textbox = echo.getByRole('textbox', { name: 'Echo' });
      await expect(textbox).toHaveText('');
      await textbox.click();
      await page.keyboard.type('abcdef');
      await expect(echo.getByTestId('echo-value')).toHaveText('<p>abcdef</p>');
      // Not Home: right after a focus ProseMirror treats a caret at the start as the browser's reset.
      await page.keyboard.press('End');
      for (let index = 0; index < 3; index += 1) await page.keyboard.press('ArrowLeft');
      await page.keyboard.type('XY');
      await expect(echo.getByTestId('echo-value')).toHaveText('<p>abcXYdef</p>');
      await page.keyboard.type('Z');
      await expect(echo.getByTestId('echo-value')).toHaveText('<p>abcXYZdef</p>');
      await expect(echo.getByTestId('echo-calls')).toHaveText('9');
      await echo.getByRole('button', { name: 'Set external value' }).click();
      await expect(textbox).toHaveText('external');
      // An external value is not an edit, so it is not reported back.
      await expect(echo.getByTestId('echo-calls')).toHaveText('9');
    });

    test('submits and resets natively, and a reset starts a new history', async ({ page }) => {
      await openScenarios(page, base.id);
      const form = section(page, 'Native form');
      const textbox = form.getByRole('textbox', { name: 'Native' });
      await form.getByRole('button', { name: 'Submit native' }).click();
      await expect(form.getByTestId('native-submitted')).toHaveText(
        JSON.stringify([['notes', '<p>default</p>']])
      );
      await textbox.click();
      await page.keyboard.press('ControlOrMeta+End');
      await page.keyboard.type(' more');
      await form.getByRole('button', { name: 'Submit native' }).click();
      await expect(form.getByTestId('native-submitted')).toHaveText(
        JSON.stringify([['notes', '<p>default more</p>']])
      );
      await expect(form.getByRole('button', { name: 'Undo' })).toBeEnabled();
      await form.getByRole('button', { name: 'Reset native' }).click();
      await expect(textbox).toHaveText('default');
      await expect(form.getByTestId('native-value')).toHaveText('<p>default</p>');
      await expect(form.getByRole('button', { name: 'Undo' })).toBeDisabled();
      await textbox.click();
      await page.keyboard.press('ControlOrMeta+z');
      await expect(textbox).toHaveText('default');
    });

    test('resets and submits through an external form, a replaced owner and a late one', async ({
      page,
    }) => {
      await openScenarios(page, base.id);
      const external = section(page, 'External form');
      const textbox = external.getByRole('textbox', { name: 'External' });
      const submitted = external.getByTestId('external-submitted');
      await external.getByRole('button', { name: 'Submit form A' }).click();
      await expect(submitted).toHaveText('form-a:[["notes","<p>external default</p>"]]');
      await textbox.click();
      await page.keyboard.press('ControlOrMeta+End');
      await page.keyboard.type(' edited');
      await expect(textbox).toHaveText('external default edited');
      await external.getByRole('button', { name: 'Reset form A' }).click();
      await expect(textbox).toHaveText('external default');

      // A replaced owner: only the new form resets the field.
      await external.getByRole('button', { name: 'Use form B' }).click();
      await textbox.click();
      await page.keyboard.press('ControlOrMeta+End');
      await page.keyboard.type(' again');
      await external.getByRole('button', { name: 'Reset form A' }).click();
      await expect(textbox).toHaveText('external default again');
      await external.getByRole('button', { name: 'Submit form B' }).click();
      await expect(submitted).toHaveText('form-b:[["notes","<p>external default again</p>"]]');
      await external.getByRole('button', { name: 'Reset form B' }).click();
      await expect(textbox).toHaveText('external default');

      // A late owner: the id names no form until it is added.
      await external.getByRole('button', { name: 'Use late form' }).click();
      await external.getByRole('button', { name: 'Add late form' }).click();
      await textbox.click();
      await page.keyboard.press('ControlOrMeta+End');
      await page.keyboard.type('!');
      await external.getByRole('button', { name: 'Submit late form' }).click();
      await expect(submitted).toHaveText('late-form:[["notes","<p>external default!</p>"]]');
      await external.getByRole('button', { name: 'Reset late form' }).click();
      await expect(textbox).toHaveText('external default');
    });

    test('shows a disabled link as readable text and keeps it in the value', async ({ page }) => {
      await openScenarios(page, base.id);
      const states = page.getByRole('form', { name: 'States' });
      const disabled = states.getByRole('textbox', { name: 'Disabled editor' });
      const link = states.getByText('disabled link');
      await expect(link).toBeVisible();
      await expect(link).not.toHaveAttribute('href');
      await expect(states.getByRole('link', { name: 'disabled link' })).toHaveCount(0);
      await link.focus();
      await expect(link).not.toBeFocused();
      // The text, its label and its disabled state stay in the accessibility tree.
      await expect(disabled).toHaveAttribute('aria-disabled', 'true');
      await expect(disabled).toContainText('disabled text disabled link');
      // A click does not navigate.
      await link.dispatchEvent('click');
      await expect(page).toHaveURL(/\/e2e\/rich-text-editor\//);
      // Walk the whole page with Tab: focus never lands on the link.
      await page.getByRole('button', { name: 'Submit states' }).focus();
      for (let step = 0; step < 40; step += 1) {
        await page.keyboard.press('Shift+Tab');
        expect(
          await page.evaluate(
            () => document.activeElement?.closest('[aria-label="Disabled editor"]') != null
          )
        ).toBe(false);
      }
      // The stored HTML keeps the link.
      await expect(states.locator('input[name="disabled-notes"]')).toHaveValue(
        /<a [^>]*href="https:\/\/example\.com\/disabled"/
      );
    });

    for (const lock of ['disabled', 'readOnly'] as const) {
      test(`keeps focus in the widget when the editor becomes ${lock} with the dialog open`, async ({
        page,
      }) => {
        await openScenarios(page, base.id);
        const locks = section(page, 'Locks');
        const textbox = locks.getByRole('textbox', { name: 'Locks' });
        await textbox.click();
        await page.keyboard.press('ControlOrMeta+k');
        await expect(page.getByRole('textbox', { name: 'Link URL' })).toBeFocused();
        // Script the parent change so no pointer press moves focus first.
        await locks
          .getByTestId(lock === 'disabled' ? 'lock-disable' : 'lock-readonly')
          .evaluate((element) => (element as HTMLElement).click());
        await expect(page.getByRole('dialog', { name: 'Link' })).toHaveCount(0);
        // The text takes focus, a disabled one through a temporary tab stop.
        await expect(textbox).toBeFocused();
        await expect(locks.getByTestId('locks-blur-count')).toHaveText('0');
        // Focus leaving for real is reported once.
        await page.keyboard.press('Shift+Tab');
        await expect(locks.getByTestId('locks-blur-count')).toHaveText('1');
      });
    }

    test('hands a disabled lock the textbox itself in the native accessibility tree', async ({
      page,
      browserName,
    }) => {
      test.fixme(browserName !== 'chromium', 'The native accessibility tree is read through CDP.');
      await openScenarios(page, base.id);
      const locks = section(page, 'Locks');
      const textbox = locks.getByRole('textbox', { name: 'Locks' });
      await textbox.click();
      await page.keyboard.type('hello');
      await page.keyboard.press('ControlOrMeta+k');
      await expect(page.getByRole('textbox', { name: 'Link URL' })).toBeFocused();
      await locks
        .getByTestId('lock-disable')
        .evaluate((element) => (element as HTMLElement).click());
      await expect(textbox).toBeFocused();
      const cdp = await page.context().newCDPSession(page);
      const { nodes } = await cdp.send('Accessibility.getFullAXTree');
      const focused = nodes.filter(
        (node) =>
          node.role?.value === 'textbox' &&
          node.properties?.some((property) => property.name === 'focused' && property.value.value)
      );
      expect(focused).toHaveLength(1);
      expect(focused[0]?.role?.value).toBe('textbox');
      expect(focused[0]?.name?.value).toBe('Locks');
      expect(focused[0]?.value?.value).toContain('hello');
      expect(
        focused[0]?.properties?.some((p) => p.name === 'disabled' && p.value.value === true)
      ).toBe(true);
    });

    test('leaves focus the parent moved to another field during the lock', async ({ page }) => {
      await openScenarios(page, base.id);
      const locks = section(page, 'Locks');
      await locks.getByRole('textbox', { name: 'Locks' }).click();
      await page.keyboard.press('ControlOrMeta+k');
      await expect(page.getByRole('textbox', { name: 'Link URL' })).toBeFocused();
      await locks
        .getByTestId('lock-readonly-then-other')
        .evaluate((element) => (element as HTMLElement).click());
      await expect(locks.getByRole('searchbox', { name: 'Other field' })).toBeFocused();
      // Let the hand-back frames pass.
      await page.evaluate(
        () =>
          new Promise<void>((done) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => requestAnimationFrame(() => done()))
            )
          )
      );
      await expect(locks.getByRole('searchbox', { name: 'Other field' })).toBeFocused();
    });

    for (const [lock, button] of [
      ['read-only', 'lock-readonly-then-frame'],
      ['disabled', 'lock-disable-then-frame'],
    ] as const) {
      test(`reports a blur once when a ${lock} lock and a move into an iframe happen together`, async ({
        page,
        browserName,
      }) => {
        test.fixme(
          browserName === 'firefox',
          "Playwright's Firefox does not move focus into a frame on click or focus()."
        );
        await openScenarios(page, base.id);
        const locks = section(page, 'Locks');
        const frameButton = locks.frameLocator('[data-testid="locks-iframe"]').getByRole('button');
        await frameButton.waitFor();
        await locks.getByRole('textbox', { name: 'Locks' }).click();
        await page.keyboard.press('ControlOrMeta+k');
        await expect(page.getByRole('textbox', { name: 'Link URL' })).toBeFocused();
        await locks.getByTestId(button).evaluate((element) => (element as HTMLElement).click());
        await expect(frameButton).toBeFocused();
        await expect(locks.getByTestId('locks-blur-count')).toHaveText('1');
        // Let any late decision pass: it is still one.
        await page.evaluate(
          () =>
            new Promise<void>((done) =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() =>
                  requestAnimationFrame(() => requestAnimationFrame(() => done()))
                )
              )
            )
        );
        await expect(locks.getByTestId('locks-blur-count')).toHaveText('1');
      });
    }

    test('keeps the tab stop of a read-only editor after a disabled lock handed it focus', async ({
      page,
    }) => {
      await openScenarios(page, base.id);
      const locks = section(page, 'Locks');
      const textbox = locks.getByRole('textbox', { name: 'Locks' });
      await textbox.click();
      await page.keyboard.press('ControlOrMeta+k');
      await expect(page.getByRole('textbox', { name: 'Link URL' })).toBeFocused();
      await locks
        .getByTestId('lock-disable')
        .evaluate((element) => (element as HTMLElement).click());
      await expect(textbox).toBeFocused();
      await locks
        .getByTestId('lock-readonly')
        .evaluate((element) => (element as HTMLElement).click());
      await expect(textbox).toHaveAttribute('tabindex', '0');
      await page.keyboard.press('Shift+Tab');
      await expect(textbox).not.toBeFocused();
      await page.keyboard.press('Tab');
      await expect(textbox).toBeFocused();
      await expect(textbox).toHaveAttribute('tabindex', '0');
    });

    for (const [target, selector] of [
      ['another field', '#locks-other'],
      ['an iframe', '[data-testid="locks-iframe"]'],
    ] as const) {
      test(`reports a blur once when focus leaves the open dialog for ${target}`, async ({
        page,
        browserName,
      }) => {
        test.fixme(
          base.id === 'aria',
          'The open modal pulls a scripted focus back while the editor is unlocked.'
        );
        test.fixme(
          browserName === 'firefox' && target === 'an iframe',
          "Playwright's Firefox does not move focus into a frame on click or focus()."
        );
        await openScenarios(page, base.id);
        const locks = section(page, 'Locks');
        // A scripted focus on the frame needs it loaded.
        await locks.frameLocator('[data-testid="locks-iframe"]').getByRole('button').waitFor();
        await locks.getByRole('textbox', { name: 'Locks' }).click();
        await page.keyboard.press('ControlOrMeta+k');
        await expect(page.getByRole('textbox', { name: 'Link URL' })).toBeFocused();
        await locks.locator(selector).evaluate((element) => (element as HTMLElement).focus());
        await expect(locks.getByTestId('locks-blur-count')).toHaveText('1');
      });
    }

    test('gives a disabled and read-only editor no tab stop', async ({ page }) => {
      await openScenarios(page, base.id);
      const both = section(page, 'Both locks');
      const textbox = both.getByRole('textbox', { name: 'Both' });
      await expect(textbox).toHaveAttribute('aria-disabled', 'true');
      await expect(textbox).not.toHaveAttribute('tabindex');
      await expect(textbox).toContainText('both');
      await both.getByRole('button', { name: 'Before both' }).focus();
      await page.keyboard.press('Tab');
      await expect(textbox).not.toBeFocused();
    });

    test('exposes a disabled editor in the native accessibility tree', async ({
      page,
      browserName,
    }) => {
      test.fixme(
        browserName !== 'chromium',
        'The native tree is read through the Chromium protocol'
      );
      await openScenarios(page, base.id);
      const session = await page.context().newCDPSession(page);
      const { nodes } = await session.send('Accessibility.getFullAXTree');
      const node = nodes.find(
        (entry) => entry.role?.value === 'textbox' && entry.name?.value === 'Disabled editor'
      );
      expect(node).toBeDefined();
      expect(node?.ignored).toBe(false);
      expect(node?.properties?.some((p) => p.name === 'disabled' && p.value.value === true)).toBe(
        true
      );
      expect(String(node?.value?.value ?? '')).toContain('disabled text');
    });

    test('omits a disabled editor from a submit and keeps a read-only one', async ({ page }) => {
      await openScenarios(page, base.id);
      const states = page.getByRole('form', { name: 'States' });
      const disabled = states.getByRole('textbox', { name: 'Disabled editor' });
      const readOnly = states.getByRole('textbox', { name: 'Read-only editor' });
      await expect(disabled).toHaveAttribute('aria-disabled', 'true');
      await expect(disabled).toHaveAttribute('contenteditable', 'false');
      await disabled.focus();
      await expect(disabled).not.toBeFocused();
      await expect(readOnly).toHaveAttribute('aria-readonly', 'true');
      await readOnly.focus();
      await expect(readOnly).toBeFocused();
      await page.keyboard.type('zzz');
      await expect(readOnly).toHaveText('read only text');
      await readOnly.selectText();
      expect((await page.evaluate(() => window.getSelection()?.toString()))?.trim()).toBe(
        'read only text'
      );
      for (const button of await states.getByRole('button', { name: 'Bold' }).all()) {
        await expect(button).toBeDisabled();
      }
      await states.getByRole('button', { name: 'Submit states' }).click();
      await expect(states.getByTestId('states-submitted')).toHaveText(
        JSON.stringify([['readonly-notes', '<p>read only text</p>']])
      );
    });

    test('keeps only what the schema and the enabled features allow when pasting', async ({
      page,
    }) => {
      await openScenarios(page, base.id);
      const pasteSection = section(page, 'Paste');
      const textbox = pasteSection.getByRole('textbox', { name: 'Paste' });
      await textbox.click();
      // HTML input on purpose: checks the schema filter
      await paste(textbox, {
        'text/html':
          '<h1 onclick="x()">Title</h1><p style="color:red"><strong>bold</strong> <em>italic</em> <a href="javascript:alert(1)">link</a><img src="x" onerror="alert(1)"></p><script>alert(1)</script><table><tr><td>cell</td></tr></table>',
        'text/plain': 'Title bold italic link cell',
      });
      const value = pasteSection.getByTestId('paste-value');
      await expect(value).toContainText('<strong>bold</strong>');
      await expect(textbox).toContainText('Title');
      await expect(textbox).toContainText('italic');
      await expect(textbox).toContainText('cell');
      await expect(
        textbox.locator('h1, em, a, img, script, table, [style], [onclick]')
      ).toHaveCount(0);
      const html = (await value.textContent()) ?? '';
      expect(html).not.toMatch(/<(h1|em|a|img|script|table)\b|style=|onclick|javascript:/);
      // Plain text pasted over a selection becomes paragraphs.
      await page.keyboard.press('ControlOrMeta+a');
      await paste(textbox, { 'text/plain': 'one\ntwo' });
      await expect(textbox.locator('p')).toHaveCount(2);
    });

    test('toggles lists, quote and headings with shortcuts and the toolbar, and Tab leaves a list', async ({
      page,
    }) => {
      await openScenarios(page, base.id);
      const blocks = section(page, 'Blocks');
      const textbox = blocks.getByRole('textbox', { name: 'Blocks' });
      const value = blocks.getByTestId('blocks-value');
      const pressed = (name: string) => blocks.getByRole('button', { name });
      await textbox.click();
      await page.keyboard.type('one');
      await page.keyboard.press('ControlOrMeta+Shift+8');
      await expect(textbox.locator('ul > li > p')).toHaveText('one');
      await expect(pressed('Bulleted list')).toHaveAttribute('aria-pressed', 'true');
      await page.keyboard.press('Enter');
      await page.keyboard.type('two');
      await expect(textbox.locator('li')).toHaveCount(2);
      // Enter on an empty item leaves the list.
      await page.keyboard.press('Enter');
      await page.keyboard.press('Enter');
      await page.keyboard.type('after');
      await expect(value).toHaveText('<ul><li><p>one</p></li><li><p>two</p></li></ul><p>after</p>');
      await expect(pressed('Bulleted list')).toHaveAttribute('aria-pressed', 'false');

      await page.keyboard.press('ControlOrMeta+Shift+7');
      await expect(textbox.locator('ol > li > p')).toHaveText('after');
      await expect(pressed('Numbered list')).toHaveAttribute('aria-pressed', 'true');
      await expect(pressed('Bulleted list')).toHaveAttribute('aria-pressed', 'false');
      // Tab is never taken by a list, not on a second item and not on the first.
      await page.keyboard.press('Enter');
      await page.keyboard.type('more');
      await page.keyboard.press('Tab');
      await expect(blocks.getByRole('button', { name: 'After blocks' })).toBeFocused();
      await expect(textbox.locator('li li')).toHaveCount(0);
      await textbox.click();
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.press('ControlOrMeta+Shift+7');
      await expect(textbox.locator('ol')).toHaveCount(0);
      await page.keyboard.press('ControlOrMeta+End');

      await page.keyboard.press('ControlOrMeta+Shift+b');
      await expect(textbox.locator('blockquote > p').last()).toHaveText('more');
      await expect(pressed('Quote')).toHaveAttribute('aria-pressed', 'true');
      await page.keyboard.press('ControlOrMeta+Shift+b');
      await expect(textbox.locator('blockquote')).toHaveCount(0);

      await page.keyboard.press('ControlOrMeta+Alt+2');
      await expect(textbox.locator('h2')).toHaveText('more');
      await expect(pressed('Heading 2')).toHaveAttribute('aria-pressed', 'true');
      await expect(pressed('Heading 1')).toHaveAttribute('aria-pressed', 'false');
      await page.keyboard.press('ControlOrMeta+Alt+3');
      await expect(textbox.locator('h3')).toHaveText('more');
      await expect(pressed('Heading 2')).toHaveAttribute('aria-pressed', 'false');

      // The same state through the toolbar by keyboard: focus stays on the button.
      const heading1 = pressed('Heading 1');
      await heading1.focus();
      await page.keyboard.press('Enter');
      await expect(textbox.locator('h1')).toHaveText('more');
      await expect(heading1).toBeFocused();
      await page.keyboard.press('Space');
      await expect(textbox.locator('h1')).toHaveCount(0);
      await page.keyboard.press('ArrowRight');
      await expect(pressed('Heading 2')).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(pressed('Heading 3')).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(pressed('Bulleted list')).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(textbox.locator('ul')).toHaveCount(1);
      await expect(pressed('Bulleted list')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(textbox).toBeFocused();
    });

    test('adds, edits and removes a link by keyboard and returns focus to the text', async ({
      page,
    }) => {
      await openScenarios(page, base.id);
      const blocks = section(page, 'Blocks');
      const textbox = blocks.getByRole('textbox', { name: 'Blocks' });
      const dialog = page.getByRole('dialog', { name: 'Link' });
      const field = dialog.getByRole('textbox', { name: 'Link URL' });
      const value = blocks.getByTestId('blocks-value');
      await textbox.click();
      await page.keyboard.type('Visit docs');
      await page.keyboard.press('ControlOrMeta+a');
      // Mod+K opens it from the text, with the selection kept.
      await page.keyboard.press('ControlOrMeta+k');
      await expect(dialog).toBeVisible();
      await expect(field).toBeFocused();
      await expect(field).toHaveValue('');
      await expect(dialog.getByRole('button', { name: 'Remove link' })).toHaveCount(0);
      await page.keyboard.type('example.com');
      await page.keyboard.press('Enter');
      await expect(dialog).toHaveCount(0);
      await expect(textbox).toBeFocused();
      await expect(value).toHaveText(
        '<p><a rel="noopener noreferrer nofollow" href="https://example.com">Visit docs</a></p>'
      );

      // The caret is inside the link: open it from the toolbar by keyboard and edit.
      // The selection still covers the link: collapse it to the end, then step inside.
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowLeft');
      const trigger = blocks.getByRole('button', { name: 'Link' });
      await expect(trigger).toHaveAttribute('data-active', '');
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(field).toBeFocused();
      await expect(field).toHaveValue('https://example.com');
      await page.keyboard.type('mailto:team@example.com');
      await page.keyboard.press('Enter');
      await expect(textbox).toBeFocused();
      await expect(value).toHaveText(
        '<p><a rel="noopener noreferrer nofollow" href="mailto:team@example.com">Visit docs</a></p>'
      );

      // Remove, reached with Tab from the field.
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowLeft');
      await expect(trigger).toHaveAttribute('data-active', '');
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(field).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(dialog.getByRole('button', { name: 'Remove link' })).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(dialog).toHaveCount(0);
      await expect(textbox).toBeFocused();
      await expect(value).toHaveText('<p>Visit docs</p>');
      await expect(textbox.locator('a')).toHaveCount(0);
      // None of it left the widget.
      await expect(blocks.getByTestId('blocks-blur-count')).toHaveText('0');
    });

    test('does not follow a link clicked in the editor', async ({ page, context }) => {
      await openScenarios(page, base.id);
      const blocks = section(page, 'Blocks');
      const textbox = blocks.getByRole('textbox', { name: 'Blocks' });
      await textbox.click();
      await page.keyboard.type('Go');
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.press('ControlOrMeta+k');
      await page.keyboard.type('https://example.com/never');
      await page.keyboard.press('Enter');
      const url = page.url();
      await textbox.locator('a').click();
      // A followed link would navigate or open a tab; neither may happen.
      await expect.poll(() => context.pages().length, { timeout: 1000 }).toBe(1);
      await expect(page).toHaveURL(url);
      await expect(textbox.locator('a')).toHaveAttribute('href', 'https://example.com/never');
      await expect(textbox.locator('a')).not.toHaveAttribute('target', /.+/);
    });

    test('refuses typed protocols that are not allowed and keeps the document', async ({
      page,
    }) => {
      await openScenarios(page, base.id);
      const blocks = section(page, 'Blocks');
      const textbox = blocks.getByRole('textbox', { name: 'Blocks' });
      const dialog = page.getByRole('dialog', { name: 'Link' });
      const field = dialog.getByRole('textbox', { name: 'Link URL' });
      const value = blocks.getByTestId('blocks-value');
      await textbox.click();
      await page.keyboard.type('click me');
      await page.keyboard.press('ControlOrMeta+a');
      for (const typed of [
        'javascript:alert(1)',
        'JaVaScRiPt:alert(document.cookie)',
        'data:text/html,<script>alert(1)</script>',
        'vbscript:msgbox(1)',
        '//evil.example',
      ]) {
        await page.keyboard.press('ControlOrMeta+k');
        await expect(field).toBeFocused();
        await page.keyboard.type(typed);
        await page.keyboard.press('Enter');
        await expect(dialog.getByRole('alert')).toContainText('http://, https:// or mailto:');
        await expect(field).toHaveAttribute('aria-invalid', 'true');
        await expect(field).toBeFocused();
        await expect(value).toHaveText('<p>click me</p>');
        await expect(textbox.locator('a')).toHaveCount(0);
        // Escape closes and returns to the text, with the selection still there.
        await page.keyboard.press('Escape');
        await expect(dialog).toHaveCount(0);
        await expect(textbox).toBeFocused();
      }
      await expect(blocks.getByTestId('blocks-blur-count')).toHaveText('0');
      // An allowed address still works afterwards.
      await page.keyboard.press('ControlOrMeta+k');
      await expect(field).toBeFocused();
      await page.keyboard.type('http://example.com');
      await page.keyboard.press('Enter');
      await expect(textbox.locator('a')).toHaveAttribute('href', 'http://example.com');
    });

    test('hands focus to the pressed control when an outside press closes the popover', async ({
      page,
    }) => {
      await openScenarios(page, base.id);
      const blocks = section(page, 'Blocks');
      const textbox = blocks.getByRole('textbox', { name: 'Blocks' });
      const dialog = page.getByRole('dialog', { name: 'Link' });
      await textbox.click();
      await page.keyboard.type('abc');
      await page.keyboard.press('ControlOrMeta+k');
      await expect(dialog).toBeVisible();
      await expect(blocks.getByTestId('blocks-blur-count')).toHaveText('0');
      const outside = blocks.getByRole('button', { name: 'Before blocks' });
      // Not through a modal underlay: use the control's own position.
      const box = (await outside.boundingBox())!;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await expect(dialog).toHaveCount(0);
      // The modal popover of React Aria takes the press on its underlay and returns focus to the
      // text; focus never leaves the widget, so it reports no blur. The others hand focus to the
      // pressed control and report one.
      const passesThrough = base.id !== 'aria';
      await expect(passesThrough ? outside : textbox).toBeFocused();
      await expect(blocks.getByTestId('blocks-blur-count')).toHaveText(passesThrough ? '1' : '0');
    });

    test('reports a real blur to the page at once, and none for a modal popover', async ({
      page,
    }) => {
      await openScenarios(page, base.id);
      const blocks = section(page, 'Blocks');
      const textbox = blocks.getByRole('textbox', { name: 'Blocks' });
      await textbox.click();
      await page.keyboard.press('ControlOrMeta+k');
      const field = page.getByRole('textbox', { name: 'Link URL' });
      await expect(field).toBeFocused();
      await field.evaluate((element) => (element as HTMLElement).blur());
      // Base UI and Radix leave focus on the page and report it without delay. React Aria keeps
      // focus inside its modal popover, so nothing is reported.
      const reported = base.id !== 'aria';
      await expect(blocks.getByTestId('blocks-blur-count')).toHaveText(reported ? '1' : '0', {
        timeout: 500,
      });
    });

    test('focuses the address field as soon as the popover is in the page', async ({ page }) => {
      await openScenarios(page, base.id);
      const blocks = section(page, 'Blocks');
      const textbox = blocks.getByRole('textbox', { name: 'Blocks' });
      await textbox.click();
      await page.keyboard.type('abc');
      await page.keyboard.press('ControlOrMeta+a');
      // Look at focus the moment the field is inserted, before the next frame: a key typed in
      // that gap would still land in the text and replace the selection.
      await page.evaluate(() => {
        const w = window as unknown as { __fieldFocus?: boolean };
        new MutationObserver((records, observer) => {
          const added = records
            .flatMap((record) => [...record.addedNodes])
            .filter((node): node is Element => node instanceof Element);
          const field = added
            .flatMap((node) => [node, ...node.querySelectorAll('input')])
            .find((node) => node instanceof HTMLInputElement);
          if (!field) return;
          w.__fieldFocus = document.activeElement === field;
          observer.disconnect();
        }).observe(document.body, { childList: true, subtree: true });
      });
      await page.keyboard.press('ControlOrMeta+k');
      await expect(page.getByRole('dialog', { name: 'Link' })).toBeVisible();
      expect(
        await page.evaluate(() => (window as unknown as { __fieldFocus?: boolean }).__fieldFocus)
      ).toBe(true);
      await page.keyboard.type('https://example.com');
      await expect(page.getByRole('textbox', { name: 'Link URL' })).toHaveValue(
        'https://example.com'
      );
      await expect(textbox).toHaveText('abc');
    });

    test('does not link a URL that is pasted as plain text', async ({ page }) => {
      await openScenarios(page, base.id);
      const blocks = section(page, 'Blocks');
      const textbox = blocks.getByRole('textbox', { name: 'Blocks' });
      await textbox.click();
      await paste(textbox, {
        'text/plain': 'see https://example.com and mailto:me@example.com now',
      });
      await expect(textbox).toContainText('see https://example.com and mailto:me@example.com now');
      await expect(textbox.locator('a')).toHaveCount(0);
      await expect(blocks.getByTestId('blocks-value')).not.toContainText('<a');
    });

    test('strips pasted links that use a protocol that is not allowed', async ({ page }) => {
      await openScenarios(page, base.id);
      const blocks = section(page, 'Blocks');
      const textbox = blocks.getByRole('textbox', { name: 'Blocks' });
      const value = blocks.getByTestId('blocks-value');
      await textbox.click();
      // HTML input on purpose: checks that unsafe link schemes are stripped
      await paste(textbox, {
        'text/html':
          '<p><a href="javascript:alert(1)">js</a> <a href="JaVaScRiPt:alert(2)">mixed</a> <a href="data:text/html,x">data</a> <a href="vbscript:x">vb</a> <a href="/relative">rel</a> <a href="https://ok.example/a" target="_blank" onclick="x()">ok</a> <a href="mailto:me@example.com">mail</a></p><ul><li>item</li></ul><h4>four</h4>',
        'text/plain': 'js mixed data vb rel ok mail item four',
      });
      await expect(value).toContainText('href="https://ok.example/a"');
      await expect(textbox.locator('a')).toHaveCount(2);
      await expect(textbox.locator('a').first()).toHaveAttribute('href', 'https://ok.example/a');
      await expect(textbox.locator('a').nth(1)).toHaveAttribute('href', 'mailto:me@example.com');
      const html = (await value.textContent()) ?? '';
      expect(html).not.toMatch(
        /javascript:|data:text|vbscript|href="\/relative"|target=|onclick|<h4/i
      );
      // The text of every stripped link stays.
      for (const word of ['js', 'mixed', 'data', 'vb', 'rel', 'ok', 'mail', 'item', 'four']) {
        await expect(textbox).toContainText(word);
      }
      await expect(textbox.locator('ul > li')).toHaveCount(1);
    });

    test('drops pasted blocks and links when their features are off', async ({ page }) => {
      await openScenarios(page, base.id);
      const pasteSection = section(page, 'Paste');
      const textbox = pasteSection.getByRole('textbox', { name: 'Paste' });
      await textbox.click();
      // HTML input on purpose: checks that blocks and links are kept by the schema
      await paste(textbox, {
        'text/html':
          '<h2>head</h2><ul><li>item</li></ul><ol><li>num</li></ol><blockquote>quote</blockquote><p><a href="https://example.com">link</a></p>',
        'text/plain': 'head item num quote link',
      });
      await expect(textbox).toContainText('head');
      await expect(textbox).toContainText('link');
      await expect(textbox.locator('h2, ul, ol, li, blockquote, a')).toHaveCount(0);
    });

    test('keeps every pasted format when no features are passed', async ({ page }) => {
      await openScenarios(page, base.id);
      const defaults = section(page, 'Defaults');
      const textbox = defaults.getByRole('textbox', { name: 'Defaults' });
      await textbox.click();
      // HTML input on purpose: checks that features that are off are dropped
      await paste(textbox, {
        'text/html':
          '<h2>head</h2><ul><li>item</li></ul><ol><li>num</li></ol><blockquote>quote</blockquote><p><a href="https://example.com">link</a> <em>it</em> <u>un</u></p>',
        'text/plain': 'head item num quote link it un',
      });
      await expect(textbox.locator('h2')).toHaveCount(1);
      await expect(textbox.locator('ul > li')).toHaveCount(1);
      await expect(textbox.locator('ol > li')).toHaveCount(1);
      await expect(textbox.locator('blockquote')).toHaveCount(1);
      await expect(textbox.locator('a')).toHaveAttribute('href', 'https://example.com');
      await expect(textbox.locator('em')).toHaveCount(1);
      await expect(textbox.locator('u')).toHaveCount(1);
      // The toolbar only shows what it was given.
      await expect(defaults.getByRole('button')).toHaveCount(1);
    });

    test('reports blur only when focus leaves the whole widget', async ({ page }) => {
      await openScenarios(page, base.id);
      const blur = section(page, 'Blur');
      const textbox = blur.getByRole('textbox', { name: 'Blur' });
      await textbox.click();
      await page.keyboard.press('Shift+Tab');
      // Which button gets focus is up to the toolbar. It must be one of its buttons.
      await expect(blur.getByRole('toolbar').locator(':focus')).toHaveCount(1);
      await expect(blur.getByTestId('blur-count')).toHaveText('0');
      await page.keyboard.press('Tab');
      await expect(textbox).toBeFocused();
      await expect(blur.getByTestId('blur-count')).toHaveText('0');
      await blur.getByRole('button', { name: 'Outside blur' }).click();
      await expect(blur.getByTestId('blur-count')).toHaveText('1');
    });

    test('renders a shell before hydration and hydrates without warnings', async ({ page }) => {
      const problems: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error' || message.type() === 'warning') {
          problems.push(message.text());
        }
      });
      page.on('pageerror', (error) => problems.push(error.message));
      await page.route('**/_next/static/**/*.js', async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 400));
        await route.continue();
      });
      await page.goto(`/e2e/rich-text-editor/${base.id}`, { waitUntil: 'commit' });
      const shell = page.locator('[data-slot="rich-text-editor-shell"]').first();
      await expect(shell).toBeVisible();
      await expect(shell).toHaveText('Loading editor…');
      // No editable-looking surface and no formatting state before the editor exists.
      await expect(page.getByRole('textbox')).toHaveCount(0);
      await expect(page.getByRole('textbox', { name: 'Basic' })).toBeVisible();
      await expect(page.getByTestId('native-ready')).toHaveText('true');
      expect(problems).toEqual([]);
    });

    test('shows a shortcut in the tooltip and names the button on its own', async ({ page }) => {
      await openScenarios(page, base.id);
      const basic = section(page, 'Basic');
      const bold = basic.getByRole('button', { name: 'Bold' });
      await expect(bold).toHaveAttribute('aria-keyshortcuts', /^(Control|Meta)\+B$/);
      await basic.getByRole('button', { name: 'Before basic' }).focus();
      await page.keyboard.press('Tab');
      await expect(bold).toBeFocused();
      const tooltip = page.locator('[data-slot="tooltip-content"]');
      await expect(tooltip).toContainText('Bold');
      await expect(tooltip).toContainText(/(Ctrl|⌘)\+B/);
    });

    test.describe('bubble menu', () => {
      // Records where focus goes, so a test can prove it never left the text.
      async function trackFocus(page: Page) {
        await page.evaluate(() => {
          const log: string[] = [];
          (window as unknown as { focusLog: string[] }).focusLog = log;
          document.addEventListener(
            'focusin',
            (event) => {
              const target = event.target as HTMLElement;
              log.push(target.getAttribute('role') ?? target.tagName);
            },
            true
          );
        });
      }
      const focusLog = (page: Page) =>
        page.evaluate(() => (window as unknown as { focusLog: string[] }).focusLog);

      test('shows over a selection, never over a caret, and never takes focus', async ({
        page,
      }) => {
        await openScenarios(page, base.id);
        const bubble = section(page, 'Bubble');
        const textbox = bubble.getByRole('textbox', { name: 'Bubble' });
        const menu = page.getByRole('toolbar', { name: 'Bubble bubble' });
        await textbox.click();
        await page.keyboard.type('alpha beta gamma second line');
        await expect(menu).toHaveCount(0);
        await trackFocus(page);
        await page.keyboard.press('Shift+ArrowLeft');
        await page.keyboard.press('Shift+ArrowLeft');
        await page.keyboard.press('Shift+ArrowLeft');
        await expect(menu).toBeVisible();
        await expect(textbox).toBeFocused();
        // Typing replaces the selection: the menu goes away and the caret stays in the text.
        await page.keyboard.type('xyz');
        await expect(menu).toHaveCount(0);
        await expect(textbox).toBeFocused();
        await expect(bubble.getByTestId('bubble-value')).toContainText('second lxyz');
        // A new selection shows it again; collapsing it hides it.
        await page.keyboard.press('Shift+ArrowLeft');
        await expect(menu).toBeVisible();
        await page.keyboard.press('ArrowRight');
        await expect(menu).toHaveCount(0);
        // Nothing but the text ever had focus.
        expect(await focusLog(page)).toEqual([]);
      });

      test('is a toolbar with a name, a shortcut and the same parts as the toolbar', async ({
        page,
      }) => {
        await openScenarios(page, base.id);
        const only = section(page, 'Bubble only');
        const textbox = only.getByRole('textbox', { name: 'Bubble only' });
        await textbox.click();
        await selectAllText(page, textbox);
        // The default name is a label of the root.
        const menu = page.getByRole('toolbar', { name: 'Selection formatting' });
        await expect(menu).toBeVisible();
        await expect(menu).toHaveAttribute('data-slot', 'rich-text-editor-bubble-menu');
        await expect(menu).toHaveAttribute('aria-keyshortcuts', 'Alt+F10');
        await expect(menu.getByRole('button')).toHaveText(['', '', '']);
        for (const name of ['Bold', 'Italic', 'Link']) {
          await expect(menu.getByRole('button', { name })).toBeVisible();
        }
        // Inside the widget, so the root owns it.
        await expect(
          only.locator('[data-slot="rich-text-editor"]').getByRole('toolbar')
        ).toHaveCount(1);
        const named = page.getByRole('toolbar', { name: 'Bubble bubble' });
        await expect(named).toHaveCount(0);
      });

      test('is reached with Alt+F10, moves with arrows, and Escape returns to the text', async ({
        page,
      }) => {
        await openScenarios(page, base.id);
        const bubble = section(page, 'Bubble');
        const textbox = bubble.getByRole('textbox', { name: 'Bubble' });
        const menu = page.getByRole('toolbar', { name: 'Bubble bubble' });
        // With no selection the key does nothing and the text keeps focus.
        await textbox.click();
        await page.keyboard.press('Alt+F10');
        await expect(textbox).toBeFocused();
        await expect(menu).toHaveCount(0);

        // Right after selecting, before the menu has had time to show.
        await selectAllText(page, textbox);
        await page.keyboard.press('Alt+F10');
        await expect(menu).toBeVisible();
        await expect(menu.getByRole('button', { name: 'Bold' })).toBeFocused();
        await page.keyboard.press('ArrowRight');
        await expect(menu.getByRole('button', { name: 'Italic' })).toBeFocused();
        await page.keyboard.press('ArrowRight');
        await expect(menu.getByRole('button', { name: 'Link' })).toBeFocused();
        await page.keyboard.press('ArrowLeft');
        await expect(menu.getByRole('button', { name: 'Italic' })).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(bubble.getByTestId('bubble-value')).toContainText('<em>alpha beta gamma</em>');
        // The menu stays and focus stays on the button after an action.
        await expect(menu.getByRole('button', { name: 'Italic' })).toBeFocused();
        await expect(menu.getByRole('button', { name: 'Italic' })).toHaveAttribute(
          'aria-pressed',
          'true'
        );
        // Escape returns to the text with the same selection, so typing replaces it.
        await page.keyboard.press('Escape');
        await expect(textbox).toBeFocused();
        await page.keyboard.type('Z');
        await expect(bubble.getByTestId('bubble-value')).toHaveText('<p>Z</p>');
        await expect(menu).toHaveCount(0);
      });

      test('does not report a blur between the text and the menu, and one when leaving', async ({
        page,
      }) => {
        await openScenarios(page, base.id);
        const bubble = section(page, 'Bubble');
        const textbox = bubble.getByRole('textbox', { name: 'Bubble' });
        const menu = page.getByRole('toolbar', { name: 'Bubble bubble' });
        const blurs = bubble.getByTestId('bubble-blur-count');
        await textbox.click();
        await selectAllText(page, textbox);
        await page.keyboard.press('Alt+F10');
        await expect(menu.getByRole('button', { name: 'Bold' })).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(textbox).toBeFocused();
        await page.keyboard.press('Alt+F10');
        await expect(menu.getByRole('button', { name: 'Bold' })).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(textbox).toBeFocused();
        await expect(blurs).toHaveText('0');
        // Tab leaves the whole widget from the menu: one blur, and the menu goes away.
        await page.keyboard.press('Alt+F10');
        await expect(menu.getByRole('button', { name: 'Bold' })).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(bubble.getByRole('button', { name: 'After bubble' })).toBeFocused();
        await expect(blurs).toHaveText('1');
        await expect(menu).toHaveCount(0);
        // A click outside while the menu has focus: one more blur, and the menu goes away.
        await bubble.getByRole('button', { name: 'Before bubble' }).focus();
        await textbox.click();
        await selectAllText(page, textbox);
        await page.keyboard.press('Alt+F10');
        await expect(menu.getByRole('button', { name: 'Bold' })).toBeFocused();
        await page.locator('body').click({ position: { x: 1, y: 1 } });
        await expect(menu).toHaveCount(0);
        await expect(blurs).toHaveText('2');
      });

      test('Shift+Tab from the menu goes back to the text without a blur', async ({
        page,
        browserName,
      }) => {
        // Radix's roving group keeps focus on Shift+Tab in Firefox and WebKit, in its main toolbar too.
        test.fixme(base.id === 'radix' && browserName !== 'chromium', 'Radix roving group quirk');
        await openScenarios(page, base.id);
        const bubble = section(page, 'Bubble');
        const textbox = bubble.getByRole('textbox', { name: 'Bubble' });
        await textbox.click();
        await selectAllText(page, textbox);
        await page.keyboard.press('Alt+F10');
        await expect(
          page.getByRole('toolbar', { name: 'Bubble bubble' }).getByRole('button', { name: 'Bold' })
        ).toBeFocused();
        await page.keyboard.press('Shift+Tab');
        await expect(textbox).toBeFocused();
        await expect(bubble.getByTestId('bubble-blur-count')).toHaveText('0');
      });

      test('keeps the selection when the mouse presses a button', async ({ page }) => {
        await openScenarios(page, base.id);
        const bubble = section(page, 'Bubble');
        const textbox = bubble.getByRole('textbox', { name: 'Bubble' });
        const menu = page.getByRole('toolbar', { name: 'Bubble bubble' });
        await textbox.click();
        await selectAllText(page, textbox);
        await expect(menu).toBeVisible();
        const boldButton = menu.getByRole('button', { name: 'Bold' });
        await expectBubbleSettled(page);
        await boldButton.click();
        await expect(boldButton).toHaveAttribute('aria-pressed', 'true');
        await expect(bubble.getByTestId('bubble-value')).toContainText('<strong>alpha beta gamma');
        await expect(menu).toBeVisible();
        // The menu repositions once the debounce after an edit has passed. A press during the move
        // would land on a button that is not there any more, so wait for the frame to settle.
        await expectBubbleSettled(page, BUBBLE_DEBOUNCE_MS);
        const italicButton = menu.getByRole('button', { name: 'Italic' });
        await italicButton.click();
        await expect(italicButton).toHaveAttribute('aria-pressed', 'true');
        await expect(bubble.getByTestId('bubble-value')).toContainText('<em>');
        await expect(menu).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(textbox).toBeFocused();
        await page.keyboard.type('Q');
        await expect(bubble.getByTestId('bubble-value')).toHaveText('<p>Q</p>');
      });

      test('shows one menu per editor', async ({ page }) => {
        await openScenarios(page, base.id);
        const pair = section(page, 'Bubble pair');
        const a = pair.getByRole('textbox', { name: 'Pair A' });
        const b = pair.getByRole('textbox', { name: 'Pair B' });
        await a.click();
        await selectAllText(page, a);
        await expect(page.getByRole('toolbar', { name: 'Pair A bubble' })).toBeVisible();
        await expect(page.getByRole('toolbar', { name: 'Pair B bubble' })).toHaveCount(0);
        await b.click();
        await selectAllText(page, b);
        await expect(page.getByRole('toolbar', { name: 'Pair B bubble' })).toBeVisible();
        await expect(page.getByRole('toolbar', { name: 'Pair A bubble' })).toHaveCount(0);
        // An action in one menu changes that editor only.
        await page
          .getByRole('toolbar', { name: 'Pair B bubble' })
          .getByRole('button', { name: 'Bold' })
          .click();
        await expect(pair.getByTestId('pair-b-value')).toContainText('<strong>');
        await expect(pair.getByTestId('pair-a-value')).not.toContainText('<strong>');
        // Moving to the other editor with the menu focused hides the first menu and shows the other.
        await page.keyboard.press('Alt+F10');
        await expect(
          page.getByRole('toolbar', { name: 'Pair B bubble' }).getByRole('button', { name: 'Bold' })
        ).toBeFocused();
        await a.click();
        await selectAllText(page, a);
        await expect(page.getByRole('toolbar', { name: 'Pair A bubble' })).toBeVisible();
        await expect(page.getByRole('toolbar', { name: 'Pair B bubble' })).toHaveCount(0);
      });

      test('adds a link from the menu with the keyboard and keeps the menu while its popover is open', async ({
        page,
      }) => {
        await openScenarios(page, base.id);
        const only = section(page, 'Bubble only');
        const textbox = only.getByRole('textbox', { name: 'Bubble only' });
        const menu = page.getByRole('toolbar', { name: 'Selection formatting' });
        await textbox.click();
        await selectAllText(page, textbox);
        await page.keyboard.press('Alt+F10');
        await expect(menu.getByRole('button', { name: 'Bold' })).toBeFocused();
        await page.keyboard.press('ArrowRight');
        await expect(menu.getByRole('button', { name: 'Italic' })).toBeFocused();
        await page.keyboard.press('ArrowRight');
        await expect(menu.getByRole('button', { name: 'Link' })).toBeFocused();
        await page.keyboard.press('Enter');
        const field = page.getByRole('textbox', { name: 'Link URL' });
        await expect(field).toBeFocused();
        // The menu is still the anchor of the popover, so it must still be in the page once the
        // frames that decide where focus went have passed.
        await frames(page, 6);
        await expect(menu).toBeVisible();
        await page.keyboard.type('example.com');
        await page.keyboard.press('Enter');
        await expect(textbox).toBeFocused();
        await expect(only.getByTestId('bubble-only-value')).toContainText(
          'href="https://example.com"'
        );
        await expect(menu).toBeVisible();
      });

      test('opens the link popover of the menu with Mod+K and returns to the text on Escape', async ({
        page,
      }) => {
        await openScenarios(page, base.id);
        const only = section(page, 'Bubble only');
        const textbox = only.getByRole('textbox', { name: 'Bubble only' });
        const menu = page.getByRole('toolbar', { name: 'Selection formatting' });
        await textbox.click();
        await selectAllText(page, textbox);
        await expect(menu).toBeVisible();
        await page.keyboard.press('ControlOrMeta+k');
        const field = page.getByRole('textbox', { name: 'Link URL' });
        await expect(field).toBeFocused();
        await frames(page, 6);
        await expect(menu).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(textbox).toBeFocused();
        await expect(menu).toBeVisible();
      });

      test('writes no style attribute from the server and no style attribute violation in the browser', async ({
        page,
      }) => {
        const response = await page.request.get(`/e2e/rich-text-editor/${base.id}`);
        const html = await response.text();
        expect(html).not.toContain('rich-text-editor-bubble-menu');
        // Policy: inline style attributes are blocked, the CSSOM is not.
        await page.route(`**/e2e/rich-text-editor/${base.id}`, async (route) => {
          const original = await route.fetch();
          await route.fulfill({
            response: original,
            headers: {
              ...original.headers(),
              'content-security-policy': "style-src-attr 'none'",
            },
          });
        });
        await page.addInitScript(() => {
          (window as unknown as { violations: string[] }).violations = [];
          document.addEventListener('securitypolicyviolation', (event) => {
            (window as unknown as { violations: string[] }).violations.push(
              `${event.violatedDirective}:${event.blockedURI}`
            );
          });
        });
        await openScenarios(page, base.id);
        // Server markup of the page may carry style attributes of its own (a base library's
        // pending shells, for example). What counts is what the menu adds.
        const violations = () =>
          page.evaluate(() => (window as unknown as { violations: string[] }).violations.length);
        const before = await violations();
        const only = section(page, 'Bubble only');
        const textbox = only.getByRole('textbox', { name: 'Bubble only' });
        await textbox.click();
        await selectAllText(page, textbox);
        const menu = page.getByRole('toolbar', { name: 'Selection formatting' });
        await expect(menu).toBeVisible();
        // It was positioned by script: the frame has a position and offsets.
        const frame = page.locator('[data-slot="rich-text-editor-bubble-menu-frame"]');
        await expect(frame).toHaveCSS('position', 'absolute');
        await expect
          .poll(() => frame.evaluate((element) => (element as HTMLElement).style.left))
          .not.toBe('');
        await expectBubbleSettled(page);
        expect(await violations()).toBe(before);
      });
    });

    test.describe('character count', () => {
      const field = (page: Page, title: string) =>
        section(page, 'Count')
          .locator('[data-slot="field"]')
          .filter({ has: page.getByRole('textbox', { name: title, exact: true }) });
      const countOf = (box: Locator) =>
        box.locator('[data-slot="rich-text-editor-character-count-text"]');
      const statusOf = (box: Locator) =>
        box.locator('[data-slot="rich-text-editor-character-count-status"]');

      // Records every text the status region has held.
      async function recordStatus(box: Locator) {
        await statusOf(box).evaluate((element) => {
          const log: string[] = [];
          (element as unknown as { log: string[] }).log = log;
          new MutationObserver(() => log.push(element.textContent ?? '')).observe(element, {
            childList: true,
            characterData: true,
            subtree: true,
          });
        });
      }
      const statusLog = (box: Locator) =>
        statusOf(box).evaluate((element) => (element as unknown as { log: string[] }).log);

      // Drives the browser's own composition path: the preedit text, then the commit.
      async function compose(page: Page, steps: string[], commit: string) {
        const cdp = await page.context().newCDPSession(page);
        for (const text of steps) {
          await cdp.send('Input.imeSetComposition', {
            text,
            selectionStart: text.length,
            selectionEnd: text.length,
          });
        }
        await cdp.send('Input.insertText', { text: commit });
      }

      test('keeps the converted text of an IME composition at the limit, with no preedit letter', async ({
        page,
        browserName,
      }) => {
        test.fixme(browserName !== 'chromium', 'The composition is driven through CDP.');
        await openScenarios(page, base.id);
        const box = field(page, 'Characters');
        const textbox = box.getByRole('textbox');
        await textbox.click();
        await page.keyboard.type('a'.repeat(19));
        await expect(countOf(box)).toHaveText('19 / 20 characters');
        await compose(page, ['k', 'ka', '\u304B\u3093'], '\u304B\u306A');
        // Long enough for anything scheduled after the commit to have run.
        await frames(page, 24);
        // The converted text stays and the Latin letter does not; the count shows the over state.
        await expect(textbox).toHaveText(`${'a'.repeat(19)}\u304B\u306A`);
        await expect(countOf(box)).toHaveText('21 / 20 characters');
        // Typing is refused until the text is shortened.
        await page.keyboard.type('x');
        await expect(textbox).toHaveText(`${'a'.repeat(19)}\u304B\u306A`);
      });

      test('can be shortened a key at a time after an IME commit over the limit by several', async ({
        page,
        browserName,
      }) => {
        test.fixme(browserName !== 'chromium', 'The composition is driven through CDP.');
        await openScenarios(page, base.id);
        const box = field(page, 'Characters');
        const textbox = box.getByRole('textbox');
        await textbox.click();
        await page.keyboard.type('a'.repeat(19));
        await compose(page, ['\u304B'], '\u304B\u306A\u306B\u307B');
        await frames(page, 24);
        await expect(countOf(box)).toHaveText('23 / 20 characters');
        await page.keyboard.press('Backspace');
        await expect(countOf(box)).toHaveText('22 / 20 characters');
        await page.keyboard.press('Backspace');
        await expect(countOf(box)).toHaveText('21 / 20 characters');
        // Typing is still refused while the text is over the limit.
        await page.keyboard.type('x');
        await frames(page, 6);
        await expect(countOf(box)).toHaveText('21 / 20 characters');
      });

      test('never leaves half of an emoji after an IME commit at the limit', async ({
        page,
        browserName,
      }) => {
        test.fixme(browserName !== 'chromium', 'The composition is driven through CDP.');
        await openScenarios(page, base.id);
        const box = field(page, 'Characters');
        const textbox = box.getByRole('textbox');
        await textbox.click();
        await page.keyboard.type('a'.repeat(19));
        await compose(page, ['\u{1F44D}'], '\u{1F44D}');
        await frames(page, 24);
        await expect(textbox).toHaveText(`${'a'.repeat(19)}\u{1F44D}`);
      });

      test('shows plain text for the count and one status region', async ({ page }) => {
        await openScenarios(page, base.id);
        const box = field(page, 'Characters');
        const count = countOf(box);
        await expect(count).toHaveText('0 / 20 characters');
        // The visible text is not a live region and sits outside the status region.
        await expect(count).not.toHaveAttribute('aria-live', /./);
        await expect(statusOf(box)).toHaveCount(1);
        await expect(statusOf(box)).toHaveAttribute('role', 'status');
        await expect(statusOf(box)).toHaveText('');
        await expect(
          box.locator('[role="status"] [data-slot$="character-count-text"]')
        ).toHaveCount(0);
        await box.getByRole('textbox').click();
        await page.keyboard.type('abc');
        await expect(count).toHaveText('3 / 20 characters');
        await page.keyboard.press('Backspace');
        await page.keyboard.press('Backspace');
        await page.keyboard.press('Backspace');
        await expect(count).toHaveText('0 / 20 characters');
      });

      test('announces only at 90% and at the limit, and not on every keystroke', async ({
        page,
      }) => {
        await openScenarios(page, base.id);
        const box = field(page, 'Characters');
        const textbox = box.getByRole('textbox');
        await recordStatus(box);
        await textbox.click();
        await page.keyboard.type('a'.repeat(17));
        await expect(countOf(box)).toHaveText('17 / 20 characters');
        await settle(page, 900);
        expect(await statusLog(box)).toEqual([]);
        await expect(statusOf(box)).toHaveText('');
        // 18 of 20 is 90%.
        await page.keyboard.type('a');
        await expect(statusOf(box)).toHaveText('2 characters remaining');
        // 19 is between the two thresholds: nothing new is announced.
        await page.keyboard.type('a');
        await settle(page, 900);
        await expect(statusOf(box)).toHaveText('2 characters remaining');
        await page.keyboard.type('a');
        await expect(statusOf(box)).toHaveText('Limit of 20 characters reached');
        // Typing past the limit changes nothing, and announces nothing more.
        await page.keyboard.type('bbb');
        await settle(page, 900);
        await expect(countOf(box)).toHaveText('20 / 20 characters');
        await expect(box.getByTestId('count-chars-value')).toHaveText(`<p>${'a'.repeat(20)}</p>`);
        // Back under the limit but over 90%.
        await page.keyboard.press('Backspace');
        await expect(statusOf(box)).toHaveText('1 character remaining');
        // Under 90%: the region is emptied, which announces nothing.
        for (let index = 0; index < 5; index += 1) await page.keyboard.press('Backspace');
        await expect(statusOf(box)).toHaveText('');
        expect(await statusLog(box)).toEqual([
          '2 characters remaining',
          'Limit of 20 characters reached',
          '1 character remaining',
          '',
        ]);
      });

      test('cuts pasted text at the limit', async ({ page }) => {
        await openScenarios(page, base.id);
        const box = field(page, 'Characters');
        const textbox = box.getByRole('textbox');
        await textbox.click();
        await page.keyboard.type('x'.repeat(15));
        await paste(textbox, { 'text/plain': 'abcdefghij' });
        await expect(countOf(box)).toHaveText('20 / 20 characters');
        await expect(box.getByTestId('count-chars-value')).toHaveText(
          `<p>${'x'.repeat(15)}abcde</p>`
        );
        await expect(statusOf(box)).toHaveText('Limit of 20 characters reached');
        // A paste when full adds nothing.
        await paste(textbox, { 'text/plain': 'more' });
        await expect(box.getByTestId('count-chars-value')).toHaveText(
          `<p>${'x'.repeat(15)}abcde</p>`
        );
      });

      test('counts and limits words', async ({ page }) => {
        await openScenarios(page, base.id);
        const box = field(page, 'Words');
        const textbox = box.getByRole('textbox');
        await textbox.click();
        await expect(countOf(box)).toHaveText('0 / 5 words');
        await page.keyboard.type('one two three four');
        await expect(countOf(box)).toHaveText('4 / 5 words');
        // 4 of 5 is 80%: not announced yet.
        await expect(statusOf(box)).toHaveText('');
        await page.keyboard.type(' five');
        await expect(countOf(box)).toHaveText('5 / 5 words');
        await expect(statusOf(box)).toHaveText('Limit of 5 words reached');
        // A sixth word is refused, the space before it is not a word, and letters of the fifth are
        // still allowed.
        await page.keyboard.type(' six');
        await expect(countOf(box)).toHaveText('5 / 5 words');
        await expect(textbox).toHaveText('one two three four five');
        await page.keyboard.press('Backspace');
        await page.keyboard.type('s');
        await expect(textbox).toHaveText('one two three four fives');
        // A paste that would cross the limit is refused.
        for (let index = 0; index < 11; index += 1) await page.keyboard.press('Backspace');
        await expect(countOf(box)).toHaveText('3 / 5 words');
        await paste(textbox, { 'text/plain': ' foo bar baz' });
        await expect(countOf(box)).toHaveText('3 / 5 words');
        await expect(textbox).toHaveText('one two three');
      });

      test('counts without a limit, with singular units, and never announces', async ({ page }) => {
        await openScenarios(page, base.id);
        const box = field(page, 'No limit');
        const textbox = box.getByRole('textbox');
        await expect(countOf(box)).toHaveText('0 words');
        await recordStatus(box);
        await textbox.click();
        await page.keyboard.type('one two three');
        await expect(countOf(box)).toHaveText('3 words');
        await page.keyboard.press('ControlOrMeta+a');
        await page.keyboard.type('solo');
        await expect(countOf(box)).toHaveText('1 word');
        await page.keyboard.type(' two three four five six');
        await expect(countOf(box)).toHaveText('6 words');
        await settle(page, 900);
        expect(await statusLog(box)).toEqual([]);
      });

      test('renders custom text for the visible count', async ({ page }) => {
        await openScenarios(page, base.id);
        const box = field(page, 'Custom');
        await expect(countOf(box)).toHaveText('0 typed, 10 left');
        await box.getByRole('textbox').click();
        await page.keyboard.type('abc');
        await expect(countOf(box)).toHaveText('3 typed, 7 left');
        // The announcement comes from the labels, not from the custom text.
        await page.keyboard.type('abcdefg');
        await expect(statusOf(box)).toHaveText('Limit of 10 characters reached');
        await expect(countOf(box)).toHaveText('10 typed, 0 left');
      });

      test('keeps content that starts over the limit, announces nothing at start, and only lets it shrink', async ({
        page,
      }) => {
        await openScenarios(page, base.id);
        const box = field(page, 'Over the limit');
        const textbox = box.getByRole('textbox');
        await expect(countOf(box)).toHaveText('26 / 10 characters');
        await settle(page, 900);
        await expect(statusOf(box)).toHaveText('');
        await textbox.click();
        await page.keyboard.press('ControlOrMeta+End');
        await page.keyboard.type('more');
        await expect(countOf(box)).toHaveText('26 / 10 characters');
        await page.keyboard.press('Backspace');
        await expect(countOf(box)).toHaveText('25 / 10 characters');
      });

      test('keeps each editor limit to itself and follows a changed limit', async ({ page }) => {
        await openScenarios(page, base.id);
        const small = field(page, 'Changing limit');
        const other = field(page, 'Characters');
        await small.getByRole('textbox').click();
        await page.keyboard.type('abcdefgh');
        await expect(countOf(small)).toHaveText('5 / 5 characters');
        await other.getByRole('textbox').click();
        await page.keyboard.type('abcdefgh');
        await expect(countOf(other)).toHaveText('8 / 20 characters');
        await section(page, 'Count').getByRole('button', { name: 'Raise the limit' }).click();
        await expect(countOf(small)).toHaveText('5 / 8 characters');
        await small.getByRole('textbox').click();
        await page.keyboard.press('ControlOrMeta+End');
        await page.keyboard.type('xyzw');
        await expect(countOf(small)).toHaveText('8 / 8 characters');
      });

      test('renders an empty count slot on the server', async ({ page }) => {
        const response = await page.request.get(`/e2e/rich-text-editor/${base.id}`);
        const html = await response.text();
        expect(html).toContain('data-slot="rich-text-editor-character-count"');
        expect(html).not.toContain('0 / 20 characters');
        expect(html).toContain('role="status"');
      });
    });
  });
}

test.describe('rich text editor with form libraries', () => {
  for (const library of [
    { id: 'rhf', name: 'RHF notes', form: 'React Hook Form', button: 'Submit RHF' },
    { id: 'tanstack', name: 'TanStack notes', form: 'TanStack Form', button: 'Submit TanStack' },
    { id: 'formisch', name: 'Formisch notes', form: 'Formisch', button: 'Submit Formisch' },
  ] as const) {
    test(`${library.form} gets a string, touched, an error and focus`, async ({ page }) => {
      await page.goto('/e2e/rich-text-editor/forms', { waitUntil: 'load' });
      const form = page.getByRole('form', { name: library.form });
      const textbox = form.getByRole('textbox', { name: library.name });
      await expect(textbox).toBeVisible();
      const state = form.getByTestId(`${library.id}-state`);
      await expect(state).toHaveText(/^untouched\|/);
      await form.getByRole('button', { name: library.button }).click();
      await expect(state).toContainText('Notes are required.');
      await expect(textbox).toHaveAttribute('aria-invalid', 'true');
      await expect(textbox).toBeFocused();
      await page.keyboard.type('Hello');
      await expect(state).not.toContainText('Notes are required.');
      await form.getByRole('button', { name: library.button }).click();
      await expect(form.getByTestId(`${library.id}-submitted`)).toHaveText('<p>Hello</p>');
      // Touched needs a blur of the whole widget.
      await page.locator('body').click({ position: { x: 1, y: 1 } });
      await expect(state).toContainText('touched|');
    });
  }
});

for (const base of bases) {
  test(`the ${base.label} docs example hydrates into a working editor`, async ({ page }) => {
    await page.goto(`/components/${base.id}/rich-text-editor`, { waitUntil: 'domcontentloaded' });
    const preview = page.locator('#preview');
    await expect(preview.locator('[data-preview-hydrated]')).toHaveAttribute(
      'data-preview-hydrated',
      'true'
    );
    const textbox = preview.getByRole('textbox', { name: 'Notes' });
    await textbox.click();
    // The example starts empty and shows its placeholder.
    await expect(textbox).toHaveAttribute('aria-placeholder', 'Write something');
    await expect(textbox).toHaveText('');
    await page.keyboard.type('Hello');
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('ControlOrMeta+b');
    await expect(textbox.locator('strong')).toHaveText('Hello');
  });
}

test.describe('the editor chunk', () => {
  // Bodies of the scripts a page loads that contain the editor's engine.
  async function engineScripts(page: Page, path: string, hasEditor: boolean) {
    const found: string[] = [];
    const pending: Promise<void>[] = [];
    page.on('response', (response) => {
      if (!/\/_next\/static\/.*\.js/.test(response.url())) return;
      pending.push(
        response
          .text()
          .then((body) => {
            if (body.includes('ProseMirror')) found.push(response.url());
          })
          .catch(() => {})
      );
    });
    await page.goto(path, { waitUntil: 'load' });
    await expect(page.locator('#preview [data-preview-hydrated]')).toHaveAttribute(
      'data-preview-hydrated',
      'true'
    );
    // The lazy chunk is requested while the preview renders, so wait for the editor itself.
    if (hasEditor) await expect(page.locator('#preview').getByRole('textbox')).toBeVisible();
    await Promise.all(pending);
    return found;
  }

  test('loads on its own docs page', async ({ page }) => {
    // The positive control: without it a renamed or minified chunk would pass the next test.
    expect(
      (await engineScripts(page, '/components/base/rich-text-editor', true)).length
    ).toBeGreaterThan(0);
  });

  test('does not load on the docs page of another component', async ({ page }) => {
    expect(await engineScripts(page, '/components/base/copy-button', false)).toEqual([]);
  });
});
