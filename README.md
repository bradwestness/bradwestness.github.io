# Brad Westness — Personal Website

Source for [brad.westness.cc](https://brad.westness.cc), built with [Zola](https://www.getzola.org/) and [Pico CSS](https://picocss.com/) and deployed to GitHub Pages via GitHub Actions.

## Local Development

### Prerequisites

- [Zola](https://www.getzola.org/documentation/getting-started/installation/) `0.23.6` or newer (e.g., `brew install zola`)

### Commands

```bash
# Start a local dev server with live reload
zola serve

# Include draft posts (draft = true) while previewing
zola serve --drafts

# Build the production site into public/
zola build

# Validate internal links and templates
zola check --skip-external-links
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

### Components

Posts can use the Tera 2 components defined in `templates/components.html`:

- **Figure with responsive WebP variants and optional caption/link:**
  ```markdown
  {{ <figure filename="example.png" alt="Alt text" description="Optional caption" link="https://example.com" /> }}
  ```
- **Standalone responsive image:**
  ```markdown
  {{ <responsive_image src="/content/images/example.png" alt="Alt text" sizes="800px" loading="lazy" /> }}
  ```
- **Inline SVG diagram** (loaded from `templates/diagrams/`):
  ```markdown
  {{ <diagram name="blast-radius-1.svg" /> }}
  ```

### Drafts & Scheduled Posts

- Add `draft = true` to front matter to keep a post out of production builds (`zola serve --drafts` previews it locally).
- Future-dated posts (where `date` is after today in `America/Chicago`) are previewable locally with `zola serve`, automatically excluded by CI during production builds, and published automatically by the daily scheduled workflow once their date arrives.

## Repository Structure

```text
├── config.toml                  # Zola configuration, feeds, taxonomies, syntax highlighting
├── content/
│   ├── _index.md                # Homepage pagination config
│   ├── about/_index.md          # About page
│   ├── archive/_index.md        # Yearly archive page
│   ├── projects/_index.md       # Projects portfolio page
│   └── posts/                   # Blog posts (YYYY-MM-DD-slug.md)
├── static/
│   ├── CNAME                    # Custom domain (brad.westness.cc)
│   ├── content/                 # CSS (Pico + site.css), images, audio
│   └── scripts/site.js          # Theme toggle, table wrappers, code copy buttons
├── syntaxes/
│   └── cel.tmLanguage.json      # Custom TextMate grammar for CEL syntax highlighting
├── templates/
│   ├── base.html                # Base layout
│   ├── components.html          # Tera 2 components (icons, responsive images, figures, diagrams)
│   ├── diagrams/                # Pre-rendered inline SVG diagrams
│   ├── partials/                # SEO, post metadata, social links
│   └── ...                      # Index, post, archive, categories, about, 404 templates
└── .github/workflows/pages.yml  # GitHub Pages build, future-post filter, and deploy
```

## Deployment

Pushes to `main`, manual dispatches, and a daily scheduled run (`13:00 UTC`) trigger `.github/workflows/pages.yml`, which filters out future-dated posts, builds the site with Zola, and deploys `public/` to GitHub Pages.

## License

The following directories and their contents are Copyright Brad Westness. You may not reuse anything therein without my permission:

- `content/posts/`

All other directories and files are licensed under the MIT License — see [LICENSE.md](LICENSE.md).
