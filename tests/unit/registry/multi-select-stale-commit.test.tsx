import { act, configure, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import * as Aria from '@/registry/bases/aria/multi-select/multi-select';
import * as Base from '@/registry/bases/base/multi-select/multi-select';
import * as Radix from '@/registry/bases/radix/multi-select/multi-select';

configure({ asyncUtilTimeout: 4000 });

type Api = typeof Base | typeof Aria;
const wait = (ms: number) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));
const options = [{ value: 'design', label: 'Design' }];

// jsdom has no Web Animations, so Base UI would unmount in the same commit that closes the list.
// With one running animation whose end the test controls, the close completes late, as in a browser.
let finish: () => void = () => {};
const original = Object.getOwnPropertyDescriptor(Element.prototype, 'getAnimations');
const installAnimations = () => {
  const finished = new Promise<void>((resolve) => {
    finish = resolve;
  });
  Object.defineProperty(Element.prototype, 'getAnimations', {
    configurable: true,
    value: () => [
      {
        effect: { getTiming: () => ({ duration: 100, iterations: 1 }) },
        pending: false,
        finished,
        playState: 'running',
      },
    ],
  });
};
const restoreAnimations = () => {
  finish = () => {};
  if (original) Object.defineProperty(Element.prototype, 'getAnimations', original);
  else delete (Element.prototype as { getAnimations?: unknown }).getAnimations;
};
const finishAnimations = async () => {
  await act(async () => finish());
  await wait(30);
};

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
  // React Aria reads CSSTransition from real animations, which jsdom lacks, and has no late clear.
  beforeEach(() => {
    if (name !== 'aria') installAnimations();
  });
  afterEach(restoreAnimations);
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

  // The parent sets `Next` once, in response to the first clear; the primitive then reports its own
  // clear when the exit animation ends, which must not erase it.
  const setNextOnce = () => {
    let done = false;
    return (next: string, setQuery: (next: string) => void) => {
      if (next !== '' || done) return;
      done = true;
      queueMicrotask(() => setQuery('Next'));
    };
  };

  it('keeps a query set after the Create clear when the close completes', async () => {
    render(<Controlled api={api as Api} onQueryChange={setNextOnce()} />);
    act(() => input().focus());
    type('Plum');
    fireEvent.click(await screen.findByRole('option', { name: 'Create "Plum"' }));
    await screen.findByRole('button', { name: 'Remove Plum', hidden: true });
    await waitFor(() => expect(input().value).toBe('Next'));
    await finishAnimations();
    expect(input().value).toBe('Next');
  });

  it('keeps a query set after an option pick clears the text when the close completes', async () => {
    render(<Controlled api={api as Api} onQueryChange={setNextOnce()} />);
    act(() => input().focus());
    type('Des');
    fireEvent.click(await screen.findByRole('option', { name: 'Design' }));
    await screen.findByRole('button', { name: 'Remove Design', hidden: true });
    await waitFor(() => expect(input().value).toBe('Next'));
    await finishAnimations();
    expect(input().value).toBe('Next');
  });

  // Only the Base UI combobox clears its filter text when the list closes.
  it.skipIf(name === 'aria')(
    'still clears the typed filter on close after a Create settled',
    async () => {
      render(<Controlled api={api as Api} />);
      act(() => input().focus());
      type('Plum');
      fireEvent.click(await screen.findByRole('option', { name: 'Create "Plum"' }));
      await screen.findByRole('button', { name: 'Remove Plum', hidden: true });
      await finishAnimations();
      type('abc');
      expect(input().value).toBe('abc');
      fireEvent.keyDown(input(), { key: 'Escape' });
      fireEvent.blur(input());
      await finishAnimations();
      await waitFor(() => expect(input().value).toBe(''));
    }
  );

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
