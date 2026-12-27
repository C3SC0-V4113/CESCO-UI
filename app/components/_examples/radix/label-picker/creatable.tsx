'use client';

import { useState } from 'react';

import {
  LabelPickerChipList,
  LabelPickerChips,
  LabelPickerContent,
  LabelPickerEmpty,
  LabelPickerInput,
  LabelPickerList,
  LabelPickerRoot,
  type Label,
} from '@/registry/bases/radix/label-picker/label-picker';

const initialLabels: Label[] = [
  { id: 'bug', name: 'Bug', color: { token: 'destructive' } },
  { id: 'feature', name: 'Feature', color: { token: 'chart-2' } },
];

export default function CreatableExample() {
  const [labels, setLabels] = useState(initialLabels);
  const [value, setValue] = useState<string[]>([]);

  return (
    <LabelPickerRoot
      options={labels}
      value={value}
      onValueChange={setValue}
      // The draft has the typed name and the next palette color. You own the id and the storage.
      onCreate={(draft) => {
        const label = { ...draft, id: `label-${draft.name.toLowerCase()}` };
        setLabels((current) => [...current, label]);
        return label;
      }}
    >
      <LabelPickerChips>
        <LabelPickerChipList />
        <LabelPickerInput aria-label="Labels" />
      </LabelPickerChips>
      <LabelPickerContent>
        <LabelPickerEmpty />
        <LabelPickerList />
      </LabelPickerContent>
    </LabelPickerRoot>
  );
}
