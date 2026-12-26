import { cva } from 'class-variance-authority';

export type TruncatedTextLines = 1 | 2 | 3 | 4 | 5 | 6 | 'none';
export type TruncatedTextWidth = 'none' | 'full' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';

/**
 * The classes that cut text off after a number of lines, as a plain function. It has no React
 * and no `'use client'`, so it works in a Server Component, an Astro template, plain HTML or any
 * other framework that can use Tailwind CSS. Every string is a static literal so Tailwind and
 * the design system linter can read it. Print always shows the full, wrapped text.
 */
const variants = cva('min-w-0', {
  variants: {
    lines: {
      1: 'block truncate print:overflow-visible print:text-clip print:whitespace-normal print:wrap-anywhere',
      2: 'line-clamp-2 wrap-anywhere print:line-clamp-none',
      3: 'line-clamp-3 wrap-anywhere print:line-clamp-none',
      4: 'line-clamp-4 wrap-anywhere print:line-clamp-none',
      5: 'line-clamp-5 wrap-anywhere print:line-clamp-none',
      6: 'line-clamp-6 wrap-anywhere print:line-clamp-none',
      none: 'block wrap-anywhere',
    },
    width: {
      none: '',
      full: 'max-w-full',
      xs: 'max-w-xs',
      sm: 'max-w-sm',
      md: 'max-w-md',
      lg: 'max-w-lg',
      xl: 'max-w-xl',
    },
  },
  defaultVariants: { lines: 1, width: 'full' },
});

export type TruncatedTextVariantsOptions = {
  /** Lines to show before the text is cut off. `'none'` shows all of it. Defaults to `1`. */
  lines?: TruncatedTextLines;
  /** Maximum width of the text. Defaults to `'full'`. */
  width?: TruncatedTextWidth;
  /** Extra classes, appended at the end. */
  className?: string;
};

export function truncatedTextVariants({
  lines,
  width,
  className,
}: TruncatedTextVariantsOptions = {}): string {
  return variants({ lines, width, className });
}
