'use client';

import { ChevronDownIcon, ChevronUpIcon } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';

import { Button } from '@/registry/bases/radix/ui/button';
import {
  TruncatedText,
  TruncatedTextContent,
  useTruncatedText,
} from '@/registry/shared/components/truncated-text';

type ShowMoreButtonProps = {
  label: string;
  contextLabel?: string;
  isExpanded: boolean;
  controls: string;
  onToggle: () => void;
};

// The button stays while the text is expanded or the button has focus, even when the text fits,
// and goes away only after focus has left it. Its row keeps the height of the button, so the
// layout does not move when the button appears after hydration.
function ShowMoreButton({
  label,
  contextLabel,
  isExpanded,
  controls,
  onToggle,
}: ShowMoreButtonProps) {
  const { isTruncated } = useTruncatedText();
  const [focused, setFocused] = useState(false);
  const visible = isTruncated || isExpanded || focused;

  return (
    <div className="flex min-h-6 items-center print:hidden">
      {visible ? (
        <Button
          type="button"
          variant="link"
          size="xs"
          aria-expanded={isExpanded}
          aria-controls={controls}
          onClick={onToggle}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        >
          {label}
          {contextLabel ? (
            <>
              {' '}
              <span className="sr-only">{contextLabel}</span>
            </>
          ) : null}
          {isExpanded ? (
            <ChevronUpIcon data-icon="inline-end" />
          ) : (
            <ChevronDownIcon data-icon="inline-end" />
          )}
        </Button>
      ) : null}
    </div>
  );
}

type ShowMoreTextProps = {
  children: ReactNode;
  /** Visible text of the button. The name stays the same while the text expands. */
  label?: string;
  /** Visually hidden text that completes the accessible name, for example `for Billing`. */
  contextLabel?: string;
};

function ShowMoreText({ children, label = 'Full description', contextLabel }: ShowMoreTextProps) {
  const [expanded, setExpanded] = useState(false);
  const contentId = useId();

  return (
    <TruncatedText>
      <div className="flex w-full max-w-md flex-col items-start gap-1" data-slot="show-more-text">
        <TruncatedTextContent id={contentId} lines={expanded ? 'none' : 2}>
          {children}
        </TruncatedTextContent>
        <ShowMoreButton
          label={label}
          contextLabel={contextLabel}
          isExpanded={expanded}
          controls={contentId}
          onToggle={() => setExpanded((value) => !value)}
        />
      </div>
    </TruncatedText>
  );
}

export default function ShowMoreExample() {
  return (
    <ShowMoreText contextLabel="for Billing">
      Billing is handled by your workspace owner. Invoices are issued on the first day of each
      month, payments are collected from the saved card and a receipt is emailed to every member
      with the billing role, so nobody has to ask for a copy.
    </ShowMoreText>
  );
}
