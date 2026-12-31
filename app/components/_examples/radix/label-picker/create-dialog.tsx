'use client';

import { useState } from 'react';

import {
  LabelPickerChipList,
  LabelPickerChips,
  LabelPickerContent,
  LabelPickerCreateDialog,
  LabelPickerCreateTrigger,
  LabelPickerEmpty,
  LabelPickerInput,
  LabelPickerList,
  LabelPickerRoot,
  type Label,
  type LabelDraft,
} from '@/registry/bases/radix/label-picker/label-picker';

const initialLabels: Label[] = [
  { id: 'bug', name: 'Bug', color: { token: 'chart-1' } },
  { id: 'feature', name: 'Feature', color: { token: 'chart-2' } },
];

export default function CreateDialogExample() {
  const [labels, setLabels] = useState(initialLabels);
  const [value, setValue] = useState<string[]>([]);

  // Stands in for a request. A rejection keeps the dialog open with an error.
  async function createLabel(draft: LabelDraft) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    const label = { ...draft, id: `label-${draft.name.toLowerCase()}` };
    setLabels((current) => [...current, label]);
    return label;
  }

  return (
    <LabelPickerRoot options={labels} value={value} onValueChange={setValue} onCreate={createLabel}>
      <div className="flex w-full flex-col items-start gap-2">
        <LabelPickerChips className="w-full">
          <LabelPickerChipList />
          <LabelPickerInput aria-label="Labels" />
        </LabelPickerChips>
        <LabelPickerCreateTrigger />
      </div>
      <LabelPickerContent>
        <LabelPickerEmpty />
        <LabelPickerList />
      </LabelPickerContent>
      <LabelPickerCreateDialog />
    </LabelPickerRoot>
  );
}
