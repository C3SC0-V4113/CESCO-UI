import { describe, expect, it } from 'vitest';

import {
  formatFileSize,
  intakeFiles,
  matchesAccept,
  parseAccept,
} from '@/registry/shared/lib/file-validation';

const file = (name: string, type = '', size = 1) =>
  new File([new Uint8Array(size)], name, { type });

describe('accept', () => {
  it('trims, lowercases and ignores empty tokens', () => {
    expect(parseAccept(' .PDF, image/* ,,')).toEqual(['.pdf', 'image/*']);
    expect(parseAccept(undefined)).toEqual([]);
  });

  it.each([
    ['report.PDF', '', '.pdf', true],
    ['report.pdf.exe', '', '.pdf', false],
    ['a.png', 'image/png', 'image/png', true],
    ['a.png', 'image/png', 'IMAGE/PNG', true],
    ['a.jpg', 'image/jpeg', 'image/*', true],
    ['a.txt', 'text/plain', 'image/*', false],
    ['a.txt', 'text/plain;charset=utf-8', 'text/plain', true],
    ['a', '', 'image/*', false],
    ['a.png', 'image/png', '.pdf,image/*', true],
    ['anything.bin', '', '', true],
  ])('matches %s (%s) against "%s"', (name, type, accept, expected) => {
    expect(matchesAccept(file(name, type), parseAccept(accept))).toBe(expected);
  });
});

describe('intakeFiles', () => {
  it('accepts a file of exactly maxSize and a zero-byte file', () => {
    const intake = intakeFiles([], [file('a', '', 10), file('b', '', 0), file('c', '', 11)], {
      multiple: true,
      maxSize: 10,
    });
    expect(intake.accepted.map((item) => item.name)).toEqual(['a', 'b']);
    expect(intake.rejections.map(({ file: item, reasons }) => [item.name, reasons])).toEqual([
      ['c', ['file-too-large']],
    ]);
  });

  it('reports every reason of one file', () => {
    const intake = intakeFiles([], [file('a.exe', 'application/x-msdownload', 20)], {
      accept: '.pdf',
      maxSize: 10,
      multiple: true,
    });
    expect(intake.rejections[0].reasons).toEqual(['file-invalid-type', 'file-too-large']);
  });

  it('counts maxFiles against the current value and keeps the order', () => {
    const current = [file('one')];
    const intake = intakeFiles(current, [file('two'), file('three'), file('four')], {
      multiple: true,
      maxFiles: 3,
    });
    expect(intake.next.map((item) => item.name)).toEqual(['one', 'two', 'three']);
    expect(intake.rejections.map(({ file: item, reasons }) => [item.name, reasons])).toEqual([
      ['four', ['too-many-files']],
    ]);
  });

  it('does not let an invalid file take the slot of a valid sibling', () => {
    const intake = intakeFiles([], [file('bad.exe'), file('good.pdf'), file('late.pdf')], {
      accept: '.pdf',
      multiple: true,
      maxFiles: 1,
    });
    expect(intake.next.map((item) => item.name)).toEqual(['good.pdf']);
    expect(intake.rejections.map(({ file: item, reasons }) => [item.name, reasons])).toEqual([
      ['bad.exe', ['file-invalid-type']],
      ['late.pdf', ['too-many-files']],
    ]);
  });

  it('replaces the file in single mode with the first valid candidate and rejects extras', () => {
    const intake = intakeFiles([file('old.pdf')], [file('bad.exe'), file('a.pdf'), file('b.pdf')], {
      accept: '.pdf',
    });
    expect(intake.next.map((item) => item.name)).toEqual(['a.pdf']);
    expect(intake.rejections.map(({ reasons }) => reasons)).toEqual([
      ['file-invalid-type'],
      ['too-many-files'],
    ]);
  });

  it('keeps the previous value when nothing is valid', () => {
    const current = [file('old.pdf')];
    const intake = intakeFiles(current, [file('bad.exe')], { accept: '.pdf' });
    expect(intake.next).toEqual(current);
    expect(intake.accepted).toEqual([]);
  });

  it('allows the same File reference twice', () => {
    const same = file('same.pdf');
    const intake = intakeFiles([same], [same], { multiple: true });
    expect(intake.next).toEqual([same, same]);
  });
});

describe('formatFileSize', () => {
  it('uses decimal units', () => {
    expect(formatFileSize(0, 'en-US')).toBe('0 byte');
    expect(formatFileSize(999, 'en-US')).toBe('999 byte');
    expect(formatFileSize(1000, 'en-US')).toBe('1 kB');
    expect(formatFileSize(1_500_000, 'en-US')).toBe('1.5 MB');
    expect(formatFileSize(2_000_000_000, 'en-US')).toBe('2 GB');
  });
});
