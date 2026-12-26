import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseWhen, period } from './dates.ts';
const w = (s: string) => parseWhen(s)!;

test('reads the ways people write dates', () => {
  assert.deepEqual(w('24 Nov 2026'), { year: 2026, label: '24 Nov', key: 20261124 });
  assert.deepEqual(w('november 2026'), { year: 2026, label: 'Nov', key: 20261100 });
  assert.deepEqual(w(' 2026 '), { year: 2026, label: '', key: 20260000 });
  assert.deepEqual(parseWhen(2026), w('2026'));
  assert.deepEqual(parseWhen(new Date('2026-11-24')), w('24 Nov 2026'));
});
test('rejects what it cannot read', () => {
  for (const s of ['', undefined, '31 Feb 2026', '24/11/2026', 'Nvo 2026', 'soon']) assert.equal(parseWhen(s), null);
});
test('writes periods', () => {
  assert.equal(period(w('Jan 2026'), 'now'), 'Jan 2026 – now');
  assert.equal(period(w('Nov 2026')), 'Nov 2026');
  assert.equal(period(w('Mar 2026'), w('Jun 2026')), 'Mar – Jun 2026');
  assert.equal(period(w('Nov 2026'), w('Feb 2027')), 'Nov 2026 – Feb 2027');
  assert.equal(period(w('2025'), w('2026')), '2025 – 2026');
});
