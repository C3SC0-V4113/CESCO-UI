import Link from 'next/link';

import { MainNav } from '@/app/_components/main-nav';
import { SearchCommand } from '@/app/_components/search-command';
import { ThemeSelector } from '@/app/_components/theme-selector';
import { GitHubIcon } from '@/components/icons/github-icon';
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
          <GitHubIcon className="size-4" />
        </a>
        <ThemeSelector />
      </div>
    </header>
  );
}
