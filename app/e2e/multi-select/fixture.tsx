'use client';

import { useState, useSyncExternalStore } from 'react';

import * as Aria from '@/registry/bases/aria/multi-select/multi-select';
import * as Base from '@/registry/bases/base/multi-select/multi-select';
import * as Radix from '@/registry/bases/radix/multi-select/multi-select';

const options = [
  {
    value: 'design',
    label:
      'Design Systems and Product Strategy for Global Teams Building Accessible, Resilient, High-Quality Experiences Across Multiple Products and Platforms',
  },
  { value: 'engineering', label: 'Engineering Productivity and Developer Tools' },
  { value: 'support', label: 'Customer Support and Success Operations' },
];

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const bases = [
  { id: 'base', label: 'Base UI', api: Base },
  { id: 'radix', label: 'Radix', api: Radix },
  { id: 'aria', label: 'React Aria', api: Aria },
] as const;

function MultiSelectCase({
  id,
  label,
  api,
}: {
  id: string;
  label: string;
  api: (typeof bases)[number]['api'];
}) {
  const [submitted, setSubmitted] = useState('');
  const [resetSubmitted, setResetSubmitted] = useState('');
  const { MultiSelectRoot, MultiSelectChips, MultiSelectChipList, MultiSelectInput } = api;
  const { MultiSelectTrigger, MultiSelectValue, MultiSelectContent, MultiSelectSearch } = api;
  const { MultiSelectEmpty, MultiSelectList, MultiSelectItem } = api;

  return (
    <section aria-label={`${label} multi-select fixture`} data-testid={`${id}-fixture`}>
      <h2>{label}</h2>
      <form
        aria-label={`${label} teams form`}
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(JSON.stringify(new FormData(event.currentTarget).getAll('teams')));
        }}
      >
        <MultiSelectRoot
          name="teams"
          options={options}
          labels={{ placeholder: 'Teams', searchPlaceholder: 'Search teams' }}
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
        <button type="submit">Submit teams</button>
      </form>
      <output aria-label={`${label} submitted teams`}>{submitted}</output>

      <form
        aria-label={`${label} reset form`}
        onSubmit={(event) => {
          event.preventDefault();
          setResetSubmitted(JSON.stringify(new FormData(event.currentTarget).getAll('squads')));
        }}
      >
        <MultiSelectRoot
          name="squads"
          options={options}
          defaultValue={['support']}
          labels={{ placeholder: 'Squads', searchPlaceholder: 'Search squads' }}
        >
          <MultiSelectChips>
            <MultiSelectChipList />
            <MultiSelectInput aria-label="Squads" />
          </MultiSelectChips>
          <MultiSelectContent>
            <MultiSelectEmpty />
            <MultiSelectList>
              {(option) => <MultiSelectItem key={option.value} option={option} />}
            </MultiSelectList>
          </MultiSelectContent>
        </MultiSelectRoot>
        <button type="reset">Reset squads</button>
        <button type="submit">Submit squads</button>
      </form>
      <output aria-label={`${label} submitted squads`}>{resetSubmitted}</output>

      <div data-testid={`${id}-custom-container`} className="w-full min-w-0">
        <MultiSelectRoot
          options={options}
          defaultValue={['design', 'engineering', 'support']}
          presentation="trigger"
        >
          <MultiSelectTrigger>
            <MultiSelectValue>{(option) => <span>{option.label}</span>}</MultiSelectValue>
          </MultiSelectTrigger>
        </MultiSelectRoot>
      </div>
      <MultiSelectRoot options={options} presentation="trigger">
        <MultiSelectTrigger aria-label={`${label} summary`}>
          <MultiSelectValue />
        </MultiSelectTrigger>
        <MultiSelectContent>
          <MultiSelectSearch aria-label={`${label} search`} />
          <MultiSelectEmpty />
          <MultiSelectList>
            {(option) => <MultiSelectItem key={option.value} option={option} />}
          </MultiSelectList>
        </MultiSelectContent>
      </MultiSelectRoot>
    </section>
  );
}

export function MultiSelectE2EFixture() {
  const isHydrated = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
  return (
    <main data-e2e-hydrated={isHydrated}>
      <h1>Multi Select E2E</h1>
      {bases.map((base) => (
        <MultiSelectCase key={base.id} {...base} />
      ))}
    </main>
  );
}
