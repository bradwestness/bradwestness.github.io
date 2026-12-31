# Brad Westness — Personal Website

Source for [brad.westness.cc](https://brad.westness.cc), built 100% in pure [Terrane](https://terrane.westness.cc/) with **[Slipform](https://terrane.westness.cc/docs/Slipform.html)** (`ext/slipform`), **[Tarmac](https://terrane.westness.cc/docs/Pave-Views-and-Templates.html)** (`views/*.trn.html` & `views/atom.trn.xml`), pure-Terrane responsive WebP encoding (`ext/image`), a `9 KB` browser WebAssembly client (`client/`, `Only: alloc, dom`), and [Pico CSS](https://picocss.com/) — deployed to GitHub Pages via GitHub Actions with zero Zola, zero Node.js, zero Python, and zero external image tools.

## Local Development

### Prerequisites

- [Terrane](https://terrane.westness.cc/docs/Getting-Started.html) (`curl -fsSL https://terrane.westness.cc/install.sh | sh`)
- [Z3](https://github.com/Z3Prover/z3) (for `terrane verify`)

### Commands

```bash
# Verify all Z3 proofs & contracts and run native unit tests
terrane verify .
terrane test .

# Build the browser Wasm UI controller (~9 KB) and native Slipform site generator
mkdir -p public/wasm .terrane
terrane build client -o public/wasm/site.wasm
terrane build . --native -o .terrane/brad-blog

# Build the production site into public/ (respecting today's Central Time date)
# Emits atom.xml, rss.xml, sitemap.xml, and audits all internal links & #anchors
./.terrane/brad-blog --out public --today "$(TZ=America/Chicago date +%Y-%m-%d)"

# Preview drafts and future-dated posts locally with Slipform's zero-Node live-reload server
./.terrane/brad-blog --out public --include-future --drafts --skip-images --serve --port 8080
```

## Writing Posts

Create a new Markdown file in `content/posts/` named `YYYY-MM-DD-slug.md` with TOML front matter:

```toml
+++
title = "Post Title"
date = 2026-12-01
path = "2026/12/01/slug"
description = "Optional summary for SEO and social cards."

[taxonomies]
categories = ["Software", "Architecture"]

[extra]
image = "/content/images/header.jpg"
image_alt = "Descriptive alt text for the header image."
+++
```

### Components (Tarmac-Style Directives)

Posts support Tarmac-style `@directive(...)` components expanded natively at build time by `media.trn.v.md`:

- **Figure with responsive WebP variants (`320w`–`1920w` via `ext/image`, BLAKE3-cached in `static/processed_images/`) and optional caption/link:**
  ```markdown
  @figure(filename="example.png", alt="Alt text", description="Optional caption", link="https://example.com")
  ```
- **Standalone responsive image:**
  ```markdown
  @image(src="/content/images/example.png", alt="Alt text", sizes="800px", loading="lazy")
  ```
- **Inline SVG diagram** (loaded from `diagrams/`):
  ```markdown
  @diagram(name="blast-radius-1.svg")
  ```

### Slipform 1.2 Features

- **Tarmac 1.2 Typed Templates:** All HTML & XML views (`views/*.trn.html`, `views/*.trn.xml`) use declarative `## Models` (`PostCard`, `IndexItem`, `CategorySummary`, `AtomEntry`), `@each ... @empty`, and `default(...)` with compile-time HTML/XML tag balance and XSS/URL safety.
- **GFM Callouts, Footnotes, Task Lists & Strikethrough:** Posts support GitHub-style callouts (`> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, `> [!CAUTION]`), footnotes (`[^1]` / `[^1]: ...`), task lists (`- [x]` / `- [ ]`), and `~~strikethrough~~`, styled in `static/content/site.css` for both Brewers light and dark themes.
- **Syndication Feeds (`atom.xml` & `rss.xml`):** Builds emit both RFC 4287 `atom.xml` and RSS 2.0 `rss.xml` (via `ext/slipform/feed`), linked in `<head>` for feed readers.
- **Internal Link & Anchor Auditing:** Every build runs `ext/slipform/site_index::ssg_check_links` across all generated pages and `#anchor` IDs, failing the build if any internal link or fragment is broken.
- **Zero-Node Live-Reload Preview (`--serve`):** Pass `--serve` (and optional `--port <N>`, default `8080`) to build and immediately preview the site on `http://127.0.0.1:<port>/` with clean URLs and live reload via `ext/slipform/serve`.

### Drafts & Scheduled Posts

- Add `draft = true` to front matter to keep a post out of production builds (`--drafts` previews it locally).
- Future-dated posts (where `date` is after `--today YYYY-MM-DD`, computed in `America/Chicago` by CI) are excluded from production builds and published automatically by the daily scheduled workflow once their date arrives. Pass `--include-future` to preview them locally.

## Repository Structure

```text
├── _plate.trn.v.md              # Terrane Plate manifest & capability ceilings
├── main.trn.v.md                # Slipform SSG CLI entrypoint (routes, pagination, Atom/RSS, link audit, --serve)
├── media.trn.v.md               # Pure-Terrane ext/image WebP pipeline & shortcode expander
├── render.trn.v.md              # Pure SEO, JSON-LD, post card, pagination & Atom renderers
├── client/                      # Pure-Terrane browser Wasm UI controller (Only: alloc, dom)
├── views/                       # Compile-time verified Tarmac templates (*.trn.html, atom.trn.xml)
├── diagrams/                    # Pre-rendered inline SVG diagrams
├── tests/                       # Native Terrane unit test suite
├── content/
│   ├── _index.md                # Homepage metadata
│   ├── about/_index.md          # About page
│   └── posts/                   # Blog posts (YYYY-MM-DD-slug.md)
├── static/
│   ├── CNAME                    # Custom domain (brad.westness.cc)
│   └── content/                 # CSS (Pico + Brewers light/dark site.css), images, audio
└── .github/workflows/pages.yml  # GitHub Pages build & deploy workflow
```
