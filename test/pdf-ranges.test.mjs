import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PAGE_RANGE_ERROR,
  PageRangeError,
  pageIndicesToRange,
  parsePageRanges,
} from '../src/pdf-ranges.js';

test('parses single pages and ranges', () => {
  assert.deepEqual(parsePageRanges('1,3,5', 10), [0, 2, 4]);
  assert.deepEqual(parsePageRanges('2-4', 10), [1, 2, 3]);
  assert.deepEqual(parsePageRanges('5-2', 10), [1, 2, 3, 4]);
});

test('supports open ranges', () => {
  assert.deepEqual(parsePageRanges('8-', 10), [7, 8, 9]);
  assert.deepEqual(parsePageRanges('-3', 10), [0, 1, 2]);
  assert.deepEqual(parsePageRanges('all', 3), [0, 1, 2]);
  assert.deepEqual(parsePageRanges('*', 2), [0, 1]);
});

test('sorts, de-duplicates and ignores blank comma segments', () => {
  assert.deepEqual(parsePageRanges('3,1,3,2-2, ,4', 5), [0, 1, 2, 3]);
});

test('rejects an empty selection', () => {
  assert.throws(() => parsePageRanges('', 10), (error) => error.code === PAGE_RANGE_ERROR.EMPTY);
  assert.throws(() => parsePageRanges(' , ,', 10), (error) => error.code === PAGE_RANGE_ERROR.EMPTY);
});

test('rejects invalid syntax with a stable code', () => {
  for (const input of ['1--3', 'a', '1-2-3', '-', '1..3', '1 2']) {
    assert.throws(
      () => parsePageRanges(input, 10),
      (error) => error instanceof PageRangeError && error.code === PAGE_RANGE_ERROR.INVALID,
      `expected INVALID for ${JSON.stringify(input)}`,
    );
  }
});

test('rejects pages outside the document', () => {
  for (const input of ['0', '11', '1-11', '12-']) {
    assert.throws(
      () => parsePageRanges(input, 10),
      (error) => error.code === PAGE_RANGE_ERROR.OUT_OF_RANGE,
      `expected OUT_OF_RANGE for ${JSON.stringify(input)}`,
    );
  }
});

test('rejects a page count that is not a positive safe integer', () => {
  for (const count of [0, -1, 1.5, NaN, Infinity, '10']) {
    assert.throws(
      () => parsePageRanges('1', count),
      (error) => error.code === PAGE_RANGE_ERROR.INVALID_PAGE_COUNT,
      `expected INVALID_PAGE_COUNT for ${String(count)}`,
    );
  }
});

test('can forbid the all keyword', () => {
  assert.throws(
    () => parsePageRanges('all', 10, { allowAll: false }),
    (error) => error.code === PAGE_RANGE_ERROR.INVALID,
  );
});

test('formats zero-based indices back into ranges', () => {
  assert.equal(pageIndicesToRange([0, 1, 2, 4]), '1-3,5');
  assert.equal(pageIndicesToRange([0]), '1');
  assert.equal(pageIndicesToRange([]), '');
  assert.equal(pageIndicesToRange([2, 2, 1, 0]), '1-3');
  assert.equal(pageIndicesToRange([-1, 'x', 3]), '4');
});

test('round-trips a selection', () => {
  const pages = [0, 1, 2, 5, 7, 8, 9];
  assert.deepEqual(parsePageRanges(pageIndicesToRange(pages), 10), pages);
});
