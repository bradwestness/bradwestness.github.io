# brad_blog

Pure-Terrane static site generator for **[brad.westness.cc](https://brad.westness.cc)** powered
by **Slipform 1.1** (`ext/slipform/{markdown,highlight,blog,feed,site_index,serve}`), **Tarmac**
(`views/*.trn.html` & `views/atom.trn.xml`), **Pure-Terrane Image & WebP Processing**
(`ext/image/{core,png,jpeg,webp}`), and a `9 KB` pure-Terrane browser WebAssembly UI controller
(`client/`, `Only: alloc, dom`) — zero Zola, zero Node.js, zero Python, zero external image
binaries.

## Permissions
- Only: `alloc, async, clock, dom, fs, io, net, rng`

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
