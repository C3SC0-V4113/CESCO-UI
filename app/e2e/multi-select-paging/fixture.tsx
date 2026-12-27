'use client';

import { useRef, useState } from 'react';

import * as Aria from '@/registry/bases/aria/multi-select/multi-select';
import * as Base from '@/registry/bases/base/multi-select/multi-select';
import * as Radix from '@/registry/bases/radix/multi-select/multi-select';
import { useHydrated } from '@/registry/shared/hooks/use-hydrated';

const apis = { base: Base, radix: Radix, aria: Aria } as const;
const everyone = Array.from({ length: 60 }, (_, index) => ({
  value: `option-${index + 1}`,
  label: `Option ${String(index + 1).padStart(2, '0')}`,
}));

// A paged trigger select for the short-viewport tests: the first continuation fails once.
function PagingFixture({ base, list }: { base: keyof typeof apis; list: 'plain' | 'virtual' }) {
  const A = apis[base];
  const [count, setCount] = useState(20);
  const [more, setMore] = useState<'idle' | 'loading' | 'error'>('idle');
  const failed = useRef(false);
  const loadMore = () => {
    setMore('loading');
    setTimeout(() => {
      if (!failed.current) {
        failed.current = true;
        setMore('error');
        return;
      }
      setCount((current) => current + 20);
      setMore('idle');
    }, 1500);
  };
  const render = (option: { value: string | number; label: string }) => (
    <A.MultiSelectItem key={option.value} option={option} />
  );
  return (
    <section id={`${base}-${list}`} className="p-4">
      <A.MultiSelectRoot options={everyone.slice(0, count)} presentation="trigger">
        <A.MultiSelectTrigger aria-label="Options">
          <A.MultiSelectValue />
        </A.MultiSelectTrigger>
        <A.MultiSelectContent>
          <A.MultiSelectSearch aria-label="Search options" />
          <A.MultiSelectEmpty />
          {list === 'virtual' ? (
            <A.MultiSelectVirtualList>{render}</A.MultiSelectVirtualList>
          ) : (
            <A.MultiSelectList>{render}</A.MultiSelectList>
          )}
          <A.MultiSelectLoadMore
            hasMore={count < everyone.length}
            loading={more === 'loading'}
            error={more === 'error'}
            onLoadMore={loadMore}
          />
        </A.MultiSelectContent>
      </A.MultiSelectRoot>
    </section>
  );
}

// One static page with every base and list: each case is a section (`#base-plain`, `#aria-virtual`).
export function PagingFixtures() {
  const hydrated = useHydrated();
  return (
    <main data-e2e-hydrated={hydrated}>
      {(['base', 'radix', 'aria'] as const).flatMap((base) =>
        (['plain', 'virtual'] as const).map((list) => (
          <PagingFixture key={`${base}-${list}`} base={base} list={list} />
        ))
      )}
    </main>
  );
}
