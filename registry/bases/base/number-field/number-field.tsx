'use client';

import { NumberField as NumberFieldPrimitive } from '@base-ui/react/number-field';
import { cn } from 'cn';
import { useId, type ComponentProps, type ReactNode, type Ref } from 'react';

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/registry/bases/base/ui/input-group';
import {
  NumberFieldContextProvider,
  NumberFieldLiveRegion,
  useAddonRegistration,
  useFormReset,
  useNumberFieldContext,
  useNumberFieldCore,
  type NumberFieldCoreProps,
} from '@/registry/shared/components/number-field';
import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';
import {
  interpretPaste,
  mergeDescribedBy,
  resolveCommit,
  stepValue,
  writeInputText,
} from '@/registry/shared/lib/number-field-utils';
import { parseNumberText } from '@/registry/shared/lib/number-format';

export type { NumberFieldCoreProps } from '@/registry/shared/components/number-field';

type NumberFieldProps = NumberFieldCoreProps & {
  'data-slot'?: string;
  className?: string;
  /** Parts of the field. Defaults to a group with an input. */
  children?: ReactNode;
  /** Attributes of the default input, such as `aria-label`, `aria-invalid` and `aria-describedby`. */
  inputProps?: NumberFieldInputProps;
};

const STEP_REASONS = new Set(['keyboard', 'increment-press', 'decrement-press', 'wheel', 'scrub']);

function NumberField({
  'data-slot': dataSlot = 'number-field',
  className,
  children,
  inputProps,
  ...props
}: NumberFieldProps) {
  const { context, announcement } = useNumberFieldCore(props);
  const { value, setValue, stepAmount } = context;
  // Remounting the primitive re-reads the formatted text, which it will not do while the input is dirty.
  useFormReset(context.inputRef, () => {
    setValue(context.defaultValue);
    context.resync();
  });

  return (
    <NumberFieldContextProvider value={context}>
      <NumberFieldPrimitive.Root
        key={context.syncKey}
        data-slot={dataSlot}
        value={value}
        onValueChange={(next, details) => {
          setValue(next);
          if (STEP_REASONS.has(details.reason)) {
            context.markCommitted(next);
            context.announceValue(next);
          }
        }}
        min={context.min}
        max={context.max}
        step={props.step ?? (context.info.percent ? 0.01 : 'any')}
        smallStep={stepAmount}
        largeStep={stepAmount * 10}
        locale={context.locale}
        format={context.formatOptions}
        allowOutOfRange={!context.clampOnBlur}
        allowWheelScrub={context.allowWheel}
        disabled={context.disabled}
        readOnly={context.readOnly}
        required={context.required}
        name={context.name}
        form={context.form}
        id={context.id}
        className={cn('w-full', className)}
      >
        {children ?? (
          <NumberFieldGroup>
            <NumberFieldInput {...inputProps} />
          </NumberFieldGroup>
        )}
        <NumberFieldLiveRegion announcement={announcement} />
      </NumberFieldPrimitive.Root>
    </NumberFieldContextProvider>
  );
}

function NumberFieldGroup({ className, ...props }: ComponentProps<typeof InputGroup>) {
  return (
    <NumberFieldPrimitive.Group
      render={<InputGroup className={className} />}
      {...(props as Record<string, unknown>)}
    />
  );
}

type NumberFieldInputProps = Omit<ComponentProps<typeof NumberFieldPrimitive.Input>, 'ref'> & {
  ref?: Ref<HTMLInputElement>;
};

