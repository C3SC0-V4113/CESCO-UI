'use client';

import { useEffect, useState } from 'react';

import {
  MultiSelectChipList,
  MultiSelectChips,
  MultiSelectContent,
  MultiSelectEmpty,
  MultiSelectInput,
  MultiSelectItem,
  MultiSelectList,
  MultiSelectRoot,
} from '@/registry/bases/radix/multi-select/multi-select';

interface Team {
  value: string;
  label: string;
}

const teams: Team[] = [
  { value: 'design', label: 'Design' },
  { value: 'engineering', label: 'Engineering' },
  { value: 'support', label: 'Support' },
  { value: 'research', label: 'Research' },
  { value: 'finance', label: 'Finance' },
  { value: 'security', label: 'Security' },
];

// Stands in for a server request.
function searchTeams(query: string): Promise<Team[]> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(teams.filter((team) => team.label.toLowerCase().includes(query.toLowerCase())));
    }, 500);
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

export default function ComposedAsyncExample() {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [result, setResult] = useState<{ query: string; options: Team[] }>({
    query: '',
    options: teams,
  });
  const debouncedQuery = useDebouncedValue(query, 300);

  useEffect(() => {
    let stale = false;
    void searchTeams(debouncedQuery).then((options) => {
      // Ignore a response that a newer search replaced.
      if (!stale) setResult({ query: debouncedQuery, options });
    });
    return () => {
      stale = true;
    };
  }, [debouncedQuery]);

  // Loading until the results answer the text that is typed now.
  const loading = result.query !== query;

  return (
    <MultiSelectRoot
      options={result.options}
      value={selected}
      onValueChange={setSelected}
      inputValue={query}
      onInputValueChange={setQuery}
      filter={false}
      loading={loading}
    >
      <MultiSelectChips>
        <MultiSelectChipList />
        <MultiSelectInput aria-label="Teams" />
      </MultiSelectChips>
      <MultiSelectContent>
        <MultiSelectEmpty />
        <MultiSelectList>
          {(option) => <MultiSelectItem key={option.value} option={option} />}
        </MultiSelectList>
      </MultiSelectContent>
    </MultiSelectRoot>
  );
}
