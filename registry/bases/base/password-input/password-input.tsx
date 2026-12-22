'use client';

import { useState, type ComponentProps } from 'react';

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/registry/bases/base/ui/input-group';
import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';
import { iconSwapVariants } from '@/registry/shared/lib/icon-swap';

type PasswordInputProps = Omit<ComponentProps<typeof InputGroupInput>, 'type'> & {
  /** Accessible name of the toggle while the password is hidden. */
  showLabel?: string;
  /** Accessible name of the toggle while the password is visible. */
  hideLabel?: string;
  /** Icon swap animation: `auto` respects reduced motion, `always` ignores it, `none` disables it. */
  animation?: 'auto' | 'always' | 'none';
};

function PasswordInput({
  className,
  showLabel = 'Show password',
  hideLabel = 'Hide password',
  animation = 'auto',
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const toggleVisibility = () => setVisible((current) => !current);

  return (
    <InputGroup data-slot="password-input" className={className}>
      <InputGroupInput
        {...props}
        type={visible ? 'text' : 'password'}
        className="[&::-ms-reveal]:hidden"
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={visible ? hideLabel : showLabel}
          disabled={props.disabled}
          onClick={toggleVisibility}
        >
          <span aria-hidden="true" className="grid place-items-center">
            <IconPlaceholder
              data-slot="password-input-icon"
              lucide="EyeIcon"
              tabler="IconEye"
              hugeicons="EyeIcon"
              phosphor="EyeIcon"
              remixicon="RiEyeLine"
              className={iconSwapVariants({ animation, state: visible ? 'hidden' : 'shown' })}
            />
            <IconPlaceholder
              data-slot="password-input-icon"
              lucide="EyeOffIcon"
              tabler="IconEyeOff"
              hugeicons="EyeOffIcon"
              phosphor="EyeSlashIcon"
              remixicon="RiEyeOffLine"
              className={iconSwapVariants({ animation, state: visible ? 'shown' : 'hidden' })}
            />
          </span>
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}

export { PasswordInput };
