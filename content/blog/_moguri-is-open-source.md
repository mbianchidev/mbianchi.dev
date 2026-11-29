---
title: "Moguri is open source, in three repos"
date: "YYYY-MM-DDT09:00:00+02:00"
editedAt: null
author: "Matteo Bianchi"
category: "Open Source"
excerpt: "Moguri is now MIT licensed and split into desktop, SDK and terminal repositories. Here's what went where, how to install it and what is still alpha."
image: "TODO"
imageAlt: "TODO"
tags:
  - Open Source
  - AI
  - Moguri
---

# Moguri is open source, in three repos

> **TODO(Matteo):** This is a draft for your review. Facts, versions and commands were checked on 2026-11-29 against the Moguri repositories, their releases, [moguri-dev/moguri#93](https://github.com/moguri-dev/moguri/issues/93), decision D75 and the Homebrew tap. Every line starting with TODO needs your words, an opinion or a decision. Delete all of them, pick a cover image and set the date before publishing.

On November 23, Moguri went public. All of it, MIT licensed, with its git history intact.

It also stopped being one repository. The desktop app, the SDK and the terminal UI now live in three separate repos under the [moguri-dev](https://github.com/moguri-dev) organization. They release on their own, and you can install them separately.

> **TODO(Matteo):** One or two lines on why this matters to you. What made you decide to open-source it now?

If you've never heard of Moguri, keep reading. If you only want to install it, [jump to the install part](#how-to-install-it).

## What Moguri is

Moguri is a model-agnostic AI harness for engineering work. In plain words, it runs coding agents, and every session has four controls you set yourself:

- **Model.** GitHub Copilot, OpenRouter, the Anthropic and OpenAI APIs, a ChatGPT account, Gemini, Vertex AI, Amazon Bedrock, Azure OpenAI, xAI, Mistral, Groq, DeepSeek, any OpenAI-compatible endpoint or a local model.
- **Environment.** Your Mac, a SendBox VM or your own SSH machine. If the one you picked isn't available, work stops. Moguri never falls back to your Mac on its own.
- **Autonomy.** Manual is the default and asks before every command and file edit. Guided recommends and you confirm. Autonomous and Autopilot approve tools on their own, and hard policy still wins.
- **Budget.** Optional token and USD caps on every model call. Usage a provider doesn't report shows up as unknown, never as zero.

None of these are instructions in a prompt that a model may or may not follow. One local service on your Mac owns every session and enforces them. The desktop app, the terminal UI, the `moguri` CLI and the SDK are all clients of that service, so a session you start in the terminal continues in the desktop app. The service records everything as an append-only event stream in an encrypted SQLite store. Drafts, queued prompts, sessions and artifacts survive restarts and crashes.

It's original code built on maintained open-source libraries, not a fork of another agent. The [README](https://github.com/moguri-dev/moguri#readme) lists the features, and [implemented capabilities](https://github.com/moguri-dev/moguri/blob/main/docs/features.md) has the full detail.

> **TODO(Matteo):** Who is it for, in your words, and why you built it instead of using an existing agent. One concrete moment beats a feature list.

> **TODO(Matteo):** Image. The desktop screenshot from the Moguri README, `docs/assets/design/after-conversation-1280.png`, could go here if you're fine reusing it. Import it as WebP under `public/images/blog/`. Alt text brief: the Moguri desktop app with the session list, a conversation and the Insights panel showing environment, model, autonomy, budget and usage.

## Why three repos

Until late November, everything lived in `mbianchidev/moguri`. The SDK, the local service and its workers, the protocol, the terminal UI, the CLI and the desktop app all sat in one tree. The clients imported the SDK by source path, and a few of those imports reached past its public entry points into protocol and service code.

So the first step didn't move anything. [One PR](https://github.com/moguri-dev/moguri/pull/98) rerouted those imports through the SDK's public entry points and added a test that fails whenever the desktop, TUI or CLI imports anything else. After that, the move itself was mostly mechanical. The SDK, service, protocol and client packages went to [moguri-sdk](https://github.com/moguri-dev/moguri-sdk), the terminal UI and CLI went to [moguri-tui](https://github.com/moguri-dev/moguri-tui), and the desktop app stayed and [started consuming both as packages](https://github.com/moguri-dev/moguri/pull/99).

Now the three version independently. The desktop is at 0.32.0-beta.3, the SDK and TUI at 0.32.0-alpha.11. A shared protocol version keeps them compatible, not matching version numbers.

> **TODO(Matteo):** Why split at all? Independent releases, letting people build on the SDK, a TUI you can install without the app, something else? This is the paragraph only you can write.

The whole thing ran from one plan, [moguri-dev/moguri#93](https://github.com/moguri-dev/moguri/issues/93), with its decisions, phases and checks written down. The plan had coding agents open the PRs and kept a few steps for me, like transferring the repository, making things public, cutting releases and merging.

> **TODO(Matteo):** Keep or cut the paragraph above. If you keep it, add your honest take on how that went.

## What is where now

| Repository | What's in it | Package | Latest release |
| --- | --- | --- | --- |
| [moguri-dev/moguri](https://github.com/moguri-dev/moguri) | The desktop app. It bundles the TUI and CLI and can install the `moguri` command | DMG on GitHub Releases | [0.32.0-beta.3](https://github.com/moguri-dev/moguri/releases/tag/v0.32.0-beta.3) |
| [moguri-dev/moguri-sdk](https://github.com/moguri-dev/moguri-sdk) | The typed SDK, the local service that owns every session, and its model, tool, MCP, terminal, document and SSH workers | `@moguri-dev/sdk` | [0.32.0-alpha.11](https://github.com/moguri-dev/moguri-sdk/releases/tag/v0.32.0-alpha.11) |
| [moguri-dev/moguri-tui](https://github.com/moguri-dev/moguri-tui) | The terminal UI and the `moguri` CLI | `@moguri-dev/tui` | [0.32.0-alpha.11](https://github.com/moguri-dev/moguri-tui/releases/tag/v0.32.0-alpha.11) |

The desktop repo is the old `mbianchidev/moguri`, transferred to the org. The plan was to rename it `moguri-desktop`. I kept `moguri` instead, and GitHub redirects the old URLs.

The two new repos were carved out with `git filter-repo` on fresh clones, so they kept their history instead of starting from a squashed "initial commit". The SDK repo alone kept 839 commits. `git blame` still works, and the licensing provenance survived the move.

The tests moved too, and none got lost on the way. Of the 682 test files at the split point, 453 went to the SDK, 46 to the TUI and 181 stayed with the desktop app. Two live in both.

The website is [moguri.synctune.it](https://moguri.synctune.it/).

> **TODO(Matteo):** On 2026-11-29 the website still said "macOS alpha, 0.32.0-alpha.1" and "The first public release isn't out yet." Update it before this post links to it.

<h2 id="how-to-install-it">How to install it</h2>

Moguri runs on Apple silicon Macs only. There are no Intel or Linux builds. Pick one of the options below.

### Homebrew, desktop app

```sh
brew install --cask mbianchidev/tap/moguri
```

This installs the release DMG after checking its checksum and links the `moguri` command. You get the app, the terminal UI and the CLI in one go.

The build is ad-hoc signed and not notarized, so macOS blocks the first launch. Open **System Settings > Privacy & Security**, click **Open Anyway** and confirm. Don't disable Gatekeeper globally to make the warning go away.

From then on Homebrew owns upgrades. The app still tells you about new releases, but it never replaces itself. Quit Moguri and run:

```sh
brew upgrade --cask mbianchidev/tap/moguri
```

### Homebrew, terminal only

```sh
brew install mbianchidev/tap/moguri-tui
moguri tui --project /absolute/path/to/project
```

This is the TUI and the CLI without the app. It runs on Homebrew's Node.js, which has to be version 26, and takes about 550 MB because the SDK ships the local service, its workers and their native modules.

Install the cask or the formula, not both. Both provide the `moguri` command. The plan was to have them declare a conflict with each other, but Homebrew can't declare one between a cask and a formula. So both packages tell you to pick one, and whichever you install second can't link `moguri`. The tap's guides for [Moguri](https://github.com/mbianchidev/homebrew-tap/blob/main/docs/moguri.md) and [Moguri TUI](https://github.com/mbianchidev/homebrew-tap/blob/main/docs/moguri-tui.md) cover the details.

### The DMG

Download `Moguri-<version>-macos-arm64.dmg` and `SHA256SUMS` from the [latest release](https://github.com/moguri-dev/moguri/releases), then verify the download in the folder that holds both files:

```sh
shasum -a 256 --check --ignore-missing SHA256SUMS
```

It has to print `OK` for the DMG. Don't open a file that fails the check. Drag Moguri onto Applications, then do the same **Open Anyway** step as above. The [installation guide](https://github.com/moguri-dev/moguri/blob/main/docs/installation.md) covers upgrades, removal and where your data lives.

### npm, if you want to build on it

The SDK and the TUI are published as `@moguri-dev/sdk` and `@moguri-dev/tui` on GitHub Packages, not on npmjs. GitHub Packages needs a classic token with `read:packages`, even for public packages.

Public, and you still need a token. Sure.

Put the token in your user `~/.npmrc` as `//npm.pkg.github.com/:_authToken=...`, never in a committed file, then map the scope:

```sh
npm config set @moguri-dev:registry https://npm.pkg.github.com
npm install -g @moguri-dev/tui@0.32.0-alpha.11
```

For the SDK, install `@moguri-dev/sdk@0.32.0-alpha.11` with an exact pin. It exports a browser-safe client, Node.js helpers that start and connect to the service, optional React bindings and an MCP gateway server. The [SDK reference](https://github.com/moguri-dev/moguri-sdk/blob/main/docs/sdk.md) documents every API.

That token requirement is also why the Homebrew formula skips the registry entirely. It installs the TUI tarball from the moguri-tui GitHub release and the exact SDK tarball that the TUI pins from the moguri-sdk release.

### First run

Sign in to a provider in **Settings > Models > Providers** in the app, or with `/connect` in the TUI. Complete the provider's sign-in yourself. Pick a model, add a project or start a chat, and send a prompt. With the default Manual autonomy, Moguri asks before it runs a command or edits a file. The [setup guide](https://github.com/moguri-dev/moguri/blob/main/docs/setup.md) covers everything else.

## Things moving it taught me

Transferring a repository takes a few clicks in its settings. These were the parts that didn't.

> **TODO(Matteo):** Rename this section if "taught me" overstates it, and add a line of your own to whichever of these surprised you.

### Installed apps have to survive the move

Moguri's updater checks GitHub releases. Before the split, it called `api.github.com/repos/mbianchidev/moguri`, refused any redirect and rejected any repository name other than `mbianchidev/moguri`. After a transfer, GitHub answers the old API path with a 301 to `api.github.com/repositories/<id>`. So the moment the repo moved, every installed app would have stopped updating.

The fix landed before the move. The updater now follows at most one redirect, only to that `/repositories/<id>` path on `api.github.com`, accepts both the old and the new name, and never sends a token anywhere else.

Then I kept the name `moguri` instead of renaming it to `moguri-desktop`, so the list of accepted names had to change once more. Both public desktop releases already know `moguri-dev/moguri`. Builds older than that change stop updating and need a manual reinstall.

### Scan before you flip the switch

Every repository was private until November 23. Before anything went public, gitleaks scanned the full history of every ref in the new repos. The desktop repo got the same review across its 25 branches, 63 pull request refs, issues, comments and Actions artifacts. The only findings were reviewed false positives, like pinned public-key checksums, public model identifiers and one generated fake token. The new repos have secret scanning and push protection on.

### Slow CI is not a reason to relax the product

GitHub's shared macOS runners run the test suites three to four times slower than a developer Mac. Moguri has latency budgets, such as 3000 ms for `startup.ready` and 700 ms for `message.send` in the desktop app.

CI stretches the test harness deadlines by four times, never the product budgets. On CI, a missed budget is only logged. Local runs and the release script still enforce every budget, so a release can't skip one.

> **TODO(Matteo):** Optional reaction. Is this the right tradeoff, or a workaround you'd rather not have?

## What's still alpha

- Apple silicon Macs only. No Intel or Linux builds.
- Ad-hoc signed, not notarized. The first launch needs **Open Anyway**.
- The desktop release is tagged beta, but its own release notes still call it an alpha prerelease. Expect breaking changes and keep backups of work you care about.
- State migrations are one-way. An older Moguri refuses state written by a newer one, so you can't downgrade.
- npm installs need a GitHub token, and nothing is on npmjs yet.
- Plenty of advanced workflows aren't built yet. The [remaining milestone gaps](https://github.com/moguri-dev/moguri/blob/main/docs/remaining-milestone-gaps.md) page lists them.

> **TODO(Matteo):** Confirm the label. Is the desktop app beta now, or should the post call everything alpha?

## What's next

> **TODO(Matteo):** Yours to write. Facts you could use if you want: the org also has repos for moguri-docs, moguri-server, moguri-ssh, moguri-ide, moguri-vsx-extension, moguri-android and moguri-ios, created as README-only placeholders. Mention them only if you're fine setting that expectation. Planned work is in the [product vision](https://github.com/moguri-dev/moguri/blob/main/docs/vision.md), which is explicitly not a list of implemented features.

Contributions are welcome. Read [CONTRIBUTING.md](https://github.com/moguri-dev/moguri/blob/main/CONTRIBUTING.md) first. If an AI wrote part of your contribution, you're still responsible for it, and you have to be able to explain what the code does and why it's needed. Report security problems privately as described in [SECURITY.md](https://github.com/moguri-dev/moguri/blob/main/SECURITY.md), never in a public issue.

Everything else goes in [an issue](https://github.com/moguri-dev/moguri/issues). Try it on a project you can afford to break, and tell me when it does.

> **TODO(Matteo):** Your closing line, if you want a different one.
