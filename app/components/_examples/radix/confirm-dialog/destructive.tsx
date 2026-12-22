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
      <ConfirmDialogTitle>Delete this project?</ConfirmDialogTitle>
      <ConfirmDialogDescription>
        This permanently removes the project and its files. You cannot undo this.
      </ConfirmDialogDescription>
    </ConfirmDialogHeader>
  );
}

function Buttons() {
  return (
    <ConfirmDialogFooter>
      <ConfirmDialogCancel>Keep project</ConfirmDialogCancel>
      <ConfirmDialogAction variant="destructive">Delete project</ConfirmDialogAction>
    </ConfirmDialogFooter>
  );
}

export default function ConfirmDialogDestructiveExample() {
  return (
    <ConfirmDialog>
      <ConfirmDialogTrigger variant="destructive">Delete project</ConfirmDialogTrigger>
      <ConfirmDialogContent>
        <Heading />
        <Buttons />
      </ConfirmDialogContent>
    </ConfirmDialog>
  );
}
