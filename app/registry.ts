import registry from '@/registry.json';

export type RegistryItem = {
  name: string;
  type: string;
  title: string;
  description: string;
};

export const registryItems = registry.items as RegistryItem[];
export const components = registryItems.filter((item) => item.type === 'registry:component');
export const hooks = registryItems.filter((item) => item.type === 'registry:hook');
