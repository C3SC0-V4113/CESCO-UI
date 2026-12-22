'use client';

import { cn } from 'cn';
import { type ComponentProps, type ReactNode } from 'react';

import { Alert, AlertDescription } from '@/registry/bases/radix/ui/alert';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/registry/bases/radix/ui/alert-dialog';
import { Button } from '@/registry/bases/radix/ui/button';
import {
  ConfirmContext,
  ConfirmDialogContext,
  useConfirmContext,
  useConfirmController,
  useConfirmDialogContext,
  useConfirmDialogRoot,
  useConfirmHost,
  type ConfirmBody,
  type ConfirmBodyState,
  type ConfirmDefaults,
  type ConfirmDialogRootOptions,
  type ConfirmOptions,
  type ConfirmRequest,
  type ConfirmResult,
  type ConfirmVariant,
} from '@/registry/shared/components/confirm-dialog';
import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';

type ConfirmDialogProps = Omit<
  ComponentProps<typeof AlertDialog>,
  'open' | 'defaultOpen' | 'onOpenChange' | 'children'
> &
  ConfirmDialogRootOptions & { children?: ReactNode };

function ConfirmDialog({
  open,
  defaultOpen,
  onOpenChange,
  errorMessage,
  pendingLabel,
  children,
  ...props
}: ConfirmDialogProps) {
  const root = useConfirmDialogRoot({
    open,
    defaultOpen,
    onOpenChange,
    errorMessage,
    pendingLabel,
  });

  return (
    <ConfirmDialogContext value={root.context}>
      <AlertDialog
        data-slot="confirm-dialog"
        {...props}
        open={root.open}
        onOpenChange={root.onOpenChange}
      >
        {children}
      </AlertDialog>
    </ConfirmDialogContext>
  );
}

