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
      onCreate={(name) => {
        const created = { value: name.toLowerCase(), label: name };
        setItems((current) => [...current, created]);
        return created;
      }}
      labels={{
        placeholder: 'Selecciona equipos',
        searchPlaceholder: 'Buscar o crear equipos',
        empty: 'Sin resultados',
        clear: 'Borrar selección',
        loading: 'Cargando opciones',
        remove: (label) => `Quitar ${label}`,
        optionSelected: (label, count) => `${label} seleccionado, ${count} seleccionados`,
        optionRemoved: (label, count) => `${label} quitado, ${count} seleccionados`,
        create: (query) => `Crear "${query}"`,
        created: (label, count) => `${label} creado, ${count} seleccionados`,
        createFailed: (query) => `No se pudo crear "${query}"`,
        actions: 'Acciones',
      }}
    />
  );
}
