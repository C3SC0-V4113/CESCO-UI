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

const labels: Label[] = [
  {
    id: 'bug',
    name: 'Bug',
    color: { token: 'destructive' },
    description: 'Something is not working',
  },
  { id: 'feature', name: 'Feature', color: { token: 'chart-2' }, description: 'A new capability' },
  { id: 'docs', name: 'Documentation', color: { token: 'chart-4' } },
  { id: 'chore', name: 'Chore', color: { token: 'chart-5' } },
];

export default function DefaultExample() {
  const [value, setValue] = useState<string[]>(['bug']);

  return (
    <LabelPickerRoot options={labels} value={value} onValueChange={setValue}>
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
