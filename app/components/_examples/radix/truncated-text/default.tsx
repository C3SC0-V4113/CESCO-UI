import { TruncatedTextContent } from '@/registry/shared/components/truncated-text';

export default function DefaultExample() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <TruncatedTextContent>
        Quarterly invoice for hosting, support and the premium analytics add-on
      </TruncatedTextContent>
      <TruncatedTextContent lines={3}>
        The workspace was migrated to the new billing provider on the first of the month. Existing
        subscriptions keep their renewal dates, saved cards were moved over without any action on
        your side, and the next invoice lists every line item separately so it is easier to
        reconcile with your accounting records.
      </TruncatedTextContent>
    </div>
  );
}
