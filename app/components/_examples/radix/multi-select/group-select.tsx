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
} from '@/registry/bases/radix/multi-select/multi-select';

const options = [
  { value: 'design', label: 'Design', group: 'Creative' },
  { value: 'writing', label: 'Writing', group: 'Creative' },
  { value: 'frontend', label: 'Frontend', group: 'Engineering' },
  { value: 'backend', label: 'Backend', group: 'Engineering' },
  { value: 'infra', label: 'Infrastructure', group: 'Engineering', disabled: true },
];

export default function GroupSelectExample() {
  return (
    <MultiSelectRoot options={options}>
      <MultiSelectChips>
        <MultiSelectChipList max={3} />
        <MultiSelectInput aria-label="Skills" />
      </MultiSelectChips>
      <MultiSelectContent>
        <MultiSelectEmpty />
        <MultiSelectList hasSelectAll hasGroupToggle>
          {(option) => <MultiSelectItem key={option.value} option={option} />}
        </MultiSelectList>
      </MultiSelectContent>
    </MultiSelectRoot>
  );
}
