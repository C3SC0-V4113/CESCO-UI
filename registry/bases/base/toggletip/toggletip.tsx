'use client';

import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';
import { cn } from 'cn';
import { type ComponentProps, type ReactNode } from 'react';

import { Button } from '@/registry/bases/base/ui/button';
import {
  TOGGLETIP_CONTENT_CLASSNAME,
  ToggletipRoot,
  ToggletipStatus,
  useToggletipContext,
  useToggletipPanel,
  type ToggletipRootProps,
} from '@/registry/shared/components/toggletip';
import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';

export { useToggletip } from '@/registry/shared/components/toggletip';
export type { ToggletipRootProps } from '@/registry/shared/components/toggletip';

const ignoreOpenChange = () => {};

// The shared state owns every open and close; the primitive only renders and positions.
// Base UI's Popover is not used on purpose: it manages focus (guards that send Tab into the
// panel), and a text-only toggletip must never take focus. The Tooltip popup renders and
// positions the same panel without a trigger, focus manager or dialog role.
function PanelBridge({ children }: { children: ReactNode }) {
  const { open } = useToggletipContext();
  return (
    <TooltipPrimitive.Root open={open} onOpenChange={ignoreOpenChange}>
      {children}
    </TooltipPrimitive.Root>
  );
}

function Toggletip({ children, ...props }: ToggletipRootProps) {
  return (
    <ToggletipRoot {...props}>
      <PanelBridge>{children}</PanelBridge>
    </ToggletipRoot>
  );
}

type ToggletipTriggerProps = Omit<ComponentProps<typeof Button>, 'render' | 'disabled'> & {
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
  ...props
}: ToggletipTriggerProps) {
  const { setTriggerElement, disabled: rootDisabled } = useToggletipContext();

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
        disabled={rootDisabled}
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

type ToggletipContentProps = Omit<TooltipPrimitive.Popup.Props, 'initialFocus' | 'finalFocus'> &
  Pick<TooltipPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'side' | 'sideOffset'> & {
    /** Plain-text message sent to the live region. Defaults to the text of the content. */
    announcement?: string;
  };

function ToggletipContent({
  className,
  announcement,
  side = 'top',
  align = 'center',
  sideOffset = 8,
  alignOffset = 0,
  ...props
}: ToggletipContentProps) {
  const { triggerRef } = useToggletipContext();
  const setPanelElement = useToggletipPanel(announcement);

  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner
        anchor={triggerRef}
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionPadding={8}
        className="isolate z-50"
      >
        <TooltipPrimitive.Popup
          ref={setPanelElement}
          data-slot="toggletip-content"
          tabIndex={undefined}
          className={cn(
            'z-50 flex origin-(--transform-origin) flex-col gap-2.5 rounded-lg bg-popover p-2.5 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
            TOGGLETIP_CONTENT_CLASSNAME,
            className
          )}
          {...props}
        />
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  );
}

export { Toggletip, ToggletipContent, ToggletipTrigger };
export type { ToggletipContentProps, ToggletipTriggerProps };
