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
  MultiSelectRoot,
  MultiSelectVirtualList,
} from '@/registry/bases/radix/multi-select/multi-select';

interface Person {
  value: string;
  label: string;
}

const TOTAL = 10_000;
const PAGE_SIZE = 50;
const everyone: Person[] = Array.from({ length: TOTAL }, (_, index) => ({
  value: `person-${index + 1}`,
  label: `Person ${String(index + 1).padStart(5, '0')}`,
}));

// Stands in for a paged server request: a search text and an offset in, a page and the total out.
function fetchPeople(query: string, offset: number) {
  return new Promise<{ options: Person[]; total: number }>((resolve) => {
    setTimeout(() => {
      const matches = everyone.filter((person) =>
        person.label.toLowerCase().includes(query.trim().toLowerCase())
      );
      resolve({ options: matches.slice(offset, offset + PAGE_SIZE), total: matches.length });
    }, 400);
  });
}

// A small debounced value. Debouncing is not built into the component: compose it where you search.
function useDebouncedValue<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

type Result = { query: string; options: Person[]; total: number; failed: boolean };

// The loaded pages of one search. A newer search or a failed page never mixes with older results.
function usePagedPeople(query: string) {
  const [result, setResult] = useState<Result | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const generation = useRef(0);

  useEffect(() => {
    const current = ++generation.current;
    void fetchPeople(query, 0).then(({ options, total }) => {
      if (current !== generation.current) return;
      setLoadingMore(false);
      setResult({ query, options, total, failed: false });
    });
  }, [query]);

  const loadMore = () => {
    if (!result || loadingMore) return;
    const current = generation.current;
    setLoadingMore(true);
    fetchPeople(result.query, result.options.length).then(
      (page) => {
        if (current !== generation.current) return;
        setLoadingMore(false);
        setResult(
          (current) =>
            current && {
              ...current,
              options: [...current.options, ...page.options],
              failed: false,
            }
        );
      },
      () => {
        if (current !== generation.current) return;
        setLoadingMore(false);
        setResult((current) => current && { ...current, failed: true });
      }
    );
  };

  return {
    options: result?.options ?? [],
    total: result?.total,
    // Loading until the results answer the text that is typed now.
    loading: result === null || result.query !== query,
    loadingMore,
    failed: result?.failed ?? false,
    hasMore: result !== null && result.options.length < result.total,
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
        <MultiSelectVirtualList
          hasSelectAll
          total={people.total}
          hasMore={people.hasMore}
          loadingMore={people.loadingMore}
          loadError={people.failed}
          onLoadMore={people.loadMore}
        >
          {(option) => <MultiSelectItem key={option.value} option={option} />}
        </MultiSelectVirtualList>
      </MultiSelectContent>
      <MultiSelectClear />
    </MultiSelectRoot>
  );
}
