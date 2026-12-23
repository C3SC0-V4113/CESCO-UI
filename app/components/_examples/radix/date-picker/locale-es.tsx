'use client';

import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import {
  DatePicker,
  DatePickerCalendar,
  DatePickerClear,
  DatePickerContent,
  DatePickerGroup,
  DatePickerInput,
  DatePickerPresets,
  DatePickerTrigger,
  type DatePickerLabels,
} from '@/registry/bases/radix/date-picker/date-picker';

// Dates, weekdays and the first day of the week come from Intl. Strings that are not dates are yours.
const labels: Partial<DatePickerLabels> = {
  today: 'Hoy',
  todayPrefix: 'Hoy',
  yesterday: 'Ayer',
  tomorrow: 'Mañana',
  inSevenDays: 'En 7 días',
  selectedSuffix: 'seleccionado',
  previousMonth: 'Ir al mes anterior',
  nextMonth: 'Ir al mes siguiente',
  navigation: 'Navegación del calendario',
  monthDropdown: 'Mes',
  yearDropdown: 'Año',
  close: 'Cerrar',
  selectedDate: (date) => `Seleccionado ${date}`,
  cleared: 'Fecha borrada',
  rejectUnparseable: (text) => `"${text}" no es una fecha. Se restauró el valor anterior.`,
  hint: (example) => `Formato: ${example}. Pulsa Alt y flecha abajo para abrir el calendario.`,
};

export default function DatePickerLocaleExample() {
  return (
    <Field className="max-w-xs">
      <FieldLabel htmlFor="fecha-entrega">Fecha de entrega</FieldLabel>
      <DatePicker locale="es-ES" labels={labels}>
        <DatePickerGroup>
          <DatePickerInput id="fecha-entrega" aria-describedby="fecha-entrega-description" />
          <DatePickerClear aria-label="Borrar fecha" />
          <DatePickerTrigger aria-label="Elegir fecha" />
        </DatePickerGroup>
        <DatePickerContent aria-label="Elegir fecha">
          <DatePickerPresets aria-label="Atajos" />
          <DatePickerCalendar />
        </DatePickerContent>
      </DatePicker>
      <FieldDescription id="fecha-entrega-description">
        Formato: 31/12/2026 o 2026-12-31. La semana empieza el lunes.
      </FieldDescription>
    </Field>
  );
}
