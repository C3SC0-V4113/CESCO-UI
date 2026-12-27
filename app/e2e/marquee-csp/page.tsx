import { notFound } from 'next/navigation';

import { MarqueeCspClient } from './fixture';

// Served with `style-src 'self'` (see next.config.ts): an inline style attribute is blocked here.
export default function MarqueeCspPage() {
  if (process.env.PLAYWRIGHT_E2E !== '1') notFound();
  return <MarqueeCspClient />;
}
