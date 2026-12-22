import { act, configure, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  Toggletip as AriaToggletip,
  ToggletipContent as AriaContent,
  ToggletipTrigger as AriaTrigger,
} from '@/registry/bases/aria/toggletip/toggletip';
import {
  Toggletip as BaseToggletip,
  ToggletipContent as BaseContent,
  ToggletipTrigger as BaseTrigger,
} from '@/registry/bases/base/toggletip/toggletip';
import {
  Toggletip as RadixToggletip,
  ToggletipContent as RadixContent,
  ToggletipTrigger as RadixTrigger,
} from '@/registry/bases/radix/toggletip/toggletip';

import type { ToggletipRootProps } from '@/registry/shared/components/toggletip';
import type { ReactNode } from 'react';

type Parts = {
  Toggletip: (props: ToggletipRootProps) => ReactNode;
  Trigger: (props: { label?: string; children?: ReactNode }) => ReactNode;
  Content: (props: { announcement?: string; children?: ReactNode }) => ReactNode;
};

configure({ testIdAttribute: 'data-slot' });

const bases = [
  ['base', { Toggletip: BaseToggletip, Trigger: BaseTrigger, Content: BaseContent }],
  ['radix', { Toggletip: RadixToggletip, Trigger: RadixTrigger, Content: RadixContent }],
  ['aria', { Toggletip: AriaToggletip, Trigger: AriaTrigger, Content: AriaContent }],
] as [string, Parts][];

function mouse(element: Element, type: string, init: PointerEventInit = {}) {
  const event = new MouseEvent(type, {
    bubbles: type !== 'pointerenter' && type !== 'pointerleave',
    ...init,
  });
  Object.defineProperty(event, 'pointerType', { value: init.pointerType ?? 'mouse' });
  act(() => {
    element.dispatchEvent(event);
  });
}

async function flush(ms = 0) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

