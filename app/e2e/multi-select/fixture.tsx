'use client';

import { useEffect, useState } from 'react';

import * as Aria from '@/registry/bases/aria/multi-select/multi-select';
import { Button as AriaButton } from '@/registry/bases/aria/ui/button';
import * as Base from '@/registry/bases/base/multi-select/multi-select';
import { Button as BaseButton } from '@/registry/bases/base/ui/button';
import * as Radix from '@/registry/bases/radix/multi-select/multi-select';
import { Button as RadixButton } from '@/registry/bases/radix/ui/button';
import { useHydrated } from '@/registry/shared/hooks/use-hydrated';

const options = [
  {
    value: 'design',
    label:
      'Design Systems and Product Strategy for Global Teams Building Accessible, Resilient, High-Quality Experiences Across Multiple Products and Platforms',
  },
  { value: 'engineering', label: 'Engineering Productivity and Developer Tools' },
  { value: 'support', label: 'Customer Support and Success Operations' },
];

const bases = [
  { id: 'base', label: 'Base UI', api: Base, Button: BaseButton },
  { id: 'radix', label: 'Radix', api: Radix, Button: RadixButton },
  { id: 'aria', label: 'React Aria', api: Aria, Button: AriaButton },
] as const;

const remoteTeams = [
  { value: 'design', label: 'Design' },
  { value: 'engineering', label: 'Engineering' },
  { value: 'support', label: 'Support' },
];

function ModesCase({
  id,
  label,
  api,
  Button,
}: {
  id: string;
  label: string;
  api: (typeof bases)[number]['api'];
  Button: (typeof bases)[number]['Button'];
}) {
  const { MultiSelect } = api;
  const [items, setItems] = useState(remoteTeams);
  const [submitted, setSubmitted] = useState('');
  const [query, setQuery] = useState('');
  const [result, setResult] = useState({ query: '', options: remoteTeams });
  useEffect(() => {
    let stale = false;
    const timer = setTimeout(() => {
      if (stale) return;
      setResult({
        query,
        options: remoteTeams.filter((team) =>
          team.label.toLowerCase().includes(query.toLowerCase())
        ),
      });
    }, 400);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [query]);
  return (
    <section aria-label={`${label} modes fixture`} data-testid={`${id}-modes`}>
      <form
        aria-label={`${label} tags form`}
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(JSON.stringify(new FormData(event.currentTarget).getAll('tags')));
        }}
      >
        <MultiSelect
          name="tags"
          aria-label={`${label} tags`}
          options={items}
          freeTags
          tagDelimiters={[',']}
          onCreate={async (name) => {
            await new Promise((resolve) => setTimeout(resolve, 200));
            const created = { value: `id-${name.toLowerCase()}`, label: name };
            setItems((current) => [...current, created]);
            return created;
          }}
        />
        <Button type="submit">{`Submit ${label} tags`}</Button>
      </form>
      <output aria-label={`${label} submitted tags`}>{submitted}</output>
      <MultiSelect
        aria-label={`${label} remote`}
        options={result.options}
        filter={false}
        inputValue={query}
        onInputValueChange={setQuery}
        loading={result.query !== query}
      />
    </section>
  );
}

function MultiSelectCase({
  id,
  label,
  api,
  Button,
}: {
  id: string;
  label: string;
  api: (typeof bases)[number]['api'];
  Button: (typeof bases)[number]['Button'];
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
        <Button type="submit">Submit teams</Button>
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
        <Button type="reset">Reset squads</Button>
        <Button type="submit">Submit squads</Button>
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
  const isHydrated = useHydrated();
  return (
    <main data-e2e-hydrated={isHydrated}>
      <h1>Multi Select E2E</h1>
      {bases.map((base) => (
        <MultiSelectCase key={base.id} {...base} />
      ))}
      {bases.map((base) => (
        <ModesCase key={base.id} {...base} />
      ))}
    </main>
  );
}
