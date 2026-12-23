import { notFound } from 'next/navigation';

import { PagingFixture } from '../../fixture';

const bases = ['base', 'radix', 'aria'] as const;
const lists = ['plain', 'virtual'] as const;

export function generateStaticParams() {
  return bases.flatMap((base) => lists.map((list) => ({ base, list })));
}

export default async function MultiSelectPagingPage({
  params,
}: {
  params: Promise<{ base: string; list: string }>;
}) {
  if (process.env.PLAYWRIGHT_E2E !== '1') notFound();
  const { base, list } = await params;
  const knownBase = bases.find((item) => item === base);
  const knownList = lists.find((item) => item === list);
  if (!knownBase || !knownList) notFound();
  return <PagingFixture base={knownBase} list={knownList} />;
}
