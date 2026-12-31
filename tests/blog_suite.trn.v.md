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
- Wasm size: <= 256 KB
- Memory: <= 8 MB
- Fuel: <= 50,000,000
- Overflow: checked

## Tests

### `test_render_helpers() -> bool`

Verifies SEO metadata (`ext/slipform/feed::blog_og_meta` without duplicated canonical/OG/Twitter
tags) + JSON-LD rendering, featured/grid post cards (including `default(card.first_cat, 'Blog')`
fallback), multi-page pagination (`ext/slipform/feed::paginate`), category tags, previous/next post
navigation, Atom 1.0 XML entry escaping, and `sitemap.xml`.

### `test_tarmac_1_2_views() -> bool`

Verifies Tarmac 1.2 typed `## Models` templates (`views/index`, `views/archive`,
`views/categories_list`, `views/categories_single`, `views/atom`), `@each ... @empty` fallbacks,
and `default(...)` expressions.

### `test_feeds_and_link_audit() -> bool`

Verifies RSS 2.0 feed serialization (`ext/slipform/feed::{feed_item_row, rss_feed_xml}`),
`ext/slipform/feed::paginate` bounds, HTML `id="..."` extraction (`extract_html_ids`), and
`ext/slipform/site_index::ssg_check_links` (clean vs broken internal links and `#anchor`s).

### `test_blog_markdown_and_dates() -> bool`

Verifies Slipform 1.1 blog Markdown rendering (`flags = 7`: trusted `<figure>` HTML, `<script>`
and `<ArtistDto>` escaping, C# `.tok-kw` syntax highlighting, `.code-block` + `.table-wrapper`,
Lucide `.heading-anchor`, GFM callouts, footnotes, task lists, and `<del>`) and ISO date
formatting/gating.
