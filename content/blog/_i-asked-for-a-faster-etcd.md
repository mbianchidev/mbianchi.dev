---
title: "I asked for a faster etcd. I got one 96 times slower."
date: "YYYY-MM-DDT09:00:00+02:00"
editedAt: null
author: "Matteo Bianchi"
category: "Cloud Native"
excerpt: "Etcqlite is my experiment in replacing etcd with SQLite and a consensus protocol that isn't Raft. The speed claim died. The honest part survived."
image: "/images/blog/etcqlite-cover.webp"
imageAlt: "The Etcqlite logo, a database cylinder next to three connected nodes, on a dark background"
tags:
  - Kubernetes
  - Open Source
  - AI
---

# I asked for a faster etcd. I got one 96 times slower.

A little after 2am on October 29, I typed this into a coding agent session:

> Study if it's possible to create a project like this:
>
> Write a drop in etcd replacement backed by SQLite (integrate with Porto and with Sqlnotsolite)
>
> Etcqlite
> Sqlited
> Kvlite
>
> No raft for consensus, but a faster algo
>
> See if something similar exists.

That was the whole spec. Three candidate names, a typo in the name of my own project, and a performance requirement backed by absolutely nothing.

[TODO: one or two sentences on why you wanted this. What were you doing at 2am that made you think of etcd? Why SQLite, and why no Raft, in your own words?]

