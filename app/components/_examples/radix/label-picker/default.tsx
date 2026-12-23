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
  { id: 'bug', name: 'Bug', color: { token: 'red' }, description: 'Something is not working' },
  { id: 'feature', name: 'Feature', color: { token: 'blue' }, description: 'A new capability' },
  { id: 'docs', name: 'Documentation', color: { token: 'teal' } },
  { id: 'chore', name: 'Chore', color: { token: 'gray' } },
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
