/**
 * Page-range parsing for PDF tools.
 *
 * Pure functions only: safe to unit-test in Node, and to run in a browser or a
 * worker. The returned indices are zero-based, sorted and de-duplicated.
 *
 * Accepted syntax:
 *   1,3,5
 *   1-5
 *   5-
 *   -5
 *   all / *
 *
 * Errors carry a stable `code` so a UI can translate them without parsing
 * messages.
 */

export class PageRangeError extends Error {
  constructor(code, details = {}) {
    super(code);
    this.name = 'PageRangeError';
    this.code = code;
    this.details = details;
  }
}

export const PAGE_RANGE_ERROR = Object.freeze({
  EMPTY: 'empty',
  INVALID: 'invalid',
  OUT_OF_RANGE: 'out_of_range',
  INVALID_PAGE_COUNT: 'invalid_page_count',
});

function toPageCount(pageCount) {
  if (!Number.isSafeInteger(pageCount) || pageCount < 1) {
    throw new PageRangeError(PAGE_RANGE_ERROR.INVALID_PAGE_COUNT, { pageCount });
  }
  return pageCount;
}

export function parsePageRanges(input, pageCount, { allowAll = true } = {}) {
  const max = toPageCount(pageCount);
  const text = String(input ?? '').trim();

  if (!text) throw new PageRangeError(PAGE_RANGE_ERROR.EMPTY);

  if (allowAll && /^(all|\*)$/i.test(text)) {
    return Array.from({ length: max }, (_, index) => index);
  }

  const selected = new Set();

  for (const rawPart of text.split(',')) {
    const part = rawPart.trim();
    if (!part) continue;

    let start;
    let end;

    const single = part.match(/^(\d+)$/);
    if (single) {
      start = Number(single[1]);
      end = start;
    } else {
      const range = part.match(/^(\d*)\s*-\s*(\d*)$/);
      if (!range || (!range[1] && !range[2])) {
        throw new PageRangeError(PAGE_RANGE_ERROR.INVALID, { part });
      }
      start = range[1] ? Number(range[1]) : 1;
      end = range[2] ? Number(range[2]) : max;
    }

    if (
      !Number.isSafeInteger(start)
      || !Number.isSafeInteger(end)
      || start < 1
      || end < 1
      || start > max
      || end > max
    ) {
      throw new PageRangeError(PAGE_RANGE_ERROR.OUT_OF_RANGE, { part, pageCount: max });
    }

    if (start > end) [start, end] = [end, start];
    for (let page = start; page <= end; page += 1) {
      selected.add(page - 1);
    }
  }

  if (selected.size === 0) {
    throw new PageRangeError(PAGE_RANGE_ERROR.EMPTY);
  }

  return [...selected].sort((a, b) => a - b);
}

/** Convert zero-based page indices back into a compact human-readable range. */
export function pageIndicesToRange(indices) {
  const pages = [...new Set(indices)]
    .map(Number)
    .filter((value) => Number.isInteger(value) && value >= 0)
    .sort((a, b) => a - b);

  if (pages.length === 0) return '';

  const parts = [];
  let start = pages[0];
  let previous = pages[0];

  for (let index = 1; index <= pages.length; index += 1) {
    const current = pages[index];
    if (current === previous + 1) {
      previous = current;
      continue;
    }
    parts.push(start === previous ? String(start + 1) : `${start + 1}-${previous + 1}`);
    start = current;
    previous = current;
  }

  return parts.join(',');
}
