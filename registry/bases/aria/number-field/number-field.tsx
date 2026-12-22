'use client';

import { cn } from 'cn';
import { useContext, useId, type ComponentProps, type ReactNode, type Ref } from 'react';
import {
  I18nProvider,
  NumberField as NumberFieldPrimitive,
  NumberFieldStateContext,
  useLocale,
} from 'react-aria-components';

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/registry/bases/aria/ui/input-group';
import {
  NumberFieldContextProvider,
  NumberFieldLiveRegion,
  useAddonRegistration,
  useInputIdRegistration,
  useNumberFieldContext,
  useNumberFieldCore,
  type NumberFieldCoreProps,
} from '@/registry/shared/components/number-field';
import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';
import {
  interpretPaste,
  mergeDescribedBy,
  stepValue,
} from '@/registry/shared/lib/number-field-utils';

export type { NumberFieldCoreProps } from '@/registry/shared/components/number-field';

type NumberFieldProps = NumberFieldCoreProps & {
  'data-slot'?: string;
  className?: string;
  /** The parts of the field: a `NumberFieldGroup` holding a `NumberFieldInput`, plus any addons or steppers. */
  children: ReactNode;
};

function NumberField({ locale, ...props }: NumberFieldProps) {
  // Only wrap when asked, so an app-level I18nProvider keeps applying.
  return locale ? (
    <I18nProvider locale={locale}>
      <NumberFieldRoot locale={locale} {...props} />
    </I18nProvider>
  ) : (
    <NumberFieldRoot {...props} />
  );
}

function NumberFieldRoot({
  'data-slot': dataSlot = 'number-field',
  className,
  children,
  roleDescription,
  ...props
}: NumberFieldProps) {
  const { locale: providerLocale } = useLocale();
  const { context, announcement } = useNumberFieldCore(props, providerLocale);
  const { value, setValue } = context;

  return (
    <NumberFieldContextProvider value={{ ...context, roleDescription: roleDescription ?? '' }}>
      <NumberFieldPrimitive
        data-slot={dataSlot}
        value={value ?? Number.NaN}
        defaultValue={context.defaultValue ?? Number.NaN}
        onChange={(next) => setValue(Number.isNaN(next) ? null : next)}
        minValue={context.min}
        maxValue={context.max}
        step={props.step}
        formatOptions={context.formatOptions}
        isWheelDisabled={!context.allowWheel}
        commitBehavior={context.clampOnBlur ? 'snap' : 'validate'}
        isDisabled={context.disabled}
        isReadOnly={context.readOnly}
        isRequired={context.required}
        name={context.name}
        form={context.form}
        id={context.id}
        className={cn('w-full', className)}
      >
        {children}
        <NumberFieldLiveRegion announcement={announcement} />
      </NumberFieldPrimitive>
    </NumberFieldContextProvider>
  );
}

function NumberFieldGroup({ className, ...props }: ComponentProps<typeof InputGroup>) {
  return <InputGroup className={className} {...props} />;
}

/**
 * Native input attributes (`id`, `aria-*`, `placeholder`, `className`, events, `ref`). The field owns
 * the value, type, input mode and range, so those props are not accepted.
 */
type NumberFieldInputProps = Omit<
  ComponentProps<typeof InputGroupInput>,
  'ref' | 'type' | 'value' | 'defaultValue' | 'inputMode' | 'min' | 'max' | 'step' | 'name'
> & {
  ref?: Ref<HTMLInputElement>;
};

function NumberFieldInput({
  ref,
  id,
  onPasteCapture,
  onKeyDownCapture,
  'aria-describedby': ariaDescribedBy,
  ...props
}: NumberFieldInputProps) {
  const context = useNumberFieldContext();
  useInputIdRegistration(id);
  const state = useContext(NumberFieldStateContext);
  const setRefs = (node: HTMLInputElement | null) => {
    context.setInputNode(node);
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  return (
    <InputGroupInput
      ref={setRefs}
      id={id ?? context.id}
      aria-roledescription={context.roleDescription || undefined}
      aria-describedby={mergeDescribedBy(ariaDescribedBy, context.describedBy)}
      onPasteCapture={(event) => {
        onPasteCapture?.(event);
        if (event.defaultPrevented || context.readOnly || context.disabled) return;
        // The primitive removes every group separator, which turns "1,234.50" into 1.2345 in es-ES,
        // and it commits without checking defaultPrevented, so the paste is taken over here.
        event.preventDefault();
        event.stopPropagation();
        const result = interpretPaste(event, context);
        if (!result.ok) {
          context.rejectPaste(event.clipboardData.getData('text/plain'));
          return;
        }
        state?.commit(result.text);
      }}
      onKeyDownCapture={(event) => {
        onKeyDownCapture?.(event);
        if (event.defaultPrevented || context.readOnly || context.disabled) return;
        if (event.key !== 'PageUp' && event.key !== 'PageDown') return;
        // The primitive steps PageUp and PageDown by one step, not a large step.
        event.preventDefault();
        event.stopPropagation();
        const next = stepValue(
          state && !Number.isNaN(state.numberValue) ? state.numberValue : context.value,
          event.key === 'PageUp' ? 1 : -1,
          10,
          context
        );
        context.setValue(next);
      }}
      {...props}
    />
  );
}

type NumberFieldStepperProps = Omit<
  ComponentProps<typeof InputGroupButton>,
  'children' | 'slot'
> & {
  children?: ReactNode;
};

function NumberFieldIncrement({ children, ...props }: NumberFieldStepperProps) {
  // The primitive points the stepper at its own id, which differs from a custom input id until the
  // input registers. `null` replaces it (`undefined` would not) and renders no attribute.
  const controlsId = useNumberFieldContext().controlsId ?? (null as unknown as undefined);
  return (
    <InputGroupButton
      data-slot="number-field-increment"
      slot="increment"
      size="icon-sm"
      aria-controls={controlsId}
      {...props}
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
    </InputGroupButton>
  );
}

function NumberFieldDecrement({ children, ...props }: NumberFieldStepperProps) {
  // The primitive points the stepper at its own id, which differs from a custom input id until the
  // input registers. `null` replaces it (`undefined` would not) and renders no attribute.
  const controlsId = useNumberFieldContext().controlsId ?? (null as unknown as undefined);
  return (
    <InputGroupButton
      data-slot="number-field-decrement"
      slot="decrement"
      size="icon-sm"
      aria-controls={controlsId}
      {...props}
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
    </InputGroupButton>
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
