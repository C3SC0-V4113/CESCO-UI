'use client';

import { cn } from 'cn';
import {
  createContext,
  useContext,
  useId,
  type ComponentProps,
  type ReactNode,
  type Ref,
} from 'react';

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/registry/bases/radix/ui/input-group';
import {
  NumberFieldContextProvider,
  NumberFieldLiveRegion,
  useAddonRegistration,
  useInputIdRegistration,
  useFormReset,
  useNumberFieldContext,
  useNumberFieldCore,
  useNumberInputEngine,
  type NumberFieldCoreProps,
} from '@/registry/shared/components/number-field';
import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';
import { mergeDescribedBy, stepValue } from '@/registry/shared/lib/number-field-utils';

export type { NumberFieldCoreProps } from '@/registry/shared/components/number-field';

type NumberFieldProps = NumberFieldCoreProps & {
  'data-slot'?: string;
  className?: string;
  /** The parts of the field: a `NumberFieldGroup` holding a `NumberFieldInput`, plus any addons or steppers. */
  children: ReactNode;
};

type Engine = ReturnType<typeof useNumberInputEngine>;
const EngineContext = createContext<Engine | null>(null);

function NumberField({
  'data-slot': dataSlot = 'number-field',
  className,
  children,
  ...props
}: NumberFieldProps) {
  const { context, announcement } = useNumberFieldCore(props);
  useFormReset(context.inputRef, () => context.setValue(context.defaultValue));

  return (
    <NumberFieldContextProvider value={context}>
      <NumberFieldEngineProvider>
        <div data-slot={dataSlot} className={cn('w-full', className)}>
          {children}
          {context.name ? (
            <input
              type="hidden"
              name={context.name}
              form={context.form}
              value={context.value == null ? '' : String(context.value)}
            />
          ) : null}
          <NumberFieldLiveRegion announcement={announcement} />
        </div>
      </NumberFieldEngineProvider>
    </NumberFieldContextProvider>
  );
}

function NumberFieldEngineProvider({ children }: { children: ReactNode }) {
  const context = useNumberFieldContext();
  const engine = useNumberInputEngine(context, {});
  return <EngineContext.Provider value={engine}>{children}</EngineContext.Provider>;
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
  onBlur,
  onFocus,
  onKeyDown,
  onChange,
  onPaste,
  'aria-describedby': ariaDescribedBy,
  ...props
}: NumberFieldInputProps) {
  const context = useNumberFieldContext();
  useInputIdRegistration(id);
  const engine = useContext(EngineContext);
  if (!engine) throw new Error('NumberFieldInput must be rendered inside <NumberField>.');
  const setRefs = (node: HTMLInputElement | null) => {
    context.setInputNode(node);
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  return (
    <InputGroupInput
      ref={setRefs}
      type="text"
      id={id ?? context.id}
      inputMode={engine.inputMode}
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      aria-roledescription={context.roleDescription}
      aria-describedby={mergeDescribedBy(ariaDescribedBy, context.describedBy)}
      disabled={context.disabled}
      readOnly={context.readOnly}
      required={context.required}
      {...props}
      value={engine.value}
      onChange={(event) => {
        onChange?.(event);
        engine.onChange(event);
      }}
      onCompositionStart={engine.onCompositionStart}
      onCompositionEnd={engine.onCompositionEnd}
      onFocus={(event) => {
        onFocus?.(event);
        engine.onFocus(event);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        engine.onBlur(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        engine.onKeyDown(event);
      }}
      onPaste={(event) => {
        onPaste?.(event);
        engine.onPaste(event);
      }}
    />
  );
}

type NumberFieldStepperProps = Omit<ComponentProps<typeof InputGroupButton>, 'children'> & {
  children?: ReactNode;
};

function useStepper(direction: 1 | -1) {
  const context = useNumberFieldContext();
  const engine = useContext(EngineContext);
  const atBound =
    context.value != null &&
    (direction === 1
      ? context.max != null && context.value >= context.max
      : context.min != null && context.value <= context.min);
  const disabled = context.disabled || context.readOnly || atBound;
  const press = () => {
    const next = stepValue(context.value, direction, 1, context);
    context.setValue(next);
    engine?.updateText(context.format(next));
    context.announceValue(next);
    context.inputRef.current?.focus();
  };
  return { disabled, press, context };
}

function NumberFieldIncrement({
  'aria-label': ariaLabel = 'Increase',
  children,
  ...props
}: NumberFieldStepperProps) {
  const { disabled, press, context } = useStepper(1);
  return (
    <InputGroupButton
      data-slot="number-field-increment"
      variant="ghost"
      size="icon-sm"
      tabIndex={-1}
      aria-label={ariaLabel}
      disabled={disabled}
      aria-controls={context.controlsId}
      {...props}
      onClick={(event) => {
        props.onClick?.(event);
        if (!event.defaultPrevented) press();
      }}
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

function NumberFieldDecrement({
  'aria-label': ariaLabel = 'Decrease',
  children,
  ...props
}: NumberFieldStepperProps) {
  const { disabled, press, context } = useStepper(-1);
  return (
    <InputGroupButton
      data-slot="number-field-decrement"
      variant="ghost"
      size="icon-sm"
      tabIndex={-1}
      aria-label={ariaLabel}
      disabled={disabled}
      aria-controls={context.controlsId}
      {...props}
      onClick={(event) => {
        props.onClick?.(event);
        if (!event.defaultPrevented) press();
      }}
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
