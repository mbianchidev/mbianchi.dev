---
title: "De-googling, one side project at a time"
date: "YYYY-MM-DDT09:00:00+02:00"
editedAt: null
author: "Matteo Bianchi"
category: "Open Source"
excerpt: "I built a browser without Google in it, then kept going. What I self-host, what I still pay for, and how a model on my own laptop maintains most of it."
image: "/images/blog/stainless-cover.webp"
imageAlt: "The Stainless logo, a brushed-steel S on a black rounded square"
tags:
  - Self Hosting
  - Privacy
  - Open Source
---

# De-googling, one side project at a time

I have a browser with no Google services in it. It's built from source code that Google mostly writes, which tells you how this whole de-googling thing goes.

It started with Google, but it isn't really about Google anymore. I want to depend less and less on any single vendor. When it makes sense, I'd rather run the thing myself.

> **TODO(Matteo):** What was the actual moment? An account scare, a product they killed, a price change, a privacy popup too many. One real scene here is worth more than the whole next section.

## Why bother

A little bit of it is US policy. A good part of my digital life sits with American companies, under American law. Last year a Microsoft France executive was asked in the French Senate whether he could guarantee that French citizens' data would never go to the US government without France agreeing to it. [His answer](https://www.theregister.com/2025/07/25/microsoft_admits_it_cannot_guarantee/) was "No... I cannot guarantee that". He added that it has never happened. Good, but that's a track record and not a guarantee.

The usual advice is to go buy European. I don't think that solves it. A European company can get acquired, change its terms, double the price or shut down like everybody else. It can also be told what to do by a government, just a closer one. A different flag on the invoice still leaves me with an invoice and somebody else holding my stuff.

> **TODO(Matteo):** Name the EU case that makes you say this, if you want one. Without it, this paragraph is your general opinion and it reads that way.

So the question I ask is what happens to me if this company changes its mind tomorrow. For a lot of things the answer is "I'd be annoyed for an hour". For my notes and my family photos, I don't want to find out.

## Start with the browser

The browser sees everything you do online, so let's start there.

Chromium is open source. Chrome is Chromium plus a long list of Google services: account sync, Safe Browsing, Translate, cloud speech recognition, experiments that can change how your browser behaves without an update, advertising APIs, metrics.

