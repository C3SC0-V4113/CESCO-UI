'use client';

import {
  TruncatedText,
  TruncatedTextContent,
  useTruncatedText,
} from '@/registry/shared/components/truncated-text';

function Status() {
  const { isTruncated } = useTruncatedText();
  return (
    <span className="text-xs text-muted-foreground">
      Truncated: {isTruncated === null ? 'not measured yet' : isTruncated ? 'yes' : 'no'}
    </span>
  );
}

export default function DefaultExample() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <TruncatedText>
        <div className="flex flex-col gap-1">
          <TruncatedTextContent>
            Quarterly invoice for hosting, support and the premium analytics add-on
          </TruncatedTextContent>
          <Status />
        </div>
      </TruncatedText>
      <TruncatedText>
        <div className="flex flex-col gap-1">
          <TruncatedTextContent>Hosting invoice</TruncatedTextContent>
          <Status />
        </div>
      </TruncatedText>
      <TruncatedText>
        <div className="flex flex-col gap-1">
          <TruncatedTextContent lines={3}>
            The workspace was migrated to the new billing provider on the first of the month.
            Existing subscriptions keep their renewal dates, saved cards were moved over without any
            action on your side, and the next invoice lists every line item separately so it is
            easier to reconcile with your accounting records.
          </TruncatedTextContent>
          <Status />
        </div>
      </TruncatedText>
    </div>
  );
}
