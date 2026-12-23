'use client';

import { useEffect, useRef, useState } from 'react';

import {
  MultiSelectChipList,
  MultiSelectChips,
  MultiSelectClear,
  MultiSelectContent,
  MultiSelectEmpty,
  MultiSelectInput,
  MultiSelectItem,
  MultiSelectLoadMore,
  MultiSelectRoot,
  MultiSelectVirtualList,
} from '@/registry/bases/radix/multi-select/multi-select';

interface Person {
  value: string;
  label: string;
}

const PAGE_SIZE = 50;
const everyone: Person[] = Array.from({ length: 10_000 }, (_, index) => ({
  value: `person-${index + 1}`,
  label: `Person ${String(index + 1).padStart(5, '0')}`,
}));

// Stands in for a paged server: a search text and an offset in, a page and the total out.
function fetchPeople(query: string, offset: number, fail = false) {
  return new Promise<{ options: Person[]; total: number }>((resolve, reject) => {
    setTimeout(() => {
      if (fail) return reject(new Error('Network error'));
      const matches = everyone.filter((person) =>
        person.label.toLowerCase().includes(query.trim().toLowerCase())
      );
      resolve({ options: matches.slice(offset, offset + PAGE_SIZE), total: matches.length });
    }, 400);
  });
}

// Compose the debounce where you search: it is not built into the component.
function useDebouncedValue<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

// The loaded pages of one search. An answer to an older search is ignored.
function usePagedPeople(query: string) {
  const [page, setPage] = useState({ query: '', options: [] as Person[], total: 0 });
  const [more, setMore] = useState<'idle' | 'loading' | 'error'>('idle');
  const latest = useRef(0);
  const failedOnce = useRef(false);

  useEffect(() => {
    const id = ++latest.current;
    void fetchPeople(query, 0).then(({ options, total }) => {
      if (id !== latest.current) return;
      setPage({ query, options, total });
      setMore('idle');
    });
  }, [query]);

  const loadMore = () => {
    const id = latest.current;
    const offset = page.options.length;
    // The third page fails once, to show the Retry row.
    const fail = offset === 100 && !failedOnce.current;
    failedOnce.current ||= fail;
    setMore('loading');
    fetchPeople(page.query, offset, fail).then(
      ({ options }) => {
        if (id !== latest.current) return;
        setPage((current) => ({ ...current, options: [...current.options, ...options] }));
        setMore('idle');
      },
      () => id === latest.current && setMore('error')
    );
  };

  return {
    options: page.options,
    total: page.total,
    // Loading until the results answer the text that is typed now.
    loading: page.query !== query,
    more,
    loadMore,
  };
}

export default function InfiniteVirtualExample() {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const people = usePagedPeople(useDebouncedValue(query, 300));

  return (
    <MultiSelectRoot
      options={people.options}
      value={selected}
      onValueChange={setSelected}
      inputValue={query}
      onInputValueChange={setQuery}
      filter={false}
      loading={people.loading}
    >
      <MultiSelectChips>
        <MultiSelectChipList max={3} />
        <MultiSelectInput aria-label="People" />
      </MultiSelectChips>
      <MultiSelectContent>
        <MultiSelectEmpty />
        <MultiSelectVirtualList hasSelectAll>
          {(option) => <MultiSelectItem key={option.value} option={option} />}
        </MultiSelectVirtualList>
        <MultiSelectLoadMore
          hasMore={people.options.length < people.total}
          total={people.total}
          loading={people.more === 'loading'}
          error={people.more === 'error'}
          onLoadMore={people.loadMore}
        />
      </MultiSelectContent>
      <MultiSelectClear />
    </MultiSelectRoot>
  );
}
