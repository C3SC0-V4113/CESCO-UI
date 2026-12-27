'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  MarqueeContent,
  MarqueeRoot,
  MarqueeToggle,
  MarqueeViewport,
} from '@/registry/shared/components/marquee';

/** Flips the direction of an ancestor and mounts the toggle in one React update. */
export function MarqueeSwitchFixture({ items }: { items: readonly string[] }) {
  const [switched, setSwitched] = useState(false);
  return (
    <div dir={switched ? 'rtl' : 'ltr'} data-testid="switch-wrapper">
      <Button type="button" onClick={() => setSwitched(true)}>
        Switch
      </Button>
      <MarqueeRoot>
        <MarqueeViewport>
          <MarqueeContent items={items} />
        </MarqueeViewport>
        {switched ? <MarqueeToggle /> : null}
      </MarqueeRoot>
    </div>
  );
}
