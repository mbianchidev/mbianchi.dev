---
title: "Every coding harness is buggy, so I built my own"
date: "2027-01-26T09:00:00+01:00"
editedAt: null
author: "Matteo Bianchi"
category: "Open Source"
excerpt: "Moguri is my harness for coding agents. It's open source, it's free, it works with any model and it's cool. Maybe use it?"
image: "/images/blog/moguri-desktop.webp"
imageAlt: "Moguri desktop app with the session list, a conversation and the Insights panel showing environment, model, autonomy, budget and usage"
tags:
  - Open Source
  - AI
  - Moguri
---

Hey. I built this. It's cool, maybe use it?

It's called [Moguri](https://moguri.synctune.it/), it's a harness for coding agents and it's been open source since November 23. All of it, MIT licensed.

End of the blog. Bye.

Ok no, let me explain.

## What is a harness, again?

It's the piece of software that you use to launch agents, typically for coding. Claude Code is one, Codex is one, OpenCode is one.

"So there were plenty already, why did you build another one?"

Because none of them ticked all the boxes. And gosh, they are buggy. Vibecoded, no taste in the features or in the UI.

_Yes, I also built mine with AI. I like to think that I have some taste, though._

## So what does it do?

![Moguri desktop app with the session list, a conversation and the Insights panel showing environment, model, autonomy, budget and usage. The data is generated test data.](/images/blog/moguri-desktop.webp)

*All fake data, don't bother zooming in.*

You open it, you pick a project and you tell an agent what to do. Nothing new so far. But for every session you decide four things:

- **The model.** GitHub Copilot, Anthropic, OpenAI, Gemini, Bedrock, Mistral, DeepSeek, OpenRouter and a bunch more. Or a local one, which is what I use for most of my maintenance.
- **Where it runs.** On your computer, in a sandbox (Mac only for now) or on another machine of yours via SSH. If the one you picked is not available it stops, it doesn't sneakily run on your laptop instead.
- **How much freedom it gets.** From "ask me before running any command" to full autopilot. The first one is the default.
- **How much it can spend.** You can put a cap on tokens or dollars. If a provider doesn't say how much you used, Moguri tells you that it doesn't know. It doesn't write zero.

And these are not nice words in a prompt that the model can ignore whenever it feels like it. They are enforced by the app.

There's a desktop app and a terminal UI, and they share the same sessions, so you can start in one and continue in the other. There's also a phone client if you want to approve stuff from your couch. That one is still alpha.

If you already love Claude Code or Codex you can run those inside Moguri too. I won't judge. Maybe a little.

The full list of features is [here](https://github.com/moguri-dev/moguri/blob/main/docs/features.md).

## Who is it for?

Engineers and builders. That's it.

## Why is it free?

Because I didn't want to build another AI startup. We have enough of those.

So why not open source the stuff and see if other people like it?

## It builds itself now

Moguri started as one big repository, and I hate monorepos. It's much easier to vendor an SDK and import it than to work with a massive monorepo. So I split it: the [desktop app](https://github.com/moguri-dev/moguri), the [SDK](https://github.com/moguri-dev/moguri-sdk), the [terminal UI](https://github.com/moguri-dev/moguri-tui), the [mobile client](https://github.com/moguri-dev/moguri-mobile-client) and the [Android app](https://github.com/moguri-dev/moguri-android).

There was [one plan](https://github.com/moguri-dev/moguri/issues/93) and agents opened the PRs, I kept the scary buttons for me: transferring the repo, making stuff public, merging.

It went pretty ok! And since a couple of releases Moguri builds itself. I use Moguri to work on Moguri. Moguriception.

What surprised me the most is the amount of time I save on trivial tasks. Stuff that was painful before is now just automated.

One nerdy detail, since somebody will ask. The app has speed limits for itself, for example it needs to be ready within 3 seconds. GitHub's shared Mac runners are way slower than a real Mac, so in CI a missed limit is only logged and doesn't block anything. Is it cheating? I think it's a good tradeoff, performance is still measured from time to time.

## How to install it

It runs on Macs with Apple Silicon, and since 0.36 on Linux and Windows 11 too. Fresh out of the oven.

On a Mac, with Homebrew:

```sh
brew install --cask mbianchidev/tap/moguri
```

macOS will block it the first time, because the app is not notarized. Go to **System Settings > Privacy & Security** and click **Open Anyway**.

If you only want the terminal one:

```sh
brew install mbianchidev/tap/moguri-tui
```

Pick one of the two, not both, they fight over the same `moguri` command.

For Linux (`.deb` or AppImage) and Windows (an installer, not signed, so Windows will complain too) go to the [releases](https://github.com/moguri-dev/moguri/releases). The [installation guide](https://github.com/moguri-dev/moguri/blob/main/docs/installation.md) has all the details, including what doesn't work yet outside of the Mac.

Then connect a provider, or a local model, and you're good to go.

## It's a beta, so...

Expect bugs, and things that change from one release to the next. You can't downgrade, either: an older version won't open the data of a newer one. Try it on a project that you can afford to break first.

What's next? Improvements on mobile, and even more delight for the user(s). Yes, the (s) is optimistic.

There might also be an iOS app, a Slack integration and something for your IDE at some point. Those are possibilities, not promises!

If you try it and something breaks, [open an issue](https://github.com/moguri-dev/moguri/issues). If you try it and you like it, tell a friend. PRs are welcome, just make sure that you can explain what your code does, even if an AI wrote it.

Ciao!
