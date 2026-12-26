import { notFound } from 'next/navigation';

import AriaDefault from '@/app/components/_examples/aria/truncated-text/default';
import AriaDetect from '@/app/components/_examples/aria/truncated-text/detect';
import AriaShowMore from '@/app/components/_examples/aria/truncated-text/show-more';
import AriaTableCell from '@/app/components/_examples/aria/truncated-text/table-cell';
import BaseDefault from '@/app/components/_examples/base/truncated-text/default';
import BaseDetect from '@/app/components/_examples/base/truncated-text/detect';
import BaseShowMore from '@/app/components/_examples/base/truncated-text/show-more';
import BaseTableCell from '@/app/components/_examples/base/truncated-text/table-cell';
import RadixDefault from '@/app/components/_examples/radix/truncated-text/default';
import RadixDetect from '@/app/components/_examples/radix/truncated-text/detect';
import RadixShowMore from '@/app/components/_examples/radix/truncated-text/show-more';
import RadixTableCell from '@/app/components/_examples/radix/truncated-text/table-cell';

const fixtures = [
  {
    id: 'base',
    Default: BaseDefault,
    Detect: BaseDetect,
    ShowMore: BaseShowMore,
    TableCell: BaseTableCell,
  },
  {
    id: 'radix',
    Default: RadixDefault,
    Detect: RadixDetect,
    ShowMore: RadixShowMore,
    TableCell: RadixTableCell,
  },
  {
    id: 'aria',
    Default: AriaDefault,
    Detect: AriaDetect,
    ShowMore: AriaShowMore,
    TableCell: AriaTableCell,
  },
];

// Server-rendered examples, so the e2e suite can check them without JavaScript.
export default function TruncatedTextE2EPage() {
  if (process.env.PLAYWRIGHT_E2E !== '1') notFound();
  return (
    <main className="space-y-8 p-6">
      {fixtures.map(({ id, Default, Detect, ShowMore, TableCell }) => (
        <section key={id} id={`fixture-${id}`} className="space-y-6">
          <Default />
          <Detect />
          <ShowMore />
          <TableCell />
        </section>
      ))}
    </main>
  );
}
