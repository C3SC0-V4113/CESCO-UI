'use client';

import { useEffect, useRef, useState } from 'react';

type CopyButtonLabels = {
  /** Accessible name of an icon-only button. */
  copy: string;
  /** Live region message after the value was copied. */
  copied: string;
  /** Live region message when copying failed. */
  failed: string;
};

type CopyStatus = 'idle' | 'copied' | 'failed';

type CopyValue = string | (() => string | Promise<string>);

const defaultLabels: CopyButtonLabels = {
  copy: 'Copy',
  copied: 'Copied',
  failed: 'Copy failed',
};

type UseCopyButtonOptions = {
  value: CopyValue;
  timeout: number;
  labels?: Partial<CopyButtonLabels>;
  onCopy?: (value: string) => void;
  onError?: (error: unknown) => void;
};

function useCopyButton({ value, timeout, labels, onCopy, onError }: UseCopyButtonOptions) {
  const text: CopyButtonLabels = {
    copy: labels?.copy ?? defaultLabels.copy,
    copied: labels?.copied ?? defaultLabels.copied,
    failed: labels?.failed ?? defaultLabels.failed,
  };
  const [status, setStatus] = useState<CopyStatus>('idle');
  const [announcement, setAnnouncement] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(true);
  const operation = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  function settle(next: CopyStatus, message: string) {
    clearTimeout(timer.current);
    setStatus(next);
    setAnnouncement(message);
    timer.current = setTimeout(() => {
      setStatus('idle');
      setAnnouncement('');
    }, timeout);
  }

  // Latest press wins: an older copy that is still pending can no longer write to
  // the clipboard, change the feedback or call the callbacks.
  function copy() {
    const id = ++operation.current;
    clearTimeout(timer.current);
    setStatus('idle');
    setAnnouncement('');
    const isCurrent = () => mounted.current && operation.current === id;
    const succeed = (copied: string) => {
      if (!isCurrent()) return;
      settle('copied', text.copied);
      // Callbacks run outside the clipboard promise chain, so a throwing consumer
      // callback surfaces as its own error and never turns into a failed copy.
      if (onCopy) queueMicrotask(() => onCopy(copied));
    };
    const fail = (error: unknown) => {
      if (!isCurrent()) return;
      settle('failed', text.failed);
      if (onError) queueMicrotask(() => onError(error));
    };

    try {
      const produced = typeof value === 'function' ? value() : value;
      if (typeof produced === 'string') {
        // Start the write inside the user gesture: Safari rejects it after an await.
        navigator.clipboard.writeText(produced).then(() => succeed(produced), fail);
      } else if (typeof ClipboardItem !== 'undefined' && 'write' in navigator.clipboard) {
        // A deferred ClipboardItem keeps the gesture while the text is still loading.
        let copied = '';
        const blob = produced.then((resolved) => {
          if (!isCurrent()) throw new Error('Copy superseded by a newer press.');
          copied = resolved;
          return new Blob([resolved], { type: 'text/plain' });
        });
        blob.catch(() => {}); // a superseded press rejects its own item; the write reports it
        navigator.clipboard
          .write([new ClipboardItem({ 'text/plain': blob })])
          .then(() => succeed(copied), fail);
      } else {
        produced
          .then(async (resolved) => {
            if (!isCurrent()) return;
            await navigator.clipboard.writeText(resolved);
            succeed(resolved);
          })
          .catch(fail);
      }
    } catch (error) {
      fail(error);
    }
  }

  return { status, announcement, text, copy };
}

export {
  useCopyButton,
  type CopyButtonLabels,
  type CopyStatus,
  type CopyValue,
  type UseCopyButtonOptions,
};
