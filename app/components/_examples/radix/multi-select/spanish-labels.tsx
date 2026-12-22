'use client';

import { useState } from 'react';

import { MultiSelect } from '@/registry/bases/radix/multi-select/multi-select';

const options = [
  { value: 'diseno', label: 'Diseño' },
  { value: 'ingenieria', label: 'Ingeniería' },
  { value: 'soporte', label: 'Soporte' },
];

export default function SpanishLabelsExample() {
  const [items, setItems] = useState(options);
  const [selected, setSelected] = useState<string[]>([]);

  return (
    <MultiSelect
      aria-label="Equipos"
      options={items}
      value={selected}
      onValueChange={setSelected}
      freeTags
      tagDelimiters={[',']}
      onCreate={(name) => {
        // Prefix the value so a new team never collides with an existing one.
        const created = { value: `equipo-${name.toLowerCase()}`, label: name };
        setItems((current) => [...current, created]);
        return created;
      }}
      labels={{
        placeholder: 'Selecciona equipos',
        searchPlaceholder: 'Buscar o crear equipos',
        empty: 'Sin resultados',
        clear: 'Borrar selección',
        loading: 'Cargando opciones',
        overflow: (count) => `+${count} más`,
        remove: (label) => `Quitar ${label}`,
        selectedCount: (count) => `${count} seleccionados`,
        optionSelected: (label, count) => `${label} seleccionado, ${count} seleccionados`,
        optionRemoved: (label, count) => `${label} quitado, ${count} seleccionados`,
        create: (query) => `Crear "${query}"`,
        created: (label, count) => `${label} creado, ${count} seleccionados`,
        createFailed: (query) => `No se pudo crear "${query}"`,
        createDiscarded: (label) => `${label} se creó pero no se agregó`,
        actions: 'Acciones',
        tagDuplicate: (tag) => `${tag} ya está seleccionado`,
        tagInvalid: (tag) => `${tag} no se puede añadir`,
        tagsAdded: (added, skipped, count) =>
          `${added} añadidos${skipped ? `, ${skipped} omitidos` : ''}, ${count} seleccionados`,
      }}
    />
  );
}
