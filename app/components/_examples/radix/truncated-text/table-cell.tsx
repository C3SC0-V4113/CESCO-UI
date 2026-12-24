'use client';

import { useState } from 'react';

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
// keyboard and by touch. The button exists while the text is cut off, and stays while it has
// focus or its panel is open, even if the text stops overflowing.
function FullNoteButton({ customer, note }: { customer: string; note: string }) {
  const { isTruncated } = useTruncatedText();
  const [isOpen, setIsOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  if (!isTruncated && !isOpen && !isFocused) return null;

  return (
    <span className="print:hidden">
      <Toggletip open={isOpen} onOpenChange={setIsOpen}>
        <ToggletipTrigger
          label={`Full note for ${customer}`}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
        />
        <ToggletipContent align="end">{note}</ToggletipContent>
      </Toggletip>
    </span>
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
            <TableCell className="whitespace-normal">
              <TruncatedText>
                <div className="flex min-h-6 items-center gap-1">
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
