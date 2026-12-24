---
title: "I rebuilt etcd in Rust and got it 96 times slower"
date: "YYYY-MM-DDT09:00:00+02:00"
editedAt: null
author: "Matteo Bianchi"
category: "Engineering"
excerpt: "Etcqlite was supposed to be a faster etcd. It reached 1% of etcd's throughput. Rust didn't save it, and neither would a few billion more tokens."
image: "/images/blog/etcqlite-cover.webp"
imageAlt: "The Etcqlite logo, a database cylinder next to three connected nodes, on a dark background"
tags:
  - Rust
  - Kubernetes
  - AI
---

# I rebuilt etcd in Rust and got it 96 times slower

Every week somebody takes a perfectly good piece of software, points a pile of agents at it and announces the Rust version. Blazingly fast, memory safe, done over a weekend.

I did it too. A little after 2am on October 29, I typed this into a coding agent session:

> Write a drop in etcd replacement backed by SQLite (integrate with Porto and with Sqlnotsolite)
>
> No raft for consensus, but a faster algo

That was most of the spec. A couple of technologies I like, one I wanted gone, and the word "faster" backed by absolutely nothing.

> **TODO(Matteo):** One or two sentences on why you wanted this at 2am. What annoyed you about etcd, or was it just curiosity?

The result is [Etcqlite](https://github.com/mbianchidev/etcqlite), about 15,000 lines of Rust. In its first complete benchmark it did 55.65 operations per second. etcd, which is written in Go, did 5,352.58.

So yes, I got a Rust etcd. It's 96 times slower than the one we already had.

## What I was trying to beat

[etcd](https://etcd.io/) is a key-value store that keeps a small amount of very important data consistent across several machines. Kubernetes keeps its whole cluster state there. The nodes agree on the order of writes with [Raft](https://raft.github.io/), a consensus protocol. When a majority has a write on disk, the write is safe. If the majority is gone, etcd stops accepting writes instead of guessing.

My version kept the client API and changed what sits behind it. SQLite for storage, and [OmniPaxos](https://github.com/haraldng/omnipaxos) instead of Raft for consensus. Strictly speaking it's a new engine and not a line-by-line rewrite, but the promise was the same one all these projects make. Same thing, in Rust, faster.

I wrote the target down before measuring anything. At least 20% more throughput than etcd, no worse p99 latency, same durability.

| | etcd v3.7.3 | Etcqlite, first complete run |
| --- | --- | --- |
| Throughput | 5,352.58 ops/s | 55.65 ops/s |
| p99 latency per operation | 37 to 48 ms | 1.69 to 1.88 s |
| Request errors | 6 | 0 |
| Peak memory per server | under 3.3 GiB | under 25 MiB |

Both ran as three Linux VMs on the same Mac, with 100,000 live keys and 32 client workers. etcd isn't spotless either, since six failed requests mean its run doesn't count as a clean sample. And please don't screenshot the memory row. etcd was serving about a hundred times more requests per second. A tiny process that does very little is just tiny.

That's one sample per side, on one laptop. It's not a scientific comparison. When you miss by two orders of magnitude, you don't need one.

## The answer was in the repo before the code

This is the part that stings.

Before writing any code, the agent wrote a plan. The plan has a risk table, committed eleven minutes after the repository was created. Three of its rows:

| Risk | Impact |
| --- | --- |
| SQLite log and apply require extra flushes | Slower writes than etcd |
| Global revisions serialize independent writes | Limited benefit from leaderless protocols |
| Read barriers dominate latency | Fails the speed objective |

That's the postmortem. It was [sitting in my own repo](https://github.com/mbianchidev/etcqlite/blob/main/docs/decisions-and-risks.md) at 2:44am, and I went ahead and built the thing anyway.

If you know etcd's internals, any of those rows makes you stop and rethink the design. If you don't, it's one more table in one more Markdown file that an agent wrote for you.

## What you need to know before you ask for "faster"

**Every write waits in the same line.** etcd gives each write transaction a revision number, and the numbers only go up. That's a global order. A cleverer consensus protocol helps when operations are independent, and here none of them are, because they all need the next number.

**The disk and the network set the floor.** etcd's own [performance guide](https://etcd.io/docs/v3.7/op-guide/performance/) says consensus is limited by network latency and disk latency. A write takes at least a round trip between members plus the time to flush data to disk. No language makes `fdatasync` return earlier.

**The speed comes from batching.** Same page: etcd batches requests together and submits them to Raft, and that's how it keeps high throughput under load. Lots of requests share one expensive trip to the disk. It's not glamorous and it doesn't fit in a launch tweet.

**Reads aren't free.** By default an etcd read has to be up to date, so the leader must prove it's still the leader before answering. etcd does that without writing the read to its log. Etcqlite pushes every default read through the replicated log, because that's the easiest version to prove correct. 70% of my benchmark was reads.

I asked for a faster algorithm. The algorithm was never the slow part.

## Rust did its job, by the way

I have nothing against Rust. It's still my pick for a project like this one.

But look at which bugs showed up. The first full benchmark never finished, because Linux killed one of the servers at 7.4 GiB of memory. Rust didn't leak anything. Each snapshot carried the entire history of commands inside it, exactly as designed, and the design was bad.

Then a watch stream closed without telling the client why, and it never caught up. Then we found a bug in OmniPaxos itself, where a replica catching up from a snapshot could lose entries that were already committed. All of this compiled. The borrow checker has no opinion on whether your consensus protocol keeps its promises.

> **TODO(Matteo):** The repo says the OmniPaxos fix lives in a local fork, and I found no matching issue upstream. Report it before publishing and link it here, or cut that sentence.

Rust removes a whole class of memory bugs. If those are your problem, great. If your problem is that you flush to disk too often, you'll now flush to disk too often with excellent memory safety.

## "But Bun did it"

They did, and it's the best argument against me, so let's look at it.

Bun moved from Zig to Rust in 11 days, with about 64 Claude instances running at a time. [Jarred Sumner's post](https://bun.com/blog/bun-in-rust) gives the bill: 5.9 billion uncached input tokens, 690 million output tokens, around $165,000 at API prices.

Billions of tokens, and it worked. Now look at what was there before the first token.

- **The person running it wrote Bun.** The first version was a year of his own work, by hand, before LLMs. He knew when an agent was wrong.
- **The problem was specific.** They kept hitting use-after-free, double-free and memory that nobody freed on an error path. That's precisely what Rust is good at.
- **"Done" was already defined.** Bun's test suite is written in TypeScript, so it doesn't care what language the runtime is in. More than a million assertions, and none skipped or deleted to get to green.
- **They changed as little as possible.** It was a mechanical port guided by a document of rules, reviewed by other agents whose only job was to find bugs.

Even with all that, they shipped 19 known regressions and fixed them. And the HTTP benchmarks got 2.8% to 4.8% faster. That's a good result for a port whose goal was stability. It's also what you should expect from changing the language and keeping the design.

Now compare my prompt. "A faster algo."

## Tokens buy attempts

An agent will build whatever you ask for. It wrote 15,000 lines for me in a few days, plus the tests, plus a frankly unreasonable amount of documentation. It even warned me. What it couldn't do was care about the right thing on my behalf.

If you can't say what's slow today, how you measured it and what number would make you happy, then more tokens get you more attempts at a question you haven't asked properly. With a few billion of them, I could have had a much larger project that's 96 times slower.

So before the next rewrite, I'd want four answers.

1. What exactly is slow or broken, and where's the profile that shows it?
2. Why does the current design work this way? Somebody probably had a reason.
3. Which test tells me the new one behaves the same?
4. What result makes me stop?

The fourth is the only one I got right. The target was in writing, the result missed it, and nobody edited the target afterwards.

> **TODO(Matteo):** Do you want to add how many tokens Etcqlite burned? I couldn't find a number in the repo and I'm not guessing it.

## Was it useless?

As a faster etcd, completely.

As a lesson, no. Every shortcut in that prompt failed in a way I can now point at. A later test ran for six hours, freezing one replica for two seconds every three minutes or so, and every correctness check passed. It's slow, but it was careful with the data.

Please don't run it in production. If you want SQLite under a small Kubernetes cluster, [Kine](https://github.com/k3s-io/kine) exists. If you want it distributed, there's [k8s-dqlite](https://github.com/canonical/k8s-dqlite). It uses Raft. Turns out Raft was fine.
