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

export default function ConfirmDialogDestructiveExample() {
  return (
    <ConfirmDialog>
      <ConfirmDialogTrigger variant="destructive">Delete project</ConfirmDialogTrigger>
      <ConfirmDialogContent>
        <ConfirmDialogHeader>
          <ConfirmDialogTitle>Delete this project?</ConfirmDialogTitle>
          <ConfirmDialogDescription>
            This permanently removes the project and its files. You cannot undo this.
          </ConfirmDialogDescription>
        </ConfirmDialogHeader>
        <ConfirmDialogFooter>
          <ConfirmDialogCancel>Keep project</ConfirmDialogCancel>
          <ConfirmDialogAction variant="destructive">Delete project</ConfirmDialogAction>
        </ConfirmDialogFooter>
      </ConfirmDialogContent>
    </ConfirmDialog>
  );
}
