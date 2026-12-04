+++
title = "Introducing Redstart - Talk to Your Local Coding Agents Over Tailscale"
date = 2026-12-04
path = "2026/12/04/introducing-redstart"
description = "A Tailscale-native ACP host server, Web UI, and Android client in Rust for talking to Google Antigravity and local Qwen Code from anywhere on my tailnet."

[taxonomies]
categories = ["Software", "Rust", "AI", "Home Lab", "DIY", "Android"]

[extra]
image = "content/images/introducing-redstart.jpg"
image_alt = "A male common redstart (Phoenicurus phoenicurus) with a bright orange breast and tail perched on a pine branch in Femundsmarka."
+++
Over the last few months, my office PC has turned into a small AI homelab. I started by [running Qwen locally on Bazzite](/2026/08/26/running-qwen3-coder-next-on-bazzite/), [added a second GPU](/2026/09/07/two-gpus-and-a-bigger-context-window/), [put a fast model in a sidecar](/2026/09/15/fast-model-in-a-sidecar/), and connected it to my other machines over [Tailscale](https://tailscale.com/).

Most of my agent work on that box splits between two tools: [Qwen Code](https://github.com/QwenLM/qwen-code) backed by my local model, and Google Antigravity backed by my Google One / Google AI Pro subscription.

Once agents are doing real work on a machine in another room, you want a reasonable way to check in from your phone or another desk. Antigravity has remote control, but it only works through a clunky web UI that isn't friendly on mobile. Switching to another CLI TUI doesn't solve it either, because you can't use Google One / Google AI Pro usage from other CLI TUIs, only through Antigravity itself. I also didn't want two separate remote setups for Antigravity and Qwen Code, and I didn't want to route private repos through a third-party cloud relay just to talk to a PC down the hall.

Both tools speak the Agent Client Protocol (ACP) over stdio (`agy acp` and Qwen Code, along with Claude Code, Codex, Gemini CLI, OpenCode, and Goose). Running a small persistent host server in front of those local ACP processes lets me use Antigravity with my Google AI Pro usage and my local Qwen model through one native mobile client and Web UI over Tailscale.

So I built [Redstart](https://redstart.westness.cc/). A redstart is a songbird whose name comes from Old English *rēadsteort* ("red tail"), which felt right for something built around Tailscale.

{{ <figure filename="redstart-logo.png" class="figure-logo" link="https://redstart.westness.cc/" alt="The Redstart logo: a minimalist white soaring bird with a flame-orange forked tail on a deep midnight-navy circle." description="Redstart: Tailscale-native ACP host server, Web UI, and Android client." /> }}

## Filling the Gap in Rust

This is the same thing that happened with [OBS HomeRun](/2026/10/07/introducing-obs-homerun/), [Ferrous](/2026/11/30/introducing-ferrous/), and [Faultline](/2026/12/02/introducing-faultline/). As I wrote in [Rethinking Build vs. Rent](/2026/08/28/rethinking-build-vs-rent-in-the-era-of-coding-agents/), coding agents make it practical to build the small tool you actually need when what's out there doesn't quite fit. A year ago I would have put up with the clunky web UI instead of writing a host daemon, a web workspace, and an Android app myself. Now I can build them in the evenings, and I used Redstart to keep working on Redstart.

It's also a direct result of falling in love with Rust. Earlier this year, my discussion group at work read through the Brown University edition of [*The Rust Programming Language*](https://rust-book.cs.brown.edu/) ("The Rust Bible"). That first led to [Ferrous](/2026/11/30/introducing-ferrous/) because I wanted more of those compile-time guarantees back in .NET. With OBS HomeRun and Redstart, I got to write greenfield projects in Rust itself.

It compiles down to a small static binary, and it pairs really well with coding agents. `rustc`, `clippy --all-targets -- -D warnings` with `pedantic`, `unsafe_code = "forbid"`, and `cargo test` catch a lot of async and protocol bugs before I ever run the app.

## How It's Built

Redstart is three Rust crates and a thin Kotlin/Jetpack Compose Android client:

```text
Android Jetpack Compose UI (PTT + Streaming TTS + Mobile TUI)
        │  Mozilla UniFFI (16 KB aligned .so)
        ▼
redstart-core (Rust async rustls WebSocket + ACP client)
        │  wss://<host>.<tailnet>.ts.net:8444/acp  (Tailscale Serve TLS)
        ▼
redstart-server (Axum + Tokio supervisor, Web UI, SQLite FTS5, MCP)
        │  JSON-RPC 2.0 over stdio
        ▼
Any ACP Agent (agy acp, qwen, claude, codex, gemini, opencode, goose)
```

### Host Server and Built-In Web UI

`redstart-server` runs as a user-level background service (`systemd --user`, `launchd`, or Windows Task Scheduler), bound to `127.0.0.1` behind `tailscale serve`. Tailscale handles TLS and device identity on the tailnet, and Redstart adds a 256-bit bearer token on top.

The server supervises ACP child processes across disconnects, so closing your phone or browser doesn't kill an active run. Sessions and searchable transcripts live in SQLite (FTS5), installed agents are discovered automatically, and the same binary serves a built-in Web UI (Maud, Axum, SQLx, HTMX, and Pico CSS) with a 3-pane workspace, live Git diffs, an SVG commit graph, scheduled tasks, and host telemetry.

{{ <figure filename="redstart-web-workspace.png" alt="Redstart Web UI showing a 3-pane dark workspace with Antigravity, Claude Code, and Qwen Code sessions, grouped tool runs, syntax-highlighted Rust code, Mermaid diagram, and live Git changes." description="The built-in Web UI: switch between Antigravity and Qwen Code sessions, inspect live diffs and commit graphs, and watch host stats." /> }}

`redstart-server` also exposes a local Streamable HTTP MCP server back to your agents. An agent running on my Bazzite box can ping my phone when a long build finishes, spin up a temporary Tailscale preview URL for a local dev server (`expose_preview`), check `systemd` services and Podman containers, save cross-agent notes in SQLite, or hand work off between Antigravity and local `qwen`.

### Native Android Client via UniFFI

All of the WebSocket reconnect logic, ACP JSON-RPC framing, and replay buffering lives in `redstart-core` in Rust (using `rustls`, so Android builds don't need OpenSSL). Mozilla UniFFI exports a typed Kotlin API on top of a 16 KB page-aligned native library.

That keeps the Android app (`cc.westness.redstart`) a thin Jetpack Compose UI with the same workspace tools as the Web UI: switching agents from the drawer, grouped tool runs, syntax-highlighted diffs, Mermaid diagrams, the Git commit graph, tappable model/mode chips, and one-tap permission approvals. For phone use, you can hold the orange Push-to-Talk button to dictate prompts with live partial transcripts, optionally turn on streaming TTS that skips code blocks, and pair in one scan with a QR code.

{{ <figure filename="redstart-android-chat.png" class="figure-phone" alt="Redstart Android Jetpack Compose client showing a dark mobile agent chat with rendered Mermaid flowchart, plan and model chips, and an orange Push-to-Talk microphone button." description="The Android Jetpack Compose client with Push-to-Talk, rendered Mermaid diagrams, and live plan/model controls." /> }}

## Try It Out and Join the Closed Beta

Installing the host server takes one user-level command, with no `sudo` or Administrator privileges. The wizard installs Rust via `rustup` if needed, builds `redstart-server`, finds your ACP agents, sets up Tailscale HTTPS and a background service, and prints a pairing QR code:

```bash
# Linux / macOS
curl -fsSL https://raw.githubusercontent.com/bradwestness/redstart/main/scripts/setup-server.sh | bash

# Windows PowerShell
irm https://raw.githubusercontent.com/bradwestness/redstart/main/scripts/setup-server.ps1 | iex
```

If you're on Android, Redstart is currently in Google Play Closed Beta, and I'd love to have more people test it before public release:

1. Join the open tester group with the Google account on your Android device (member emails stay private and only managers can post): [redstart-testers@googlegroups.com](https://groups.google.com/g/redstart-testers)
2. Opt in and install from Google Play: [play.google.com/apps/testing/cc.westness.redstart](https://play.google.com/apps/testing/cc.westness.redstart)

Screenshots and docs are up at [redstart.westness.cc](https://redstart.westness.cc/), the setup guide is on the [wiki](https://github.com/bradwestness/redstart/wiki/Getting-Started), and the MIT-licensed source is at [github.com/bradwestness/redstart](https://github.com/bradwestness/redstart). If you're running local models in a homelab or using Antigravity with Google AI Pro over Tailscale, give it a try and open an issue with whatever breaks.

---

*Header photo: male common redstart in Femundsmarka by [NTNU](https://commons.wikimedia.org/wiki/File:Phoenicurus_phoenicurus_Femundsmarka.jpg), licensed under [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).*
