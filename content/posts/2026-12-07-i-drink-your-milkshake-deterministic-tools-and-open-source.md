+++
title = "I Drink Your Milkshake: Deterministic Tools and Feeding Back Into Open Source"
date = 2026-12-07
path = "2026/12/07/i-drink-your-milkshake-deterministic-tools-and-open-source"
description = "Open source is getting squeezed by AI slop and private LLM rewrites. Here is what happened when I swept 16 .NET OSS repos with Ferrous and Faultline, shipped five surgical PRs, and why cheap deterministic tools beat throwing tokens at codebases."

[taxonomies]
categories = ["Software", ".NET", "AI", "Testing", "Architecture", "Film & TV"]

[extra]
image = "content/images/there-will-be-blood-milkshake.jpg"
image_alt = "A still from There Will Be Blood. Daniel Plainview (Daniel Day-Lewis), wearing a grey knit sweater in a dimly lit bowling alley, leans over Eli Sunday (Paul Dano) and extends his arm and pointed index finger downward in front of Eli's face to mimic a straw."
+++
Near the end of *There Will Be Blood*, Daniel Plainview explains oilfield "drainage" to Eli Sunday by sticking an imaginary straw across the bowling alley and drinking Eli's milkshake dry without ever setting foot on his land.

Right now, the agentic coding era is running a version of that play on open source, squeezing maintainers from two sides at once.

The quieter side is extraction. When generating code gets cheap, organizations are tempted to stop adopting or supporting open-source libraries and instead have LLMs rewrite them into privately held internal versions. Every company ends up with its own bespoke clone behind a firewall, drawing from decades of public open-source code these models were trained on while feeding nothing back to the commons.

