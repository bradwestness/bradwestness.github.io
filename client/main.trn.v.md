# brad_blog_client/main

Pure-Terrane browser WebAssembly controller (`Only: alloc, dom`) replacing `static/scripts/site.js`.

## Permissions
- Only: `alloc, dom`

## Dependencies
- `std/core` (allow: `pure`)
- `std/alloc` (allow: `alloc`)
- `ext/browser` (allow: `alloc, dom`)

## Limits
- Wasm size: <= 64 KB
- Memory: <= 2 MB
- Fuel: <= 1,000,000
- Max fn params: <= 10
- Max fn branches: <= 35
- Max file lines: <= 1,200
- Overflow: checked

## Behavior

### `format_scale_x(scroll_y: int, end_y: int) -> bytes`

Computes a clamped `[0, 1]` CSS `scaleX(d.dddd)` transform string from `scroll_y` and scrollable
article distance `end_y` (`end_y <= 0` returns `"scaleX(1.0000)"`, `scroll_y <= 0` returns
`"scaleX(0.0000)"`).

- Returns `len(result) >= 14`

| scroll_y | end_y | returns |
| --- | --- | --- |
| 0 | 1000 | "scaleX(0.0000)" |
| 500 | 1000 | "scaleX(0.5000)" |
| 1200 | 1000 | "scaleX(1.0000)" |
| 0 | 0 | "scaleX(1.0000)" |

### `mount() -> unit`

Wires the 3-way system-aware `#theme-toggle` button, injects and animates the post reading
progress bar, and attaches clipboard copy handlers to `.post-content .code-copy` buttons.

- Unchecked: `browser DOM event listeners and clipboard host FFI`
