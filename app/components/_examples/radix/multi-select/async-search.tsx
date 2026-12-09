'use client';

import { useEffect, useRef, useState } from 'react';

import {
  MultiSelectRoot,
  MultiSelectChips,
  MultiSelectChipList,
  MultiSelectInput,
  MultiSelectContent,
  MultiSelectList,
  MultiSelectItem,
  MultiSelectEmpty,
} from '@/registry/bases/radix/multi-select/multi-select';

const options = [
  { value: 'design', label: 'Design' },
  { value: 'engineering', label: 'Engineering' },
  { value: 'support', label: 'Support' },
  { value: 'research', label: 'Research' },
];

function Options() {
  return (
    <MultiSelectContent>
      <MultiSelectEmpty />
      <MultiSelectList>
        {(option) => <MultiSelectItem key={option.value} option={option} />}
      </MultiSelectList>
    </MultiSelectContent>
  );
}
function Control() {
  return (
    <MultiSelectChips>
      <MultiSelectChipList />
      <MultiSelectInput aria-label="Teams" />
    </MultiSelectChips>
  );
}
export default function AsyncSearchExample() {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [results, setResults] = useState(options);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );
  function search(next: string) {
    setQuery(next);
    setLoading(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setResults(
        options.filter((option) => option.label.toLowerCase().includes(next.toLowerCase()))
      );
      setLoading(false);
    }, 400);
  }
  const available = options.filter(
    (option) =>
      selected.includes(option.value) || results.some((result) => result.value === option.value)
  );
  return (
    <MultiSelectRoot
      options={available}
      value={selected}
      onValueChange={setSelected}
      inputValue={query}
      onInputValueChange={search}
      loading={loading}
    >
      <Control />
      <Options />
      <span aria-live="polite" className="text-sm text-muted-foreground">
        {loading ? 'Loading options…' : ''}
      </span>
    </MultiSelectRoot>
  );
}
