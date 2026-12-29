# brad_blog_client

Pure-Terrane, Z3-verified browser WebAssembly controller (`Only: alloc, dom`) powering
client-side interactivity on **`brad.westness.cc`** via `ext/browser/{js,dom,storage,device}`
and `terrane.boot.mjs` — zero hand-written UI JavaScript:
- 3-way system-aware color theme switcher (`#theme-toggle`, `matchMedia`, `localStorage`)
- Scroll-driven reading progress bar on post pages (`article.post .post-content`)
- One-click clipboard copy buttons on `.post-content .code-block .code-copy`

## Permissions
- Only: `alloc, dom`

## Dependencies
- `std/core` (allow: `pure`)
- `std/alloc` (allow: `alloc`)
- `ext/browser` (allow: `alloc, dom`)

## Entrypoint
- `main::mount`

## Limits
- Wasm size: <= 64 KB
- Memory: <= 2 MB
- Fuel: <= 1,000,000
- Max fn params: <= 10
- Max fn branches: <= 35
- Max file lines: <= 1,200
- Overflow: checked
