import { act, configure, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import * as Aria from '@/registry/bases/aria/multi-select/multi-select';
import * as Base from '@/registry/bases/base/multi-select/multi-select';
import * as Radix from '@/registry/bases/radix/multi-select/multi-select';

configure({ asyncUtilTimeout: 4000 });

type Api = typeof Base | typeof Aria;
const wait = (ms: number) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));
const options = [{ value: 'design', label: 'Design' }];

// A controlled parent: the selection is accepted after `delay`, and the text is controlled too.
function Controlled({
  api,
  delay = 0,
  onQueryChange,
}: {
  api: Api;
  delay?: number;
  onQueryChange?: (next: string, setQuery: (next: string) => void) => void;
}) {
  const [value, setValue] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  return (
    <>
      <api.MultiSelect
        aria-label="Tags"
        options={options}
        value={value}
        onValueChange={(next) => {
          if (delay === 0) setValue(next as string[]);
          else setTimeout(() => setValue(next as string[]), delay);
        }}
        inputValue={query}
        onInputValueChange={(next) => {
          setQuery(next);
          onQueryChange?.(next, setQuery);
        }}
        onCreate={(text) => ({ value: text, label: text })}
        freeTags
      />
      <button type="button" onClick={() => setQuery('')}>
        Reset text
      </button>
    </>
  );
}

describe.each([
  ['base', Base],
  ['radix', Radix],
  ['aria', Aria],
])('multi-select stale commits (%s)', (name, api) => {
  const input = () => screen.getByRole('combobox', { name: 'Tags' }) as HTMLInputElement;
  const type = (value: string) =>
    name === 'aria'
      ? fireEvent.change(input(), { target: { value } })
      : fireEvent.input(input(), { target: { value }, inputType: 'insertText' });

  it('keeps newer text typed before a delayed free tag is accepted', async () => {
    render(<Controlled api={api as Api} delay={150} />);
    act(() => input().focus());
    type('seed');
    fireEvent.keyDown(input(), { key: 'Enter' });
    await wait(10);
    type('Next');
    await screen.findByRole('button', { name: 'Remove seed', hidden: true });
    await wait(50);
    expect(input().value).toBe('Next');
  });

  it('clears the text once a free tag is accepted and nothing was typed meanwhile', async () => {
    render(<Controlled api={api as Api} delay={50} />);
    act(() => input().focus());
    type('seed');
    fireEvent.keyDown(input(), { key: 'Enter' });
    await screen.findByRole('button', { name: 'Remove seed', hidden: true });
    await waitFor(() => expect(input().value).toBe(''));
  });

  it('keeps a query set after the Create clear when the close completes', async () => {
    render(
      <Controlled
        api={api as Api}
        onQueryChange={(next, setQuery) => {
          if (next === '') queueMicrotask(() => setQuery('Next'));
        }}
      />
    );
    act(() => input().focus());
    type('Plum');
    fireEvent.click(await screen.findByRole('option', { name: 'Create "Plum"' }));
    await screen.findByRole('button', { name: 'Remove Plum', hidden: true });
    await wait(100);
    expect(input().value).toBe('Next');
  });

  it('still clears when the user deletes the text', async () => {
    render(<Controlled api={api as Api} />);
    act(() => input().focus());
    type('Plum');
    fireEvent.click(await screen.findByRole('option', { name: 'Create "Plum"' }));
    await screen.findByRole('button', { name: 'Remove Plum', hidden: true });
    await waitFor(() => expect(input().value).toBe(''));
    type('abc');
    expect(input().value).toBe('abc');
    type('');
    expect(input().value).toBe('');
  });

  it('still clears when the parent resets the text', async () => {
    render(<Controlled api={api as Api} />);
    act(() => input().focus());
    type('abc');
    expect(input().value).toBe('abc');
    fireEvent.click(screen.getByText('Reset text'));
    await waitFor(() => expect(input().value).toBe(''));
  });
});
