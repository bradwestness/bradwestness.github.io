# brad_blog/main

Pure-Terrane Slipform + Tarmac + `ext/image` static site generator CLI entrypoint for
`brad.westness.cc`.

Supports optional CLI flags:
- `--today YYYY-MM-DD` (override cutoff date for scheduled future posts; defaults to UTC date)
- `--include-future` (include future-dated posts for local preview)
- `--drafts` (include `draft = true` posts for local preview)
- `--out <dir>` (output directory; defaults to `public`)
- `--skip-images` (skip encoding uncached WebP variants for rapid local iteration)

## Permissions
- Only: `alloc, io, fs, clock`

## Dependencies
- `std` (allow: `alloc, io, fs, clock`)
- `ext/slipform` (allow: `alloc`)
- `ext/image` (allow: `alloc`)
- `ext/browser` (allow: `alloc`)

## Limits
- Wasm size: <= 512 KB
- Memory: <= 128 MB
- Fuel: <= 500,000,000
- Max fn params: <= 10
- Max fn branches: <= 40
- Max file lines: <= 1,200
- Overflow: checked

## Behavior

### `unix_secs_to_iso_date(secs: int) -> bytes`

Converts non-negative Unix epoch seconds to an ISO-8601 `YYYY-MM-DD` UTC date string.

- Given `secs >= 0`
- Returns `len(result) == 10`

| secs | returns |
| --- | --- |
| 0 | "1970-01-01" |
| 1735689600 | "2025-01-01" |

### `main(args: string) -> int`

Builds the complete static blog into `public/` (or `--out <dir>`), returning `0` on success.

- Returns `result == 0 or result == 1`
