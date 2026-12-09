import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseOhms, bandsFor } from './bands.ts';

test('parses common notations', () => {
  assert.equal(parseOhms('4k7'), 4700);
  assert.equal(parseOhms('4.7k'), 4700);
  assert.equal(parseOhms('220'), 220);
  assert.equal(parseOhms('10R'), 10);
  assert.equal(parseOhms('1M'), 1e6);
  assert.equal(parseOhms('0R1'), 0.1);
  assert.equal(parseOhms('abc'), null);
  assert.equal(parseOhms(''), null);
});

test('maps to bands', () => {
  assert.deepEqual(bandsFor(4700), ['yellow', 'violet', 'red', 'gold']);
  assert.deepEqual(bandsFor(220), ['red', 'red', 'brown', 'gold']);
  assert.deepEqual(bandsFor(10), ['brown', 'black', 'black', 'gold']);
  assert.deepEqual(bandsFor(1e6), ['brown', 'black', 'green', 'gold']);
  assert.deepEqual(bandsFor(4.7), ['yellow', 'violet', 'gold', 'gold']);
  assert.deepEqual(bandsFor(999), ['brown', 'black', 'red', 'gold']); // rounds up to 1k0
});
