import { cn } from 'cn';

import {
  truncatedTextVariants,
  type TruncatedTextLines,
  type TruncatedTextWidth,
} from '../lib/truncated-text-variants';

import type { ComponentProps } from 'react';

export type TruncatedTextStaticProps = Omit<ComponentProps<'span'>, 'title'> & {
  /** Lines to show before the text is cut off. `'none'` shows all of it. */
  lines?: TruncatedTextLines;
  /** Maximum width of the text. Use `className` for any other layout. */
  width?: TruncatedTextWidth;
};

/**
 * The text that is cut off, with no state, no context and no effects. The clamp is plain CSS in
 * the server HTML, so it works without JavaScript and does not shift the layout. This file has no
 * `'use client'`: import it in a Server Component to ship no JavaScript at all.
 * `TruncatedTextContent` renders this when there is no `TruncatedText` around it.
 */
export function TruncatedTextStatic({
  lines = 1,
  width = 'full',
  className,
  ...props
}: TruncatedTextStaticProps) {
  return (
    <span
      data-slot="truncated-text"
      className={cn(truncatedTextVariants({ lines, width }), className)}
      {...props}
    />
  );
}
