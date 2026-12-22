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
  { value: 'ada', label: 'Ada Lovelace' },
  { value: 'grace', label: 'Grace Hopper' },
  { value: 'katherine', label: 'Katherine Johnson' },
];
const descriptions = {
  ada: 'Mathematician',
  grace: 'Computer scientist',
  katherine: 'Research mathematician',
};

export default function CustomItemsExample() {
  return (
    <MultiSelectRoot options={options}>
      <MultiSelectChips>
        <MultiSelectChipList />
        <MultiSelectInput aria-label="People" />
      </MultiSelectChips>
      <MultiSelectContent>
        <MultiSelectEmpty />
        <MultiSelectList>
          {(option) => (
            <MultiSelectItem key={option.value} option={option}>
              <span
                aria-hidden="true"
                className="flex size-8 items-center justify-center rounded-full bg-muted text-xs"
              >
                {option.label.slice(0, 1)}
              </span>
              <span className="flex flex-col">
                <span>{option.label}</span>
                <span className="text-xs text-muted-foreground">
                  {descriptions[option.value as keyof typeof descriptions]}
                </span>
              </span>
            </MultiSelectItem>
          )}
        </MultiSelectList>
      </MultiSelectContent>
    </MultiSelectRoot>
  );
}
