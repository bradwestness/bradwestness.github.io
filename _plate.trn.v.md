# brad_blog

Pure-Terrane static site generator for **[brad.westness.cc](https://brad.westness.cc)** powered
by **Slipform 1.2** (`ext/slipform/{markdown,highlight,blog,feed,site_index,serve}`), **Tarmac 1.2**
(`views/*.trn.html` & `views/*.trn.xml` with typed `## Models`, `@each ... @empty`, and `default(...)`),
**Pure-Terrane Image & WebP Processing** (`ext/image/{core,png,jpeg,webp}`), and a `9 KB`
pure-Terrane browser WebAssembly UI controller (`client/`, `Only: alloc, dom`) — zero Zola, zero
Node.js, zero Python, zero external image binaries.

## Permissions
- Only: `alloc, async, clock, dom, fs, io, net, rng`

## Models

### `PostCard`
- `path: string` (required)
- `title: string` (required)
- `date_rfc3339: string` (required)
- `date_short: string` (required)
- `read_mins: int` (required)
- `excerpt: string` (required)
- `hero_html: string` (optional)
- `first_cat: string` (optional)
- `featured: bool` (required)

### `IndexItem`
- `date_rfc3339: string` (required)
- `date_label: string` (required)
- `path: string` (required)
- `title: string` (required)

### `CategorySummary`
- `name: string` (required)
- `slug: string` (required)
- `count: int` (required)

### `AtomEntry`
- `title: string` (required)
- `url: string` (required)
- `date_rfc3339: string` (required)
- `body_html: string` (required)

## Dependencies
- `std` (allow: `alloc, io, fs, clock`)
- `ext/slipform` (allow: `alloc, async, clock, fs, io, net, rng`)
- `ext/image` (allow: `alloc`)
- `ext/browser` (allow: `alloc, dom`)

## Entrypoint
- `main`

## Limits
- Wasm size: <= 768 KB
- Memory: <= 128 MB
- Fuel: <= 500,000,000
- Max fn params: <= 10
- Max fn branches: <= 40
- Max file lines: <= 1,200
- Overflow: checked
