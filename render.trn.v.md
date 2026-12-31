# brad_blog/render

Pure, Z3-verified (`Only: alloc`) HTML, SEO (`ext/slipform/feed::blog_og_meta`), Schema.org
JSON-LD, pagination (`ext/slipform/feed::paginate`), post-navigation, Atom 1.0 entry,
`sitemap.xml`, and HTML anchor extractor helpers for `brad.westness.cc`, backed by compile-time
verified Tarmac 1.2 templates (`views/partials/{post_card,pagination,post_nav}.trn.html`,
`views/partials/atom_entry.trn.xml`, and `views/sitemap.trn.xml`).

## Permissions
- Only: `alloc`

## Dependencies
- `std` (allow: `alloc`)
- `ext/slipform` (allow: `alloc`)

## Limits
- Wasm size: <= 64 KB
- Memory: <= 8 MB
- Fuel: <= 50,000,000
- Max fn params: <= 10
- Max fn branches: <= 40
- Max file lines: <= 1,200
- Overflow: checked

## Behavior

### `render_seo_html(title: bytes, desc: bytes, url: bytes, is_article: bool, img_url: bytes, img_alt: bytes, is_default_card: bool, date_iso: bytes, json_ld: bytes) -> bytes`

Renders `<title>`, `<meta name="description">`, canonical `<link>`, OpenGraph, Twitter Card,
and `<script type="application/ld+json">` tags.

- Returns `len(result) >= 32`

### `render_post_card(path: bytes, title: bytes, date_iso: bytes, read_mins: int, excerpt: bytes, hero_html: bytes, first_cat: bytes, featured: bool) -> bytes`

Renders one homepage `<article class="post-card">` card (featured or grid tile).

- Returns `len(result) >= 16`

### `render_pagination(cur_page: int, total_pages: int) -> bytes`

Renders `<nav class="pagination">` for multi-page blog indexes (empty when `total_pages <= 1`).

- Returns `len(result) >= 0`
- Returns `(total_pages <= 1 or cur_page < 1 or cur_page > total_pages) or len(result) > 0`

| cur_page | total_pages | returns |
| --- | --- | --- |
| 1 | 1 | "" |

### `render_post_tags(cats_nl: bytes) -> bytes`

Renders `<p class="post-tags">` category links (empty when `cats_nl` is empty).

- Returns `len(result) >= 0`

| cats_nl | returns |
| --- | --- |
| "" | "" |
| "Rust\n" | "<p class=\"post-tags\"><a class=\"tag\" href=\"/categories/#rust\">Rust</a></p>" |

### `render_post_nav(prev_path: bytes, prev_title: bytes, next_path: bytes, next_title: bytes) -> bytes`

Renders `<nav class="post-nav">` Previous / Next links for a post page.

- Returns `len(result) >= 0`
- Returns `(len(prev_path) == 0 and len(next_path) == 0) or len(result) > 0`

| prev_path | prev_title | next_path | next_title | returns |
| --- | --- | --- | --- | --- |
| "" | "" | "" | "" | "" |

### `render_atom_entry(title: bytes, url: bytes, date_iso: bytes, body_html: bytes) -> bytes`

Renders one XML-escaped Atom 1.0 `<entry>` element.

- Returns `len(result) >= 16`

### `render_sitemap_xml(urls_nl: bytes) -> bytes`

Renders a complete `sitemap.xml` document from newline-delimited canonical URLs.

- Returns `len(result) >= 32`

### `extract_html_ids(page_slug: bytes, html: bytes) -> bytes`

Scans rendered HTML for `id="..."` attributes and emits tab-delimited `<page_slug>\t<id>\n` rows
suitable for `ext/slipform/site_index::ssg_check_links`.

- Returns `len(result) >= 0`

| page_slug | html | returns |
| --- | --- | --- |
| "about" | "<main id=\"content\"><h2 id=\"bio\">Bio</h2></main>" | "about\tcontent\nabout\tbio\n" |
| "about" | "<p data-id=\"skip\">No ids</p>" | "" |
