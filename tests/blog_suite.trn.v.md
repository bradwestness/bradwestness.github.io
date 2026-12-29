# brad_blog/tests/blog_suite

Native unit test suite for `brad_blog` (`Only: alloc`) verifying SEO/JSON-LD, post cards,
pagination, category tags, post navigation, Atom 1.0 XML escaping, `sitemap.xml`, and Slipform
blog/markdown rendering with blog chrome and XSS safety.

## Permissions
- Only: `alloc`

## Dependencies
- `std` (allow: `alloc`)
- `ext/slipform` (allow: `alloc`)
- `brad_blog` (allow: `alloc`)

## Limits
- Wasm size: <= 128 KB
- Memory: <= 8 MB
- Fuel: <= 50,000,000
- Overflow: checked

## Tests

### `test_render_helpers() -> bool`

Verifies SEO metadata + JSON-LD rendering, featured/grid post cards, multi-page pagination,
category tags, previous/next post navigation, Atom 1.0 XML entry escaping, and `sitemap.xml`.

### `test_blog_markdown_and_dates() -> bool`

Verifies Slipform blog Markdown rendering (`flags = 7`: trusted `<figure>` HTML, `<script>` and
`<ArtistDto>` escaping, C# `.tok-kw` syntax highlighting, `.code-block` + `.table-wrapper`,
Lucide `.heading-anchor`) and ISO date formatting/gating.