function ConfirmDialogTrigger({
  variant = 'outline',
  size,
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof Button>, 'asChild'>) {
  return (
    <AlertDialogTrigger asChild>
      <Button
        data-slot="confirm-dialog-trigger"
        variant={variant}
        size={size}
        className={className}
        {...props}
      >
        {children}
      </Button>
    </AlertDialogTrigger>
  );
}

function ConfirmDialogContent({ children, ...props }: ComponentProps<typeof AlertDialogContent>) {
  const { pending, pendingLabel } = useConfirmDialogContext();

  return (
    <AlertDialogContent
      data-slot="confirm-dialog-content"
      aria-busy={pending || undefined}
      {...props}
    >
      {children}
      <span data-slot="confirm-dialog-status" role="status" className="sr-only">
        {pending ? pendingLabel : ''}
      </span>
    </AlertDialogContent>
  );
}

function ConfirmDialogHeader(props: ComponentProps<typeof AlertDialogHeader>) {
  return <AlertDialogHeader data-slot="confirm-dialog-header" {...props} />;
}

function ConfirmDialogTitle(props: ComponentProps<typeof AlertDialogTitle>) {
  return <AlertDialogTitle data-slot="confirm-dialog-title" {...props} />;
}

function ConfirmDialogDescription(props: ComponentProps<typeof AlertDialogDescription>) {
  return <AlertDialogDescription data-slot="confirm-dialog-description" {...props} />;
}

type ConfirmDialogBodyProps = Omit<ComponentProps<'fieldset'>, 'children'> & {
  children?: ReactNode | ((state: ConfirmBodyState) => ReactNode);
};

/** Slot for extra content, such as a reason field. Its controls are disabled while pending. */
function ConfirmDialogBody({ className, children, ...props }: ConfirmDialogBodyProps) {
  const { pending } = useConfirmDialogContext();

  return (
    <fieldset
      data-slot="confirm-dialog-body"
      disabled={pending}
      className={cn('m-0 min-w-0 border-0 p-0', className)}
      {...props}
    >
      {typeof children === 'function' ? children({ pending }) : children}
    </fieldset>
  );
}

/** Inline alert with the message of the last rejected `onConfirm`. Renders nothing otherwise. */
function ConfirmDialogError({ className, ...props }: ComponentProps<typeof Alert>) {
  const { error } = useConfirmDialogContext();
  if (!error) return null;

  return (
    <Alert data-slot="confirm-dialog-error" variant="destructive" className={className} {...props}>
      <IconPlaceholder
        lucide="CircleAlertIcon"
        tabler="IconAlertCircle"
        hugeicons="AlertCircleIcon"
        phosphor="WarningCircleIcon"
        remixicon="RiErrorWarningLine"
      />
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  );
}

function ConfirmDialogFooter(props: ComponentProps<typeof AlertDialogFooter>) {
  return <AlertDialogFooter data-slot="confirm-dialog-footer" {...props} />;
}

function ConfirmDialogCancel({ className, ...props }: ComponentProps<typeof AlertDialogCancel>) {
  const { pending } = useConfirmDialogContext();

  return (
    <AlertDialogCancel
      data-slot="confirm-dialog-cancel"
      aria-disabled={pending || undefined}
      className={cn('aria-disabled:pointer-events-none aria-disabled:opacity-50', className)}
      {...props}
    />
  );
}

type ConfirmDialogActionProps = Omit<
  ComponentProps<typeof Button>,
  'children' | 'variant' | 'onClick' | 'asChild'
> & {
  variant?: ConfirmVariant;
  children?: ReactNode;
  /** Runs when the action is pressed. Reject to show an inline error, or return `false` to stay open. */
  onConfirm?: () => ConfirmResult;
};

function ConfirmDialogAction({
  variant = 'default',
  onConfirm,
  className,
  children,
  ...props
}: ConfirmDialogActionProps) {
  const { pending, run } = useConfirmDialogContext();

  return (
    <Button
      data-slot="confirm-dialog-action"
      variant={variant}
      {...props}
      aria-disabled={pending || undefined}
      aria-busy={pending || undefined}
      className={cn('aria-disabled:pointer-events-none aria-disabled:opacity-50', className)}
      onClick={() => void run(onConfirm)}
    >
      {pending ? (
        <IconPlaceholder
          data-slot="confirm-dialog-spinner"
          lucide="Loader2Icon"
          tabler="IconLoader"
          hugeicons="Loading03Icon"
          phosphor="SpinnerIcon"
          remixicon="RiLoaderLine"
          aria-hidden="true"
          className="motion-safe:animate-spin"
        />
      ) : null}
      {children}
    </Button>
  );
}

function RequestHeading({ request }: { request: ConfirmRequest }) {
  return (
    <ConfirmDialogHeader>
      <ConfirmDialogTitle>{request.title}</ConfirmDialogTitle>
      {request.description ? (
        <ConfirmDialogDescription>{request.description}</ConfirmDialogDescription>
      ) : null}
    </ConfirmDialogHeader>
  );
}

function RequestBody({ body }: { body: ConfirmBody | undefined }) {
  return (
    <>
      {body ? <ConfirmDialogBody>{body}</ConfirmDialogBody> : null}
      <ConfirmDialogError />
    </>
  );
}

function RequestButtons({
  options,
  onConfirm,
}: {
  options: NonNullable<ReturnType<typeof useConfirmHost>>['options'];
  onConfirm: () => ConfirmResult;
}) {
  return (
    <ConfirmDialogFooter>
      <ConfirmDialogCancel>{options.cancelLabel}</ConfirmDialogCancel>
      <ConfirmDialogAction variant={options.variant} onConfirm={onConfirm}>
        {options.confirmLabel}
      </ConfirmDialogAction>
    </ConfirmDialogFooter>
  );
}

function ConfirmDialogHost({
  controller,
}: {
  controller: ReturnType<typeof useConfirmController>;
}) {
  const host = useConfirmHost(controller);
  if (!host) return null;
  const { request, options } = host;

  return (
    <ConfirmDialog
      key={request.id}
      open={host.open}
      onOpenChange={host.onOpenChange}
      errorMessage={options.errorMessage}
      pendingLabel={options.pendingLabel}
    >
      <ConfirmDialogContent
        {...(request.description ? {} : { 'aria-describedby': undefined })}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          host.restoreFocus();
        }}
      >
        <RequestHeading request={request} />
        <RequestBody body={request.body} />
        <RequestButtons options={options} onConfirm={host.onConfirm} />
      </ConfirmDialogContent>
    </ConfirmDialog>
  );
}

/**
 * Imperative confirmations without a provider. Render `dialog` once in the component that calls
 * `confirm`. Concurrent calls are queued and resolve in order.
 */
function useConfirm(defaults?: ConfirmDefaults) {
  const controller = useConfirmController(defaults);
  const dialog = <ConfirmDialogHost controller={controller} />;

  return { confirm: controller.confirm, dialog };
}

type ConfirmProviderProps = ConfirmDefaults & { children: ReactNode };

/** Makes `confirm` available app-wide through `useConfirmContext`. Renders the dialog itself. */
function ConfirmProvider({ children, ...defaults }: ConfirmProviderProps) {
  const { confirm, dialog } = useConfirm(defaults);

  return (
    <ConfirmContext value={confirm}>
      {children}
      {dialog}
    </ConfirmContext>
  );
}

export {
  ConfirmDialog,
  ConfirmDialogAction,
  ConfirmDialogBody,
  ConfirmDialogCancel,
  ConfirmDialogContent,
  ConfirmDialogDescription,
  ConfirmDialogError,
  ConfirmDialogFooter,
  ConfirmDialogHeader,
  ConfirmDialogTitle,
  ConfirmDialogTrigger,
  ConfirmProvider,
  useConfirm,
  useConfirmContext,
};
export type {
  ConfirmBody,
  ConfirmDefaults,
  ConfirmDialogActionProps,
  ConfirmDialogProps,
  ConfirmOptions,
  ConfirmResult,
  ConfirmVariant,
};
