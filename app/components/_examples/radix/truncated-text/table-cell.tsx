'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Toggletip,
  ToggletipContent,
  ToggletipTrigger,
} from '@/registry/bases/radix/toggletip/toggletip';
import {
  TruncatedText,
  TruncatedTextContent,
  useTruncatedText,
} from '@/registry/shared/components/truncated-text';

type Row = { customer: string; plan: string; note: string };

const rows: Row[] = [
  {
    customer: 'Ana Torres',
    plan: 'Team',
    note: 'Asked to move the renewal to the first of the month and to send every invoice to the finance mailbox.',
  },
  { customer: 'Luis Vega', plan: 'Solo', note: 'Paid by card.' },
  {
    customer: 'Marta Ruiz',
    plan: 'Business',
    note: 'Needs a purchase order number on each invoice before her accounting department approves the payment.',
  },
];

// The panel opens from a button with its own name, so the full text is reachable with the
// keyboard and by touch. The button only exists while the text is cut off.
function FullNoteButton({ customer, note }: { customer: string; note: string }) {
  const { isTruncated } = useTruncatedText();
  if (!isTruncated) return null;

  return (
    <Toggletip>
      <ToggletipTrigger label={`Full note for ${customer}`} />
      <ToggletipContent align="end">{note}</ToggletipContent>
    </Toggletip>
  );
}

export default function TableCellExample() {
  return (
    <Table className="table-fixed">
      <TableHeader>
        <TableRow>
          <TableHead className="w-28">Customer</TableHead>
          <TableHead className="w-24">Plan</TableHead>
          <TableHead>Note</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(({ customer, plan, note }) => (
          <TableRow key={customer}>
            <TableCell>{customer}</TableCell>
            <TableCell>{plan}</TableCell>
            <TableCell>
              <TruncatedText>
                <div className="flex items-center gap-1">
                  <TruncatedTextContent>{note}</TruncatedTextContent>
                  <FullNoteButton customer={customer} note={note} />
                </div>
              </TruncatedText>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
