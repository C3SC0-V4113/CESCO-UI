import { ComponentDocPage } from '@/app/components/_components/component-doc-page';
import {
  InstallationSection,
  ReturnValueReference,
  UsageSection,
} from '@/app/components/_components/docs-sections';

import { readRegistrySource } from './code';

import type { PageSectionLink } from '@/app/components/_components/on-this-page';

const sections: PageSectionLink[] = [
  { id: 'installation', title: 'Installation' },
  { id: 'usage', title: 'Usage' },
  { id: 'api-reference', title: 'API reference' },
];

export function UseHydratedDocsPage() {
  return (
    <ComponentDocPage
      name="use-hydrated"
      title="Use Hydrated"
      description="A hook that returns false until the client has hydrated, then true."
      kind="Hook"
      sections={sections}
    >
      <InstallationSection
        name="use-hydrated"
        manual={{
          target: 'hooks/use-hydrated.ts',
          code: readRegistrySource('registry/shared/hooks/use-hydrated.ts'),
        }}
      />
      <UsageSection
        usage={`'use client';\n\nimport { Button } from '@/components/ui/button';\nimport { useHydrated } from '@/hooks/use-hydrated';\n\nexport function SaveButton() {\n  const isHydrated = useHydrated();\n\n  return <Button disabled={!isHydrated}>Save</Button>;\n}`}
      />
      <ReturnValueReference
        type="boolean"
        description="False during server rendering and the hydration render, true afterwards. It never re-renders again after hydration."
      />
    </ComponentDocPage>
  );
}
