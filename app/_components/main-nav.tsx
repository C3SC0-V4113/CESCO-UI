'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function MainNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="hidden items-center gap-6 text-sm font-medium md:flex">
      <Link
        href="/components"
        aria-current={
          pathname === '/components' || pathname.startsWith('/components/') ? 'page' : undefined
        }
      >
        Components
      </Link>
      <Link
        href="/forms"
        aria-current={pathname === '/forms' || pathname.startsWith('/forms/') ? 'page' : undefined}
      >
        Forms
      </Link>
    </nav>
  );
}