describe.each(bases)('%s toggletip', (_base, { Toggletip, Trigger, Content }) => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'],
    });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const setup = (props: Partial<ToggletipRootProps> = {}, label?: string) =>
    render(
      <>
        <button type="button">Elsewhere</button>
        <Toggletip {...props}>
          <Trigger label={label} />
          <Content>Helpful text</Content>
        </Toggletip>
      </>
    );
  const trigger = (name = 'More information') => screen.getByRole('button', { name });
  const panel = () => screen.queryByTestId('toggletip-content');
  const status = () => screen.getByRole('status').textContent;

  it('renders a named type=button trigger with no popup semantics', () => {
    setup();
    const button = trigger();
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('data-slot')).toBe('toggletip-trigger');
    for (const attribute of ['aria-expanded', 'aria-haspopup', 'aria-controls', 'aria-describedby'])
      expect(button.hasAttribute(attribute)).toBe(false);
    expect(screen.getByRole('status').textContent).toBe('');
    expect(panel()).toBeNull();
  });

  it('overrides the accessible name', () => {
    setup({}, 'About this field');
    expect(trigger('About this field')).toBeTruthy();
  });

  it('opens on click without moving focus, announces once and closes on the second click', async () => {
    setup();
    const button = trigger();
    button.focus();
    fireEvent.click(button);
    await flush(100);
    expect(panel()?.textContent).toBe('Helpful text');
    expect(panel()?.getAttribute('role')).toBeNull();
    expect(screen.queryAllByRole('button', { name: 'Dismiss' })).toHaveLength(0);
    expect(button).toHaveFocus();
    expect(status()).toBe('Helpful text');

    fireEvent.click(button);
    await flush(300);
    expect(status()).toBe('');
    expect(button).toHaveFocus();

    fireEvent.click(button);
    await flush(100);
    expect(status()).toBe('Helpful text');
  });

  it('uses the announcement override', async () => {
    render(
      <Toggletip>
        <Trigger />
        <Content announcement="Spoken text">
          <strong>Rich</strong> text
        </Content>
      </Toggletip>
    );
    fireEvent.click(trigger());
    await flush(100);
    expect(status()).toBe('Spoken text');
  });

  it('closes on Escape while focus is elsewhere and cancels a pending hover open', async () => {
    setup();
    fireEvent.click(trigger());
    await flush(50);
    screen.getByRole('button', { name: 'Elsewhere' }).focus();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    await flush(300);
    expect(panel()).toBeNull();

    mouse(trigger(), 'pointerenter');
    await flush(100);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    await flush(300);
    expect(panel()).toBeNull();
  });

  it('opens on mouse hover after the delay and closes after the pointer leaves', async () => {
    setup();
    const button = trigger();
    mouse(button, 'pointerenter');
    await flush(199);
    expect(panel()).toBeNull();
    await flush(10);
    expect(panel()).not.toBeNull();
    expect(status()).toBe('');

    mouse(button, 'pointerleave');
    await flush(100);
    expect(panel()).not.toBeNull();
    await flush(100);
    await flush(300);
    expect(panel()).toBeNull();
  });

  it('ignores touch hover', async () => {
    setup();
    mouse(trigger(), 'pointerenter', { pointerType: 'touch' });
    await flush(500);
    expect(panel()).toBeNull();
  });

  it('pins on click after hover and announces, and stays open when the pointer leaves', async () => {
    setup();
    const button = trigger();
    mouse(button, 'pointerenter');
    await flush(2000);
    expect(panel()).not.toBeNull();
    fireEvent.click(button);
    await flush(50);
    expect(status()).toBe('Helpful text');
    mouse(button, 'pointerleave');
    await flush(1000);
    expect(panel()).not.toBeNull();
    fireEvent.click(button);
    await flush(300);
    expect(panel()).toBeNull();
  });

  it('does not reopen after Escape until the pointer re-enters', async () => {
    setup();
    const button = trigger();
    mouse(button, 'pointerenter');
    await flush(300);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    await flush(300);
    expect(panel()).toBeNull();
    await flush(1000);
    expect(panel()).toBeNull();
    mouse(button, 'pointerleave');
    mouse(button, 'pointerenter');
    await flush(300);
    expect(panel()).not.toBeNull();
  });

  it('closes on an outside press without taking focus from its target', async () => {
    setup();
    fireEvent.click(trigger());
    await flush(50);
    const other = screen.getByRole('button', { name: 'Elsewhere' });
    mouse(other, 'pointerdown');
    other.focus();
    await flush(300);
    expect(panel()).toBeNull();
    expect(other).toHaveFocus();
  });

  it('keeps a pinned panel open while focus moves with Tab', async () => {
    setup();
    fireEvent.click(trigger());
    await flush(50);
    screen.getByRole('button', { name: 'Elsewhere' }).focus();
    await flush(300);
    expect(panel()).not.toBeNull();
  });

  it('supports defaultOpen and controlled open', async () => {
    const onOpenChange = vi.fn();
    function Controlled() {
      const [open, setOpen] = useState(false);
      return (
        <Toggletip
          open={open}
          onOpenChange={(next) => {
            onOpenChange(next);
            setOpen(next);
          }}
        >
          <Trigger />
          <Content>Controlled</Content>
        </Toggletip>
      );
    }
    const view = render(<Controlled />);
    fireEvent.click(trigger());
    await flush(50);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(panel()).not.toBeNull();
    fireEvent.click(trigger());
    await flush(300);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(panel()).toBeNull();
    view.unmount();

    render(
      <Toggletip defaultOpen>
        <Trigger />
        <Content>Initial</Content>
      </Toggletip>
    );
    await flush(50);
    expect(panel()).not.toBeNull();
  });

  it('keeps the panel closed when a controlled consumer rejects the change', async () => {
    const onOpenChange = vi.fn();
    render(
      <Toggletip open={false} onOpenChange={onOpenChange}>
        <Trigger />
        <Content>Rejected</Content>
      </Toggletip>
    );
    fireEvent.click(trigger());
    await flush(50);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(panel()).toBeNull();
  });

  it('does nothing while disabled and closes when it becomes disabled', async () => {
    const view = render(
      <Toggletip disabled>
        <Trigger />
        <Content>Hidden</Content>
      </Toggletip>
    );
    mouse(trigger(), 'pointerenter');
    await flush(500);
    expect(panel()).toBeNull();
    view.rerender(
      <Toggletip>
        <Trigger />
        <Content>Hidden</Content>
      </Toggletip>
    );
    fireEvent.click(trigger());
    await flush(50);
    expect(panel()).not.toBeNull();
    view.rerender(
      <Toggletip disabled>
        <Trigger />
        <Content>Hidden</Content>
      </Toggletip>
    );
    await flush(300);
    expect(panel()).toBeNull();
  });

  it('does not submit a surrounding form', () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Toggletip>
          <Trigger />
          <Content>In a form</Content>
        </Toggletip>
      </form>
    );
    fireEvent.click(trigger());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('clears pending timers on unmount', async () => {
    const onOpenChange = vi.fn();
    const view = setup({ onOpenChange });
    mouse(trigger(), 'pointerenter');
    view.unmount();
    await flush(1000);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('closes without calling onOpenChange when it becomes disabled', async () => {
    const onOpenChange = vi.fn();
    const view = render(
      <Toggletip defaultOpen onOpenChange={onOpenChange}>
        <Trigger />
        <Content>Text</Content>
      </Toggletip>
    );
    await flush(50);
    expect(panel()).not.toBeNull();
    view.rerender(
      <Toggletip defaultOpen disabled onOpenChange={onOpenChange}>
        <Trigger />
        <Content>Text</Content>
      </Toggletip>
    );
    await flush(300);
    expect(panel()).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('keeps the panel without focus targets: no tabindex on the panel', async () => {
    setup();
    fireEvent.click(trigger());
    await flush(50);
    expect(panel()?.hasAttribute('tabindex')).toBe(false);
  });

  it('lets Escape reach a layer opened above a pinned toggletip', async () => {
    setup();
    fireEvent.click(trigger());
    await flush(50);
    render(
      <div role="dialog" aria-label="Above">
        <button type="button">Inside</button>
      </div>
    );
    screen.getByRole('button', { name: 'Inside' }).focus();
    const seen = vi.fn();
    document.addEventListener('keydown', seen, true);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Inside' }), { key: 'Escape' });
    document.removeEventListener('keydown', seen, true);
    await flush(300);
    expect(seen).toHaveBeenCalledTimes(1);
    expect(panel()).not.toBeNull();
  });

  it('closes first when the toggletip is inside the layer that has focus', async () => {
    render(
      <div role="dialog" aria-label="Host">
        <Toggletip>
          <Trigger />
          <Content>Inside a dialog</Content>
        </Toggletip>
      </div>
    );
    fireEvent.click(trigger());
    await flush(50);
    trigger().focus();
    const seen = vi.fn();
    document.addEventListener('keydown', seen, true);
    fireEvent.keyDown(trigger(), { key: 'Escape' });
    document.removeEventListener('keydown', seen, true);
    await flush(300);
    expect(seen).not.toHaveBeenCalled();
    expect(panel()).toBeNull();
  });

  it.each([
    [
      'a native open dialog',
      <dialog key="d" open aria-label="Native">
        <button type="button">Field</button>
      </dialog>,
    ],
    [
      'a positioned listbox',
      <div key="l" role="listbox" aria-label="Options">
        <button type="button">Field</button>
      </div>,
    ],
  ])('yields Escape to %s that has focus', async (name, layer) => {
    const real = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
      const style = real(element, pseudo);
      // jsdom has no layout: report the listbox as a positioned popup.
      return name === 'a positioned listbox' && element.getAttribute('role') === 'listbox'
        ? ({ ...style, position: 'absolute' } as CSSStyleDeclaration)
        : style;
    });
    setup();
    fireEvent.click(trigger());
    await flush(50);
    render(layer);
    const field = screen.getByRole('button', { name: 'Field', hidden: true });
    field.focus();
    const seen = vi.fn();
    document.addEventListener('keydown', seen, true);
    fireEvent.keyDown(field, { key: 'Escape' });
    document.removeEventListener('keydown', seen, true);
    expect(seen).toHaveBeenCalledTimes(1);
    expect(panel()).not.toBeNull();
  });

  it('still closes on Escape when focus is in an inline listbox', async () => {
    setup();
    fireEvent.click(trigger());
    await flush(50);
    render(
      <div role="listbox" aria-label="Inline">
        <button type="button">Field</button>
      </div>
    );
    const field = screen.getByRole('button', { name: 'Field', hidden: true });
    field.focus();
    fireEvent.keyDown(field, { key: 'Escape' });
    await flush(300);
    expect(panel()).toBeNull();
  });

  it('does not swallow Escape while only a hover open is pending', async () => {
    setup();
    mouse(trigger(), 'pointerenter');
    await flush(50);
    const seen = vi.fn();
    document.addEventListener('keydown', seen, true);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    document.removeEventListener('keydown', seen, true);
    expect(seen).toHaveBeenCalledTimes(1);
    await flush(500);
    expect(panel()).toBeNull();
  });
});

describe('react aria dismiss button', () => {
  it('is rendered by the popover but hidden from the accessibility tree', async () => {
    render(
      <AriaToggletip defaultOpen>
        <AriaTrigger />
        <AriaContent>Text</AriaContent>
      </AriaToggletip>
    );
    const panel = await screen.findByTestId('toggletip-content');
    const dismiss = within(panel).getByRole('button', { hidden: true });
    expect(dismiss.getAttribute('aria-hidden')).toBe('true');
    expect(within(panel).queryByRole('button')).toBeNull();
  });
});
