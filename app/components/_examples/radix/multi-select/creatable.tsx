'use client';

import { useState } from 'react';

import { MultiSelect } from '@/registry/bases/radix/multi-select/multi-select';

const initialOptions = [
  { value: 'design', label: 'Design' },
  { value: 'engineering', label: 'Engineering' },
  { value: 'support', label: 'Support' },
];

// Stands in for a request that stores the new team and returns it with its id.
function createTeam(name: string) {
  return new Promise<{ value: string; label: string }>((resolve) => {
    setTimeout(() => resolve({ value: `team-${name.toLowerCase()}`, label: name }), 400);
  });
}

export default function CreatableExample() {
  const [options, setOptions] = useState(initialOptions);
  const [selected, setSelected] = useState<string[]>([]);

  return (
    <MultiSelect
      aria-label="Teams"
      options={options}
      value={selected}
      onValueChange={setSelected}
      onCreate={async (name) => {
        const team = await createTeam(name);
        setOptions((current) => [...current, team]);
        return team;
      }}
    />
  );
}
