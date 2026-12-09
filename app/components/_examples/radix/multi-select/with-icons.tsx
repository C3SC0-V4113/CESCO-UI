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
import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';

import type { MultiSelectOption } from '@/registry/bases/radix/multi-select/multi-select';

const options = [
  { value: 'design', label: 'Design' },
  { value: 'engineering', label: 'Engineering' },
];

function OptionContent({ option }: { option: MultiSelectOption<string | number> }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1">
      <IconPlaceholder
        lucide="StarIcon"
        tabler="IconStar"
        hugeicons="StarIcon"
        phosphor="StarIcon"
        remixicon="RiStarLine"
        className="size-4 shrink-0"
      />
      <span className="truncate">{option.label}</span>
    </span>
  );
}

function IconControl() {
  return (
    <MultiSelectChips>
      <MultiSelectChipList>{(option) => <OptionContent option={option} />}</MultiSelectChipList>
      <MultiSelectInput aria-label="Teams with icons" />
    </MultiSelectChips>
  );
}

function IconOptions() {
  return (
    <MultiSelectContent>
      <MultiSelectEmpty />
      <MultiSelectList>
        {(option) => (
          <MultiSelectItem key={option.value} option={option}>
            <OptionContent option={option} />
          </MultiSelectItem>
        )}
      </MultiSelectList>
    </MultiSelectContent>
  );
}

export default function WithIconsExample() {
  return (
    <MultiSelectRoot options={options} defaultValue={['design']}>
      <IconControl />
      <IconOptions />
    </MultiSelectRoot>
  );
}
