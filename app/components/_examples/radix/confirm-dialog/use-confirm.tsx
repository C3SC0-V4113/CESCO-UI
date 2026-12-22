'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { useConfirm } from '@/registry/bases/radix/confirm-dialog/confirm-dialog';

function wait(milliseconds: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, milliseconds));
}

export default function UseConfirmExample() {
  const { confirm, dialog } = useConfirm();
  const [result, setResult] = useState('');

  async function removeMember() {
    const confirmed = await confirm({
      title: 'Remove Maria from the team?',
      description: 'She loses access to every project immediately.',
      confirmLabel: 'Remove',
      variant: 'destructive',
      onConfirm: () => wait(800),
    });
    setResult(confirmed ? 'Maria was removed.' : 'Nothing changed.');
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <Button variant="outline" onClick={() => void removeMember()}>
        Remove member
      </Button>
      <p role="status" className="text-sm text-muted-foreground">
        {result}
      </p>
      {dialog}
    </div>
  );
}
