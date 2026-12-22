'use client';

import {
  NumberField,
  type NumberFieldProps,
} from '@/registry/bases/radix/number-field/number-field';
import {
  useMoneyFieldProps,
  type MoneyFieldCoreProps,
} from '@/registry/shared/components/money-field';

type MoneyFieldProps = MoneyFieldCoreProps &
  Pick<NumberFieldProps, 'className' | 'children' | 'inputProps'>;

/**
 * A currency amount field. Without children it renders a group with an input; pass children to
 * add steppers or addons.
 */
function MoneyField({ children, className, inputProps, ...props }: MoneyFieldProps) {
  const rootProps = useMoneyFieldProps(props);
  return (
    <NumberField
      data-slot="money-field"
      className={className}
      inputProps={inputProps}
      {...rootProps}
    >
      {children}
    </NumberField>
  );
}

export { MoneyField };
export type { MoneyFieldProps };
