'use client';

import {
  NumberField,
  type NumberFieldProps,
} from '@/registry/bases/radix/number-field/number-field';
import {
  useMoneyFieldProps,
  type MoneyFieldCoreProps,
} from '@/registry/shared/components/money-field';

type MoneyFieldProps = MoneyFieldCoreProps & Pick<NumberFieldProps, 'className' | 'children'>;

/**
 * A currency amount field. Compose it like `NumberField`: a `NumberFieldGroup` holding a
 * `NumberFieldInput`, plus any addons or steppers.
 */
function MoneyField({ children, className, ...props }: MoneyFieldProps) {
  const rootProps = useMoneyFieldProps(props);
  return (
    <NumberField data-slot="money-field" className={className} {...rootProps}>
      {children}
    </NumberField>
  );
}

export { MoneyField };
export type { MoneyFieldProps };
