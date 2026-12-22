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

function Control() {
  return (
    <MultiSelectChips>
      <MultiSelectChipList />
      <MultiSelectInput aria-label="Labels" />
    </MultiSelectChips>
  );
}

// The render function receives the raw query, the row text and whether onCreate is running.
function NewLabelRow({ item }: { item: { value: string | number; label: string } }) {
  return (
    <MultiSelectCreate item={item}>
      {({ query, pending }) => (
        <span className="min-w-0 truncate">
          {pending ? 'Creating' : 'New label'}: <strong>{query}</strong>
        </span>
      )}
    </MultiSelectCreate>
  );
}

function Popup() {
  return (
    <MultiSelectContent>
      <MultiSelectList createItem={(item) => <NewLabelRow key="create" item={item} />}>
        {(option) => <MultiSelectItem key={option.value} option={option} />}
      </MultiSelectList>
    </MultiSelectContent>
  );
}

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
      <Control />
      <Popup />
    </MultiSelectRoot>
  );
}
