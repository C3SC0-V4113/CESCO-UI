import { notFound } from 'next/navigation';

import {
  MarqueeContent,
  MarqueeRoot,
  MarqueeToggle,
  MarqueeViewport,
} from '@/registry/shared/components/marquee';

import { HydratedFlag } from './hydrated-flag';
import { MarqueeSwitchFixture } from './switch';

const items = [
  'Invoices',
  'Payments',
  'Subscriptions',
  'Refunds',
  'Reports',
  'Webhooks',
  'Exports',
];

const many = Array.from({ length: 21 }, (_, index) => `Item ${index + 1}`);
const arabic = [
  'الفواتير',
  'المدفوعات',
  'الاشتراكات',
  'المبالغ المستردة',
  'التقارير',
  'الخطافات',
  'التصدير',
];

// Server-rendered fixtures, so the e2e suite can check the static list without JavaScript.
export default function MarqueeE2EPage() {
  if (process.env.PLAYWRIGHT_E2E !== '1') notFound();
  return (
    <main className="space-y-8 p-6">
      <HydratedFlag />
      <section id="fixture-default" aria-label="Default">
        <MarqueeRoot>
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
      <section id="fixture-toggle-inside" aria-label="Toggle inside">
        <MarqueeRoot>
          <MarqueeViewport>
            <MarqueeContent items={items} />
            <MarqueeToggle />
          </MarqueeViewport>
        </MarqueeRoot>
      </section>
      <section id="fixture-controlled" aria-label="Controlled">
        <MarqueeRoot isPaused={false}>
          <MarqueeViewport>
            <MarqueeContent items={items} />
          </MarqueeViewport>
          <MarqueeToggle />
        </MarqueeRoot>
      </section>
      <section id="fixture-many" aria-label="Many">
        <MarqueeRoot>
          <MarqueeViewport>
            <MarqueeContent items={many} />
          </MarqueeViewport>
          <MarqueeToggle />
        </MarqueeRoot>
      </section>
      <section id="fixture-rtl-auto" dir="auto" aria-label="RTL auto">
        <MarqueeRoot>
          <MarqueeViewport>
            <MarqueeContent items={arabic} />
          </MarqueeViewport>
          <MarqueeToggle />
        </MarqueeRoot>
      </section>
      <section id="fixture-rtl-nested" dir="rtl" aria-label="RTL nested">
        <div dir="ltr">
          <MarqueeRoot>
            <MarqueeViewport>
              <MarqueeContent items={items} />
            </MarqueeViewport>
            <MarqueeToggle />
          </MarqueeRoot>
        </div>
      </section>
      <section id="fixture-nested" aria-label="Nested">
        <MarqueeRoot>
          <MarqueeViewport>
            <MarqueeContent items={items} />
          </MarqueeViewport>
          <MarqueeToggle />
          <MarqueeRoot id="inner">
            <MarqueeViewport>
              <MarqueeContent items={items} />
            </MarqueeViewport>
          </MarqueeRoot>
        </MarqueeRoot>
      </section>
      <section id="fixture-nested-hover" aria-label="Nested hover">
        <MarqueeRoot shouldPauseOnHover>
          <MarqueeViewport>
            <MarqueeContent items={items} />
            <MarqueeRoot id="inner-hover" className="absolute end-0 top-0 w-40">
              <MarqueeViewport>
                <MarqueeContent items={items} />
              </MarqueeViewport>
            </MarqueeRoot>
          </MarqueeViewport>
          <MarqueeToggle />
        </MarqueeRoot>
      </section>
      <section
        id="fixture-vertical-rl"
        className="[writing-mode:vertical-rl]"
        aria-label="Vertical rl"
      >
        <MarqueeRoot orientation="vertical">
          <MarqueeViewport size="sm">
            <MarqueeContent items={items} />
          </MarqueeViewport>
          <MarqueeToggle />
        </MarqueeRoot>
      </section>
      <section id="fixture-switch" aria-label="Switch">
        <MarqueeSwitchFixture items={items} />
      </section>
      <section id="fixture-rtl-content-css" aria-label="RTL content CSS">
        <MarqueeRoot>
          <MarqueeViewport>
            <MarqueeContent items={items} className="[direction:rtl]" />
          </MarqueeViewport>
          <MarqueeToggle />
        </MarqueeRoot>
      </section>
      <section id="fixture-rtl-content-dir" aria-label="RTL content dir">
        <MarqueeRoot>
          <MarqueeViewport>
            <MarqueeContent items={items} dir="rtl" />
          </MarqueeViewport>
          <MarqueeToggle />
        </MarqueeRoot>
      </section>
      <section id="fixture-live-css" aria-label="Live CSS">
        <MarqueeRoot>
          <MarqueeViewport>
            <MarqueeContent items={items} />
          </MarqueeViewport>
          <MarqueeToggle />
        </MarqueeRoot>
      </section>
      <section id="fixture-live-auto" aria-label="Live auto">
        <MarqueeRoot>
          <MarqueeViewport>
            <MarqueeContent items={items} dir="auto" />
          </MarqueeViewport>
          <MarqueeToggle />
        </MarqueeRoot>
      </section>
      <section id="fixture-fit-content" aria-label="Fit content">
        <div className="w-fit">
          <MarqueeRoot>
            <MarqueeViewport>
              <MarqueeContent items={items} />
            </MarqueeViewport>
            <MarqueeToggle />
          </MarqueeRoot>
        </div>
      </section>
      <section id="fixture-flex-item" aria-label="Flex item">
        <div className="flex">
          <div>
            <MarqueeRoot>
              <MarqueeViewport>
                <MarqueeContent items={items} />
              </MarqueeViewport>
              <MarqueeToggle />
            </MarqueeRoot>
          </div>
        </div>
      </section>
      <section id="fixture-fit-root" aria-label="Fit root">
        <MarqueeRoot className="w-fit">
          <MarqueeViewport>
            <MarqueeContent items={items} />
          </MarqueeViewport>
          <MarqueeToggle />
        </MarqueeRoot>
      </section>
    </main>
  );
}
