# brad_blog/media

Pure-Terrane responsive `<picture>` WebP variant builder (`ext/image` + BLAKE3 cache under
`static/processed_images/`) and build-time shortcode expander (`{{ <figure ... /> }}`,
`{{ <diagram ... /> }}`, `{{ <responsive_image ... /> }}`).

## Permissions
- Only: `alloc, fs`

## Dependencies
- `std` (allow: `alloc, fs`)
- `ext/slipform` (allow: `alloc`)
- `ext/image` (allow: `alloc`)

## Limits
- Wasm size: <= 160 KB
- Memory: <= 128 MB
- Fuel: <= 500,000,000
- Max fn params: <= 10
- Max fn branches: <= 40
- Max file lines: <= 1,200
- Overflow: checked

## Behavior

### `mkdir_parents(path: bytes) -> unit`

Recursively creates parent directories for relative file path `path` via `(host fs.mkdir ...)`.

- Unchecked: `host filesystem directory creation side-effect`

### `build_responsive_picture(src: bytes, alt: bytes, sizes: bytes, cls: bytes, loading: bytes, fetchpriority: bytes, out_dir: bytes, skip_images: bool) -> bytes`

Generates a `<picture>` element for `src` (relative to `static/`) with BLAKE3-cached responsive
WebP `320w`/`640w`/`960w`/`1280w`/`1920w` `<source type="image/webp">` variants encoded natively
by `ext/image` and written to both `static/processed_images/` and `<out_dir>/processed_images/`.

- Returns `len(result) >= 19`

### `expand_shortcodes(md: bytes, out_dir: bytes, skip_images: bool) -> bytes`

Expands `{{ <figure ... /> }}`, `{{ <diagram ... /> }}`, and `{{ <responsive_image ... /> }}`
shortcodes outside fenced code blocks into semantic HTML `<figure>`, inline SVG, and `<picture>`
markup before Markdown compilation.

- Returns `len(result) >= 0`

| md | out_dir | skip_images | returns |
| --- | --- | --- | --- |
| "Hello world" | "public" | true | "Hello world" |
