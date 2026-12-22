'use client';

import { toast } from 'sonner';

import { CopyButton } from '@/registry/bases/aria/copy-button/copy-button';

export default function NativePropsExample() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <CopyButton
        variant="secondary"
        value="npx shadcn@latest add @cesco/copy-button"
        onPress={() => toast('Copy button pressed')}
        onCopy={() => toast.success('Install command copied')}
        onError={() => toast.error('Could not copy the command')}
      >
        Copy with toast
      </CopyButton>
      <CopyButton
        size="sm"
        type="button"
        value="Not copyable"
        aria-describedby="native-props-hint"
        isDisabled
      >
        Disabled
      </CopyButton>
      <span id="native-props-hint" className="text-xs text-muted-foreground">
        Props such as variant, size, type, isDisabled and aria-* reach the button.
      </span>
    </div>
  );
}
