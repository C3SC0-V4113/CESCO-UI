import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';

import { FormSmoke } from './form-smoke';

async function Scenarios() {
  // Rendered per request: the editor's ids are random, and the shell must be in the server HTML.
  await connection();
  return <FormSmoke />;
}

// A smoke test of the form contract with each form library. It only exists while the tests run.
export default function RichTextEditorFormsE2EPage() {
  if (process.env.PLAYWRIGHT_E2E !== '1') notFound();
  return (
    <Suspense>
      <Scenarios />
    </Suspense>
  );
}
