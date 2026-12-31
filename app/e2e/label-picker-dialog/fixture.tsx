'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import * as Aria from '@/registry/bases/aria/label-picker/label-picker';
import {
  Dialog as AriaDialog,
  DialogHeader as AriaDialogHeader,
  DialogTitle as AriaDialogTitle,
} from '@/registry/bases/aria/ui/dialog';
import * as Base from '@/registry/bases/base/label-picker/label-picker';
import {
  Dialog as BaseDialog,
  DialogContent as BaseDialogContent,
  DialogHeader as BaseDialogHeader,
  DialogTitle as BaseDialogTitle,
} from '@/registry/bases/base/ui/dialog';
import * as Radix from '@/registry/bases/radix/label-picker/label-picker';
import {
  Dialog as RadixDialog,
  DialogContent as RadixDialogContent,
  DialogHeader as RadixDialogHeader,
  DialogTitle as RadixDialogTitle,
} from '@/registry/bases/radix/ui/dialog';
import { useHydrated } from '@/registry/shared/hooks/use-hydrated';

import type { Label, LabelDraft } from '@/registry/bases/base/label-picker/label-picker';

type Api = typeof Base | typeof Radix | typeof Aria;

const initialLabels: Label[] = [
  { id: 'bug', name: 'Bug', color: { token: 'chart-1' } },
  { id: 'feature', name: 'Feature', color: { token: 'chart-2' } },
];

// The picker is what a product puts in a dialog of its own: the Create dialog opens on top of it.
function PickerInDialog({ label, api }: { label: string; api: Api }) {
  const {
    LabelPickerRoot,
    LabelPickerChips,
    LabelPickerChipList,
    LabelPickerInput,
    LabelPickerContent,
    LabelPickerEmpty,
    LabelPickerList,
    LabelPickerCreateDialog,
    LabelPickerCreateTrigger,
  } = api;
  const [labels, setLabels] = useState(initialLabels);
  const [value, setValue] = useState<string[]>([]);

  async function createLabel(draft: LabelDraft) {
    const created = { ...draft, id: `label-${draft.name.toLowerCase()}` };
    setLabels((current) => [...current, created]);
    return created;
  }

  return (
    <LabelPickerRoot options={labels} value={value} onValueChange={setValue} onCreate={createLabel}>
      <LabelPickerChips>
        <LabelPickerChipList />
        <LabelPickerInput aria-label={`${label} labels`} />
      </LabelPickerChips>
      <LabelPickerContent>
        <LabelPickerEmpty />
        <LabelPickerList />
      </LabelPickerContent>
      <LabelPickerCreateTrigger>{`New ${label} label`}</LabelPickerCreateTrigger>
      <LabelPickerCreateDialog />
    </LabelPickerRoot>
  );
}

function Opener({ label, onOpen }: { label: string; onOpen: () => void }) {
  return <Button onClick={onOpen}>{`Open ${label} dialog`}</Button>;
}

function BaseCase() {
  const [open, setOpen] = useState(false);
  return (
    <section data-testid="base-dialog-fixture">
      <Opener label="Base UI" onOpen={() => setOpen(true)} />
      <BaseDialog open={open} onOpenChange={setOpen}>
        <BaseDialogContent>
          <BaseDialogHeader>
            <BaseDialogTitle>Base UI outer dialog</BaseDialogTitle>
          </BaseDialogHeader>
          <PickerInDialog label="Base UI" api={Base} />
        </BaseDialogContent>
      </BaseDialog>
    </section>
  );
}

function RadixCase() {
  const [open, setOpen] = useState(false);
  return (
    <section data-testid="radix-dialog-fixture">
      <Opener label="Radix" onOpen={() => setOpen(true)} />
      <RadixDialog open={open} onOpenChange={setOpen}>
        <RadixDialogContent>
          <RadixDialogHeader>
            <RadixDialogTitle>Radix outer dialog</RadixDialogTitle>
          </RadixDialogHeader>
          <PickerInDialog label="Radix" api={Radix} />
        </RadixDialogContent>
      </RadixDialog>
    </section>
  );
}

function AriaCase() {
  const [open, setOpen] = useState(false);
  return (
    <section data-testid="aria-dialog-fixture">
      <Opener label="React Aria" onOpen={() => setOpen(true)} />
      <AriaDialog isOpen={open} onOpenChange={setOpen}>
        <AriaDialogHeader>
          <AriaDialogTitle>React Aria outer dialog</AriaDialogTitle>
        </AriaDialogHeader>
        <PickerInDialog label="React Aria" api={Aria} />
      </AriaDialog>
    </section>
  );
}

export function LabelPickerDialogE2EFixture() {
  const hydrated = useHydrated();
  return (
    <main data-e2e-hydrated={hydrated}>
      <BaseCase />
      <RadixCase />
      <AriaCase />
    </main>
  );
}