A month later [Etcqlite](https://github.com/mbianchidev/etcqlite) exists. It has a handler for every method in etcd's v3 client API, stores everything in SQLite, replicates across three nodes without Raft, and in its first complete benchmark it was about 96 times slower than etcd.

This is the story of that number, and of why I think it's the most useful thing the experiment produced.

## etcd in one paragraph

[etcd](https://etcd.io/) is a key-value store that keeps a small amount of very important data consistent across several machines. Kubernetes keeps its entire cluster state there: every pod, every secret, every config map. Several etcd nodes agree on the order of writes using [Raft](https://raft.github.io/), a consensus protocol. If a majority of nodes has a write on disk, the write is safe, and if you lose the majority, etcd stops accepting writes instead of guessing.

It's boring in the best possible way. Replacing it is the opposite of boring.

## First answer: it already exists, sort of

Before writing any code, the agent went looking for prior art. There was plenty.

- [Kine](https://github.com/k3s-io/kine), from the K3s project, puts the Kubernetes subset of the etcd API on top of SQLite and other databases. Its README says it's not a generic etcd server, and a SQLite file can't be shared between Kine instances, so high availability needs an external database.
- [k8s-dqlite](https://github.com/canonical/k8s-dqlite), from Canonical, is distributed SQLite as an etcd replacement for Kubernetes. With Raft. That one killed any claim that "SQLite plus HA" is a new idea.
- [Rhino](https://github.com/calfonso/rhino) claims broad etcd v3 compatibility, but when the research ran on October 29 its lease and maintenance adapters rejected operations like keepalive, TTL and snapshots.
- [T4](https://github.com/t4db/t4) is the closest thing to "etcd without Raft". It uses S3 conditional writes to decide who leads, which is clever, and also means S3 becomes part of your consensus story.

So the pitch shrank. "A faster etcd" became "the etcd client contract, state you can inspect with ordinary SQLite tools, and quorum replication without Raft or an external database". Less exciting. More true.

## What got built

Most of the implementation landed between November 7 and November 9. Roughly 15,000 lines of Rust, plus tests, plus a frankly unreasonable amount of documentation.

- The target is the client-facing contract of etcd v3.7.3: 49 RPCs across eight services, including watches, leases, transactions, auth, locks and elections.
- Storage is a single SQLite file per node, in WAL mode with full synchronous writes. No "we turned off fsync and look how fast it is".
- Consensus is [OmniPaxos](https://github.com/haraldng/omnipaxos), a Sequence Paxos library, running on three voting replicas. Not Raft, as requested.
- Porto and [sql-not-so-lite](https://github.com/mbianchidev/sql-not-so-lite) integrations are opt-in, and the SQLite inspection is read-only. Nobody gets to fix production by typing `UPDATE` into a GUI.

It can't join an existing etcd cluster as a peer, it can't read an etcd data directory, and it doesn't do the v2 API. It's a different engine behind the same client contract, which is what "drop-in" can realistically mean here.

## The agent found a bug in somebody else's consensus library

This is my favorite part.

OmniPaxos keeps a replicated log. When a replica falls behind, it can catch up from a snapshot instead of replaying every entry. In the upstream code, during that catch-up, the library advanced its "everything up to here is decided" marker before it built the snapshot. The merged result could then include entries from an old leader that were never decided, or lose entries that were already committed, while claiming to be at the new decided position.

In consensus land that's the one thing you're not allowed to do. Committed means committed.

The simulation reproduced it with the SQLite adapter and with upstream's own in-memory storage, so it wasn't my code being clever. The fix lives in a vendored fork that keeps upstream's Apache-2.0 license: build the snapshot from the old frontier, commit the storage batch, and only then publish the new position. Later runs found two more problems in the same area, including one where a stop marker counted toward log positions but not toward data offsets.

[TODO: report the snapshot bug upstream on haraldng/omnipaxos before publishing, then link the issue here.]

## The numbers

The test bench was three Linux VMs on one Mac, each with 4 vCPUs, 8 GiB of memory and its own disk. One physical host, so this says nothing about real high availability. The workload had 100,000 live keys, a million seeded writes, 100 watches and 32 client workers, sending 60% single-key reads, 10% prefix reads, 20% writes and 10% compare-and-swap transactions.

The goal I'd written down before any of this: at least 20% more throughput than etcd, with no worse p99 latency and the same durability.

| | etcd v3.7.3 | Etcqlite, first complete run |
| --- | --- | --- |
| Throughput | 5,352.58 ops/s | 55.65 ops/s |
| p99 latency per operation | 37 to 48 ms | 1.69 to 1.88 s |
| Request errors | 6 | 0 |
| Peak memory per server | under 3.3 GiB | under 25 MiB |

So, about 1% of etcd's throughput, against a target of 120%. Missed it by two orders of magnitude.

Two honest footnotes. etcd failed its own run too: six requests errored, so the reference doesn't count as a clean sample either. And the memory row isn't a fair win, because etcd was serving about a hundred times more requests per second. A tiny process that does very little isn't an achievement. It's just tiny.

## Why "a faster algo" was the wrong question

I assumed the consensus protocol was the slow part, and that swapping Raft for something smarter would make the whole thing faster. It doesn't work like that.

etcd's contract gives every write transaction a single, increasing revision number. That's a global order, and every write has to take a number in the same line. Fancy leaderless protocols like EPaxos help when operations don't conflict. Here every write conflicts with every other write on the revision counter, so you're back to one line.

Then there's the disk. Etcqlite writes the consensus log and the applied state to SQLite with full sync, and it sends default reads through the log as well, because that's the simplest way to prove a read isn't stale. Simple to reason about, expensive to run. etcd has spent more than a decade on exactly these paths. Its [performance guide](https://etcd.io/docs/v3.6/op-guide/performance/) says consensus speed is limited by network latency and disk sync time, and that etcd batches requests to get high throughput anyway. Batching. Not a cleverer protocol.

The protocol was never the bottleneck. Everything around it was.

## Six hours of freezing replicas

Throughput is one thing. Not losing data is the actual job.

The first six-hour fault test paused one replica for two seconds at a time while clients kept reading, writing and watching. It failed after three hours and twenty minutes: a watch stream closed without reporting an error and never caught up. Temporary read errors were canceling watches, and the official client closes that channel without telling you why. The fix returns a retryable status, so clients reconnect and replay the history they missed.

The second attempt ran for just over six hours. 118 pauses, roughly one every three minutes, 266,752 operations, more than 138,000 watch events, and every correctness check passed. At the end all three replicas agreed on the exact same data hash at the same revision.

Not production. Not the 24-hour run, not disk failures, not network partitions. But six hours of a replica getting frozen every few minutes and nobody losing a write.

## What the experiment was actually about

The repository's README ends its feature section with this sentence:

> No production, full-compatibility, HA or speed claim is made.

There's a table of claim levels, from "planning only" to "production candidate", with the evidence each label needs. Failed runs are kept next to the passing ones, read-only, instead of being quietly rerun until they pass. There's a list of rejected shortcuts: no gossip instead of consensus, no disabled fsync, no stale reads by default, no comparing one node against three.

[TODO: confirm this is your position, or rewrite it.] An agent can now write 15,000 lines of Rust in three days. The code isn't the scarce part anymore. The scarce part is somebody refusing to lie about what the code does, and writing "it failed" in bold when it failed.

## Should you use it?

No. The README says so, and I agree with the README.

If you need SQLite under a single-node Kubernetes cluster today, use Kine. If you want distributed SQLite and Raft doesn't bother you, look at k8s-dqlite. If you want to read a failed benchmark documented with more care than most successful ones, [Etcqlite is public and MIT-licensed](https://github.com/mbianchidev/etcqlite).

I still don't have a faster etcd. I have a slower one that tells the truth about it.
