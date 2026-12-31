import { act, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createRef, useCallback, useState, type ComponentProps, type ReactNode } from 'react';
import { renderToStaticMarkup as toMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import * as Aria from '@/registry/bases/aria/label-picker/label-picker';
import * as Base from '@/registry/bases/base/label-picker/label-picker';
import * as Radix from '@/registry/bases/radix/label-picker/label-picker';
import { defaultLabelPalette, nextLabelColor } from '@/registry/shared/lib/label-palette';

import type { Label } from '@/registry/shared/lib/label-palette';

configure({ asyncUtilTimeout: 4000 });

type Api = typeof Base | typeof Aria;
type RootProps = Omit<ComponentProps<typeof Base.LabelPickerRoot>, 'children' | 'options'> & {
  options?: readonly Label[];
};

const labels: Label[] = [
  { id: 'bug', name: 'Bug', color: { token: 'destructive' }, description: 'Something is broken' },
  { id: 'feature', name: 'Feature', color: { token: 'chart-2' } },
  { id: 'docs', name: 'Docs', color: { hex: '#0a0' } },
  { id: 'chore', name: 'Chore', color: { token: 'chart-5' }, disabled: true },
];

function type(apiName: string, input: HTMLElement, value: string) {
  if (apiName === 'aria') fireEvent.change(input, { target: { value } });
  else fireEvent.input(input, { target: { value }, inputType: 'insertText' });
}

function Picker({ api, children, ...props }: RootProps & { api: Api; children?: ReactNode }) {
  return (
    <api.LabelPickerRoot options={labels} {...props}>
      <api.LabelPickerChips>
        <api.LabelPickerChipList />
        <api.LabelPickerInput aria-label="Labels" />
      </api.LabelPickerChips>
      <api.LabelPickerContent>
        <api.LabelPickerEmpty />
        <api.LabelPickerList />
      </api.LabelPickerContent>
      {children}
    </api.LabelPickerRoot>
  );
}

const swatches = (scope: HTMLElement | Document = document) =>
  (scope instanceof Document ? within(scope.body) : within(scope)).queryAllByRole('presentation', {
    hidden: true,
  });
// A palette color is a static class (`bg-chart-1`); a hex color is set on the element through the CSSOM.
const swatchColor = (swatch: HTMLElement) =>
  swatch.style.getPropertyValue('--label-color') ||
  [...swatch.classList].find((name) => /^bg-(?!\()/.test(name)) ||
  '';

const input = () => screen.getByRole('combobox', { name: 'Labels' });
const removeButtons = () =>
  screen
    .queryAllByRole('button', { name: /^Remove /, hidden: true })
    .map((button) => button.getAttribute('aria-label')!.replace('Remove ', ''))
    .sort();

async function pick(apiName: string, query: string, name: RegExp | string) {
  act(() => input().focus());
  type(apiName, input(), query);
  fireEvent.click(await screen.findByRole('option', { name }));
}

describe.each([
  ['base', Base],
  ['radix', Radix],
  ['aria', Aria],
] as const)('LabelPicker %s', (apiName, api) => {
  it('selects a label and reports the ids', async () => {
    const onValueChange = vi.fn();
    render(<Picker api={api} onValueChange={onValueChange} />);
    await pick(apiName, 'Bu', /^Bug/);
    expect(onValueChange).toHaveBeenCalledWith(['bug']);
    expect(removeButtons()).toEqual(['Bug']);
  });

  it('works uncontrolled with defaultValue and controlled with value', async () => {
    const { rerender } = render(<Picker api={api} defaultValue={['feature']} />);
    expect(removeButtons()).toEqual(['Feature']);
    rerender(<Picker api={api} defaultValue={['feature']} value={['bug', 'docs']} />);
    expect(removeButtons()).toEqual(['Bug', 'Docs']);
  });

  it('does not change a controlled value by itself', async () => {
    const onValueChange = vi.fn();
    render(<Picker api={api} value={[]} onValueChange={onValueChange} />);
    await pick(apiName, 'Fea', /^Feature/);
    expect(onValueChange).toHaveBeenCalledWith(['feature']);
    expect(removeButtons()).toEqual([]);
  });

  it('renders a decorative swatch with a palette class or a custom property for a hex', () => {
    render(<Picker api={api} defaultValue={['bug', 'docs']} />);
    const dots = swatches();
    expect(dots).toHaveLength(2);
    for (const swatch of dots) {
      expect(swatch.getAttribute('aria-hidden')).toBe('true');
    }
    // No inline style attribute for a palette color; a hex is set through the CSSOM.
    expect(dots[0]!.getAttribute('style')).toBeNull();
    expect(dots[1]!.className).toContain('bg-(--label-color)');
    expect(swatchColor(dots[0]!)).toBe('bg-destructive');
    expect(swatchColor(dots[1]!)).toBe('#00aa00');
  });

  it('does not add the swatch to the accessible names of the chip', () => {
    render(<Picker api={api} defaultValue={['bug']} />);
    expect(screen.getByRole('button', { name: 'Remove Bug' })).toBeTruthy();
    const swatch = swatches()[0]!;
    expect(swatch.textContent).toBe('');
    expect(swatch.getAttribute('aria-label')).toBeNull();
    expect(swatch.getAttribute('aria-hidden')).toBe('true');
    expect(swatch.parentElement?.textContent).toBe('Bug');
  });

  it('shows the current name after a rename', () => {
    const { rerender } = render(<Picker api={api} defaultValue={['bug']} />);
    expect(removeButtons()).toEqual(['Bug']);
    const renamed = labels.map((label) =>
      label.id === 'bug' ? { ...label, name: 'Defect' } : label
    );
    rerender(<Picker api={api} defaultValue={['bug']} options={renamed} />);
    expect(screen.getByText('Defect')).toBeTruthy();
    expect(screen.queryByText('Bug')).toBeNull();
  });

  it('shows a new color and description in the open list when options are rebuilt', async () => {
    const { rerender } = render(<Picker api={api} />);
    act(() => input().focus());
    type(apiName, input(), 'Bu');
    await screen.findByRole('option', { name: /^Bug/ });
    const recolored = labels.map((label) =>
      label.id === 'bug' ? { ...label, color: { token: 'chart-3' }, description: 'Changed' } : label
    );
    rerender(<Picker api={api} options={recolored} />);
    const option = await screen.findByRole('option', { name: /^Bug/ });
    expect(option.textContent).toContain('Changed');
    expect(swatchColor(swatches(option)[0]!)).toBe('bg-chart-3');
  });

  it('keeps a selected id whose label is gone, without a swatch', () => {
    const { rerender } = render(<Picker api={api} defaultValue={['bug']} />);
    rerender(
      <Picker
        api={api}
        defaultValue={['bug']}
        options={labels.filter((label) => label.id !== 'bug')}
      />
    );
    expect(screen.getByText('Bug')).toBeTruthy();
    expect(swatches()).toHaveLength(0);
  });

  it('shows the id of a selected value that was never loaded', () => {
    render(<Picker api={api} value={['missing']} />);
    expect(screen.getByText('missing')).toBeTruthy();
  });

  it('puts the description and a swatch in each row and no control inside an option', async () => {
    render(<Picker api={api} />);
    act(() => input().focus());
    type(apiName, input(), 'Bu');
    const option = await screen.findByRole('option', { name: /^Bug/ });
    expect(option.textContent).toContain('Something is broken');
    expect(swatches(option)).toHaveLength(1);
    for (const role of ['button', 'link', 'textbox', 'combobox', 'checkbox'] as const)
      expect(within(option).queryAllByRole(role, { hidden: true })).toHaveLength(0);
  });

  it('filters by name and shows the empty state', async () => {
    render(<Picker api={api} />);
    act(() => input().focus());
    type(apiName, input(), 'broken');
    expect(await screen.findByText('No labels found')).toBeTruthy();
    expect(screen.queryByRole('option')).toBeNull();
  });

  it('disables selection and removal', () => {
    const onValueChange = vi.fn();
    render(<Picker api={api} defaultValue={['bug']} disabled onValueChange={onValueChange} />);
    expect((input() as HTMLInputElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Bug' }));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('marks the input invalid', () => {
    render(<Picker api={api} invalid />);
    expect(input().getAttribute('aria-invalid')).toBe('true');
  });

  it('keeps a disabled label disabled below the limit', async () => {
    render(<Picker api={api} defaultValue={['bug']} maxSelected={3} />);
    act(() => input().focus());
    type(apiName, input(), 'Cho');
    const option = await screen.findByRole('option', { name: /^Chore/ });
    expect(option.getAttribute('aria-disabled')).toBe('true');
  });

  it('stops selecting enabled labels at the limit', async () => {
    const onValueChange = vi.fn();
    render(
      <Picker api={api} defaultValue={['bug']} maxSelected={1} onValueChange={onValueChange} />
    );
    act(() => input().focus());
    type(apiName, input(), 'Fea');
    const option = await screen.findByRole('option', { name: /^Feature/ });
    fireEvent.click(option);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(removeButtons()).toEqual(['Bug']);
  });

  it('keeps each row bound to its label when the search is filtered and cleared', async () => {
    const onValueChange = vi.fn();
    render(<Picker api={api} onValueChange={onValueChange} />);
    act(() => input().focus());
    type(apiName, input(), 'Fea');
    await screen.findByRole('option', { name: /^Feature/ });
    type(apiName, input(), 'Bu');
    await waitFor(() => expect(screen.queryByRole('option', { name: /^Feature/ })).toBeNull());
    type(apiName, input(), '');
    const after = await screen.findByRole('option', { name: /^Feature/ });
    expect(screen.getAllByRole('option')).toHaveLength(labels.length);
    fireEvent.click(after);
    expect(onValueChange).toHaveBeenCalledWith(['feature']);
  });

  it('shows the current text of a custom row when its renderer input changes', async () => {
    function Custom({ text }: { text: string }) {
      return (
        <api.LabelPickerRoot options={labels}>
          <api.LabelPickerChips>
            <api.LabelPickerChipList />
            <api.LabelPickerInput aria-label="Labels" />
          </api.LabelPickerChips>
          <api.LabelPickerContent>
            <api.LabelPickerList>
              {(label) => (
                <api.LabelPickerItem key={label.id} label={label}>
                  <span>
                    {text} {label.name}
                  </span>
                </api.LabelPickerItem>
              )}
            </api.LabelPickerList>
          </api.LabelPickerContent>
        </api.LabelPickerRoot>
      );
    }
    const { rerender } = render(<Custom text="original" />);
    act(() => input().focus());
    type(apiName, input(), 'Bu');
    await screen.findByRole('option', { name: 'original Bug' });
    rerender(<Custom text="changed" />);
    expect(await screen.findByRole('option', { name: 'changed Bug' })).toBeTruthy();
  });

  it('submits the selected ids with name', () => {
    render(
      <form data-testid="form">
        <Picker api={api} name="labels" defaultValue={['bug', 'feature']} />
      </form>
    );
    const form = screen.getByTestId('form') as HTMLFormElement;
    expect(new FormData(form).getAll('labels')).toEqual(['bug', 'feature']);
  });

  it('supports numeric ids', async () => {
    const onValueChange = vi.fn();
    const numeric: Label<number>[] = [
      { id: 1, name: 'One', color: { token: 'chart-2' } },
      { id: 2, name: 'Two', color: { token: 'chart-3' } },
    ];
    render(
      <api.LabelPickerRoot options={numeric} onValueChange={onValueChange}>
        <api.LabelPickerChips>
          <api.LabelPickerChipList />
          <api.LabelPickerInput aria-label="Labels" />
        </api.LabelPickerChips>
        <api.LabelPickerContent>
          <api.LabelPickerList />
        </api.LabelPickerContent>
      </api.LabelPickerRoot>
    );
    await pick(apiName, 'Tw', /^Two/);
    expect(onValueChange).toHaveBeenCalledWith([2]);
  });

  it('overrides strings through labels', () => {
    render(
      <Picker api={api} labels={{ remove: (name) => `Quitar ${name}` }} defaultValue={['bug']} />
    );
    expect(screen.getByRole('button', { name: 'Quitar Bug' })).toBeTruthy();
  });

  it('exposes the labels through useLabelPicker', () => {
    function Probe() {
      const { selected, byId, options, palette, resolveColor, manage } = api.useLabelPicker();
      return (
        <output data-testid="probe">
          {JSON.stringify({
            selected: selected.map((label) => label.name),
            known: byId.has('docs'),
            count: options.length,
            palette: palette.length,
            color: resolveColor(byId.get('bug')!).color,
            manageOpen: manage.open,
          })}
        </output>
      );
    }
    render(
      <Picker api={api} defaultValue={['bug', 'missing']}>
        <Probe />
      </Picker>
    );
    expect(JSON.parse(screen.getByTestId('probe').textContent!)).toEqual({
      selected: ['Bug'],
      known: true,
      count: 4,
      palette: defaultLabelPalette.length,
      color: 'var(--destructive)',
      manageOpen: false,
    });
  });

  describe('instant create', () => {
    it('offers no Create row without onCreate', async () => {
      render(<Picker api={api} />);
      act(() => input().focus());
      type(apiName, input(), 'Brand new');
      await screen.findByText('No labels found');
      expect(screen.queryByRole('option', { name: /Create/ })).toBeNull();
    });

    it('creates with a palette color, selects the id and shows the color on the row', async () => {
      const onCreate = vi.fn((draft: { name: string }) => ({
        id: 'new',
        name: draft.name,
        color: { token: 'chart-2' },
      }));
      const onValueChange = vi.fn();
      render(<Picker api={api} onCreate={onCreate} onValueChange={onValueChange} />);
      act(() => input().focus());
      type(apiName, input(), 'Brand new');
      const row = await screen.findByRole('option', { name: 'Create label "Brand new"' });
      // Chart 2, destructive and chart 5 are used, so the first unused palette color is chart 1.
      expect(swatchColor(swatches(row)[0]!)).toBe('bg-chart-1');
      fireEvent.click(row);
      await waitFor(() => expect(onValueChange).toHaveBeenCalledWith(['new']));
      expect(onCreate).toHaveBeenCalledWith({ name: 'Brand new', color: { token: 'chart-1' } });
    });

    it('waits for an async create and announces a rejection', async () => {
      const onCreate = vi.fn(() => Promise.reject(new Error('nope')));
      const onValueChange = vi.fn();
      render(<Picker api={api} onCreate={onCreate} onValueChange={onValueChange} />);
      act(() => input().focus());
      type(apiName, input(), 'Broken');
      fireEvent.click(await screen.findByRole('option', { name: 'Create label "Broken"' }));
      await waitFor(() =>
        expect(
          screen
            .getAllByRole('status', { hidden: true })
            .some((status) => status.textContent?.includes('Could not create label "Broken"'))
        ).toBe(true)
      );
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('cancels silently when onCreate returns nothing', async () => {
      const onCreate = vi.fn(() => null);
      const onValueChange = vi.fn();
      render(<Picker api={api} onCreate={onCreate} onValueChange={onValueChange} />);
      act(() => input().focus());
      type(apiName, input(), 'Skipped');
      fireEvent.click(await screen.findByRole('option', { name: 'Create label "Skipped"' }));
      await waitFor(() => expect(onCreate).toHaveBeenCalled());
      expect(onValueChange).not.toHaveBeenCalled();
    });
  });

  it('renders a custom row through the list render function', async () => {
    render(
      <api.LabelPickerRoot options={labels}>
        <api.LabelPickerChips>
          <api.LabelPickerChipList />
          <api.LabelPickerInput aria-label="Labels" />
        </api.LabelPickerChips>
        <api.LabelPickerContent>
          <api.LabelPickerList>
            {(label) => (
              <api.LabelPickerItem key={label.id} label={label}>
                <span>Custom {label.name}</span>
              </api.LabelPickerItem>
            )}
          </api.LabelPickerList>
        </api.LabelPickerContent>
      </api.LabelPickerRoot>
    );
    act(() => input().focus());
    type(apiName, input(), 'Bu');
    const option = await screen.findByRole('option', { name: 'Custom Bug' });
    expect(within(option).getByText('Custom Bug')).toBeTruthy();
  });

  it('shows the count in the trigger and updates it after a keyboard selection', async () => {
    render(
      <api.LabelPickerRoot options={labels} presentation="trigger" defaultValue={['bug']}>
        <api.LabelPickerTrigger aria-label="Labels">
          <api.LabelPickerValue />
        </api.LabelPickerTrigger>
        <api.LabelPickerContent>
          <api.LabelPickerSearch aria-label="Search labels" />
          <api.LabelPickerList />
        </api.LabelPickerContent>
      </api.LabelPickerRoot>
    );
    const triggerRole = apiName === 'aria' ? 'button' : 'combobox';
    const trigger = screen.getByRole(triggerRole, { name: /Labels/ });
    expect(within(trigger).getByText('1 selected')).toBeTruthy();
    act(() => trigger.focus());
    if (apiName !== 'aria') fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    fireEvent.keyDown(trigger, { key: 'Enter', code: 'Enter' });
    fireEvent.keyUp(trigger, { key: 'Enter', code: 'Enter' });
    await screen.findByRole('listbox');
    const search = screen.getByRole(apiName === 'aria' ? 'searchbox' : 'combobox', {
      name: 'Search labels',
    });
    type(apiName, search, 'Fea');
    await screen.findByRole('option', { name: /^Feature/ });
    fireEvent.keyDown(search, { key: 'ArrowDown' });
    fireEvent.keyDown(search, { key: 'Enter' });
    await waitFor(() =>
      expect(
        within(screen.getByRole(triggerRole, { name: /Labels/, hidden: true })).getByText(
          '2 selected'
        )
      ).toBeTruthy()
    );
  });

  it('renders a read-only badge on the server without a root or context', () => {
    const html = toMarkup(
      <>
        <api.LabelBadge label={labels[0]!} />
        <api.LabelBadge label={labels[2]!} />
      </>
    );
    expect(html).toContain('data-slot="label-picker-badge"');
    expect(html).toContain('Bug');
    expect(html).toContain('bg-destructive');
    // A hex color has no class, so the server badge carries it in an inline style (blocked by a
    // strict CSP, which is documented); a palette color does not.
    expect(html).not.toContain('--label-color:var(');
    expect(html).toContain('--label-color:#00aa00');
    expect(html).toContain('aria-hidden="true"');
  });

  it('clears the selection', () => {
    const onValueChange = vi.fn();
    render(
      <Picker api={api} defaultValue={['bug']} onValueChange={onValueChange}>
        <api.LabelPickerClear />
      </Picker>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Clear labels' }));
    expect(onValueChange).toHaveBeenCalledWith([]);
  });
});

describe('nextLabelColor', () => {
  const tokens = defaultLabelPalette.map((entry) => entry.token);

  it('starts with the first palette color', () => {
    expect(nextLabelColor([])).toEqual({ token: tokens[0] });
  });

  it('takes the first color no label uses', () => {
    expect(nextLabelColor([{ color: { token: tokens[0]! } }, { color: { hex: '#fff' } }])).toEqual({
      token: tokens[1],
    });
  });

  it('goes round-robin once every color is used', () => {
    const used = tokens.map((token) => ({ color: { token } }));
    expect(nextLabelColor(used)).toEqual({ token: tokens[0] });
    expect(nextLabelColor([...used, { color: { token: 'chart-2' } }])).toEqual({
      token: tokens[1],
    });
  });

  it('is deterministic and falls back to the first token without a palette', () => {
    const state = [{ color: { token: 'destructive' } }];
    expect(nextLabelColor(state)).toEqual(nextLabelColor(state));
    expect(nextLabelColor(state, [])).toEqual({ token: 'chart-1' });
  });
});

describe.each([
  ['base', Base],
  ['radix', Radix],
  ['aria', Aria],
] as const)('label colors without an inline style %s', (_name, api) => {
  it('renders a palette color of a LabelBadge as a class and no style attribute', () => {
    const html = toMarkup(
      <api.LabelBadge
        label={{ name: 'Bug', color: { token: 'chart-1' } }}
        palette={defaultLabelPalette}
      />
    );
    expect(html).toContain('bg-chart-1');
    expect(html).not.toContain('style=');
  });

  it('renders the picker, its chips and its color swatches without a color style', () => {
    const html = toMarkup(
      <Picker api={api} defaultValue={['bug', 'feature']}>
        <api.LabelColorPicker defaultValue={{ token: 'chart-3' }} />
      </Picker>
    );
    expect(html).toContain('bg-chart-1');
    expect(html).toContain('bg-chart-3');
    expect(html).not.toContain('--label-color:');
  });

  it('sets a hex color through the CSSOM, never in the markup', () => {
    expect(toMarkup(<api.LabelSwatch color={{ hex: '#00aa00' }} />)).not.toContain(
      '--label-color:'
    );
    render(<api.LabelSwatch color={{ hex: '#00aa00' }} />);
    const [swatch] = swatches();
    expect(swatch!.getAttribute('style')).toContain('--label-color: #00aa00');
  });

  it('applies a custom palette entry without a className through the CSSOM', () => {
    render(
      <api.LabelColorPicker
        defaultValue={{ token: 'mine' }}
        palette={[
          { token: 'mine', name: 'Mine', color: 'rebeccapurple' },
          { token: 'classy', name: 'Classy', color: 'red', className: 'bg-red-500' },
        ]}
      />
    );
    const markup = screen.getByRole('radiogroup').innerHTML;
    // The entry without a className gets the property through the CSSOM, the other one its class.
    expect(markup).toContain('--label-color: rebeccapurple');
    expect(markup).not.toContain('--label-color: red');
    expect(markup).toContain('bg-red-500');
  });

  it('leaves no stale --label-color when a swatch changes color or gains a class', () => {
    const { rerender } = render(<api.LabelSwatch color={{ hex: '#123456' }} />);
    const dot = () => swatches()[0]!;
    expect(dot().style.getPropertyValue('--label-color')).toBe('#123456');
    rerender(<api.LabelSwatch color={{ hex: '#abcdef' }} />);
    expect(dot().style.getPropertyValue('--label-color')).toBe('#abcdef');
    rerender(<api.LabelSwatch color={{ token: 'chart-1' }} />);
    expect(dot().className).toContain('bg-chart-1');
    expect(dot().style.getPropertyValue('--label-color')).toBe('');
    expect(dot().getAttribute('style')).toBeNull();
  });

  it('leaves no stale --label-color when a classless palette entry gains a class', () => {
    const classless = [{ token: 'mine', name: 'Mine', color: 'rebeccapurple' }];
    const classed = [{ ...classless[0]!, className: 'bg-red-500' }];
    const { rerender } = render(
      <api.LabelColorPicker defaultValue={{ token: 'mine' }} palette={classless} />
    );
    const group = () => screen.getByRole('radiogroup').innerHTML;
    expect(group()).toContain('--label-color: rebeccapurple');
    rerender(<api.LabelColorPicker defaultValue={{ token: 'mine' }} palette={classed} />);
    expect(group()).toContain('bg-red-500');
    expect(group()).not.toContain('--label-color');
  });

  it('treats an empty className as no class in the swatch, the radios and the badge', () => {
    render(
      <api.LabelColorPicker
        defaultValue={{ token: 'mine' }}
        palette={[{ token: 'mine', name: 'Mine', color: 'green', className: '  ' }]}
      />
    );
    expect(screen.getByRole('radiogroup').innerHTML).toContain('--label-color: green');
    expect(screen.getByRole('radiogroup').innerHTML).toContain('bg-(--label-color)');
    const html = toMarkup(
      <api.LabelBadge
        label={{ name: 'M', color: { token: 'mine' } }}
        palette={[{ token: 'mine', name: 'Mine', color: 'green', className: '' }]}
      />
    );
    expect(html).toContain('--label-color:green');
    expect(html).toContain('bg-(--label-color)');
  });

  it('forwards the ref of a swatch and clears it on unmount', () => {
    const ref = createRef<HTMLSpanElement>();
    const { unmount } = render(<api.LabelSwatch ref={ref} color={{ token: 'chart-1' }} />);
    expect(ref.current).toBe(swatches()[0]);
    const hexRef = createRef<HTMLSpanElement>();
    render(<api.LabelSwatch ref={hexRef} color={{ hex: '#00aa00' }} />);
    expect(hexRef.current?.style.getPropertyValue('--label-color')).toBe('#00aa00');
    unmount();
    expect(ref.current).toBeNull();
  });

  it('attaches a memoized callback ref once, without a render loop', () => {
    const attached = vi.fn();
    function Probe() {
      const [count, setCount] = useState(0);
      const ref = useCallback((node: HTMLSpanElement | null) => {
        if (node) {
          attached();
          setCount((value) => value + 1);
        }
      }, []);
      return (
        <>
          <api.LabelSwatch ref={ref} color={{ token: 'chart-1' }} />
          <output>{count}</output>
        </>
      );
    }
    const { rerender } = render(<Probe />);
    rerender(<Probe />);
    expect(attached).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status').textContent).toBe('1');
  });

  it('keeps the consumer ref attached while the color changes', () => {
    const attached = vi.fn();
    const ref = (node: HTMLSpanElement | null) => {
      if (node) attached();
    };
    const stable = ref;
    const { rerender } = render(<api.LabelSwatch ref={stable} color={{ hex: '#111111' }} />);
    rerender(<api.LabelSwatch ref={stable} color={{ hex: '#222222' }} />);
    rerender(<api.LabelSwatch ref={stable} color={{ token: 'chart-2' }} />);
    expect(attached).toHaveBeenCalledTimes(1);
  });

  it('leaves no color property when a client-rendered badge gains a class', () => {
    const palette = [{ token: 'mine', name: 'Mine', color: 'green' }];
    const { rerender } = render(
      <api.LabelBadge label={{ name: 'M', color: { token: 'mine' } }} palette={palette} />
    );
    expect(swatches()[0]!.style.getPropertyValue('--label-color')).toBe('green');
    rerender(
      <api.LabelBadge
        label={{ name: 'M', color: { token: 'mine' } }}
        palette={[{ ...palette[0]!, className: 'bg-red-500' }]}
      />
    );
    // React may keep an empty style attribute here; the property itself must be gone.
    expect(swatches()[0]!.style.getPropertyValue('--label-color')).toBe('');
    expect(swatches()[0]!.className).toContain('bg-red-500');
  });
});
