import { cva, type VariantProps } from 'class-variance-authority';

/**
 * Stacks icons in one grid cell and cross-fades them, so a swap never shifts layout.
 *
 * Put the icons inside a `grid place-items-center` parent and give each one these
 * classes with `state: 'shown'` for the visible icon and `state: 'hidden'` for the rest.
 *
 * Motion rationale: only `opacity`, `scale` and `filter` change, so the work stays on
 * the compositor. The hidden icon is `scale-25` (0.25), transparent and blurred 4px;
 * the blur hides the overlap while both icons are partly visible, so the swap reads as
 * one shape morphing into another. The transition is 300ms with `ease-out`,
 * which starts fast so the icon responds to the press at once, then settles.
 * Animation `auto` drops the transition under `prefers-reduced-motion` (an instant swap
 * that still changes the icon, so motion is never the only cue), `always` keeps it, and
 * `none` never animates.
 */
const iconSwapVariants = cva('col-start-1 row-start-1', {
  variants: {
    animation: {
      auto: 'transition duration-300 ease-out motion-reduce:transition-none',
      always: 'transition duration-300 ease-out',
      none: 'transition-none',
    },
    state: {
      shown: 'scale-100 opacity-100 blur-none',
      hidden: 'scale-25 opacity-0 blur-xs',
    },
  },
  defaultVariants: {
    animation: 'auto',
    state: 'shown',
  },
});

type IconSwapAnimation = NonNullable<VariantProps<typeof iconSwapVariants>['animation']>;

export { iconSwapVariants, type IconSwapAnimation };