function NumberFieldInput({
  ref,
  onPaste,
  onKeyDown,
  onBlur,
  onFocus,
  'aria-describedby': ariaDescribedBy,
  ...props
}: NumberFieldInputProps) {
  const context = useNumberFieldContext();
  const setRefs = (node: HTMLInputElement | null) => {
    context.setInputNode(node);
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  return (
    <NumberFieldPrimitive.Input
      ref={setRefs}
      render={<InputGroupInput />}
      aria-roledescription={context.roleDescription}
      aria-describedby={mergeDescribedBy(ariaDescribedBy, context.describedBy)}
      onPaste={(event) => {
        onPaste?.(event);
        if (event.defaultPrevented || context.readOnly || context.disabled) return;
        // The primitive deletes every group separator, which turns "1,234.50" into 1.2345 in es-ES.
        event.preventBaseUIHandler();
        event.preventDefault();
        const result = interpretPaste(event, context);
        if (!result.ok) {
          context.rejectPaste(event.clipboardData.getData('text/plain'));
          return;
        }
        writeInputText(event.currentTarget, result.text);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || context.readOnly || context.disabled) return;
        if (event.key !== 'PageUp' && event.key !== 'PageDown') return;
        // The primitive leaves PageUp and PageDown to the browser.
        event.preventBaseUIHandler();
        event.preventDefault();
        const typed = parseNumberText(event.currentTarget.value, context.info);
        const from = typed.kind === 'value' ? typed.value : context.value;
        const next = stepValue(from, event.key === 'PageUp' ? 1 : -1, 10, context);
        writeInputText(event.currentTarget, context.format(next));
        context.announceValue(next);
      }}
      onFocus={(event) => {
        onFocus?.(event);
        context.markCommitted(context.value);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        if (event.defaultPrevented || context.readOnly || context.disabled) return;
        const resolution = resolveCommit(event.currentTarget.value, context);
        if (resolution.action === 'value') {
          context.markCommitted(resolution.value);
          if (resolution.adjusted) context.announceValue(resolution.value);
        } else if (resolution.action === 'clear') {
          context.markCommitted(null);
        } else {
          // The primitive already emitted a lenient reading of the text on each keystroke, so the
          // last committed value is restored before the text is re-read.
          context.revertToCommitted();
        }
      }}
      {...props}
    />
  );
}

type NumberFieldStepperProps = Omit<ComponentProps<typeof InputGroupButton>, 'children'> & {
  children?: ReactNode;
};

function NumberFieldIncrement({
  'aria-label': ariaLabel = 'Increase',
  children,
  ...props
}: NumberFieldStepperProps) {
  return (
    <NumberFieldPrimitive.Increment
      data-slot="number-field-increment"
      render={<InputGroupButton variant="ghost" size="icon-sm" />}
      aria-label={ariaLabel}
      {...(props as Record<string, unknown>)}
    >
      {children ?? (
        <IconPlaceholder
          lucide="PlusIcon"
          tabler="IconPlus"
          hugeicons="Add01Icon"
          phosphor="PlusIcon"
          remixicon="RiAddLine"
        />
      )}
    </NumberFieldPrimitive.Increment>
  );
}

function NumberFieldDecrement({
  'aria-label': ariaLabel = 'Decrease',
  children,
  ...props
}: NumberFieldStepperProps) {
  return (
    <NumberFieldPrimitive.Decrement
      data-slot="number-field-decrement"
      render={<InputGroupButton variant="ghost" size="icon-sm" />}
      aria-label={ariaLabel}
      {...(props as Record<string, unknown>)}
    >
      {children ?? (
        <IconPlaceholder
          lucide="MinusIcon"
          tabler="IconMinus"
          hugeicons="MinusSignIcon"
          phosphor="MinusIcon"
          remixicon="RiSubtractLine"
        />
      )}
    </NumberFieldPrimitive.Decrement>
  );
}

/** A prefix or suffix such as a unit. The input is described by it so screen readers read the unit. */
function NumberFieldAddon({ id, ...props }: ComponentProps<typeof InputGroupAddon>) {
  const generatedId = useId();
  const addonId = id ?? generatedId;
  useAddonRegistration(addonId);
  return <InputGroupAddon id={addonId} {...props} />;
}

export {
  NumberField,
  NumberFieldAddon,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
};
export type { NumberFieldProps, NumberFieldInputProps };
