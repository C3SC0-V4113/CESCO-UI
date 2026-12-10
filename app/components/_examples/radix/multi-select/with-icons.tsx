'use client';

import { PaletteIcon, CodeIcon, MegaphoneIcon, HeadsetIcon } from 'lucide-react';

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

import type { MultiSelectOption } from '@/registry/bases/radix/multi-select/multi-select';

const options = [
  { value: 'design', label: 'Design' },
  { value: 'engineering', label: 'Engineering' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'support', label: 'Support' },
];

const icons: Record<string, typeof PaletteIcon> = {
  design: PaletteIcon,
  engineering: CodeIcon,
  marketing: MegaphoneIcon,
  support: HeadsetIcon,
};

function OptionContent({ option }: { option: MultiSelectOption<string | number> }) {
  const Icon = icons[option.value];
  return (
    <span className="inline-flex min-w-0 items-center gap-1">
      {Icon && <Icon aria-hidden="true" className="size-4 shrink-0" />}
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
