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

// Declared outside the component so the rows are not rendered again by every update.
const renderPerson = (option: { value: string | number; label: string }) => (
  <MultiSelectItem key={option.value} option={option} />
);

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

// The loaded pages of one search. An answer that belongs to an older search is ignored.
function usePagedPeople(query: string) {
  const [page, setPage] = useState({
    search: 0,
    query: '',
    options: [] as Person[],
    total: 0,
    more: 'idle' as 'idle' | 'loading' | 'error',
  });
  const latest = useRef(0);
  const failedOnce = useRef(false);

  useEffect(() => {
    const search = ++latest.current;
    void fetchPeople(query, 0).then(({ options, total }) => {
      if (search === latest.current) setPage({ search, query, options, total, more: 'idle' });
    });
  }, [query]);

  const setMore = (search: number, more: 'idle' | 'loading' | 'error') =>
    setPage((current) => (current.search === search ? { ...current, more } : current));

  const loadMore = () => {
    // The page asks for its own search, and its answer only counts while that search is current.
    const { search, query: text } = page;
    const offset = page.options.length;
    // The third page fails once, to show the Retry row.
    const fail = offset === 100 && !failedOnce.current;
    failedOnce.current ||= fail;
    setMore(search, 'loading');
    fetchPeople(text, offset, fail).then(
      ({ options }) =>
        setPage((current) =>
          current.search === search
            ? { ...current, options: [...current.options, ...options], more: 'idle' }
            : current
        ),
      () => setMore(search, 'error')
    );
  };

  return {
    options: page.options,
    total: page.total,
    // Loading until the results answer the text that is typed now.
    loading: page.query !== query,
    more: page.more,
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
        <MultiSelectVirtualList hasSelectAll>{renderPerson}</MultiSelectVirtualList>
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
