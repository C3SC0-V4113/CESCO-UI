import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SubmissionStatus, useSubmissionResult } from '@/app/forms/_components/submission-result';

function PasswordForm() {
  const { result, count, record, clear } = useSubmissionResult<{ password: string }>();
  return (
    <SubmissionStatus
      result={result}
      count={count}
      format={(value) => `Password submitted (${value.password.length} characters)`}
      statusLabel="Save status"
      resultLabel="Result"
      successMessage={(number) => `Saved ${number} times.`}
    >
      <button type="button" onClick={() => record({ password: 'secret123' })}>
        Record
      </button>
      <button type="button" onClick={clear}>
        Clear
      </button>
    </SubmissionStatus>
  );
}

describe('submission result', () => {
  it('increments on repeated submissions, clears without resetting the count, and formats the payload', () => {
    render(<PasswordForm />);
    const status = screen.getByRole('status', { name: 'Save status' });
    expect(status.textContent).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    expect(status.textContent).toBe('Saved 1 times.');
    expect(screen.getByRole('figure', { name: 'Result' }).textContent).toBe(
      'Password submitted (9 characters)'
    );
    expect(screen.getByRole('figure', { name: 'Result' }).textContent).not.toContain('secret123');
    expect(status.textContent).not.toContain('secret123');
    fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    expect(status.textContent).toBe('Saved 2 times.');
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(status.textContent).toBe('');
    expect(screen.queryByRole('figure', { name: 'Result' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    expect(status.textContent).toBe('Saved 3 times.');
    expect(screen.getByRole('status', { name: 'Save status' })).toBe(status);
  });
});
