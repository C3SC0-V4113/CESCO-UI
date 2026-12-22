'use client';

import { useRef, useState, type RefObject } from 'react';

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

type ReasonFieldProps = {
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  value: string;
  isInvalid: boolean;
  onValueChange: (value: string) => void;
};

function ReasonField({ textareaRef, value, isInvalid, onValueChange }: ReasonFieldProps) {
  return (
    <Field data-invalid={isInvalid || undefined}>
      <FieldLabel htmlFor="reject-reason">Reason</FieldLabel>
      <Textarea
        id="reject-reason"
        ref={textareaRef}
        value={value}
        aria-invalid={isInvalid || undefined}
        aria-describedby={isInvalid ? 'reject-reason-error' : undefined}
        onChange={(event) => onValueChange(event.target.value)}
      />
      {isInvalid ? (
        <FieldError id="reject-reason-error">Enter a reason to continue.</FieldError>
      ) : null}
    </Field>
  );
}

function Heading() {
  return (
    <ConfirmDialogHeader>
      <ConfirmDialogTitle>Reject this request?</ConfirmDialogTitle>
      <ConfirmDialogDescription>The applicant sees your reason.</ConfirmDialogDescription>
    </ConfirmDialogHeader>
  );
}

function Buttons({ onConfirm }: { onConfirm: () => boolean | Promise<void> }) {
  return (
    <ConfirmDialogFooter>
      <ConfirmDialogCancel>Cancel</ConfirmDialogCancel>
      <ConfirmDialogAction variant="destructive" onConfirm={onConfirm}>
        Reject
      </ConfirmDialogAction>
    </ConfirmDialogFooter>
  );
}

function ReasonBody(field: ReasonFieldProps) {
  return (
    <>
      <ConfirmDialogBody>
        <ReasonField {...field} />
      </ConfirmDialogBody>
      <ConfirmDialogError />
    </>
  );
}

function ReasonContent({
  field,
  onConfirm,
}: {
  field: ReasonFieldProps;
  onConfirm: () => boolean | Promise<void>;
}) {
  return (
    <ConfirmDialogContent>
      <Heading />
      <ReasonBody {...field} />
      <Buttons onConfirm={onConfirm} />
    </ConfirmDialogContent>
  );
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
        <ReasonContent
          field={{ textareaRef, value: reason, isInvalid: invalid, onValueChange: changeReason }}
          onConfirm={reject}
        />
      </ConfirmDialog>
      <p role="status" className="text-sm text-muted-foreground">
        {result}
      </p>
    </div>
  );
}
