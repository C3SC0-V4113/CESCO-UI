import { notFound } from 'next/navigation';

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

// Server-rendered fixtures, so the e2e suite can check the static list without JavaScript.
export default function MarqueeE2EPage() {
  if (process.env.PLAYWRIGHT_E2E !== '1') notFound();
  return (
    <main className="space-y-8 p-6">
      <section id="fixture-default" aria-label="Default">
        <MarqueeRoot aria-label="Highlights">
          <MarqueeViewport shouldFade>
            <MarqueeContent items={items} />
          </MarqueeViewport>
          <MarqueeToggle />
        </MarqueeRoot>
      </section>
      <section id="fixture-hover" aria-label="Hover">
        <MarqueeRoot shouldPauseOnHover>
          <MarqueeViewport>
            <MarqueeContent items={items} />
          </MarqueeViewport>
          <MarqueeToggle />
        </MarqueeRoot>
      </section>
      <section id="fixture-no-toggle" aria-label="No toggle">
        <MarqueeRoot>
          <MarqueeViewport>
            <MarqueeContent items={items} />
          </MarqueeViewport>
        </MarqueeRoot>
      </section>
      <section id="fixture-end" aria-label="End">
        <MarqueeRoot direction="end">
          <MarqueeViewport>
            <MarqueeContent items={items} />
          </MarqueeViewport>
          <MarqueeToggle />
        </MarqueeRoot>
      </section>
      <section id="fixture-rtl" dir="rtl" aria-label="RTL">
        <MarqueeRoot>
          <MarqueeViewport>
            <MarqueeContent items={items} />
          </MarqueeViewport>
          <MarqueeToggle />
        </MarqueeRoot>
      </section>
      <section id="fixture-rtl-end" dir="rtl" aria-label="RTL end">
        <MarqueeRoot direction="end">
          <MarqueeViewport>
            <MarqueeContent items={items} />
          </MarqueeViewport>
          <MarqueeToggle />
        </MarqueeRoot>
      </section>
      <section id="fixture-vertical" aria-label="Vertical">
        <MarqueeRoot orientation="vertical">
          <MarqueeViewport size="sm">
            <MarqueeContent items={items.slice(0, 4)} />
          </MarqueeViewport>
          <MarqueeToggle />
        </MarqueeRoot>
      </section>
      <section id="fixture-vertical-end" aria-label="Vertical end">
        <MarqueeRoot orientation="vertical" direction="end">
          <MarqueeViewport size="sm">
            <MarqueeContent items={items.slice(0, 4)} />
          </MarqueeViewport>
          <MarqueeToggle />
        </MarqueeRoot>
      </section>
    </main>
  );
}
