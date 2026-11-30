---
title: "Stainless: a browser with the Google taken out"
date: "YYYY-MM-DDT09:00:00+02:00"
editedAt: null
author: "Matteo Bianchi"
category: "Developer Tools"
excerpt: "Stainless is Chromium for Apple Silicon with Google's services removed at build time. It's also the browser my coding agents get, in a throwaway profile, instead of mine."
image: "/images/blog/stainless-cover.webp"
imageAlt: "The Stainless logo, a brushed-steel S on a black rounded square"
tags:
  - Privacy
  - Open Source
  - AI
---

# Stainless: a browser with the Google taken out

In July I described the browser I wanted like this:

> Stainless will be a chromium-based productivity-and-development-oriented web browser: native adblock, sandboxed extensions execution, WebAssembly ready, search with stripped down results (goodbye sponsored content), enhanced DevTools, no-track-me mode, compatible with onion for anonimity and deepweb searches, local/self hosted AI (optional).
>
> Playwright integration for agents to safely take control of the browser in headless mode, with audit log of all actions

Reading it again, that's not one browser. That's three browsers and a startup pitch deck.

Four months later, [Stainless](https://stainless.synctune.it) 0.1.0-preview.11 is out. It does much less than that list, on purpose. It's real Chromium with Google's services taken out, and it's the browser my coding agents use when they need one. Those are the two reasons it exists.

## Reason one: Chrome is Chromium plus Google

Chromium is open source. Chrome is Chromium plus a long list of Google services wired in: account sign-in and sync, Safe Browsing, Translate, cloud speech recognition, background component downloads, Finch experiments that can change how your browser behaves without an update, push notifications through Google's servers, Privacy Sandbox advertising, metrics and crash reporting.

Some of that is useful. All of it talks to Google.

[TODO: your De-Googling story. What pushed you? Is the browser one step of a bigger move, like mail, docs, photos, search? A real moment beats a principle here.]

Stainless removes those services when the browser is built, through a pinned patch stack on top of a pinned Chromium revision. No Google sign-in, no sync, no Safe Browsing, no Google component updates, no Finch. Search falls back to DuckDuckGo until you pick something else, metrics consent is forced off, and Stainless doesn't add a telemetry endpoint of its own. It has its own app identity, profile folder and Keychain items, and it never quietly imports your Chrome data.

The [feature availability page](https://github.com/stainless-browser/stainless/blob/main/docs/degoogling.md) lists every removed service and what you lose with it. I'd rather show you the bill up front.

### The bill

Removing Google isn't free, and pretending otherwise would be the most Chrome thing I could do.

- No Google Safe Browsing. Since preview.9, Stainless blocks domains from two public threat lists, [HaGeZi](https://github.com/hagezi/dns-blocklists) and the [CERT Polska warning list](https://cert.pl/en/warning-list/), matched on your Mac. Nothing about the sites you visit leaves the machine. It can't scan downloads or recognize a brand-new phishing page, though.
- Password breach checks are opt-in and use Have I Been Pwned's k-anonymity API, which receives only the first five characters of a password's SHA-1 hash.
- No Widevine and no proprietary codecs, so no Netflix. Given what I [wrote about Netflix](https://www.mbianchi.dev/blog/how-netflix-is-k-lling-itself/), I'll survive.
- Previews are unsigned and not notarized, Apple Silicon only, and verified only on macOS 26.6. You'll meet the **Open Anyway** button.
- Automatic updates verify each download's SHA-256 against the release, over HTTPS from GitHub. That's weaker than signed update metadata, and the docs say so.

Removing Google services doesn't make a privacy product by itself either. Privacy containers, fingerprint protection and Tor are on the [roadmap](https://github.com/stainless-browser/stainless/blob/main/docs/roadmap.md), not in your Applications folder.

[TODO: the obvious reader question is "why not just use ungoogled-chromium, Brave or Firefox?" Answer it in a few sentences. The agent section below is probably most of the answer.]

## Reason two: my agents need a browser, not my browser

Coding agents are getting good at using browsers. They open the app they just built, click around, take screenshots, read console errors. Great.

Now picture the same agent in your everyday browser profile. It has your cookies, so it's logged into your email, your cloud consoles, your bank. Every page it reads is untrusted input, and a page can contain instructions written for the agent instead of for you. That's prompt injection, and as far as I know nobody has a reliable fix for it yet.

So I don't want a smarter agent in my browser. I want the agent in a different browser, with nothing in it worth stealing.

The Stainless roadmap puts its own agent features in a later phase: disposable sandboxes, mandatory resource ceilings, policy checks, pause, kill and takeover, and prompt-injection tests. One rule from that plan is already fixed: no agent gets ambient access to your main profile's credentials. None of that is built yet.

## Moguri does the driving

[Moguri](https://moguri.synctune.it) is my other big side project: a model-agnostic harness for coding agents, where approvals, budgets and execution boundaries are enforced by a local service instead of promised in a prompt. Instead of waiting for Stainless to ship its agent layer, Moguri drives Stainless from the outside. The integration is in Moguri 0.32.0-beta.3.

It's off by default. When you turn it on:

- Moguri finds Stainless by reading the app's `Info.plist`, without launching it.
- Before agents can use a build it hasn't seen, you run a compatibility check. Moguri serves a generated page on `127.0.0.1`, opens it in headless Stainless, reads it back and closes it. No model involved.
- Every approved browser batch from an agent runs in a new headless Stainless instance, with a disposable profile in a temporary folder. Never your Stainless profiles, windows or cookies.
- The agent still gets the normal Moguri limits: per-call approval, an exact website scope, 25 seconds per batch, at most four screenshots.
- If Stainless is turned on but missing or untested, the batch fails before anything launches. Moguri doesn't silently fall back to another Chromium.

The first spike launched headless Stainless in 589 milliseconds and loaded a page, clicked, took a screenshot and captured console and network output in 1.99 seconds total.

![Moguri's desktop app asking for approval before running a command, with Deny and Approve this action buttons](/images/blog/moguri-approval.webp)

*Nothing runs until I say so. Browser batches get the same card, and it tells you which browser will run.*

There's also an **Open in Stainless** button, for when you want to look at the agent's local preview yourself, in a window Moguri doesn't control.

The agent gets a browser. It doesn't get mine.

## Try it, carefully

Stainless is a work in progress with a single maintainer. It's Apache-2.0, it has no ads or sponsored placements, and it's meant to be funded by donations and sponsorships someday. The [releases page](https://github.com/stainless-browser/stainless/releases) has the DMG and its checksums, and the [install guide](https://github.com/stainless-browser/stainless/blob/main/docs/install-macos.md) explains the Gatekeeper dance without telling you to disable Gatekeeper.

Read the bill before you switch. If you can live with it, you get a browser that doesn't phone home to Google and a safe place to let agents click around. If you can't, I get it. I still have Chrome installed too. [TODO: true? Keep or cut.]
