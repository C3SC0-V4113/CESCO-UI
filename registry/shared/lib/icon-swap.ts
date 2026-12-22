import { cva, type VariantProps } from 'class-variance-authority';

/**
 * Stacks icons in one grid cell and cross-fades them, so a swap never shifts layout.
 *
 * Put the icons inside a `grid place-items-center` parent and give each one these
 * classes with `state: 'shown'` for the visible icon and `state: 'hidden'` for the rest.
 *
 * Motion rationale: the hidden icon is `scale-25` (0.25), transparent and blurred 4px; the
 * blur hides the overlap while both icons are partly visible, so the swap reads as one
 * shape morphing into another. The swap itself only changes `opacity`, `scale` and
 * `filter`. The `transition` token also covers `color`, `fill` and `stroke`, so an icon
 * that inherits `currentColor` follows the 300ms duration when its button changes text
 * color on hover, a little slower than the button's own 150ms. Opacity and scale are compositor-friendly; the blur is not guaranteed to stay
 * off the main thread and may paint on some browsers, which is acceptable because it
 * touches one 16px icon for 300ms. The easing is `ease-out`: it starts fast so the icon
 * responds to the press at once, then settles. The reference recipe uses
 * `cubic-bezier(0.2, 0, 0, 1)`, but a registry item cannot ship a theme easing token and
 * the design system lint rejects arbitrary values, so the standard token is used.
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
