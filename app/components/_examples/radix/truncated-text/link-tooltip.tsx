'use client';

import { buttonVariants } from '@/registry/bases/radix/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/registry/bases/radix/ui/tooltip';
import { TruncatedText, TruncatedTextContent } from '@/registry/shared/components/truncated-text';

// The tooltip sits on a real link with its own name and action. It describes where the link goes,
// so it adds to the truncated text instead of repeating it.
export default function LinkTooltipExample() {
  return (
    <div className="w-40">
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <a
              href="https://example.com/customers/ana-torres"
              className={buttonVariants({
                variant: 'link',
                size: 'xs',
                className: 'w-full justify-start',
              })}
            >
              <TruncatedText>
                <TruncatedTextContent>Ana Torres, Team plan, renewal pending</TruncatedTextContent>
              </TruncatedText>
            </a>
          </TooltipTrigger>
          <TooltipContent>Open the customer record</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
