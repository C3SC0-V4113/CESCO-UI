'use client';

import { useCallback, useState, type ReactNode } from 'react';

export function useSubmissionResult<T>() {
  const [submission, setSubmission] = useState<{ value: T | null; count: number }>({
    value: null,
    count: 0,
  });
  const record = useCallback((value: T) => {
    setSubmission((previous) => ({ value, count: previous.count + 1 }));
  }, []);
  const clear = useCallback(() => {
    setSubmission((previous) => ({ ...previous, value: null }));
  }, []);
  return { result: submission.value, count: submission.count, record, clear };
}

function defaultMessage(count: number) {
  return `Form submitted successfully (submission ${count}).`;
}

function defaultFormat(value: unknown) {
  return JSON.stringify(value, null, 2);
}

export function SubmissionStatus<T>({
  result,
  count,
  children,
  format = defaultFormat,
  statusLabel = 'Form status',
  resultLabel = 'Submitted values',
  successMessage = defaultMessage,
}: {
  result: T | null;
  count: number;
  children: ReactNode;
  format?: (value: T) => ReactNode;
  statusLabel?: string;
  resultLabel?: string;
  successMessage?: (count: number) => string;
}) {
  return (
    <>
      <p role="status" aria-label={statusLabel} className="sr-only">
        {result !== null ? successMessage(count) : ''}
      </p>
      {children}
      {result !== null && (
        <figure aria-label={resultLabel}>
          <pre>{format(result)}</pre>
        </figure>
      )}
    </>
  );
}
