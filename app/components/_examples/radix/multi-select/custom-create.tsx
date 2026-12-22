'use client';

import { useState } from 'react';

import {
  MultiSelectChipList,
  MultiSelectChips,
  MultiSelectContent,
  MultiSelectCreate,
  MultiSelectInput,
  MultiSelectItem,
  MultiSelectList,
  MultiSelectRoot,
} from '@/registry/bases/radix/multi-select/multi-select';

const initialOptions = [
  { value: 'bug', label: 'Bug' },
  { value: 'feature', label: 'Feature' },
];

export default function CustomCreateExample() {
  const [options, setOptions] = useState(initialOptions);
  const [selected, setSelected] = useState<string[]>([]);

  return (
    <MultiSelectRoot
      options={options}
      value={selected}
      onValueChange={setSelected}
      onCreate={(name) => {
        const label = { value: `label-${name.toLowerCase()}`, label: name };
        setOptions((current) => [...current, label]);
        return label;
      }}
    >
      <MultiSelectChips>
        <MultiSelectChipList />
        <MultiSelectInput aria-label="Labels" />
      </MultiSelectChips>
      <MultiSelectContent>
        <MultiSelectList
          createItem={(item) => (
            <MultiSelectCreate key="create" item={item}>
              {/* The render function receives the raw query, the row text and whether onCreate is running. */}
              {({ query, pending }) => (
                <span className="min-w-0 truncate">
                  {pending ? 'Creating' : 'New label'}: <strong>{query}</strong>
                </span>
              )}
            </MultiSelectCreate>
          )}
        >
          {(option) => <MultiSelectItem key={option.value} option={option} />}
        </MultiSelectList>
      </MultiSelectContent>
    </MultiSelectRoot>
  );
}
