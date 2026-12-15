'use client';

import { SearchIcon } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useEffect, useState, useSyncExternalStore } from 'react';

import { searchShortcut, searchShortcutHint } from '@/app/_components/search-shortcut';
import { componentBaseFromPathname } from '@/app/components/_docs/routes';
import { components, hooks } from '@/app/registry';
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
import { useHydrated } from '@/registry/shared/hooks/use-hydrated';

const subscribe = () => () => {};
const getShortcutHint = () => searchShortcutHint(navigator.platform);
const getServerShortcutHint = () => null;

export function SearchCommand() {
  const [open, setOpen] = useState(false);
  const ready = useHydrated();
  const shortcutHint = useSyncExternalStore(subscribe, getShortcutHint, getServerShortcutHint);
  const base = componentBaseFromPathname(usePathname());
  const router = useRouter();
  const { setTheme } = useTheme();
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const shortcut = searchShortcut(event);
      if (!shortcut) return;
      event.preventDefault();
      setOpen((value) => !value);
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
        {shortcutHint && <Kbd>{shortcutHint}</Kbd>}
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen} title="Search">
        <Command label="Search documentation" vimBindings={false}>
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
            {hooks.length ? (
              <CommandGroup heading="Hooks">
                {hooks.map((hook) => (
                  <CommandItem
                    key={hook.name}
                    onSelect={() => navigate(`/components/${base}/${hook.name}`)}
                  >
                    {hook.title}
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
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
