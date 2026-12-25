'use client';

import { buttonVariants } from '@/registry/bases/aria/ui/button';
import { Tooltip, TooltipTrigger } from '@/registry/bases/aria/ui/tooltip';
import { TruncatedTextStatic } from '@/registry/shared/components/truncated-text-static';

// The tooltip sits on a real link with its own name and action. It describes where the link goes,
// so it adds to the truncated text instead of repeating it.
export default function LinkTooltipExample() {
  return (
    <div className="w-40">
      <TooltipTrigger>
        <a
          href="https://example.com/customers/ana-torres"
          className={buttonVariants({
            variant: 'link',
            size: 'xs',
            className: 'w-full justify-start',
          })}
        >
          <TruncatedTextStatic>Ana Torres, Team plan, renewal pending</TruncatedTextStatic>
        </a>
        <Tooltip>Open the customer record</Tooltip>
      </TooltipTrigger>
    </div>
  );
}
