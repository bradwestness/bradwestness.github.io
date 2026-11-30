+++
title = "Introducing Ferrous - Rust-Grade Compile-Time Safety for .NET"
date = 2026-11-30
path = "2026/11/30/introducing-ferrous"
description = "After reading the Brown University Rust Book with my team's weekly book club, I built Ferrous: zero-allocation primitives, source generators, and Roslyn analyzers that bring Rust-style, deterministic compile-time safety to .NET 10 and .NET 11—for both humans and the agentic coding loop."

[taxonomies]
categories = ["Software", ".NET", "Rust", "AI", "Libraries", "Architecture"]

[extra]
image = "content/images/introducing-ferrous.jpg"
image_alt = "A blacksmith's hand hammering a glowing orange-hot iron bar on a dark anvil as sparks fly."
+++
I lead a weekly book club and discussion group at work, and recently—at the suggestion of a teammate—we worked our way through the interactive Brown University edition of ["The Rust Programming Language"](https://rust-book.cs.brown.edu/) (better known as the "Rust Bible").

It kicked off some of the best technical discussions we've had all year. Most of the conversation kept circling back to the same thing: how much work Rust pushes onto the compiler. Explicit error handling, exhaustive pattern matching, data-owning locks, `#[must_use]`, typestate transitions, and Clippy's pedantic lints all catch whole categories of bugs before a single test runs.

The catch, of course, is that we're primarily a .NET shop. You don't wake up on a Monday and rewrite a decade of C# services in Rust, and most of the time you shouldn't want to. Still, I walked out of those meetings envious of the safety net Rust gives you by default, and started wondering how much of it we could bring directly into .NET projects.

That rabbit hole became **[Ferrous](https://ferrous.westness.cc/)**: a modular suite of zero-allocation primitives, source generators, Roslyn analyzers, IDE quick-fixes, and a `dotnet fe` CLI for .NET 10 and .NET 11.

## Deterministic Guardrails for the Agentic Coding Loop

A big part of the goal behind Ferrous isn't just making C# feel more like Rust for human developers—it's giving the **agentic coding loop** deterministic, compile-time safety.

In my last post, [Impossible Mission: Reviewing PRs in the Agentic Coding Era](/2026/11/27/impossible-mission-reviewing-prs-in-the-agentic-coding-era/), I argued that the era of a human reading every line of every pull request is over. When a single agentic PR can touch dozens of files and thousands of lines, line-by-line review turns into a rubber stamp, and the hardest question becomes: **how do you trust code you didn't read line by line?** In that post I split the problem into *coherence* (keeping a shared mental model of the system) and *confidence* (knowing the code actually holds up), building on earlier posts on [build vs. rent](/2026/08/28/rethinking-build-vs-rent-in-the-era-of-coding-agents/) and [using doc comments as agent instructions](/2026/08/06/some-assembly-required-using-doc-comments-as-agent-instructions/).

Containerized integration tests are one pillar of confidence. **Compile-time enforcement is the other.**

Most of the guardrails people put around coding agents today are **probabilistic**. Prompts, `AGENTS.md` files, doc comments, and even LLM-powered PR reviews are genuinely useful, and you should use them—but they are still suggestions to a stochastic system. When a context window gets long or a diff gets large, probabilistic rules eventually get bent, forgotten, or skimmed past. Relying on human eyeballs—or another LLM—to catch every subtle mistake in a 3,000-line diff is a losing game.

A compiler doesn't forget, doesn't get tired, and doesn't negotiate.

A coding agent can happily produce locally plausible code with a subtle bug that looks completely fine in a skim: swallowing a return value, holding a lock across an `await`, forgetting a new enum case in a `switch`, passing raw primitives in the wrong order, or reusing an object after a state transition. If those invariants live in tribal knowledge, Markdown instructions, or PR comments, they will eventually slip through—and erode your trust in agentic output. If they live in the type system and the compiler—and deterministically fail `dotnet build` with `rustc`-style diagnostics that pinpoint the exact cause and include an actionable `help:` hint—the agent gets an immediate, unambiguous signal in its inner loop and fixes the bug on the very next turn, before a human ever opens the PR.

That changes what code review has to carry. When you know the build will refuse to pass if an error is ignored, a lock is mishandled, or a workflow skips a required state transition, you don't have to hunt for those bugs in a massive diff—you can spend your review energy on system design and coherence instead. A few years ago, building a full suite of Roslyn control-flow analyzers, source generators, and Clippy-style lints for C# would have felt like a lot of ceremony for the payoff. In the agentic coding era, that tight, deterministic feedback loop is a huge reason Rust has become such a compelling target for agents—and Ferrous is my attempt to bring that same compile-time safety net to the .NET codebases we already build and maintain.

## Just the Hits

You can install everything via the metapackage (`dotnet add package Ferrous`) or pull individual packages a la carte. Here are the headline pieces:

### 1. Zero-Allocation `Result<T, TError>`, `Option<T>`, and `ScopeGuard`

`Ferrous.Results` provides allocation-free `readonly struct` implementations of `Result<T, TError>` and `Option<T>`, alongside validated primitives like `NonZero<T>`, `NonEmptyString`, `NonEmptyList<T>`, and `CheckedMath`. `Ferrous.Guard` adds `ref struct` scope guards (`ScopeGuard.Defer(...)`) for deterministic cleanup and commit/rollback flows without closure allocations:

```csharp
using Ferrous.Guard;
using Ferrous.Results;

Result<int, string> ParsePort(string input) =>
    int.TryParse(input, out int port) && port is > 0 and <= 65535
        ? Result.Ok<int, string>(port)
        : Result.Err<int, string>($"Invalid port: {input}");

using var rollback = ScopeGuard.Defer(tx, static t => t.Rollback());
tx.Commit();
rollback.Dismiss();
```

### 2. Zero-Boxing `[DiscriminatedUnion]` and `[Newtype]` Source Generators

`Ferrous.Unions` uses an incremental source generator to emit zero-boxing discriminated unions (with exhaustive `.Match(...)` and JSON converters) and validated `[Newtype]` structs so primitive obsession doesn't leak across your domain boundaries:

```csharp
using Ferrous;

[DiscriminatedUnion]
public readonly partial struct Shape
{
    public static partial Shape Circle(double radius);
    public static partial Shape Rect(double width, double height);
    public static partial Shape Point();
}

double area = Shape.Circle(3.0).Match(
    onCircle: r => Math.PI * r * r,
    onRect: (w, h) => w * h,
    onPoint: () => 0.0);
```

### 3. Ownership, Typestate Protocols, and `[MustUse]`

This is where Roslyn's control-flow graph analysis gets really fun. `Ferrous.Annotations`, `Ferrous.Ownership`, and `Ferrous.States` enforce `[MustUse]` return values (`FE0001`), track moved values across `[ConsumesSelf]` methods (`FE0200`), and prevent direct construction of non-initial typestates (`FE0300`):

```csharp
using Ferrous;

[Typestate(IsInitial = true)]
public sealed class Draft
{
    public string Body { get; set; } = "";

    [ConsumesSelf]
    public Published Publish() => new Published();
}

[Typestate]
public sealed class Published { }

var draft = new Draft();
var published = draft.Publish(); // OK: consumes `draft`
_ = draft.Body;
// error FE0200: use of moved value 'draft': value moved into 'Publish()' at line 16;
//   help: reassign 'draft' before reusing it, or avoid consuming it

_ = new Published();
// error FE0300: cannot construct non-initial typestate 'Published' directly;
//   help: transition from an initial state via a [ConsumesSelf] method
```

Every `FE*` diagnostic is modeled on `rustc`'s output—short summary, causal location wired into IDE `AdditionalLocations`, an actionable `help:` hint, and a link to the docs—paired with Roslyn IDE quick-fixes for the most common rules. Those structured `help:` hints are just as valuable for a coding agent parsing `dotnet build` output as they are for a human in an IDE.

### 4. Data-Owning Concurrency and Thread-Safety Analyzers

In standard C#, a `lock` object sits *next* to the state it's supposed to protect, and nothing stops another method from touching the field without acquiring the lock. `Ferrous.Concurrency` brings Rust's data-owning `Mutex<T>`, `AsyncMutex<T>`, `RwLock<T>`, `OnceLock<T>`, `LazyLock<T>`, `TypedChannel`, and structured `TaskScope` to .NET. `Ferrous.Concurrency.Analyzers` backs them up at compile time, flagging `[ThreadConfined]` (`!Send`) escapes, mutable static state, locks held across `await`, and detached `Task.Run` calls inside a `TaskScope`.

### 5. Clippy-Style Pedantic Lints and Rust-Inspired Testing

Flipping `<FerrousPedantic>true</FerrousPedantic>` enables Clippy-style rules (`FE0400`–`FE0428`), including exhaustive switches, bounds-aware indexing, and immutable DTO checks. On the test side, `Ferrous.Testing` adds `trybuild`-style negative compilation assertions (`CompileAssert`), `proptest`-style property testing with shrinking (`PropAssert.ForAll`), and `AllocAssert.Zero` for hot-path verification.

There are also opt-in integration packages for the rest of the .NET stack—`Ferrous.AspNetCore` (NativeAOT-friendly `Result`/`Option` to `ProblemDetails` and OpenAPI), `Ferrous.EntityFrameworkCore` (`ValueConverter`s for `[Newtype]`/`NonEmptyString`/`NonZero<T>`), and `Ferrous.Http` (exception-free `HttpClient` returning `Result<T, HttpError>`).

## Polyfill Today, Light Up Tomorrow

One deliberate design goal from day one was **not** to trap projects in a parallel universe that fights the direction of C# and .NET. The .NET team is actively shipping several of these ideas in-box, and Ferrous is built to track them—polyfilling what's missing on `.NET 10` today while **lighting up natively** as official implementations arrive on `.NET 11+` and C# 15+:

- **`[DiscriminatedUnion]`** emits `.NET 11`'s native `[Union]` attribute and `TryGetValue` pattern when targeting `net11.0`, so C# 15's native exhaustive `switch` expressions light up automatically with zero boxing.
- **`FE0400`** recognizes C# 15's `closed` (`IsClosedTypeAttribute`) type hierarchies alongside `[Closed]`.
- **`net11.0` targets** compile with `runtime-async=on` automatically.

As the language and BCL absorb more of these guarantees natively, Ferrous gets thinner rather than becoming legacy baggage.

## See It in a Real App: The Music Store Case Study

Toy snippets only tell you so much. To pressure-test how these patterns actually feel together in a real web app—ASP.NET Core Minimal APIs, EF Core on SQLite, OpenAPI, validated newtypes, and typestate-enforced checkout workflows—I ported the classic .NET Music Store end to end.

You can walk through the full 7-chapter case study at **[ferrous.westness.cc/music-store/](https://ferrous.westness.cc/music-store/)**, browse the [companion repository](https://github.com/bradwestness/FerrousMusicStore), or poke around the [live Music Store API docs](https://ferrous.westness.cc/music-store/api/).

The main documentation is at [ferrous.westness.cc](https://ferrous.westness.cc/) and the source is on GitHub at [github.com/bradwestness/Ferrous](https://github.com/bradwestness/Ferrous). If you're a .NET shop that's been eyeing Rust's compile-time guarantees—or looking for deterministic, compiler-enforced guardrails for your agentic coding loop—give it a spin and let me know what you think.
