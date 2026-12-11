import Link from 'next/link';

import { components, hooks } from '@/app/registry';
import { Item, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item';

import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Components | Cesco UI' };

export default function ComponentsPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-3xl font-semibold tracking-tight">Components</h1>
      <p className="mt-3 text-muted-foreground">
        Explore components for Base UI, Radix, and React Aria.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {components.map(({ name, title, description }) => (
          <Item key={name} variant="outline" render={<Link href={`/components/base/${name}`} />}>
            <ItemContent>
              <ItemTitle>{title}</ItemTitle>
              <ItemDescription>{description}</ItemDescription>
            </ItemContent>
          </Item>
        ))}
      </div>
      {hooks.length ? (
        <section aria-labelledby="hooks-heading" className="mt-12">
          <h2 id="hooks-heading" className="text-xl font-semibold tracking-tight">
            Hooks
          </h2>
          <p className="mt-2 text-muted-foreground">Framework-agnostic React hooks.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {hooks.map(({ name, title, description }) => (
              <Item
                key={name}
                variant="outline"
                render={<Link href={`/components/base/${name}`} />}
              >
                <ItemContent>
                  <ItemTitle>{title}</ItemTitle>
                  <ItemDescription>{description}</ItemDescription>
                </ItemContent>
              </Item>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
