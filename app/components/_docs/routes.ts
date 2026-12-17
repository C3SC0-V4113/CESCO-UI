import { componentBases, componentNames } from './route-lists';

import type { ComponentBase } from '../_components/types';

export { componentBases };

export function generateComponentParams() {
  return componentBases.flatMap((base) => componentNames.map((name) => ({ base, name })));
}

export function isComponentBase(value: string): value is ComponentBase {
  return (componentBases as readonly string[]).includes(value);
}

export function componentBaseFromPathname(pathname: string): ComponentBase {
  const base = pathname.split('/')[2];
  return base && isComponentBase(base) ? base : 'base';
}
