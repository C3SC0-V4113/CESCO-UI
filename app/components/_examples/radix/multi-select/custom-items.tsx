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

function Person({ name, description }: { name: string; description: string }) {
  return (
    <>
      <span
        aria-hidden="true"
        className="flex size-8 items-center justify-center rounded-full bg-muted text-xs"
      >
        {name.slice(0, 1)}
      </span>
      <span className="flex flex-col">
        <span>{name}</span>
        <span className="text-xs text-muted-foreground">{description}</span>
      </span>
    </>
  );
}
function Options() {
  return (
    <MultiSelectContent>
      <MultiSelectEmpty />
      <MultiSelectList>
        {(option) => (
          <MultiSelectItem key={option.value} option={option}>
            <Person
              name={option.label}
              description={descriptions[option.value as keyof typeof descriptions]}
            />
          </MultiSelectItem>
        )}
      </MultiSelectList>
    </MultiSelectContent>
  );
}
function Control() {
  return (
    <MultiSelectChips>
      <MultiSelectChipList />
      <MultiSelectInput aria-label="People" />
    </MultiSelectChips>
  );
}
export default function CustomItemsExample() {
  return (
    <MultiSelectRoot options={options}>
      <Control />
      <Options />
    </MultiSelectRoot>
  );
}
