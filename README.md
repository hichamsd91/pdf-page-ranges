# pdf-page-ranges

Parse and format PDF page ranges as zero-based page indices.

Turns what a person types — `1,3,5`, `2-4`, `8-`, `-3`, `all` — into a sorted,
de-duplicated array of zero-based indices. And back again.

- Zero dependencies, two pure functions.
- Works in Node, the browser, and workers.
- Errors carry a stable `code`, so a UI can translate them without matching
  message text.

## Install

```bash
npm install github:hichamsd91/pdf-page-ranges
```

Or copy [`src/pdf-ranges.js`](src/pdf-ranges.js) into your project — it is one
file with no imports.

## Usage

```js
import { parsePageRanges, pageIndicesToRange } from 'pdf-page-ranges';

parsePageRanges('1,3,5-7', 10); // [0, 2, 4, 5, 6]
parsePageRanges('8-', 10);      // [7, 8, 9]   (8 to the end)
parsePageRanges('-3', 10);      // [0, 1, 2]   (start to 3)
parsePageRanges('5-2', 10);     // [1, 2, 3, 4] (reversed ranges are accepted)
parsePageRanges('all', 3);      // [0, 1, 2]

pageIndicesToRange([0, 1, 2, 4]); // '1-3,5'
pageIndicesToRange([]);           // ''
```

### Browser

```html
<script type="module">
  import { parsePageRanges } from './pdf-ranges.js';
  const pages = parsePageRanges('1-5', 20);
</script>
```

## API

### `parsePageRanges(input, pageCount, options?)`

| Argument | Type | Description |
| --- | --- | --- |
| `input` | `string` | Page selection as typed by a user. |
| `pageCount` | `number` | Total pages in the document. Must be a positive safe integer. |
| `options.allowAll` | `boolean` | Accept `all` / `*` as "every page". Defaults to `true`. |

Returns `number[]`: zero-based indices, ascending, no duplicates.

Accepted syntax: `1,3,5` · `1-5` · `5-` · `-5` · `all` · `*`. Spaces around the
dash are allowed (`1 - 5`). Empty comma segments are ignored (`1,,3`).

### `pageIndicesToRange(indices)`

Takes zero-based indices (duplicates, unsorted values, negatives and non-numbers
are ignored) and returns a compact range string: `[0,1,2,4]` → `'1-3,5'`.

### Errors

Both functions throw `PageRangeError` with a `code` property:

| `code` | Meaning |
| --- | --- |
| `empty` | Nothing was selected. |
| `invalid` | The text is not a supported range. |
| `out_of_range` | A page number is outside the document. |
| `invalid_page_count` | `pageCount` is not a positive safe integer. |

```js
import { PAGE_RANGE_ERROR, parsePageRanges } from 'pdf-page-ranges';

try {
  parsePageRanges('0', 10);
} catch (error) {
  if (error.code === PAGE_RANGE_ERROR.OUT_OF_RANGE) {
    // show a translated message
  }
}
```

## Notes

- Indices are zero-based, matching array and PDF page APIs.
- `parsePageRanges('all', n)` builds an array of `n` indices; pass a real page
  count rather than an arbitrary large number.
- No dependencies, no build step, no side effects.

## Test

```bash
npm test
```

## License

MIT © PDFHelix

Extracted from [PDFHelix](https://pdfhelix.com) — 82 PDF tools that run in the
browser, without uploading your files.
