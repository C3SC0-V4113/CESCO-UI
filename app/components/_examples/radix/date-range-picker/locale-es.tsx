'use client';

import { FieldDescription, FieldLegend, FieldSet } from '@/components/ui/field';
import {
  DateRangePicker,
  DateRangePickerCalendar,
  DateRangePickerClear,
  DateRangePickerContent,
  DateRangePickerEndInput,
  DateRangePickerGroup,
  DateRangePickerPresets,
  DateRangePickerSeparator,
  DateRangePickerStartInput,
  DateRangePickerTrigger,
  type DateRangePickerLabels,
} from '@/registry/bases/radix/date-range-picker/date-range-picker';

// Dates, weekdays and the first day of the week come from Intl. Strings that are not dates are yours.
const labels: Partial<DateRangePickerLabels> = {
  today: 'Hoy',
  yesterday: 'Ayer',
  last7Days: 'Últimos 7 días',
  last30Days: 'Últimos 30 días',
  thisWeek: 'Esta semana',
  thisMonth: 'Este mes',
  lastMonth: 'Mes pasado',
  yearToDate: 'Año hasta hoy',
  todayPrefix: 'Hoy',
  selectedSuffix: 'seleccionado',
  previousMonth: 'Ir al mes anterior',
  nextMonth: 'Ir al mes siguiente',
  navigation: 'Navegación del calendario',
  monthDropdown: 'Mes',
  yearDropdown: 'Año',
  close: 'Cerrar',
  selectedRange: (start, end) => `Seleccionado del ${start} al ${end}`,
  draftStart: (start) => `Fecha de inicio ${start}. Elige una fecha de fin.`,
  cleared: 'Fechas borradas',
  rejectUnparseable: (text) => `"${text}" no es una fecha. Se restauró el valor anterior.`,
  hint: (example) => `Formato: ${example}. Pulsa Alt y flecha abajo para abrir el calendario.`,
};

export default function DateRangePickerLocaleExample() {
  return (
    <FieldSet className="max-w-md">
      <FieldLegend variant="label">Fechas del viaje</FieldLegend>
      <DateRangePicker locale="es-ES" labels={labels}>
        <DateRangePickerGroup>
          <DateRangePickerStartInput
            aria-label="Fecha de inicio"
            aria-describedby="fechas-viaje-description"
          />
          <DateRangePickerSeparator />
          <DateRangePickerEndInput
            aria-label="Fecha de fin"
            aria-describedby="fechas-viaje-description"
          />
          <DateRangePickerClear aria-label="Borrar fechas" />
          <DateRangePickerTrigger aria-label="Elegir fechas" />
        </DateRangePickerGroup>
        <DateRangePickerContent aria-label="Elegir fechas">
          <DateRangePickerPresets aria-label="Atajos" />
          <DateRangePickerCalendar />
        </DateRangePickerContent>
      </DateRangePicker>
      <FieldDescription id="fechas-viaje-description">
        Formato: 31/12/2026 o 2026-12-31. La semana empieza el lunes.
      </FieldDescription>
    </FieldSet>
  );
}
