'use client';

import { cn } from 'cn';
import { type ComponentProps, type ReactNode } from 'react';

import { Button } from '@/registry/bases/radix/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/registry/bases/radix/ui/popover';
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

function PopoverBridge({ children }: { children: ReactNode }) {
  const { open } = useToggletipContext();
  // The shared state owns every open and close; the primitive only renders and positions.
  return (
    <Popover open={open} onOpenChange={ignoreOpenChange}>
      {children}
    </Popover>
  );
}

function Toggletip({ children, ...props }: ToggletipRootProps) {
  return (
    <ToggletipRoot {...props}>
      <PopoverBridge>{children}</PopoverBridge>
    </ToggletipRoot>
  );
}

type ToggletipTriggerProps = Omit<ComponentProps<typeof Button>, 'asChild' | 'disabled'> & {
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
      <PopoverTrigger asChild>
        <Button
          ref={setTriggerElement}
          data-slot="toggletip-trigger"
          type={type}
          variant={variant}
          size={size}
          aria-label={label}
          aria-expanded={undefined}
          aria-haspopup={undefined}
          aria-controls={undefined}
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
      </PopoverTrigger>
      <ToggletipStatus />
    </>
  );
}

type ToggletipContentProps = Omit<
  ComponentProps<typeof PopoverContent>,
  'onOpenAutoFocus' | 'onCloseAutoFocus' | 'onEscapeKeyDown' | 'onInteractOutside'
> & {
  /** Plain-text message sent to the live region. Defaults to the text of the content. */
  announcement?: string;
};

const preventDefault = (event: Event) => event.preventDefault();

function ToggletipContent({
  className,
  announcement,
  side = 'top',
  sideOffset = 8,
  ...props
}: ToggletipContentProps) {
  const setPanelElement = useToggletipPanel(announcement);

  return (
    <PopoverContent
      ref={setPanelElement}
      data-slot="toggletip-content"
      role={undefined}
      tabIndex={undefined}
      side={side}
      sideOffset={sideOffset}
      onOpenAutoFocus={preventDefault}
      onCloseAutoFocus={preventDefault}
      onEscapeKeyDown={preventDefault}
      onInteractOutside={preventDefault}
      className={cn(TOGGLETIP_CONTENT_CLASSNAME, className)}
      {...props}
    />
  );
}

export { Toggletip, ToggletipContent, ToggletipTrigger };
export type { ToggletipContentProps, ToggletipTriggerProps };
