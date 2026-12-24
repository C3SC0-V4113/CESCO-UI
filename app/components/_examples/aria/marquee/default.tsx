'use client';

import {
  MarqueeContent,
  MarqueeRoot,
  MarqueeToggle,
  MarqueeViewport,
} from '@/registry/shared/components/marquee';

const items = [
  'Invoices',
  'Payments',
  'Subscriptions',
  'Refunds',
  'Reports',
  'Webhooks',
  'Exports',
];

export default function DefaultExample() {
  return (
    <MarqueeRoot>
      <MarqueeViewport shouldFade>
        <MarqueeContent items={items} />
      </MarqueeViewport>
      <MarqueeToggle />
    </MarqueeRoot>
  );
}
