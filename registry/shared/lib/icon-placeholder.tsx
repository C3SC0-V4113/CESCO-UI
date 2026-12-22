// Dev and test only. `shadcn add` replaces every <IconPlaceholder /> with the
// icon of the library set in the user's components.json (lucide, tabler,
// hugeicons, phosphor or remixicon) and drops this import, which is why its
// path must contain "icon-placeholder". Here it renders the lucide icon.
import * as lucideExports from 'lucide-react';
import { icons, type LucideProps } from 'lucide-react';

type IconPlaceholderProps = {
  lucide: string;
  tabler: string;
  hugeicons: string;
  phosphor: string;
  remixicon: string;
} & LucideProps;

const lucideIcons: Record<string, (typeof icons)[keyof typeof icons]> = icons;
// `icons` only holds canonical names. The namespace also exports aliases such as Loader2Icon.
const lucideNamespace = lucideExports as unknown as Record<
  string,
  (typeof icons)[keyof typeof icons] | undefined
>;
const ICON_LIBRARIES = new Set(['lucide', 'tabler', 'hugeicons', 'phosphor', 'remixicon']);

function IconPlaceholder({ lucide, ...rest }: IconPlaceholderProps) {
  const Icon = lucideNamespace[lucide] ?? lucideIcons[lucide.replace(/Icon$/, '')];
  const props = Object.fromEntries(
    Object.entries(rest).filter(([name]) => !ICON_LIBRARIES.has(name))
  );

  if (!Icon) {
    throw new Error(`IconPlaceholder: "${lucide}" is not a lucide-react icon.`);
  }

  return <Icon aria-hidden {...props} />;
}

export { IconPlaceholder };
