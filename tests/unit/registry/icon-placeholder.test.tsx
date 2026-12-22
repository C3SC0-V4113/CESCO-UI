import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';

const names = { tabler: 'x', hugeicons: 'x', phosphor: 'x', remixicon: 'x' };

describe('IconPlaceholder', () => {
  it.each(['Loader2Icon', 'LoaderCircleIcon', 'CircleAlertIcon'])(
    'renders the lucide icon %s, including aliases',
    (lucide) => {
      render(
        <IconPlaceholder
          lucide={lucide}
          {...names}
          aria-label="Loading status"
          aria-hidden={false}
        />
      );
      expect(screen.getByLabelText('Loading status')).toBeTruthy();
    }
  );

  it('throws for an unknown lucide icon', () => {
    expect(() => render(<IconPlaceholder lucide="NopeIcon" {...names} />)).toThrow(/NopeIcon/);
  });
});
