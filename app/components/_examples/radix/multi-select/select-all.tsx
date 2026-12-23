'use client';

import {
  MultiSelectRoot,
  MultiSelectChips,
  MultiSelectChipList,
  MultiSelectInput,
  MultiSelectContent,
  MultiSelectEmpty,
  MultiSelectList,
  MultiSelectItem,
  MultiSelectClear,
} from '@/registry/bases/radix/multi-select/multi-select';

const options = [
  { value: 'design', label: 'Design' },
  { value: 'engineering', label: 'Engineering' },
  { value: 'support', label: 'Support' },
  { value: 'research', label: 'Research' },
  { value: 'legal', label: 'Legal', disabled: true },
];

export default function SelectAllExample() {
  return (
    <MultiSelectRoot options={options}>
      <MultiSelectChips>
        <MultiSelectChipList max={3} />
        <MultiSelectInput aria-label="Teams" />
      </MultiSelectChips>
      <MultiSelectContent>
        <MultiSelectEmpty />
        <MultiSelectList hasSelectAll>
          {(option) => <MultiSelectItem key={option.value} option={option} />}
        </MultiSelectList>
      </MultiSelectContent>
      <MultiSelectClear />
    </MultiSelectRoot>
  );
}
