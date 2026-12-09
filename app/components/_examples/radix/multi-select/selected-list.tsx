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
  MultiSelectSelectedList,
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
function Control() {
  return (
    <MultiSelectChips>
      <MultiSelectChipList />
      <MultiSelectInput aria-label="Teams" />
    </MultiSelectChips>
  );
}
export default function SelectedListExample() {
  return (
    <MultiSelectRoot options={options} defaultValue={['design']}>
      <Control />
      <Options />
      <MultiSelectSelectedList />
    </MultiSelectRoot>
  );
}
