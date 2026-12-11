'use client';

import { SearchIcon } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useEffect, useState, useSyncExternalStore } from 'react';

import { isEditableTarget } from '@/app/_components/search-shortcut';
import { componentBaseFromPathname } from '@/app/components/_docs/routes';
import { components } from '@/app/registry';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Kbd } from '@/components/ui/kbd';

const subscribe = () => () => {};

export function SearchCommand() {
  const [open, setOpen] = useState(false);
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
  const base = componentBaseFromPathname(usePathname());
  const router = useRouter();
  const { setTheme } = useTheme();
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((value) => !value);
      } else if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) {
        if (isEditableTarget(event.target)) return;
        event.preventDefault();
        setOpen(true);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);
  function navigate(href: string) {
    setOpen(false);
    router.push(href);
  }
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        disabled={!ready}
        aria-label="Search documentation"
      >
        <SearchIcon /> <span className="hidden sm:inline">Search documentation...</span>
        <span className="sm:hidden">Search...</span> <Kbd>⌘K</Kbd>
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen} title="Search">
        <Command>
          <CommandInput placeholder="Search documentation..." />
          <CommandList>
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandGroup heading="Pages">
              <CommandItem onSelect={() => navigate('/')}>Home</CommandItem>
              <CommandItem onSelect={() => navigate('/components')}>Components</CommandItem>
              <CommandItem onSelect={() => navigate('/forms')}>Forms</CommandItem>
            </CommandGroup>
            <CommandGroup heading="Components">
              {components.map((component) => (
                <CommandItem
                  key={component.name}
                  onSelect={() => navigate(`/components/${base}/${component.name}`)}
                >
                  {component.title}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Theme">
              {['Light', 'Dark', 'System'].map((label) => (
                <CommandItem
                  key={label}
                  onSelect={() => {
                    setTheme(label.toLowerCase());
                    setOpen(false);
                  }}
                >
                  {label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