[Stainless](https://stainless.synctune.it) is Chromium for Apple Silicon Macs with those services removed at build time. No Google sign-in, no sync, no remote experiments. Search falls back to DuckDuckGo until you pick something else, and Stainless adds no telemetry of its own.

You pay for that, and I'd rather show you the bill up front.

- **No Google Safe Browsing.** Stainless blocks domains from two public threat lists, and the matching happens on your Mac. It can't scan your downloads or recognize a phishing page that went up ten minutes ago.
- **No Widevine and no proprietary codecs.** So no Netflix. Given what I [wrote about Netflix](https://www.mbianchi.dev/blog/how-netflix-is-k-lling-itself/), I'll survive.
- **It's a preview.** Builds are unsigned, Apple Silicon only, and verified only on macOS 26.6.
- **Updates come from GitHub.** They're checked against a SHA-256 over HTTPS, which is weaker than signed updates.

The [full list](https://github.com/stainless-browser/stainless/blob/main/docs/degoogling.md) says what was removed and what you lose with each piece.

> **TODO(Matteo):** Is Stainless your daily browser today, and is Chrome still installed? Also answer the obvious question in your own words: why not Firefox, Brave or ungoogled-chromium?

## Then everything else

Once you've compiled a browser to avoid a login button, your sense of proportion is gone. These are all public, and most of them exist because I didn't want to hand a file or a subscription to somebody.

| What I need | What I built | What I'd use otherwise |
| --- | --- | --- |
| Notes | [Denote](https://denote.synctune.it) | A hosted notes app |
| Containers and local apps | [Porto](https://porto.synctune.it) | Docker Desktop, OrbStack, Portainer |
| Coding agents | [Moguri](https://moguri.synctune.it) | Each vendor's own agent app |
| Sandboxes for those agents | [SendBox](https://github.com/sendbox-dev/sendbox) | A hosted sandbox |
| PDFs | [PDF Tools](https://github.com/mbianchidev/pdf-tools) | A website I'd have to upload contracts to |
| Images | [img tools](https://github.com/mbianchidev/img-tools) | Same, with pictures |
| LaTeX | [LaTeX Editor](https://github.com/mbianchidev/latex-editor) | Overleaf |
| Splitting songs into stems | [Track2stem](https://github.com/mbianchidev/track2stem) | Moises |
| Converting audio | [AnyTrack Converter](https://github.com/mbianchidev/anytrack-converter) | A site with eleven fake download buttons |

Denote is the one that explains the idea best. My notes are Markdown files in a folder. There's no account. If I want them on another device, [Denote Sync](https://github.com/denote-io/denote-sync) encrypts everything end to end and uses storage I pick. If I stop working on Denote tomorrow, I still have a folder of Markdown files, and any text editor opens it.

That's my test for all of this. When the app dies, do I keep my stuff?

## Porto runs it

Self-hosting gets boring after the third app. Everything has its own ports, its own start command, its own logs, and you forget how all of it works right before you need it.

[Porto](https://github.com/porto-containers/porto) is where I put that mess. It runs containers, Compose stacks, Kubernetes clusters, VMs and plain local apps from one place. It can share an app with my other devices over Tailscale, without opening anything to the internet. And yes, Tailscale is a vendor. We'll get there.

It doesn't pretend to be more than it is, either. The README says it's for local development and experimentation, not for production. For a homelab that only has to disappoint me, that's fine.

## The part I didn't expect: the maintenance is local too

I built most of this software with AI. That leaves a rather large hole in the plan. If I drop Google and then need an American AI subscription to fix every bug in the replacement, I've only moved the dependency.

So I now do most of the maintenance with a model running on my own machine. There are four pieces.

- **DeepSeek V4.1 Flash** is the model. The weights are open and they're on my disk.
- **[ds4](https://github.com/antirez/ds4)** is the inference engine that runs it. It's by antirez, the guy who made Redis.
- **Porto** is the orchestrator. Its Inference page downloads the model, picks the settings, starts and stops ds4, and checks that the model really answers.
- **Moguri** is where I work. It runs the coding agent, asks before running shell commands by default, and treats the local model like any other provider.

```text
Moguri  ->  Porto  ->  ds4  ->  DeepSeek V4.1 Flash
(agent)     (runs it)  (engine)  (weights on my SSD)
```

All of it stays on `127.0.0.1`. Porto's job is to make sure there's a model there to talk to.

It's not magic, and it's not fast. The model is bigger than my laptop's memory, so ds4 streams parts of it from the SSD while it works. In [a compatibility test from November](https://github.com/moguri-dev/moguri/blob/main/docs/architecture/ds4-compatibility.md), one small task where the agent had to write a single file took about two minutes. A cloud model would be done before I finished reading the prompt back.

But dependency bumps, small fixes and issue triage don't need to be fast. They need to get done. And nobody can deprecate the model, raise its price or read what I send it.

> **TODO(Matteo):** Add one real job the local model did recently, how long it took, and one it failed at. Also check this against the "128 GB of RAM and I still can't replace Opus" draft. That one says you haven't run these models yet and that most of your usage is Opus, so one of the two needs an update before either goes out.

Yes, DeepSeek is a Chinese company. I'm not trusting the company with anything, though. The file is on my disk and the server only listens on my machine. They could disappear tomorrow and my copy would keep working.

## What I don't self-host

I'm not going to live in a cabin.

**Email.** I pay a provider. Running a mail server means spending your evenings convincing other mail servers that you're not a spammer, and the prize for winning is email.

**DNS and domains.** Same story. It has to work when everything I run at home is down, so it can't live at home.

**Anything that needs an SLA.** If somebody else depends on it, or if I'd lose money when it breaks, I pay for a service. An SLA means that at 3am it's somebody else's problem. My homelab's SLA is me, and I'm asleep.

**Whatever isn't easy to host.** If running it takes more care than the thing is worth to me, I use the hosted version and move on.

For my own notes, my family photos and my homelab, I go for software I run myself, and mostly software I built with AI. If it breaks I'm the only one who gets annoyed, and I know who to complain to.

Please back it up, though. Self-hosted photos without a backup in another place are worse than Google Photos. Google at least has more than one disk.

## Still not independent

The code for all of this is on GitHub, which belongs to Microsoft. Stainless ships its updates from there. The browser is built from code that Google mostly writes. I work on a Mac. Tailscale, as promised.

I'm not free of vendors and I don't expect to be. I just moved the things I care about most to a place where nobody can cancel them, and I kept paying for the ones where paying makes sense.

If you want to try it, don't start by compiling Chromium. Pick one thing you'd hate to lose, get it into a format you can open without the app, and put it on a disk you own. You can do that this weekend, and you don't need any of my software for it.
