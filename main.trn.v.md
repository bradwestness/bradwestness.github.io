# brad_blog/main

Pure-Terrane Slipform + Tarmac + `ext/image` static site generator CLI entrypoint for
`brad.westness.cc`.

Supports optional CLI flags:
- `--today YYYY-MM-DD` (override cutoff date for scheduled future posts; defaults to UTC date)
- `--include-future` (include future-dated posts for local preview)
- `--drafts` (include `draft = true` posts for local preview)
- `--out <dir>` (output directory; defaults to `public`)
- `--skip-images` (skip encoding uncached WebP variants for rapid local iteration)
- `--serve` (build the site, then launch Slipform's zero-Node live-reload preview server on `127.0.0.1`)
- `--port <N>` (preview server TCP port when `--serve` is passed; defaults to `8080`)

## Permissions
- Only: `alloc, async, clock, fs, io, net, rng`

## Dependencies
- `std` (allow: `alloc, io, fs, clock`)
- `ext/slipform` (allow: `alloc, async, clock, fs, io, net, rng`)
- `ext/image` (allow: `alloc`)
- `ext/browser` (allow: `alloc`)

## Limits
- Wasm size: <= 768 KB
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

Builds the complete static blog (including `atom.xml`, `rss.xml`, `sitemap.xml`, and internal
link/anchor verification via `ext/slipform/site_index::ssg_check_links`) into `public/` (or
`--out <dir>`), and optionally runs the local live-reload preview server via
`ext/slipform/serve::slipform_serve` when `--serve` is passed. Returns `0` on success or `1` on
broken internal links or server bind failure.

- Returns `result == 0 or result == 1`
