+++
title = "More Math, Fewer Tokens: Terrane, VerifiedMark, Floorplan, and Plimsoll"
date = 2026-12-17
path = "2026/12/17/more-math-fewer-tokens-terrane-verifiedmark-floorplan-plimsoll"
description = "Asking Gemini 4 Neon to design an agent-first language from scratch turned into Terrane, VerifiedMark, Floorplan, and Plimsoll, plus 13 more merged OSS PRs from Ferrous and Faultline."

[taxonomies]
categories = ["Software", "AI", ".NET", "Rust", "Testing", "Architecture"]

[extra]
image = "content/images/more-math-fewer-tokens.jpg"
image_alt = "An overhead view of an architectural floor plan drawn on drafting paper, surrounded by a silver mechanical drafting pencil, a metal triangular scale ruler, an eraser, drafting tape, a black blueprint tube, and a case of pens and lead refills."
+++
Over the last few weeks, I've been chasing the same question: if nobody is [reading every line of every pull request](/2026/11/27/impossible-mission-reviewing-prs-in-the-agentic-coding-era/) anymore, how do you build confidence in agent-written code?

My first pass was retrofitting guardrails onto .NET. I built [Ferrous](https://ferrous.westness.cc/) for [Rust-style compile-time safety](/2026/11/30/introducing-ferrous/), [Faultline](https://faultline.westness.cc/) for [deterministic simulation testing](/2026/12/02/introducing-faultline/), and [ran both against real open-source .NET repositories](/2026/12/07/i-drink-your-milkshake-deterministic-tools-and-open-source/). Those tools work well, but they are still bolted onto languages designed decades ago for humans typing code by hand.

As a thought experiment, I asked Google's Gemini 4 Neon how it would design its ideal language and toolchain from the ground up for agent-based coding, assuming an agent writes the implementation and a human wants to review intent without reading raw diffs.

That thought experiment turned into four open-source projects. It is easily the most ambitious side project I've ever taken on, and so far it has been a surprisingly effective way to work with coding agents.

## Starting From Scratch With Terrane

{{ <figure filename="terrane-logo.png" class="figure-logo" link="https://terrane.westness.cc/" alt="The Terrane logo: a sphere split into emerald green above and royal blue below along a jagged orange-gold tectonic fault line on a dark background." description="Terrane: an experimental, agent-first, self-hosted systems language compiling to WebAssembly." /> }}

When you design a language for agents instead of human typists, the priorities flip. Humans want terse syntax and ambient access to standard libraries because boilerplate is tedious. Agents don't mind verbosity or S-expressions. What makes humans nervous about agent-written PRs are hidden side effects, silent overflows, infinite loops, and specs that drift away from the code.

Before building anything, I looked at existing AI-first languages and agent-oriented DSLs. None of them combined capability confinement with Z3 proofs tied straight to a human-readable spec. So I started building [Terrane](https://terrane.westness.cc/) ([source](https://github.com/bradwestness/terrane)), a systems language targeting WebAssembly. In geology, a terrane is a crustal fragment that docks onto a continent along a fault boundary, which fits how capability-confined WebAssembly modules plug into a small host kernel.

In Terrane, humans write and review concise `.trn.v.md` Markdown specs declaring allowed capabilities (`pure`, `console`, `fs`, `http`, `db`), resource budgets, `Given`/`When`/`Returns` contracts, invariants, and example tables. Agents write the `.trn` S-expression implementation inside a local `.trn/` folder, marked `linguist-generated=true` in `.gitattributes` so GitHub collapses those diffs by default and keeps pull requests focused on the specs.

{{ <figure filename="terrane-pr-collapsed-diff.png" link="https://github.com/bradwestness/terrane/pull/135/files" alt="A merged GitHub pull request diff in bradwestness/terrane showing plates/std/core/.trn/ascii.trn collapsed by default with a Load diff button and the message 'Some generated files are not rendered by default', directly above the expanded diffs for plates/std/core/_plate.trn.v.md and plates/std/core/ascii.trn.v.md." description="In a real Terrane PR, the agent-written .trn implementation stays collapsed via linguist-generated=true while the plate permissions and module spec render front and center." /> }}

When you verify a module, the compiler encodes its contracts, overflow checks, and loop termination clauses and hands them to [Z3](https://github.com/Z3Prover/z3) to prove across all inputs. Exported functions get runtime precondition guards for untrusted callers, and Wasmtime strips forbidden host imports so a pure module cannot even link a filesystem or network call.

Targeting WebAssembly also came with a few nice side effects. Modules are bundled into capability-bounded Plates and content-addressed by BLAKE3 hash, so multiple versions coexist without semver diamond-dependency conflicts. Because `.trn.v.md` specs export standard WebAssembly Interface Types (`.wit`) and Component Model binaries, Plates ship through ordinary OCI container registries like `ghcr.io` instead of a custom package registry, and Rust, Zig, or Go components can plug in under the same capability rules. And because clocks, randomness, I/O, and async only enter through declared capability imports, concurrent programs get deterministic simulation testing out of the box with no bytecode rewriting.

I expected Terrane to stay a small prototype. Instead, all 12 compiler, optimizer, spec-parser, linker, verification, and docgen passes are now self-hosted in Terrane itself. They compile to a bit-exact `Stage 2 == Stage 3` fixed point (about 431 KB of `.wasm`, over 11,000 Z3 proofs, and 100% of loops proved terminating), leaving only a thin safe-Rust Wasmtime and Z3 host kernel. You can try the compiler and `z3.wasm` in the browser at [terrane.westness.cc](https://terrane.westness.cc/).

## Extracting VerifiedMark

{{ <figure filename="verifiedmark-seal.svg" class="figure-logo" link="https://verifiedmark.westness.cc/" alt="The VerifiedMark logo: an embossed crimson wax seal stamped with VERIFIEDMARK, VERIFIED SPEC, and a central shield and checkmark crest." description="VerifiedMark: mechanically verifiable Markdown specifications." /> }}

Using Terrane's specs on its own compiler quickly started paying off. Every time a rule was awkward to express, or Z3 caught an underspecified corner case, or an agent worked around a check, we tightened the spec format. That gave us anti-cheat contract overlays (so an implementation can't weaken postconditions to pass Z3), monotonic permission ceilings that child specs can narrow but never widen, and executable Mermaid diagrams checked directly against the code.

Eventually the obvious question came up: do you actually need a new programming language to get this?

Nobody is rewriting production C# or Rust services in an experimental S-expression language next quarter. Before [reinventing yet another](/2014/12/05/not-invented-here-mechanic/) spec format, I dug into the prior art to see if something already fit what I was after:

- Prose spec tools like [OpenSpec](https://github.com/Fission-AI/OpenSpec) and [Spec Kit](https://github.com/github/spec-kit) do a nice job organizing requirements in Markdown before an agent writes code, but those specs stay advisory. Someone patches the code a week later, the Markdown goes stale, and nothing mechanically objects.
- BDD tools like [Gherkin](https://cucumber.io/docs/gherkin/) nailed readable `Given`/`When` clauses and example tables, but they only test the finite examples you remembered to write and rely on glue code an agent can weaken.
- Formal verification systems like Spec# (and .NET Code Contracts), [Dafny](https://dafny.org/), [Verus](https://github.com/verus-lang/verus), and [Kani](https://github.com/model-checking/kani) bring real mathematical proof, and Z3 itself comes out of that lineage. Spec# has been archived for years, though, and Dafny, Verus, and Kani ask reviewers to read specialized proof syntax inside source files rather than a short Markdown spec in a pull request.

None of them quite fit. I wanted something that borrowed the familiar parts of Gherkin and OpenSpec instead of inventing a foreign syntax, while using Z3 to keep agents on the right path inside their inner loop instead of burning time and tokens on rework.

So I pulled the spec format out of Terrane into an open, language-agnostic standard called [VerifiedMark](https://verifiedmark.westness.cc/) ([source](https://github.com/bradwestness/verifiedmark)). A Core `v0.1` spec is plain GitHub Flavored Markdown:

```markdown
# Orders/RefundRules

Determines whether an order refund is permitted within captured funds.

## Permissions
- Only: `pure`

## Limits
- Overflow: checked

## Behavior

### `can_refund(amount_cents: int, captured_cents: int, refunded_cents: int) -> bool`

Returns `true` if and only if `amount_cents` is positive and fits within the remaining unrefunded balance.

- Given `0 <= refunded_cents <= captured_cents`
- When `amount_cents <= 0`, returns `result == false`
- Returns `result == (amount_cents > 0 and amount_cents <= captured_cents - refunded_cents)`

| amount_cents | captured_cents | refunded_cents | returns |
| --- | --- | --- | --- |
| 500 | 1000 | 0 | true |
| 1500 | 1000 | 0 | false |
| 0 | 1000 | 0 | false |
```

It renders natively in GitHub PRs with no plugins, while giving a verifier everything it needs to check capabilities, prove contracts in Z3, and run the example table. Language-specific features (WebAssembly fuel, C# `decimal`, Rust panic-freedom) live in canonical Profiles on top of Core.

One of my favorite parts of the spec is that standard GitHub-rendered Mermaid diagrams are verified too, rather than sitting around as documentation that drifts out of date. VerifiedMark defines three executable diagram types:

- `stateDiagram-v2` blocks declare closed-world state machines: every state and event must match the implementation's enums one-to-one, every drawn transition must be accepted, and every omitted `(state, event)` pair must be rejected, proved exhaustively in Z3 with no backdoor transitions.
- `sequenceDiagram` blocks express multi-step call and return traces with expected outputs and deterministic seeds.
- `flowchart` blocks under `## Topology` declare dependency edges labeled with allowed capabilities, checking parity with declared dependencies while rejecting forbidden capabilities and cycles.

Instead of hoping a diagram in a README still matches the code six months later, the diagram in the PR is checked every time you build.

## Layering It Onto .NET and Rust

With VerifiedMark on its own, I wanted to see if the same workflow held up on the stacks I actually use day to day.

### Floorplan (.NET)

{{ <figure filename="floorplan-logo.png" class="figure-logo" link="https://floorplan.westness.cc/" alt="The Floorplan logo: an architectural blueprint on classic blue grid paper showing white room layouts, doorways, and dimension arrows." description="Floorplan: review the floorplan, not the wiring." /> }}

[Floorplan](https://floorplan.westness.cc/) ([source](https://github.com/bradwestness/Floorplan)) implements VerifiedMark (`*.cs.v.md`) for .NET 10 and .NET 11 through `dotnet fp`, Roslyn analyzers, source generators, and `dotnet new` templates.

The pattern [splits an app into separate projects](/2024/04/09/projects-are-interfaces/): a zero-SDK core library holding pure `[FloorplanCore]` rules, scoped capability interfaces, and a shell orchestrator, alongside a thin ASP.NET Core host that only wires up DI, routes, and infrastructure adapters. In the repo's [MusicStore case study](https://github.com/bradwestness/Floorplan/wiki/MusicStore-Case-Study), five specs drive 47 Z3 proofs (including exact `decimal` arithmetic and an order-lifecycle state machine) and 63 generated xUnit tests.

Agent-authored implementations use `.g.cs`, which gives you the same `linguist-generated=true` PR diff collapsing as Terrane plus native IDE file nesting: MSBuild and VS Code tuck each `*.g.cs` file directly underneath its sibling `*.cs.v.md` spec so your explorer stays focused on specs too.

{{ <figure filename="floorplan-ide-nesting.png" alt="VS Code showing the Floorplan MusicStore project Explorer on the left with InventoryRules.cs.v.md, PricingRules.cs.v.md, and ReceiptChecksum.cs.v.md collapsed and OrderLifecycle.g.cs and RefundRules.g.cs nested under their sibling .cs.v.md specs; OrderLifecycle.cs.v.md open in the center editor; and the rendered Mermaid stateDiagram-v2 order lifecycle state machine in the Markdown preview on the right." description="In Floorplan, agent-authored *.g.cs files nest under their *.cs.v.md specs, while the spec itself renders live Mermaid diagrams that Z3 verifies exhaustively against the C# code." /> }}

Floorplan's Roslyn analyzers (`FP0001` through `FP0006`) explicitly run on generated code, so hiding a `.g.cs` file in the IDE or in PR review never lets an agent sneak ambient I/O or clocks into a pure core. A source generator turns Markdown example tables into xUnit `[Fact]` tests and emits runtime precondition guards at shell boundaries.

### Plimsoll (Rust)

{{ <figure filename="plimsoll-logo.png" class="figure-logo" link="https://plimsoll.westness.cc/" alt="The Plimsoll logo: a brass-riveted navy nautical badge featuring a white P shaped like a Plimsoll load-line circle crossed by an orange waterline bar beside draft marks." description="Plimsoll: keep your Cargo above the Plimsoll line." /> }}

[Plimsoll](https://plimsoll.westness.cc/) ([source](https://github.com/bradwestness/plimsoll)) brings the same workflow (`*.rs.v.md`) to stable Rust via `cargo plimsoll`. A Plimsoll line is the load-line mark on a ship's hull showing how deeply it can safely sit in the water.

Verified cores (like `mini-redis-core` in `examples/mini-redis`) stay plain, `#![no_std]`-compatible Rust with zero runtime dependency on `plimsoll`; it only lives in `[dev-dependencies]` for `spec_tests!`. To stay on stable Rust without nightly `rustc_private`, `plimsoll-core` parses paired `<module>.rs` files with `syn`, checks purity and capability rules (ignoring `#[allow(...)]` overrides), and lowers Rust functions, enums, `?` conversions, byte slices, and `Panic: forbid` bounds checks to Z3.

Like Floorplan, Plimsoll supports both `.gitattributes` PR diff collapsing and VS Code file nesting (`"*.rs.v.md": "${capture}.rs"`) so verified Rust files stay tucked under their specs.

Both `dotnet fp` and `cargo plimsoll` auto-download a pinned, SHA-256-verified Z3 binary on first run, and all three toolchains expose a shared VerifiedMark MCP server so agents get structured counterexamples right in their tool loop.

## A Pit of Success and a Tighter Inner Loop

Working this way creates a real pit of success for coding agents. Isolating pure decision logic behind a VerifiedMark spec and boxing side effects into explicitly permitted shells [keeps the blast radius small](/2024/04/07/organizing-your-code-to-minimize-the-blast-radius/) and makes it much harder for an agent to smear database calls into business rules or break a boundary case during a refactor, so the clean architecture ends up being the easiest path for the agent to take.

The other big win is how much tighter the inner loop gets, and how many tokens it saves.

In most of my other repos, I run a multi-round adversarial review loop before opening a PR: spin up parallel reviewer sub-agents across different angles, hand findings to a fixer, and repeat until they converge. That catches real bugs, and I still use it when there is no formal oracle, but it is slow and burns a lot of tokens having models debate whether an edge case might fail.

In Terrane, we don't run multi-round LLM review loops by default anymore. When an agent edits a compiler pass or a verified core, it runs `verify` locally. If an edge case violates a contract, overflows an integer, skips a state transition, or can panic on an index, Z3 hands back an exact counterexample in milliseconds for zero tokens, and the agent fixes it on the next turn. By the time I open the PR, I stay [in the problem domain](/2016/01/15/living-in-the-problem-domain/): reading a short Markdown spec diff, a state diagram, and a list of capabilities instead of scrolling through thousands of lines of agent wiring.

Z3 still only proves what you wrote in the spec, so reviewing the spec matters, and you still need [real integration tests](/2026/04/02/testing-software-at-the-right-focal-length/) where verified cores meet messy real-world I/O.

## Chasing the Virtuous Cycle

One of the best parts across all of these projects has been watching a virtuous cycle form where the tools keep feeding improvements back into each other.

Building Terrane, Floorplan, and Plimsoll side by side keeps exposing spec gaps you would never catch writing a spec on paper. Real checksum and protocol specs pushed bitwise operators and stricter validation into VerifiedMark Core. Plimsoll pushed the Rust profile toward idiomatic paired `.rs` modules instead of forcing generated file suffixes. Stateful scenarios in Floorplan drove clock-control and pre-state directives into VerifiedMark Core, which Plimsoll's `SimHost` immediately picked up too.

One small habit that helped a lot is a dogfooding rule I put in `AGENTS.md` across Terrane, Floorplan, and Plimsoll: after finishing a feature or sample slice, the agent reports any rough edges, IR or spec friction, or VerifiedMark gaps it ran into. Since the agent is the one working inside the format every round, it catches concrete upstream improvements right away instead of just working around them.

The older tools are plugging straight into the newer ones as well. Floorplan dogfoods `Ferrous.Analyzers` and `Faultline.Analyzers` at build time, and uses Faultline under the hood to run deterministic simulation fuzzing on its scenario and simulation spec blocks.

The same loop has been running in Ferrous and Faultline. Every zero-touch OSS sweep finds real, reproducible upstream bugs, and every real-world pattern or false positive feeds straight back into tightening the analyzers and expanding Faultline's IL rewriter (like disposal and `GCHandle` tracking in Ferrous, or `NetworkStream`, `System.Timers.Timer`, and `Task.Yield()` virtualization in Faultline).

Since [my last update](/2026/12/07/i-drink-your-milkshake-deterministic-tools-and-open-source/), those sweeps have landed 13 more merged upstream PRs, bringing the total to 17 merged PRs across six major .NET projects alongside the earlier Garnet and FusionCache fixes:

- Confluent Kafka .NET SDK (6 merged): serializer `schemaId` race ([#2693](https://github.com/confluentinc/confluent-kafka-dotnet/pull/2693)), bearer-token init/dispose races ([#2695](https://github.com/confluentinc/confluent-kafka-dotnet/pull/2695)), `HttpResponseMessage` retry leaks ([#2699](https://github.com/confluentinc/confluent-kafka-dotnet/pull/2699)), a 0% cache hit rate on a `ValueTuple` dictionary key ([#2701](https://github.com/confluentinc/confluent-kafka-dotnet/pull/2701)), unconditional `TryRemove` evicting healthy entries ([#2703](https://github.com/confluentinc/confluent-kafka-dotnet/pull/2703)), and a `cacheMutex` disposal race ([#2705](https://github.com/confluentinc/confluent-kafka-dotnet/pull/2705)).
- StackExchange.Redis (2 merged) and Microsoft.Azure.StackExchangeRedis (2 merged): a lock-order cycle and `CancellationTokenSource` leak ([#3454](https://github.com/seredis/StackExchange.Redis/pull/3454)), `MultiGroupMultiplexer` disposal races ([#3452](https://github.com/seredis/StackExchange.Redis/pull/3452)), an Entra ID refresh heartbeat lost-start race ([#111](https://github.com/Azure/Microsoft.Azure.StackExchangeRedis/pull/111)), and token-acquisition retry and expiry bugs ([#106](https://github.com/Azure/Microsoft.Azure.StackExchangeRedis/pull/106)).
- Microsoft.Data.SqlClient (3 merged): a connection-pool warmup lost wakeup ([#5239](https://github.com/dotnet/SqlClient/pull/5239)), a shared non-thread-safe `Random` across retry clones ([#5247](https://github.com/dotnet/SqlClient/pull/5247)), and undisposed `X509Chain` instances with a duplicate log placeholder ([#5249](https://github.com/dotnet/SqlClient/pull/5249)).

More are still open across Npgsql, Azure Cosmos DB, Azure Service Bus, and SqlClient, tracked in the [Ferrous](https://github.com/bradwestness/Ferrous/blob/main/docs/OSS-Analyzer-Sweep.md) and [Faultline](https://github.com/bradwestness/Faultline/blob/main/docs/OSS-Determinism-Sweep.md) sweep docs.

(As an aside, I've also been building all of this through [Redstart](https://redstart.westness.cc/), feeding fixes and improvements back into it as [my daily driver software engineering harness](/2026/12/04/introducing-redstart/). If you're interested, I'm still looking for testers to join the [Android closed beta](https://redstart.westness.cc/#android-beta).)

This reminds me of [Jessica Joy Kerr's 2018 keynote at THAT Conference](https://www.youtube.com/watch?v=Lp-Xqj8wSMg) in Wisconsin Dells, where she introduced me to Nora Bateson's word *symmathesy*: a learning system made of learning parts. Her point was that software and the people and tools around it don't improve in isolation; they evolve together by feeding context back into each other. When separate projects and real-world codebases start reinforcing each other like this, it's a strong sign you're onto something worth chasing.

## Not Everything Needs More Tokens

Right now, the default reflex in the agentic coding era is to solve every problem by throwing more LLM tokens at it: more reviewer agents, bigger context windows, another prompt pass to check the previous pass.

Models are great at writing implementations, exploring designs, and helping humans build mental models. They are a poor substitute for a compiler, a deterministic simulator, or a theorem prover. There is still plenty of room for static analysis and mathematically proven correctness. If anything, coding agents make that rigor more practical than ever, because you finally have someone who doesn't get tired of satisfying the prover.

From here, I want to keep pushing Terrane toward zero-Rust, turtles-all-the-way-down self-hosting, and look at bringing VerifiedMark to other ecosystems too: TypeScript and JavaScript, Python, and possibly Go. Every new toolchain feeds practical improvements back into VerifiedMark and makes the whole set of tools a little sharper.

If you want to poke around, the browser workbench for Terrane is at [terrane.westness.cc](https://terrane.westness.cc/), the spec is at [verifiedmark.westness.cc](https://verifiedmark.westness.cc/), and the .NET and Rust toolchains are at [floorplan.westness.cc](https://floorplan.westness.cc/) and [plimsoll.westness.cc](https://plimsoll.westness.cc/). It's still early days for all four, and I'm curious to see how far it goes.
