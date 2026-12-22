'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  ConfirmProvider,
  useConfirmContext,
} from '@/registry/bases/radix/confirm-dialog/confirm-dialog';

function SignOutButton() {
  const { confirm } = useConfirmContext();
  const [result, setResult] = useState('');

  async function signOut() {
    const confirmed = await confirm({
      title: 'Sign out?',
      description: 'You will need to sign in again to continue.',
      confirmLabel: 'Sign out',
    });
    setResult(confirmed ? 'Signed out.' : 'Still signed in.');
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <Button variant="outline" onClick={() => void signOut()}>
        Sign out
      </Button>
      <p role="status" className="text-sm text-muted-foreground">
        {result}
      </p>
    </div>
  );
}

// Mount the provider once near the root of your app. Any descendant can await confirm().
export default function ConfirmProviderExample() {
  return (
    <ConfirmProvider cancelLabel="Stay signed in">
      <SignOutButton />
    </ConfirmProvider>
  );
}
