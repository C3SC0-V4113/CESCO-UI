'use client';

import { useState } from 'react';

import { MultiSelect } from '@/registry/bases/radix/multi-select/multi-select';

export default function FreeTagsExample() {
  const [emails, setEmails] = useState<string[]>([]);

  return (
    <MultiSelect
      aria-label="Invite by email"
      options={[]}
      value={emails}
      onValueChange={setEmails}
      freeTags
      tagDelimiters={[',', ';']}
      validateTag={(tag) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(tag)}
      labels={{
        searchPlaceholder: 'Type an email and press Enter',
        tagInvalid: (tag) => `${tag} is not a valid email`,
      }}
    />
  );
}
