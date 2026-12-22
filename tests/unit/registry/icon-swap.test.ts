import { describe, expect, it } from 'vitest';

import { iconSwapVariants } from '@/registry/shared/lib/icon-swap';

describe('iconSwapVariants', () => {
  it('stacks every icon in one grid cell', () => {
    expect(iconSwapVariants()).toContain('col-start-1 row-start-1');
  });

  it('defaults to a shown icon that respects reduced motion', () => {
    const classes = iconSwapVariants();

    expect(classes).toContain('opacity-100');
    expect(classes).toContain('motion-reduce:transition-none');
  });

  it('hides an icon with opacity, scale and blur only', () => {
    const classes = iconSwapVariants({ state: 'hidden' });

    expect(classes).toContain('opacity-0');
    expect(classes).toContain('scale-25');
    expect(classes).toContain('blur-xs');
  });

  it('animates composite properties with an ease-out curve', () => {
    const classes = iconSwapVariants({ animation: 'always' });

    expect(classes).toContain('transition ');
    expect(classes).toContain('ease-out');
    expect(classes).not.toContain('motion-reduce');
  });

  it('never animates with none', () => {
    const classes = iconSwapVariants({ animation: 'none' });

    expect(classes).toContain('transition-none');
    expect(classes).not.toContain('duration-300');
  });
});
