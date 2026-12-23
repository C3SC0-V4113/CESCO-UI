import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';

import { RadixScenarios } from './scenarios';

async function Scenarios() {
  // Rendered per request: the editor's ids are random, and the shell must be in the server HTML.
  await connection();
  return <RadixScenarios />;
}

// Scenarios for the end-to-end tests of the editor. It only exists while the tests run.
export default function RichTextEditorE2EPage() {
  if (process.env.PLAYWRIGHT_E2E !== '1') notFound();
  return (
    <Suspense>
      <Scenarios />
    </Suspense>
  );
}
