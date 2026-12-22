'use client';

import { useRef, useState } from 'react';

import {
  ConfirmDialog,
  ConfirmDialogAction,
  ConfirmDialogCancel,
  ConfirmDialogContent,
  ConfirmDialogDescription,
  ConfirmDialogError,
  ConfirmDialogFooter,
  ConfirmDialogHeader,
  ConfirmDialogTitle,
  ConfirmDialogTrigger,
} from '@/registry/bases/radix/confirm-dialog/confirm-dialog';

function wait(milliseconds: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, milliseconds));
}

function Heading() {
  return (
    <ConfirmDialogHeader>
      <ConfirmDialogTitle>Archive this project?</ConfirmDialogTitle>
      <ConfirmDialogDescription>
        The dialog stays locked while the request runs. A failure keeps it open so you can try
        again.
      </ConfirmDialogDescription>
    </ConfirmDialogHeader>
  );
}

function Buttons({ onConfirm }: { onConfirm: () => Promise<void> }) {
  return (
    <ConfirmDialogFooter>
      <ConfirmDialogCancel>Cancel</ConfirmDialogCancel>
      <ConfirmDialogAction onConfirm={onConfirm}>Archive</ConfirmDialogAction>
    </ConfirmDialogFooter>
  );
}

function ArchiveContent({ onConfirm }: { onConfirm: () => Promise<void> }) {
  return (
    <ConfirmDialogContent>
      <Heading />
      <ConfirmDialogError />
      <Buttons onConfirm={onConfirm} />
    </ConfirmDialogContent>
  );
}

export default function ConfirmDialogAsyncErrorExample() {
  const attempts = useRef(0);
  const [result, setResult] = useState('');

  // The first attempt fails so the inline error is visible. The second one succeeds.
  async function archive() {
    attempts.current += 1;
    await wait(1200);
    if (attempts.current === 1) throw new Error('The server could not archive this project.');
    setResult('Project archived.');
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <ConfirmDialog>
        <ConfirmDialogTrigger>Archive project</ConfirmDialogTrigger>
        <ArchiveContent onConfirm={archive} />
      </ConfirmDialog>
      <p role="status" className="text-sm text-muted-foreground">
        {result}
      </p>
    </div>
  );
}
