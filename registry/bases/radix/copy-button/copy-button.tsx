'use client';

import { cn } from 'cn';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';

import { Button } from '@/registry/bases/radix/ui/button';
import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';
import { iconSwapVariants } from '@/registry/shared/lib/icon-swap';

type CopyButtonLabels = {
  /** Accessible name of an icon-only button. */
  copy: string;
  /** Live region message after the value was copied. */
  copied: string;
  /** Live region message when copying failed. */
  failed: string;
};

type CopyStatus = 'idle' | 'copied' | 'failed';

const defaultLabels: CopyButtonLabels = {
  copy: 'Copy',
  copied: 'Copied',
  failed: 'Copy failed',
};

type CopyButtonProps = Omit<ComponentProps<typeof Button>, 'onClick' | 'children' | 'value'> & {
  /** Text to copy, or a function that returns it (optionally asynchronously) when pressed. */
  value: string | (() => string | Promise<string>);
  /** Visible content next to the icon. Without it the button is icon-only. */
  children?: ReactNode;
  /** Milliseconds before the copied or failed state returns to idle. */
  timeout?: number;
  /** Overrides for the accessible name and the announcements. */
  labels?: Partial<CopyButtonLabels>;
  /** Icon shown while idle. */
  icon?: ReactNode;
  /** Icon shown after a successful copy. */
  copiedIcon?: ReactNode;
  /** Icon shown after a failed copy. */
  failedIcon?: ReactNode;
  /** Icon swap animation: `auto` respects reduced motion, `always` ignores it, `none` disables it. */
  animation?: 'auto' | 'always' | 'none';
  /** Called with the copied text after it reached the clipboard. */
  onCopy?: (value: string) => void;
  /** Called with the error when resolving the value or writing to the clipboard fails. */
  onError?: (error: unknown) => void;
};

function SwapIcon({
  animation,
  isShown,
  children,
}: {
  animation: 'auto' | 'always' | 'none';
  isShown: boolean;
  children: ReactNode;
}) {
  return (
    <span
      data-slot="copy-button-icon"
      className={cn(
        'flex items-center justify-center',
        iconSwapVariants({ animation, state: isShown ? 'shown' : 'hidden' })
      )}
    >
      {children}
    </span>
  );
}

function CopyButton({
  value,
  children,
  timeout = 2000,
  labels,
  icon,
  copiedIcon,
  failedIcon,
  animation = 'auto',
  onCopy,
  onError,
  variant = 'outline',
  size,
  'aria-label': ariaLabel,
  ...props
}: CopyButtonProps) {
  const text = {
    copy: labels?.copy ?? defaultLabels.copy,
    copied: labels?.copied ?? defaultLabels.copied,
    failed: labels?.failed ?? defaultLabels.failed,
  };
  const [status, setStatus] = useState<CopyStatus>('idle');
  const [announcement, setAnnouncement] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  function settle(next: CopyStatus, message: string) {
    setStatus(next);
    setAnnouncement(message);
    timer.current = setTimeout(() => {
      setStatus('idle');
      setAnnouncement('');
    }, timeout);
  }

  async function copy() {
    clearTimeout(timer.current);
    setStatus('idle');
    setAnnouncement('');
    let resolved: string;
    try {
      resolved = typeof value === 'function' ? await value() : value;
      await navigator.clipboard.writeText(resolved);
    } catch (error) {
      if (mounted.current) settle('failed', text.failed);
      onError?.(error);
      return;
    }
    if (mounted.current) settle('copied', text.copied);
    onCopy?.(resolved);
  }

  const icons: [CopyStatus, ReactNode][] = [
    [
      'idle',
      icon ?? (
        <IconPlaceholder
          lucide="CopyIcon"
          tabler="IconCopy"
          hugeicons="Copy01Icon"
          phosphor="CopyIcon"
          remixicon="RiFileCopyLine"
        />
      ),
    ],
    [
      'copied',
      copiedIcon ?? (
        <IconPlaceholder
          lucide="CheckIcon"
          tabler="IconCheck"
          hugeicons="Tick02Icon"
          phosphor="CheckIcon"
          remixicon="RiCheckLine"
        />
      ),
    ],
    [
      'failed',
      failedIcon ?? (
        <IconPlaceholder
          lucide="XIcon"
          tabler="IconX"
          hugeicons="Cancel01Icon"
          phosphor="XIcon"
          remixicon="RiCloseLine"
        />
      ),
    ],
  ];

  return (
    <>
      <Button
        data-slot="copy-button"
        data-state={status}
        type="button"
        variant={variant}
        size={size ?? (children ? 'default' : 'icon')}
        aria-label={children ? ariaLabel : (ariaLabel ?? text.copy)}
        onClick={() => void copy()}
        {...props}
      >
        <span data-slot="copy-button-icons" aria-hidden="true" className="grid place-items-center">
          {icons.map(([key, node]) => (
            <SwapIcon key={key} animation={animation} isShown={status === key}>
              {node}
            </SwapIcon>
          ))}
        </span>
        {children}
      </Button>
      <span data-slot="copy-button-status" role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </>
  );
}

export { CopyButton, type CopyButtonLabels, type CopyButtonProps };
