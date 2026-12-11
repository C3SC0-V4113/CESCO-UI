import Link from 'next/link';

import { MainNav } from '@/app/_components/main-nav';
import { SearchCommand } from '@/app/_components/search-command';
import { ThemeSelector } from '@/app/_components/theme-selector';
import { buttonVariants } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 flex h-(--site-header-height) shrink-0 items-center gap-4 border-b bg-background/95 px-4 backdrop-blur">
      <div className="md:hidden">
        <SidebarTrigger />
      </div>
      <Link className="shrink-0 font-semibold tracking-tight" href="/">
        Cesco UI
      </Link>
      <MainNav />
      <div className="ml-auto flex items-center gap-1">
        <SearchCommand />
        <a
          href="https://github.com/C3SC0-V4113/CESCO-UI"
          aria-label="GitHub"
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ variant: 'ghost', size: 'icon' })}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="size-4">
            <path d="M12 .7a11.3 11.3 0 0 0-3.57 22.02c.57.1.77-.25.77-.55v-2.17c-3.14.68-3.8-1.33-3.8-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.03-.7.08-.69.08-.69 1.14.08 1.74 1.17 1.74 1.17 1.01 1.73 2.65 1.23 3.3.94.1-.73.4-1.23.72-1.51-2.51-.29-5.15-1.26-5.15-5.59 0-1.23.44-2.24 1.16-3.03-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.1 1.16a10.8 10.8 0 0 1 5.65 0c2.15-1.46 3.09-1.16 3.09-1.16.62 1.55.23 2.7.12 2.98.72.79 1.15 1.8 1.15 3.03 0 4.34-2.64 5.3-5.16 5.58.41.35.77 1.04.77 2.1v3.15c0 .3.2.66.78.55A11.3 11.3 0 0 0 12 .7Z" />
          </svg>
        </a>
        <ThemeSelector />
      </div>
    </header>
  );
}