The louder side is noise. Open-source maintainers are already being buried under an unprecedented surge of vulnerability disclosures and low-effort AI contributions. According to [CVE.org's metrics](https://www.cve.org/about/Metrics), published CVEs jumped from 40,077 in 2024 to 48,244 in 2025 and hit 72,812 through Q3 2026 alone, blowing past [FIRST's mid-year 2026 forecast](https://www.first.org/newsroom/releases/20260615). After warning about ["death by a thousand slops"](https://daniel.haxx.se/blog/2025/07/14/death-by-a-thousand-slops/), Daniel Stenberg [shut down curl's bug-bounty program](https://daniel.haxx.se/blog/2026/01/26/the-end-of-the-curl-bug-bounty/) in January 2026 to stem the flood of LLM-generated security noise. On the pull-request side, tldraw [paused external contributions](https://tldraw.dev/blog/stay-away-from-my-trash), and Mitchell Hashimoto built [Vouch](https://github.com/mitchellh/vouch) to put an explicit trust gate in front of drive-by AI PRs.

Even when agentic scanners find genuine flaws, the triage burden still falls on humans. In the [OpenSSL Foundation's FY2026 annual report](https://openssl.foundation/news/openssl-foundation-publishes-its-fiscal-year-2026-annual-report) (which logged 41 CVEs compared to 5 the year before), Executive Director Matt Caswell summed it up plainly:

> AI has made vulnerabilities cheaper to find, but every report and every change still needs an expert to make the final call.
>
> — Matt Caswell, [OpenSSL Foundation FY2026 Annual Report](https://openssl.foundation/news/openssl-foundation-publishes-its-fiscal-year-2026-annual-report)

We don't have to use coding agents that way. Instead of cloning open-source libraries in private or aiming LLM slop cannons at maintainers, we can build MIT-licensed, deterministic tools *for* maintainers and teams—tools that prevent whole classes of bugs up front, or find and mitigate them cheaply and predictably on their own terms.

That is a big part of why I've been building [Ferrous](/2026/11/30/introducing-ferrous/), [Faultline](/2026/12/02/introducing-faultline/), and [Celly.Json](/2026/11/29/introducing-celly-json/) in the open. Over the last week, I put Ferrous and Faultline through a real-world stress test across 16 open-source .NET repositories—and pointed them at each other—to see whether deterministic static analysis and simulation testing actually hold up outside toy demos.

## Beating the Noise Out of the Analyzers

Writing a Roslyn analyzer that passes a 20-line unit test is the easy part. Pointing it at Kestrel, EF Core, Garnet, Npgsql, or FusionCache is a different test. Real C# repositories are full of pooled buffers, custom awaiters, unsafe slices, and concurrency primitives tuned over years. If an analyzer crashes with `AD0001` or buries a build in noisy warnings, nobody is going to keep it turned on, and neither is a coding agent.

Because Ferrous's concurrency, ownership, memory-safety, and pedantic rules work on plain, unannotated C#, I didn't need to fork or edit any project files to find out. Using out-of-tree MSBuild analyzer injection (now wrapped into `dotnet fe check --warn-only --sarif`), I swept 16 public open-source .NET repositories across `netstandard2.0` through `net11.0`, alongside Faultline's `dotnet fl audit` sweep and a live deterministic simulation run against unmodified FusionCache binaries.

The primary goal wasn't trophy-hunting pull requests. It was finding and removing false positives and overly nosy rules so the tools wouldn't become another source of noise.

Across all 16 repositories, Ferrous hit zero `AD0001` crashes, which was a relief, and immediately handed me a humbling list of completely valid C# patterns my rules didn't understand yet:

- Polly, Quartz.NET, YARP, and Kestrel all do nuanced, safe things with `ValueTask` (`.Preserve()`, early-return completion guards, `foreach` tuple-deconstruction resets, and `out var` loop reassignments) that tripped my double-consumption check (`FE0507`).
- EF Core, Orleans, and Kestrel remove from concrete `Dictionary<K, V>` instances inside `foreach` (safe since .NET Core 3.0), and the Azure Cosmos DB SDK mutates a field on a *cloned* instance while iterating the original (`FE0204`).
- Orleans referenced `nameof(Property)` inside the property's own getter, which looked like self-recursion until we checked for `nameof` (`FE0436`).
- Running Ferrous across larger production services exposed even subtler corners: named `ValueTuple` dictionary keys, `unchecked(...)` casts and unsigned bounds checks, null-forgiving `!` operators inside expression trees where `?.` isn't legal C#, reflection JSON warnings firing on non-AOT apps, `private` records getting lectured about mutable collections, and `Interlocked` or `Volatile.Read` statics getting flagged as unsynchronized global state.
- Even Faultline got humbled: FusionCache's `[ThreadStatic]` seeded `Random` initially leaked PRNG state across `AssertDeterministic` replays, which led to Faultline's opt-in seeded-`Random` rewriting.

Every false positive became an exact-span regression test in the Ferrous or Faultline test suite. The rule-by-rule breakdown is up in the [Ferrous 16-repo sweep report](https://github.com/bradwestness/Ferrous/blob/main/docs/OSS-Analyzer-Sweep.md) and the [Faultline determinism sweep](https://github.com/bradwestness/Faultline/blob/main/docs/OSS-Determinism-Sweep.md).

That precision work isn't optional polish. [Flaky tests are worse than useless](/2026/04/02/testing-software-at-the-right-focal-length/) because they train everybody to assume a failure is harmless. Noisy static analyzers fail the same way, and coding agents make it worse: a chatty rule doesn't just annoy humans, it sends agents spinning in circles or slapping `#pragma warning disable` across files just to get a green build. An analyzer only earns its place as a build gate when its false-positive rate is pushed close to zero.

## Five Surgical Upstream PRs

Once the false positives were stripped out, a handful of real bugs stood out clearly. Given everything maintainers are dealing with right now, I kept a strict bar before opening anything upstream: real, reachable bugs only—no contrived tests for pathological cases that will never happen in production—verified in context, with a minimal reproduction in an issue and a targeted, surgical PR carrying a regression test proven to fail without the fix and pass with it.

Five findings cleared that bar:

| Repo | Rule | Bug | Links | Status |
| --- | --- | --- | --- | --- |
| **FusionCache** | `FE0506` | `ChaosSerializer` ignored `CancellationToken` during delays | [#682](https://github.com/ZiggyCreatures/FusionCache/issues/682) / [#683](https://github.com/ZiggyCreatures/FusionCache/pull/683) | **Merged** |
| **FusionCache** | `FE0434` | `MemoryDistributedLocker` missed `: IDisposable` | [#680](https://github.com/ZiggyCreatures/FusionCache/issues/680) / [#681](https://github.com/ZiggyCreatures/FusionCache/pull/681) | **Merged** |
| **Garnet** | `FE0502` | `SemaphoreSlim` leak & deadlock on `TryRead` `continue` | [#2455](https://github.com/microsoft/garnet/issues/2455) / [#2456](https://github.com/microsoft/garnet/pull/2456) | **Approved** |
| **FusionCache** | `FE0434` | `StripedAsyncKeyedMemoryLocker` empty `Dispose()` | [#678](https://github.com/ZiggyCreatures/FusionCache/issues/678) / [#679](https://github.com/ZiggyCreatures/FusionCache/pull/679) | Open |
| **Npgsql** | `FE0443` | 8 log calls dropped `ConnectorId` (0 placeholders) | [#6784](https://github.com/npgsql/npgsql/pull/6784) | Open |

The Garnet bug (`FE0502`) is the cleanest example of why static analysis catches things human eyes skim right past:

```csharp
while (await cleanupTaskChannel.WaitToReadAsync().ConfigureAwait(false))
{
    await cleanupGate.WaitAsync().ConfigureAwait(false);

    if (!cleanupTaskChannel.TryRead(out _))
    {
        continue; // sits outside try/finally and permanently leaks cleanupGate
    }

    try
    {
        // ...
    }
    finally
    {
        _ = cleanupGate.Release();
    }
}
```

In a quick diff review, that looks fine. `WaitAsync()` is right above `try`/`finally`, and the `TryRead` check looks like normal defensive code. If the channel drains or closes while waiting on `cleanupGate`, though, that `continue` skips `finally`, leaks the permit, and deadlocks subsequent `PauseCleanupAsync()` calls. Moving `TryRead` inside `try` is a six-line change; maintainer Kevin Montrose already approved [PR #2456](https://github.com/microsoft/garnet/pull/2456) and it's waiting on merge.

The other four are the same kind of quiet, locally plausible omission:

- In **FusionCache**, `ChaosSerializer` passed `token` to the inner serializer but forgot to pass it to `MaybeChaosAsync()` on the line right above ([PR #683](https://github.com/ZiggyCreatures/FusionCache/pull/683), merged the same day with *"Damn, good catch. Thanks!"*). `MemoryDistributedLocker` had a complete `public void Dispose()` method (complete with a `// IDISPOSABLE` banner) but omitted `, IDisposable` on the class declaration, so `ServiceProvider` never disposed it ([PR #681](https://github.com/ZiggyCreatures/FusionCache/pull/681), merged). And `StripedAsyncKeyedMemoryLocker.Dispose()` had an empty body that never disposed its underlying striped locker ([PR #679](https://github.com/ZiggyCreatures/FusionCache/pull/679), open).
- In **Npgsql**, eight `Microsoft.Extensions.Logging` calls passed `Id` or `Connector.Id` with zero `{Placeholder}` tokens in the format string, boxing the integer on the heap and silently throwing it away ([PR #6784](https://github.com/npgsql/npgsql/pull/6784), open, migrating them to `[LoggerMessage]`).

Static analysis won't catch everything, of course. Running Faultline against unmodified FusionCache 2.10.0 binaries caught what no Roslyn rule could see: an async timing race between eager refresh and `RemoveByTagAsync`/`ClearAsync` that resurrects invalidated entries. Faultline tripped it on `Seed=1` in 7 milliseconds, independently rediscovering open issue [FusionCache #628](https://github.com/ZiggyCreatures/FusionCache/issues/628) identically on both `.NET 10` and `.NET 11`.

## The Flywheel: Ferrous and Faultline Hardening Each Other

One of the more fun parts of the last week has been watching Ferrous and Faultline start feeding into each other.

{{ <figure filename="ferrous-faultline-spiderman-meme.jpg" alt="The classic 1967 Spider-Man pointing at Spider-Man meme, with the left Spider-Man labeled FERROUS and the right Spider-Man labeled FAULTLINE." description="Ferrous analyzing Faultline's simulator while Faultline analyzes and simulates Ferrous's concurrency primitives." /> }}

At build time, the two repos cross-dogfood each other with `PrivateAssets="all"` so no runtime dependency leaks to consumers. Faultline builds its `src/` libraries with `Ferrous.Analyzers` (and generates its API docs with `dotnet fe doc`), while Ferrous builds its `src/` libraries with `Faultline.Analyzers` to keep its primitives free of determinism escapes.

Then I pointed Faultline's simulation runner at Ferrous's Rust-like async and systems primitives across `.NET 10` and `.NET 11` (`runtime-async=on`). Even though `Ferrous.Concurrency` and `Ferrous.Guard` already had >90% unit-test coverage, deterministic simulation started exposing real bugs immediately:

- Disposing `AsyncMutex<T>` while held or awaited crashed teardown and permanently hung pending waiters on Seed 1, pushing me off `SemaphoreSlim` onto a custom FIFO `IValueTaskSource` queue.
- Six simulation tests passed on `.NET 10` and deadlocked on `.NET 11` because `Task`-backed `ValueTask<T>` continuations briefly bounced onto the real `ThreadPool` under `.NET 11` runtime-async. Moving lock and `TaskScope` waiters to `ManualResetValueTaskSourceCore<T>` fixed `.NET 11` determinism and cut contended waiter allocations from three objects down to one.
- Adversarial cancellation and progress sweeps caught `TaskScope` edge cases around concurrent `DisposeAsync()` drains, exception masking, and parent cancellation, while 50× fuzzing (1,500+ seeds) caught a subtle pin-reuse ABA race in `NativeSlabCache` on `Seed=365`.

My favorite moment of the loop was watching a runtime discovery graduate into a compile-time rule. Faultline's schedule explorer showed that copying a value-type guard struct (like `AsyncMutexGuard<T>`) and disposing the stale copy could release another holder's lock. I hardened the guards with monotonic tokens at runtime and added **`FE0205`** to Ferrous so the compiler now rejects by-value copies of `[MustUse]` disposable guard structs before the code ever runs.

It went the other direction too: turning Faultline's blanket preemption injection loose on Ferrous's concurrency primitives exposed a reentrancy false positive in Faultline's own `PreemptionInjector` inside synchronous `lock` blocks, which shipped as lock-safe preemption tracking in Faultline `v1.6.1`.

### Why Keep Them Separate?

With the two libraries reinforcing each other like this, it's fair to ask why Faultline isn't just a package inside Ferrous. Keeping them separate is deliberate:

- **Production code vs. zero-footprint test tooling:** Ferrous ships analyzers and zero-allocation primitives meant for `src/` projects. Faultline's core premise is that production projects never reference it; it rewrites compiled DLLs post-build in your test output directory.
- **Different domains and dependencies:** Ferrous is pure Roslyn analyzers and zero-dependency BCL primitives. Faultline pulls in `AsmResolver.DotNet`, MSBuild rewrite targets, virtual networking, and a discrete-event scheduler. Nobody installing `Result<T, E>` wants an IL rewriter in their dependency graph.
- **Independent adoption:** Plenty of teams want Ferrous's analyzers without touching simulation testing, and plenty of teams want to drop Faultline onto standard C# code (like FusionCache) without adopting Rust-style types.
- **Honest boundaries:** Treating each library as an external consumer of the other forces every integration seam to work cleanly across real NuGet boundaries instead of hiding behind internal shortcuts.

## Trusting Code You Didn't Read Line by Line

Look back at those five upstream bugs: a `continue` right above `try/finally`, a missing `{Placeholder}`, a dropped `CancellationToken`, a missing `: IDisposable`, and an empty `Dispose()` body. None of them were written by careless developers. Garnet, Npgsql, and FusionCache are heavily scrutinized libraries. They slipped through because humans are bad at spotting locally plausible omissions in code review.

The era of [reading every line of every pull request](/2026/11/27/impossible-mission-reviewing-prs-in-the-agentic-coding-era/) is over. When an agent opens a 3,000-line diff, trusting the change splits into two separate problems: *coherence* (keeping a shared mental model of the system) and *confidence* (knowing the code actually holds up).

All five of those OSS bugs are pure confidence bugs, and they are the exact kind of omission coding agents introduce routinely when refactoring across dozens of files.

The popular answer right now is to throw huge piles of compute and LLM tokens at repositories, running fleets of AI reviewers and bug-hunting agents over every diff and then sifting through mountains of noisy, inconsistent findings. I do use independent review agents for architectural questions and coherence, where judgment matters. For mechanical correctness, though, burning tokens on probabilistic post-hoc scanning is backwards. It is slow, expensive, non-deterministic, and dumps triage overhead right back onto humans.

Sharpened static analysis flips those economics. You pay once to write a rule and beat the false positives out of it. After that, checking 100% of a solution takes milliseconds of local CPU and zero tokens, with the exact same answer every time. Better still, it runs inside the agent's inner loop: the build fails with a `rustc`-style diagnostic and a `help:` hint, and the agent fixes it on the next turn before a PR or a CVE ever exists.

Put together, the layers fit cleanly: [doc comments and embedded sources](/2026/08/06/some-assembly-required-using-doc-comments-as-agent-instructions/) communicate intent up front, Ferrous rejects mechanical omissions at compile time, Faultline and [containerized integration tests](/2026/04/02/testing-software-at-the-right-focal-length/) prove runtime behavior deterministically, and [human review plus agent interviews](/2026/11/27/impossible-mission-reviewing-prs-in-the-agentic-coding-era/) stay focused on architecture and coherence.

If you want to see what turns up in one of your own .NET repos without editing a single `.csproj`, both tools are on NuGet:

```bash
dotnet tool install -g Ferrous.Tool
dotnet fe check ./src/MyService.csproj --warn-only --sarif ./ferrous.sarif

dotnet tool install -g Faultline.Tool
dotnet fl audit ./src
```

You might be surprised by what's been sitting quietly right above a `try`/`finally` block.

## Refilling the Well

Daniel Plainview's drainage trick only works until the field runs dry.

The models we rely on every day exist because of decades of public open-source code, design discussions, bug fixes, and hard-won edge cases. Coding agents should let us [build narrow internal glue on top of mature open-source parts](/2026/08/28/rethinking-build-vs-rent-in-the-era-of-coding-agents/), not drain proven libraries into private corporate silos while overwhelming maintainers with generated noise.

Shipping Ferrous, Faultline, and Celly.Json under MIT licenses, and taking the time to contribute clean, minimal fixes back to Garnet, Npgsql, and FusionCache, is my small attempt to push back in the other direction. When I run into a real gap in the .NET ecosystem, I'd rather build a public library for it than spin up a private internal version that gives nothing back.

If coding agents are making you faster right now, find a way to put some of that surplus back into the commons. Publish a focused library for a gap you keep hitting, sponsor the maintainers whose work your stack depends on, or take the extra hour to turn a real bug you hit into a minimal repro and a surgical PR. Open source is the well these tools draw from, and it only stays full if we keep putting something back in.

---

*Header still: Daniel Plainview (Daniel Day-Lewis) and Eli Sunday (Paul Dano) in There Will Be Blood (Paramount Vantage, 2007).*
