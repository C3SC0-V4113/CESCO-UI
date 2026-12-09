'use client';

import {
  MultiSelectRoot,
  MultiSelectChips,
  MultiSelectChipList,
  MultiSelectInput,
  MultiSelectContent,
  MultiSelectList,
  MultiSelectItem,
  MultiSelectEmpty,
} from '@/registry/bases/radix/multi-select/multi-select';

const options = [
  { value: 'design', label: 'Design' },
  { value: 'engineering', label: 'Engineering' },
  { value: 'support', label: 'Support' },
  { value: 'research', label: 'Research' },
];

function Options() {
  return (
    <MultiSelectContent>
      <MultiSelectEmpty />
      <MultiSelectList>
        {(option) => <MultiSelectItem key={option.value} option={option} />}
      </MultiSelectList>
    </MultiSelectContent>
  );
}
export default function OverflowExample() {
  return (
    <MultiSelectRoot options={options} defaultValue={['design', 'engineering', 'support']}>
      <MultiSelectChips>
        <MultiSelectChipList max={2} />
        <MultiSelectInput aria-label="Teams" />
      </MultiSelectChips>
      <Options />
    </MultiSelectRoot>
  );
}
