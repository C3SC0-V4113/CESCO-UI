import { afterAll, describe, expect, it } from 'vitest';

import {
  addDays,
  addMonths,
  clampIso,
  compareIso,
  dateToIso,
  dayOfWeek,
  daysInMonth,
  endOfMonth,
  isIso,
  isoToDate,
  parseIso,
  startOfMonth,
  startOfWeek,
  startOfYear,
  todayIso,
} from '@/registry/shared/lib/date-iso';

describe('parseIso', () => {
  it.each(['2026-12-31', '2024-02-29', '0001-01-01', '0099-12-31', '9999-12-31'])(
    'accepts %s',
    (value) => {
      expect(isIso(value)).toBe(true);
    }
  );

  it.each([
    '2026-02-30',
    '2025-02-29',
    '2026-13-01',
    '2026-00-10',
    '2026-12-00',
    '0000-01-01',
    '26-12-31',
    '2026-1-1',
    '2026-12-31T00:00:00Z',
    '',
    ' 2026-12-31',
  ])('rejects %j', (value) => {
    expect(parseIso(value)).toBeNull();
  });

  it('rejects values that are not strings', () => {
    expect(parseIso(null)).toBeNull();
    expect(parseIso(20261231)).toBeNull();
  });

  it('knows the leap rule', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(1900, 2)).toBe(28);
    expect(daysInMonth(2000, 2)).toBe(29);
    expect(daysInMonth(2026, 12)).toBe(31);
  });
});

describe('arithmetic', () => {
  it('adds days across month, year and leap boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2024-02-28', 2)).toBe('2024-03-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-01-01', -365)).toBe('2025-01-01');
  });

  it('clamps to the supported years', () => {
    expect(addDays('0001-01-01', -1)).toBe('0001-01-01');
    expect(addDays('9999-12-31', 1)).toBe('9999-12-31');
    expect(addMonths('9999-12-31', 1)).toBe('9999-12-31');
  });

  it('adds months and clamps the day', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29');
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15');
    expect(addMonths('2026-01-15', -2)).toBe('2025-11-15');
  });

  it('finds weeks, months and years', () => {
    // 2026-12-31 is a Thursday.
    expect(dayOfWeek('2026-12-31')).toBe(4);
    expect(startOfWeek('2026-12-31', 0)).toBe('2026-12-27');
    expect(startOfWeek('2026-12-31', 1)).toBe('2026-12-28');
    expect(startOfWeek('2026-12-31', 6)).toBe('2026-12-26');
    expect(startOfWeek('2026-12-28', 1)).toBe('2026-12-28');
    expect(startOfMonth('2026-12-31')).toBe('2026-12-01');
    expect(endOfMonth('2026-02-10')).toBe('2026-02-28');
    expect(startOfYear('2026-12-31')).toBe('2026-01-01');
  });

  it('compares and clamps', () => {
    expect(compareIso('2026-01-01', '2026-01-02')).toBe(-1);
    expect(compareIso('2026-01-01', '2026-01-01')).toBe(0);
    expect(clampIso('2026-01-01', '2026-02-01', '2026-03-01')).toBe('2026-02-01');
    expect(clampIso('2026-05-01', '2026-02-01', '2026-03-01')).toBe('2026-03-01');
    expect(clampIso('2026-02-15', null, undefined)).toBe('2026-02-15');
  });
});

const zones = [
  'UTC',
  'America/Sao_Paulo',
  'Pacific/Kiritimati',
  'Pacific/Pago_Pago',
  'Asia/Kolkata',
];
const originalZone = process.env.TZ;

afterAll(() => {
  if (originalZone === undefined) delete process.env.TZ;
  else process.env.TZ = originalZone;
});

describe.each(zones)('Date conversion in %s', (zone) => {
  const run = (callback: () => void) => {
    process.env.TZ = zone;
    callback();
  };

  it('round-trips every day around the DST changes and year ends', () => {
    run(() => {
      const samples = [
        '2026-01-01',
        '2026-02-28',
        '2026-03-08',
        '2026-03-29',
        '2026-10-04',
        '2026-10-25',
        '2026-11-01',
        '2026-12-31',
        '2024-02-29',
        '2018-11-04',
      ];
      for (const iso of samples) {
        const date = isoToDate(iso);
        expect(date).not.toBeNull();
        expect(date!.getHours()).toBe(12);
        expect(dateToIso(date!)).toBe(iso);
      }
    });
  });

  it('keeps years 1 to 99 (no 19xx mapping)', () => {
    run(() => {
      for (const iso of ['0001-01-01', '0050-06-15', '0099-12-31', '0100-03-01']) {
        const date = isoToDate(iso)!;
        expect(date.getFullYear()).toBe(Number(iso.slice(0, 4)));
        expect(dateToIso(date)).toBe(iso);
      }
    });
  });

  it('does not shift the day through UTC', () => {
    run(() => {
      expect(dateToIso(new Date(2026, 5, 15, 23, 59))).toBe('2026-06-15');
      expect(dateToIso(new Date(2026, 5, 15, 0, 0))).toBe('2026-06-15');
    });
  });

  it('adds days without drifting over DST', () => {
    run(() => {
      expect(addDays('2026-03-07', 2)).toBe('2026-03-09');
      expect(addDays('2026-10-31', 2)).toBe('2026-11-02');
    });
  });
});

describe('todayIso', () => {
  it('reads the calendar day of a time zone', () => {
    const instant = new Date('2026-12-31T23:30:00Z');
    expect(todayIso('UTC', instant)).toBe('2026-12-31');
    expect(todayIso('Pacific/Kiritimati', instant)).toBe('2027-01-01');
    expect(todayIso('Pacific/Pago_Pago', instant)).toBe('2026-12-31');
    expect(todayIso('America/Sao_Paulo', new Date('2026-12-31T02:00:00Z'))).toBe('2026-12-30');
  });

  it('falls back to the runtime zone for an unknown zone', () => {
    expect(todayIso('Not/AZone', new Date(2026, 5, 15, 12))).toBe('2026-06-15');
  });
});
