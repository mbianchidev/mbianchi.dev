---
title: "Your Rust rewrite sucks (mine too)"
date: "2027-02-16T09:00:00+01:00"
editedAt: null
author: "Matteo Bianchi"
category: "Engineering"
excerpt: "I asked an agent for a faster etcd, in Rust. I got one that is 96 times slower. Let me tell you why more tokens wouldn't have fixed it."
image: "/images/blog/etcqlite-cover.webp"
imageAlt: "The Etcqlite logo, a database cylinder next to three connected nodes, on a dark background"
tags:
  - Rust
  - Kubernetes
  - AI
---

It's 2026 and everything is getting rewritten in Rust. Your terminal, your linter, your bundler, probably your toaster too.

And since now we have coding agents, you don't even need to know Rust to do it. You just need tokens. A lot of them.

So of course I did it too.

On October 29, a bit after 2am (yes, I know), I sent this to a coding agent:

> Write a drop in etcd replacement backed by SQLite (integrate with Porto and with Sqlnotsolite)
>
> No raft for consensus, but a faster algo

A faster algo. Which one? I didn't say. Faster than what, and why is the current one slow? I didn't say that either. Great start, Matteo.

Why did I do it? Just because I could!

The result is called [Etcqlite](https://github.com/synctune-open/etcqlite), it's open source, it's about 15k lines of Rust and it is 96 times slower than etcd.

Not 96%. 96 _times_.

## Wait, what is etcd?

> Note: skip this if you work with Kubernetes, you already know and you probably have some trauma about it.

[etcd](https://etcd.io/) is a key-value database, and it's where Kubernetes keeps everything it knows about your cluster. It runs on multiple machines (usually 3) and those machines need to agree on what was written and in which order. That's called consensus, and etcd does it with an algorithm called [Raft](https://raft.github.io/).

If most of the machines have your write saved on disk, you're good. If most of them are dead, etcd stops accepting writes instead of making stuff up.

It is boring, it works and it's written in Go. Keep that last one in mind.

What I did was keeping the same API, so that clients wouldn't notice, and swapping everything behind it: SQLite to store the data and [OmniPaxos](https://github.com/haraldng/omnipaxos) instead of Raft. So ok, technically it's not a 1:1 rewrite, before someone jumps at my throat in the comments. The promise was the same as any other rewrite though: same thing, but in Rust, so it's faster. Right?

## Gotta go slow

I wrote down the goal before starting: at least 20% faster than etcd, same guarantees on the data.

Here's how it went:

| | etcd v3.7.3 | Etcqlite |
| --- | --- | --- |
| Operations per second | 5,352.58 | 55.65 |
| p99 latency | 37 to 48 ms | 1.69 to 1.88 **seconds** |
| Failed requests | 6 | 0 |
| Memory per server, at peak | under 3.3 GiB | under 25 MiB |

LOL. I cried a little.

To be fair, this is one run each, on three Linux VMs on the same Mac, and etcd had 6 failed requests so its run is not perfect either. It's not a proper scientific benchmark. But I missed the target by more than 100x, I don't think a second run was going to save me.

And yes, it uses way less memory. It's also doing basically nothing, so I wouldn't brag about it.

## The funny part: I had been warned

Before writing any code I got the agent to write a plan, as I always do. That plan had a list of risks, and it was committed 11 minutes after I created the repo.

You can still [read it](https://github.com/synctune-open/etcqlite/blob/main/docs/decisions-and-risks.md). Some of those risks, in human words:

- SQLite needs to flush to disk more often, so writes will be slower than etcd
- etcd gives every write a number, in order, so a fancier algorithm won't help much
- reads could get so slow that the whole "faster" goal fails

All three. Written down. At 2:44am, before a single line of Rust existed.

And I built it anyway! I just dismissed the whole list, cause it was an experiment. For SCIENCE! I knew from the start how it was going to end.

That's fine for a silly side project at 2am. But now picture somebody who doesn't know how etcd works inside, doing the same at work, with a deadline and a manager who already announced it. For them that's just another table in another markdown file that an agent spat out. The information is there, but nobody is able to look at it and say "ok wait, this makes no sense, stop".

## So why is it slow?

Let me explain, without going too deep.

**All the writes are in the same queue.** Every write in etcd gets a number and the numbers only go up, so everybody has to wait for their turn. There are algorithms smarter than Raft, but they are good when writes have nothing to do with each other. Here they all want the next number. Same queue, fancier shoes.

**Disks and networks don't care about your programming language.** To save a write you need to send it to the other machines and wait for a disk to say "ok, got it". etcd's docs [say it clearly](https://etcd.io/docs/v3.7/op-guide/performance/), those two are the limit. You can write it in Rust, Go or PHP, the disk takes the time it takes.

**etcd is smart about it.** It puts many requests together and pays for that trip once. It's called batching, it's not sexy at all and nobody will ever make a launch video about it. It's also what makes etcd fast.

**My reads were terrible.** etcd has a cheap way to check that what you're reading is up to date. Etcqlite takes the long way, every read goes through the same replicated log as the writes. It's the easiest way to be sure that it's correct, and it's slow as hell. And 70% of my benchmark was reads, so... yeah.

As you can see, "Go" is not on this list. Neither is "Raft".

## What did Rust do for me?

Its job! I have nothing against Rust, and it's not the reason why this thing is slow.

But look at the problems I actually had:

- One of the servers got killed because it ate 7.4 GiB of memory. Not a leak, every snapshot was carrying the full history of everything that ever happened. It was _designed_ like that.
- Clients watching for changes stopped getting them, without any error. Silence.
- OmniPaxos itself had a bug where a node that was catching up could lose data that was already confirmed. Which is THE one thing you can't do in this kind of software. It's fixed, but only in the copy that lives in my repo.

All of this compiled just fine. Rust protects you from a bunch of memory problems and that's great, but it can't protect you from a bad idea.

## "But Bun did it!"

I know, I know. If you ask me it was probably a showoff, not really necessary. A good marketing stunt. But they did pull it off, so let's talk about it.

Bun got moved from Zig to Rust in 11 days, with 64 Claudes running at the same time. It took 5.9 _billion_ input tokens (and that's without the cached ones), about $165,000. It's all in [their blog](https://bun.com/blog/bun-in-rust), go read it.

So billions of tokens do work? Yes, if you are Jarred Sumner.

He wrote the first version of Bun himself, by hand, in a year, before LLMs were a thing. He knew exactly what was wrong: they kept having memory bugs, and that's literally what Rust is for. They had a huge test suite which doesn't care about the language Bun is written in, so they knew when they were done. And they changed as little as possible, no "while we're at it let's also change the algorithm".

Even like this, 19 things broke (all fixed now). And do you know how much faster HTTP got? Between 2.8% and 4.8%.

That's with the guy who built the thing, a six figures bill and a proper use case for Rust. And you want a 10x because you typed "rewrite it in Rust, make it fast, make no mistakes"?

C'mon.

## Tokens are not a personality trait

People brag about how many tokens they burn, like it's a good thing. It's like bragging about how much fuel you used without telling anyone where you went.

Etcqlite took like half a billion tokens, or something like that. For something 96 times slower. Do I look productive to you?

An agent will build whatever you ask, it's very good at that. It wrote 15k lines for me in a few days, with tests and an absurd amount of docs. It did exactly what I asked for. The problem is that I asked for something stupid.

If you give it a billion more tokens you get a bigger stupid thing.

So, before you rewrite something, try to answer these:

1. What is slow or broken today? Did you measure it or is it a vibe?
2. Why is it built like that? Somebody probably had a good reason, go and ask.
3. How do you know that the new one does the same things as the old one?
4. When do you stop?

If you can't answer, close the laptop and go to sleep. Especially if it's 2am.

## So when is it worth it?

When there's a piece that really needs Rust for memory safety, or when there are real benefits in doing a complete rewrite. A _maintained_ one, because somebody has to take care of it after the launch blog.

Probably not for legacy software. Surely not for rewriting Kubernetes just because.

## Was it a waste of time?

Nah. It's a side project, I can do whatever I want with those.

I also have to say that, slow as it is, it's careful with the data. We ran it for six hours while freezing one of the nodes for two seconds every 3 minutes or so, and it didn't lose anything. I'll take it.

But please do NOT use it in production. If you want SQLite instead of etcd there's [Kine](https://github.com/k3s-io/kine), and if you need more than one node there's [k8s-dqlite](https://github.com/canonical/k8s-dqlite). Which uses Raft, by the way.

Etcqlite is dead for now. Maybe it will get another shot in the future, but I'm too busy with other projects.

I'm not saying Rust sucks. I'm saying that rewriting stuff you don't understand sucks, in any language, and AI just makes it quicker.

Ciao!
