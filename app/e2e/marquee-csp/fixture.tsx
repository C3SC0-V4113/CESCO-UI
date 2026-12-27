'use client';

import {
  MarqueeContent,
  MarqueeRoot,
  MarqueeToggle,
  MarqueeViewport,
} from '@/registry/shared/components/marquee';

import { HydratedFlag } from '../marquee/hydrated-flag';

const items = [
  'Invoices',
  'Payments',
  'Subscriptions',
  'Refunds',
  'Reports',
  'Webhooks',
  'Exports',
];

export function MarqueeCspClient() {
  return (
    <main className="space-y-8 p-6">
      <HydratedFlag />
      <section data-testid="horizontal" aria-label="Horizontal">
        <MarqueeRoot>
          <MarqueeViewport shouldFade>
            <MarqueeContent items={items} />
          </MarqueeViewport>
          <MarqueeToggle />
        </MarqueeRoot>
      </section>
      <section data-testid="vertical" aria-label="Vertical">
        <MarqueeRoot orientation="vertical" direction="end">
          <MarqueeViewport size="sm">
            <MarqueeContent items={items} />
          </MarqueeViewport>
          <MarqueeToggle />
        </MarqueeRoot>
      </section>
    </main>
  );
}
