'use client';

import {
  MarqueeContent,
  MarqueeRoot,
  MarqueeToggle,
  MarqueeViewport,
  useMarquee,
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

function Status() {
  const { isPaused, isReducedMotion } = useMarquee();
  return (
    <p className="text-xs text-muted-foreground">
      {isReducedMotion ? 'Reduced motion: static list' : isPaused ? 'Paused' : 'Playing'}
    </p>
  );
}

export default function StatusExample() {
  return (
    <MarqueeRoot isDefaultPaused>
      <MarqueeViewport>
        <MarqueeContent items={items} />
      </MarqueeViewport>
      <MarqueeToggle />
      <Status />
    </MarqueeRoot>
  );
}
