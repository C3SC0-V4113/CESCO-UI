'use client';

import {
  ConfirmDialog,
  ConfirmDialogAction,
  ConfirmDialogCancel,
  ConfirmDialogContent,
  ConfirmDialogDescription,
  ConfirmDialogFooter,
  ConfirmDialogHeader,
  ConfirmDialogTitle,
  ConfirmDialogTrigger,
} from '@/registry/bases/radix/confirm-dialog/confirm-dialog';

function Heading() {
  return (
    <ConfirmDialogHeader>
      <ConfirmDialogTitle>Publish changes?</ConfirmDialogTitle>
      <ConfirmDialogDescription>
        Your changes become visible to everyone with the link.
      </ConfirmDialogDescription>
    </ConfirmDialogHeader>
  );
}

function Buttons() {
  return (
    <ConfirmDialogFooter>
      <ConfirmDialogCancel>Cancel</ConfirmDialogCancel>
      <ConfirmDialogAction>Publish</ConfirmDialogAction>
    </ConfirmDialogFooter>
  );
}

export default function ConfirmDialogBasicExample() {
  return (
    <ConfirmDialog>
      <ConfirmDialogTrigger>Publish changes</ConfirmDialogTrigger>
      <ConfirmDialogContent>
        <Heading />
        <Buttons />
      </ConfirmDialogContent>
    </ConfirmDialog>
  );
}
