'use client';

import { useRef, useState } from 'react';

import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import {
  ConfirmDialog,
  ConfirmDialogAction,
  ConfirmDialogBody,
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

export default function ConfirmDialogReasonExample() {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [reason, setReason] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [result, setResult] = useState('');

  // Return false to keep the dialog open without showing the dialog error. A synchronous
  // check does not lock the dialog, so focus can move back to the field right away.
  function reject() {
    const value = reason.trim();
    if (!value) {
      setInvalid(true);
      textareaRef.current?.focus();
      return false;
    }
    return save(value);
  }

  async function save(value: string) {
    await wait(800);
    setResult(`Request rejected: ${value}`);
  }

  function reset(open: boolean) {
    if (open) return;
    setReason('');
    setInvalid(false);
  }

  function changeReason(value: string) {
    setReason(value);
    setInvalid(false);
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <ConfirmDialog onOpenChange={reset}>
        <ConfirmDialogTrigger variant="destructive">Reject request</ConfirmDialogTrigger>
        <ConfirmDialogContent>
          <ConfirmDialogHeader>
            <ConfirmDialogTitle>Reject this request?</ConfirmDialogTitle>
            <ConfirmDialogDescription>The applicant sees your reason.</ConfirmDialogDescription>
          </ConfirmDialogHeader>
          <ConfirmDialogBody>
            <Field data-invalid={invalid || undefined}>
              <FieldLabel htmlFor="reject-reason">Reason</FieldLabel>
              <Textarea
                id="reject-reason"
                ref={textareaRef}
                value={reason}
                aria-invalid={invalid || undefined}
                aria-describedby={invalid ? 'reject-reason-error' : undefined}
                onChange={(event) => changeReason(event.target.value)}
              />
              {invalid ? (
                <FieldError id="reject-reason-error">Enter a reason to continue.</FieldError>
              ) : null}
            </Field>
          </ConfirmDialogBody>
          <ConfirmDialogError />
          <ConfirmDialogFooter>
            <ConfirmDialogCancel>Cancel</ConfirmDialogCancel>
            <ConfirmDialogAction variant="destructive" onConfirm={reject}>
              Reject
            </ConfirmDialogAction>
          </ConfirmDialogFooter>
        </ConfirmDialogContent>
      </ConfirmDialog>
      <p role="status" className="text-sm text-muted-foreground">
        {result}
      </p>
    </div>
  );
}
