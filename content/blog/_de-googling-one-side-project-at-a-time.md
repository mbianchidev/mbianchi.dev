---
title: "Breaking up with Google (and every other vendor)"
date: "2027-01-12T09:00:00+01:00"
editedAt: null
author: "Matteo Bianchi"
category: "Open Source"
excerpt: "I'm moving off Google and I'm self-hosting whatever makes sense. Here's what I use, what I built and what I still happily pay for."
image: "/images/blog/stainless-cover.webp"
imageAlt: "The Stainless logo, a brushed-steel S on a black rounded square"
tags:
  - Self Hosting
  - Privacy
  - Open Source
---

I started moving out of Google in 2025, slowly. In 2026 I got a bit more serious about it and the plan is to be fully out in 2027.

Well, almost fully. We'll get to that.

I already wrote a couple of lines about it in my [2026 wrapped](/blog/my-2026-wrapped/) but it deserves its own blog, because in the meantime it stopped being only about Google. I don't want to depend on _any_ vendor if I can avoid it.

## Why though?

Remember "don't be evil"? That has been broken for a long while.

A little bit is also because of US policy, not gonna lie. What bothers me about it? Everything? Mostly, republican policies are trash, and I'm sorry for my fellow American friends that have to deal with that shit.

I live in the Netherlands and most of the services I used are American. In 2025 somebody from Microsoft France had to answer in front of the French Senate, and they asked him if he could guarantee that the data of French citizens would never end up in the hands of the US government without France knowing. He [said no](https://www.theregister.com/2025/07/25/microsoft_admits_it_cannot_guarantee/). He also said that it never happened so far, which, ok, cool, I feel SO much better now.

"Then just use European services!"

Eeeeh. A vendor is a vendor. They mostly have revenue at heart, not my interest or my wellbeing, and an EU flag on the website doesn't change that.

So my rule is quite simple: if it makes sense to self-host it, I self-host it. If it doesn't, I pay somebody and I sleep well.

## Step one: the browser

I built a browser. Yes, really.

It's called [Stainless](https://stainless.synctune.it), it's based on Chromium and it's what I use now instead of Chrome.

Why not one of the thousand that already exist? Brave is from a guy that I don't like (understatement). Firefox is meh. I considered LibreWolf. Then I decided to just give it a shot and build one with AI, as it was a good benchmark to understand if models were good enough for that.

They are. Since a couple of generations, actually.

If you don't know the difference: Chromium is the open source part, Chrome is Chromium + a ton of Google stuff on top. Your account, sync, Translate, metrics, ads things, experiments they can turn on and off without even asking you. Stainless is Chromium without all of that. No Google login, no sync, no telemetry. If you don't pick a search engine you get DuckDuckGo.

_Yes, Chromium is mostly made by Google. I know. I'm not going to write a browser engine from scratch, I also have a life (allegedly)._

Now, the bad news, because there's always some:

- **No Google Safe Browsing.** That's the thing that shows you the big red page when a website is dangerous. Stainless has its own block lists and checks them on your Mac, but it won't scan your downloads and it won't catch a phishing website that was born 10 minutes ago. So, use your brain.
- **No Netflix**, because there's no DRM support. I already told you [what I think about Netflix](/blog/how-netflix-is-k-lling-itself/), so no big loss here.
- **Only for Macs with Apple Silicon**, and only tested on macOS 26.6 for now.
- **It's still a preview.** The app is not signed, so macOS is going to complain when you open it the first time.

The full list of what is gone is [here](https://github.com/stainless-browser/stainless/blob/main/docs/degoogling.md).

## Then I got carried away

Google Drive, Docs and Sheets are gone too, aside from the documents other people share with me. My playlists are moving to Tidal, which also pays artists (like me!) way better. For that I made [Open Playlist Engine](https://op-engine.synctune.it/), it moves your playlists from one service to another.

And then there's all the rest. I've built a bunch of stuff, with AI mostly, so I don't have to upload my files to random websites or pay yet another subscription:

- **[Denote](https://denote.synctune.it)** - My notes. It's just Markdown files in a folder, no account needed. If you want sync, it's end-to-end encrypted and you pick where it goes.
- **[Porto](https://porto.synctune.it)** - Runs all my local and self-hosted apps. Think Docker Desktop, OrbStack and Portainer, but free and in one place.
- **[Moguri](https://moguri.synctune.it)** - My harness for coding agents, works with any model. More on this one in a bit.
- **[SendBox](https://github.com/sendbox-dev/sendbox)** - A sandbox for said agents, because I don't want them to roam around free on my laptop.
- **[PDF Tools](https://github.com/mbianchidev/pdf-tools)** and **[img tools](https://github.com/mbianchidev/img-tools)** - Have you ever uploaded your ID to the first "merge pdf free" result on Google? Yeah. Don't.
- **[LaTeX Editor](https://github.com/mbianchidev/latex-editor)** - Overleaf, but it's yours.
- **[Track2Stem](https://github.com/synctune-music/track2stem)** - Splits a song into vocals, drums, bass and so on. Like Moises, without limits.
- **[AnyTrack Converter](https://github.com/synctune-music/anytrack-converter)** - Converts any audio file, without the 12 fake download buttons.

All open source. You can find more [here](https://synctune.it/projects).

Are they as polished as the commercial ones? No. Do they do what I need? Yes, and if they don't I can fix them, that's the beauty of it.

What I care about is that if I get bored of one of these tomorrow, I still have my files. My notes are Markdown, I can open them with anything.

## Porto keeps it all together

The problem with self-hosting is that after a while you have 10 apps, each one with its port, its way to start and its logs, and you don't remember anything about any of them. Then one breaks and you have to study your own homelab from scratch.

That's why I made [Porto](https://github.com/porto-containers/porto). Containers, Docker Compose, Kubernetes clusters, VMs, normal apps: it starts them, stops them, shows me the logs. If I need one of my apps from another device it can share it through Tailscale, without putting it on the internet.

_And yes, Tailscale is also a vendor. Shhh._

It's not made for production, it says so in the README. It's for your laptop and your homelab.

## Ok but who maintains all this stuff?

Good question. AI.

But hold on, if I leave Google and then I need an American AI company to keep all of my software alive, what's the point? I just moved the problem.

So now I maintain most of it with local AI. On my MacBook, no subscription, no API key. This is the setup:

- **The model** is DeepSeek V4.1 Flash. Open weights, I downloaded it and it's mine.
- **The engine** that runs it is [ds4](https://github.com/antirez/ds4), made by antirez, the guy who made Redis (and a fellow Italian, forza).
- **Porto** takes care of the engine. It downloads the model, starts it, stops it and checks that it's actually answering. No need to remember 15 different flags.
- **Moguri** is what I actually use. I open it, I pick the local model instead of a cloud one, I tell the agent what to do.

That's it.

Is it slow? Hell yes. The model doesn't fit in my laptop's memory, and I have 128 GB of it, so it keeps reading from the SSD. In [one of the tests](https://github.com/moguri-dev/moguri/blob/main/docs/architecture/ds4-compatibility.md) I ran in November it took two minutes to write one single file. TWO MINUTES.

But do I care if a dependency bump takes two minutes or twenty? Nope. I let it run on Moguri during the night, when the laptop is doing nothing anyway, and then I find the PRs open.

Is it good? It messes up the big stuff. For small and medium tasks, if you describe them well, it works pretty ok. For the hard stuff I still use the big cloud models. I compared them properly in [this other blog](/blog/local-llms-on-a-macbook-vs-opus/).

"But DeepSeek is Chinese!" Yes, and? It's a file on my disk, running on my laptop. They don't get my code, they don't get my prompts, and they can't take it away from me or raise the price. Try that with any cloud model.

## What I do NOT self-host

I'm not crazy (debatable). Some things are just not worth it.

- **Email.** I pay Proton. Proton is good.
- **DNS and domains.** Same. If my homelab goes down I still want those to work.
- **Anything that needs an SLA.** If something has to be up, I pay for a service and it's their problem, not mine. I'm not going to be on-call for myself.
- **Anything that is a pain to host.** Life is short.

And from Google I'm keeping YouTube, Maps (I like leaving reviews) and some old email addresses that I use for work-ish stuff and shopping. Told you, almost fully.

Do I miss something? Not much. Surely not the personalized ads.

For the rest, so my notes, the family photos, the homelab? I go for software I built, mainly with AI. If it breaks, the only customer complaining is me.

One serious thing though: **do your backups**. If you move your family photos out of Google Photos to a single disk in your living room, you didn't de-google, you just made it easier to lose them all.

Mine live in my own media server, in RAID 5, and they're backed up as an encrypted compressed file. On... Google. For now! They get a blob they can't read. In the future I'll consider renting 1 TB of S3-like storage from some cloud provider, and keep stuff there on top of my homelab.

Have I self-hosted something and regretted it? Nothing so far, but I know that some stuff will happen. I'll blog about it when it does.

## Am I free now?

LOL, no.

My code is still on GitHub, which is Microsoft, and I [just quit GitHub](/blog/my-2026-wrapped/), so you can see the irony. I'm writing this on a Mac.

You can't get rid of every vendor and I don't think you should even try. I just want to be the one who decides which ones, and to be able to leave when they start to suck. Because at some point they all do.

If you want to start, don't start by compiling Chromium, please, learn from my mistakes. Start from your notes, or your photos. Something you'd be really sad to lose.

Ciao!
