'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import * as Aria from '@/registry/bases/aria/label-picker/label-picker';
import * as Base from '@/registry/bases/base/label-picker/label-picker';
import * as Radix from '@/registry/bases/radix/label-picker/label-picker';
import { useHydrated } from '@/registry/shared/hooks/use-hydrated';

import type { Label, LabelDraft } from '@/registry/bases/base/label-picker/label-picker';

const bases = [
  { id: 'base', label: 'Base UI', api: Base },
  { id: 'radix', label: 'Radix', api: Radix },
  { id: 'aria', label: 'React Aria', api: Aria },
] as const;

const initialLabels: Label[] = [
  { id: 'bug', name: 'Bug', color: { token: 'chart-1' } },
  { id: 'feature', name: 'Feature', color: { token: 'chart-2' } },
];

function LabelPickerCase({
  id,
  label,
  api,
}: {
  id: string;
  label: string;
  api: (typeof bases)[number]['api'];
}) {
  const {
    LabelPickerRoot,
    LabelPickerChips,
    LabelPickerChipList,
    LabelPickerInput,
    LabelPickerContent,
    LabelPickerEmpty,
    LabelPickerList,
    LabelPickerCreateDialog,
    LabelPickerCreateTrigger,
  } = api;
  const [labels, setLabels] = useState(initialLabels);
  const [value, setValue] = useState<string[]>([]);
  const [submits, setSubmits] = useState(0);
  const [drafts, setDrafts] = useState<LabelDraft[]>([]);

  // "Fail" rejects, every other name resolves after a short wait.
  async function createLabel(draft: LabelDraft) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    if (draft.name.toLowerCase() === 'fail') throw new Error('The server said no');
    setDrafts((current) => [...current, draft]);
    const created = { ...draft, id: `label-${draft.name.toLowerCase()}` };
    setLabels((current) => [...current, created]);
    return created;
  }

  return (
    <section aria-label={`${label} label picker fixture`} data-testid={`${id}-fixture`}>
      <h2>{label}</h2>
      <form
        aria-label={`${label} labels form`}
        onSubmit={(event) => {
          event.preventDefault();
          setSubmits((count) => count + 1);
        }}
      >
        <LabelPickerRoot
          options={labels}
          value={value}
          onValueChange={setValue}
          onCreate={createLabel}
        >
          <LabelPickerChips>
            <LabelPickerChipList />
            <LabelPickerInput aria-label={`${label} labels`} />
          </LabelPickerChips>
          <LabelPickerContent>
            <LabelPickerEmpty />
            <LabelPickerList />
          </LabelPickerContent>
          <LabelPickerCreateTrigger>{`New ${label} label`}</LabelPickerCreateTrigger>
          <LabelPickerCreateDialog />
        </LabelPickerRoot>
        <Button type="submit">{`Submit ${label}`}</Button>
      </form>
      <output aria-label={`${label} submits`}>{submits}</output>
      <output aria-label={`${label} value`}>{value.join(',')}</output>
      <output aria-label={`${label} drafts`}>{JSON.stringify(drafts)}</output>
    </section>
  );
}

export function LabelPickerE2EFixture() {
  const hydrated = useHydrated();
  return (
    <main data-e2e-hydrated={hydrated}>
      {bases.map((base) => (
        <LabelPickerCase key={base.id} {...base} />
      ))}
    </main>
  );
}
