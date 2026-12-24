'use client';

import {
  MarqueeContent,
  MarqueeRoot,
  MarqueeToggle,
  MarqueeViewport,
} from '@/registry/shared/components/marquee';

const items = ['Draft', 'Sent', 'Viewed', 'Paid', 'Overdue', 'Void'];

export default function VerticalExample() {
  return (
    <MarqueeRoot orientation="vertical" direction="end" gap="sm">
      <MarqueeViewport shouldFade size="sm">
        <MarqueeContent items={items} />
      </MarqueeViewport>
      <MarqueeToggle />
    </MarqueeRoot>
  );
}
