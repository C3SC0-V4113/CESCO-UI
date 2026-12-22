'use client';

import { cn } from 'cn';
import { useCallback } from 'react';

import { Button } from '@/registry/bases/aria/ui/button';
import { Popover } from '@/registry/bases/aria/ui/popover';
import {
  TOGGLETIP_CONTENT_CLASSNAME,
  ToggletipRoot,
  ToggletipStatus,
  useToggletipContext,
  useToggletipPanel,
  type ToggletipRootProps,
} from '@/registry/shared/components/toggletip';
import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';

import type * as React from 'react';

export { useToggletip } from '@/registry/shared/components/toggletip';
export type { ToggletipRootProps } from '@/registry/shared/components/toggletip';

function Toggletip(props: ToggletipRootProps) {
  return <ToggletipRoot activation="press" {...props} />;
}

type ToggletipTriggerProps = Omit<React.ComponentProps<typeof Button>, 'isDisabled'> & {
  /** Accessible name of the button. */
  label?: string;
};

function ToggletipTrigger({
  className,
  children,
  label = 'More information',
  type = 'button',
  variant = 'ghost',
  size = 'icon-xs',
  onPress,
  ...props
}: ToggletipTriggerProps) {
  const { setTriggerElement, disabled: rootDisabled, activate } = useToggletipContext();

  return (
    <>
      <Button
        ref={setTriggerElement}
        data-slot="toggletip-trigger"
        type={type}
        variant={variant}
        size={size}
        aria-label={label}
        className={cn('text-muted-foreground', className)}
        {...props}
        isDisabled={rootDisabled}
        onPress={(event) => {
          onPress?.(event);
          activate();
        }}
      >
        {children ?? (
          <IconPlaceholder
            lucide="InfoIcon"
            tabler="IconInfoCircle"
            hugeicons="InformationCircleIcon"
            phosphor="InfoIcon"
            remixicon="RiInformationLine"
          />
        )}
      </Button>
      <ToggletipStatus />
    </>
  );
}

type ToggletipContentProps = Omit<
  React.ComponentProps<typeof Popover>,
  | 'isOpen'
  | 'defaultOpen'
  | 'onOpenChange'
  | 'isNonModal'
  | 'triggerRef'
  | 'children'
  | 'placement'
  | 'offset'
  | 'crossOffset'
> & {
  /** Side of the button the panel opens on. */
  side?: 'top' | 'right' | 'bottom' | 'left';
  /** Alignment of the panel along that side. */
  align?: 'start' | 'center' | 'end';
  /** Distance in pixels between the button and the panel. */
  sideOffset?: number;
  /** Shift in pixels along the alignment axis. */
  alignOffset?: number;
  children?: React.ReactNode;
  /** Plain-text message sent to the live region. Defaults to the text of the content. */
  announcement?: string;
};

const ignoreOpenChange = () => {};

function placementOf(side: 'top' | 'right' | 'bottom' | 'left', align: 'start' | 'center' | 'end') {
  if (align === 'center') return side;
  if (side === 'top' || side === 'bottom') return `${side} ${align}` as const;
  return `${side} ${align === 'start' ? 'top' : 'bottom'}` as const;
}

function ToggletipContent({
  className,
  announcement,
  side = 'top',
  align = 'center',
  sideOffset = 8,
  alignOffset = 0,
  children,
  ...props
}: ToggletipContentProps) {
  const { open, triggerRef } = useToggletipContext();
  const setPanelElement = useToggletipPanel(announcement);
  // React Aria renders a hidden "Dismiss" button in non-modal popovers; keep it out of the
  // accessibility tree because the toggletip is dismissed by Escape and outside press.
  const hideDismissButtons = useCallback(
    (element: HTMLElement | null) => {
      setPanelElement(element);
      for (const button of element?.querySelectorAll(
        ':scope > button[tabindex="-1"], :scope > * > button[tabindex="-1"]'
      ) ?? [])
        button.setAttribute('aria-hidden', 'true');
    },
    [setPanelElement]
  );

  return (
    <Popover
      // The vendored wrapper does not type `ref`, but it spreads its props onto the React Aria
      // Popover, which accepts one. This relies on React 19 passing `ref` as a regular prop.
      {...{ ref: hideDismissButtons }}
      triggerRef={triggerRef}
      isOpen={open}
      onOpenChange={ignoreOpenChange}
      isNonModal
      placement={placementOf(side, align)}
      offset={sideOffset}
      crossOffset={alignOffset}
      data-slot="toggletip-content"
      className={cn(TOGGLETIP_CONTENT_CLASSNAME, className)}
      {...props}
    >
      {children}
    </Popover>
  );
}

export { Toggletip, ToggletipContent, ToggletipTrigger };
export type { ToggletipContentProps, ToggletipTriggerProps };
