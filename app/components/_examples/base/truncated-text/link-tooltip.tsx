'use client';

import { buttonVariants } from '@/registry/bases/base/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/registry/bases/base/ui/tooltip';
import { TruncatedTextStatic } from '@/registry/shared/components/truncated-text-static';

// The tooltip sits on a real link with its own name and action. It describes where the link goes,
// so it adds to the truncated text instead of repeating it.
export default function LinkTooltipExample() {
  return (
    <div className="w-40">
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger
            render={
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
            }
          />
          <TooltipContent>Open the customer record</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
