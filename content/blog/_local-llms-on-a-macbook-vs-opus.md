---
title: "128 GB of RAM and I still can't replace Opus"
date: "2027-01-06T09:00:00+01:00"
editedAt: null
author: "Matteo Bianchi"
category: "AI"
excerpt: "Can a MacBook Pro M5 Max with 128 GB run a local model good enough to replace Opus 5.5 for coding? I compared three open-weight models. No, but one of them now does most of the maintenance on my projects."
image: "/images/blog/local-llms-vs-opus.webp"
imageAlt: "Scatter chart of generation speed against Terminal-Bench 4.1 score. Opus 5.5 is fast and scores 59.1%. DeepSeek V4.1 Flash scores 53.0% but is slow on an M5 Max. Mistral 5 Nano and Qwen3.8 Flash Next are fast and score 32.8% and 24.2%."
tags:
  - AI
  - Local LLMs
  - Developer Tools
---

I have a MacBook with an M5 Max and 128 GB of memory. At some point you look at a machine like that and ask the obvious question: why am I still paying somebody else to run my models?

For the hard stuff I still use Claude Opus 5.5. It's good, I'm not here to pretend otherwise. But most of the maintenance of my side projects? That's DeepSeek V4.1 Flash, right here on this laptop.

There's also stuff I'd rather keep on my laptop. My financial data. Some mild vacation planning. Anything that goes near my photos: trips, friend gatherings, concerts, nothing too secret, but nothing I want to give up for training either. And why not, I wanted to try local AI coding more heavily than I did in the past.

I also want to rely less and less on American models and AI model vendors in general, if I can. I'm glad Mistral is showing teeth after being way below expectations for a long while. I mean, a long while for the AI era.

So I compared three open-weight models I could run on this machine against Opus 5.5, for coding and a bit of research.

None of them replaces Opus, duh. That is not the point. 
So far **Mistral 5 Nano** is the one I'd use when I'm waiting for an answer. **DeepSeek V4.1 Flash** is the smartest but painfully slow on this machine right now due to the SSD swapping, so I give it the boring maintenance stuff, that can wait. And I'd skip **Qwen3.8 Flash Next**.

Everything here comes from a mix of public benchmarks and from speeds I measured on the M5 Max chip with 128GB memory. Where a number is more of my own estimate, I say so.

![Scatter chart of generation speed against Terminal-Bench 4.1 score for Opus 5.5 in the cloud and three local models on an M5 Max](/images/blog/local-llms-vs-opus.webp)

*You want to be in the top right corner. Only one of them is, and it doesn't run on my laptop.*

## It's huge! Does it even fit?

A model has to keep its weights somewhere. If they fit in memory, good. If they don't, the engine has to read pieces of the model from the SSD while it's answering you, and you feel it.

All three run on [DwarfStar](https://github.com/antirez/ds4), the local inference engine by antirez, the guy who made Redis. These are the builds I looked at.

| Model | Build | Weights to load | Fits in 128 GB? |
| --- | --- | --- | --- |
| [Mistral 5 Nano](https://huggingface.co/antirez/mistral-5-nano-gguf) | MXFP4 | 54.5 GiB | Yes |
| [Qwen3.8 Flash Next](https://huggingface.co/antirez/qwen3.8-flash-next-gguf) | Q2 / Q4 | 42 / 70 GiB | Yes, its n-gram table stays on the SSD |
| [DeepSeek V4.1 Flash](https://huggingface.co/antirez/deepseek-v4.1-flash-gguf) | Q2 | 152 GiB | No, it streams from the SSD |

Q2 and Q4 mean the weights were squeezed down to roughly 2 or 4 bits each. Smaller file, less precision. MXFP4 is also a 4-bit format, but it's the one Mistral ships Nano's experts in, so that build should lose the least.

## Gotta go fast

There are two speeds to care about. Prefill is how fast the model reads your prompt, and a coding agent reads a lot. Generation is how fast it writes.

| Model | Prefill, tok/s | Generation, tok/s | With speculative decoding |
| --- | --- | --- | --- |
| Opus 5.5, cloud | n/a | [116](https://artificialanalysis.ai/models/claude-opus-5-5) | n/a |
| Mistral 5 Nano | [900 to 1,120](https://github.com/antirez/ds4/blob/main/docs/MISTRAL5.md) | 66 to 70 | 78 to 83 |
| Qwen3.8 Flash Next | 1,000 to 1,500, my estimate | [54 to 57](https://github.com/antirez/ds4/pull/1238) | 76, Q4 |
| DeepSeek V4.1 Flash Q2 | [up to 486](https://dwarfstar.sh/docs/deepseek-v4-1-flash/) | [17](https://github.com/antirez/ds4/pull/1234) to [20](https://github.com/antirez/ds4/pull/1321) | [24](https://github.com/antirez/ds4/pull/1425) |

Speculative decoding means the model drafts a few tokens ahead, then checks them in one go. When the guesses are right you get them almost for free. DwarfStar calls it MTP for Nano and Qwen, and DSpark for DeepSeek.

These are single runs published by different people, with different prompts. Qwen's 76 comes from somebody's own patched build. Treat all of them as a ballpark.

DeepSeek has two problems here. That 486 is for prompts over 10,000 tokens. On a 64-token prompt, [one user measured](https://github.com/antirez/ds4/pull/1321) about 12 tokens per second. An agent that keeps sending back tiny tool results lives exactly in the slow part.

It's also moving fast. The [pull request](https://github.com/antirez/ds4/pull/1425) that measured those 24 tokens per second, opened on December 18 and not merged as I write, claims 32 with its changes.

### What that means for a coding session

Say the agent reads 60,000 tokens and writes 15,000, thinking included. I divided the tokens by the speeds above and ignored the time spent running tools.

| Model | Time, my estimate |
| --- | --- |
| Opus 5.5 | A bit over 2 minutes, plus the wait before it answers |
| Mistral 5 Nano, MTP | About 4 minutes |
| Qwen3.8 Flash Next Q4, MTP | About 4 minutes |
| DeepSeek V4.1 Flash Q2, DSpark | About 13 minutes, 7x the time Opus 5.5 uses |

The wait on Opus is not a detail. Artificial Analysis measures about 6 seconds to the first answer token at low effort and almost 6 minutes at max.

Four minutes against two is fine. I can live with that. Thirteen is "go make yourself a nice coffee", and that's assuming the model gets it right the first time.

I think the best way to leverage this is during the night, where the laptop would be idle with no apps open whatsoever and all the resources to run my [sandbox](https://sendbox.synctune.it) and let the agent code free. It can run without if I need it to touch private files, sure, but I do prefer running in a scoped sandbox either way. Boundaries.

That's what I do already with DeepSeek on Moguri. I leave it there and I find PRs open.

## Is it any good?

All scores are from Artificial Analysis, same benchmark versions for everybody. Higher is better.

| Benchmark | [Opus 5.5](https://artificialanalysis.ai/models/claude-opus-5-5) | [DeepSeek](https://artificialanalysis.ai/models/deepseek-v4-1-flash) | [Nano](https://artificialanalysis.ai/models/mistral-5-0-nano) | [Qwen](https://artificialanalysis.ai/models/qwen3-8-flash-next) |
| --- | --- | --- | --- | --- |
| Terminal-Bench 4.1, agentic coding | 59.1% | 53.0% | 32.8% | 24.2% |
| FrontierCode 2.0, coding | 46.9% | 28.4% | 28.2% | 27.1% |
| Terminal-Bench-Science 0.1, research | 59.0% | 30.5% | 18.1% | 7.1% |
| HLE-Diamond, hard knowledge | 67.9% | 33.1% | 24.6% | 16.3% |
| AA-Omniscience 1.1, accuracy | 65.5% | 38.8% | 19.7% | 23.5% |
| AA-Omniscience 1.1, non-hallucination | 49.7% | 35.8% | 82.4% | 53.2% |

DeepSeek is impressive on Terminal-Bench, six points behind Opus. Then you look at FrontierCode and it's level with the other two.

My favorite row is the last one. Nano knows very little, under 20% accuracy, but it has the best non-hallucination score of the four by a mile. It's the colleague who says "I don't know" instead of making shit up. Give it web search and that's a pretty good trait to have.

Also, beware of old benchmarks. Qwen scores 86.1% on Terminal-Bench 2.1 and 24.2% on 4.1. Same model. If someone sells you a local model with a big number, check the version/checkpoint next to it.

### Your laptop will do worse than this

Those scores belong to the original models, not to the compressed files you'd run at home. Opus, DeepSeek and Nano were also tested at max effort (Qwen's page doesn't say), which means a lot more thinking tokens, and at 24 tokens per second you pay for every one of them.

I found no coding scores for the 2-bit DeepSeek and Qwen files. So DeepSeek's 53% is what the full model gets. What's left after squeezing it to 2 bits, I don't know. Not much, I guess.

## And against everybody else?

Opus is what I use for hard tasks, but it's a high bar. Here's the rest of the lineup from Anthropic, OpenAI and Google, with the three local models at the bottom. Scores are percentages, prices are dollars per million tokens.

| Model | Terminal-Bench 4.1 | FrontierCode 2.0 | Price, in / out |
| --- | --- | --- | --- |
| **Small and cheap** |  |  |  |
| [Haiku 5.5](https://artificialanalysis.ai/models/claude-haiku-5-5) | 33.3 | 34.9 | $0.10 / $0.50 |
| [GPT-6 Luna](https://artificialanalysis.ai/models/gpt-6-luna) | 12.6 | 25.2 | $0.10 / $0.50 |
| [Gemini 3.5 Flash-Lite](https://artificialanalysis.ai/models/gemini-3-5-flash-lite) | 1.0 | 6.0 | $0.30 / $2.50 |
| **Middle** |  |  |  |
| [Sonnet 5.5](https://artificialanalysis.ai/models/claude-sonnet-5-5) | 65.2 | 41.9 | $2 / $10 |
| [GPT-6.1 Terra](https://artificialanalysis.ai/models/gpt-6-1-terra) | 56.6 | 42.1 | $1 / $5 |
| [Gemini Helium](https://artificialanalysis.ai/models/gemini-helium) | 61.6 | 40.2 | $1.50 / $7.50 |
| **Big** |  |  |  |
| [Opus 5.5](https://artificialanalysis.ai/models/claude-opus-5-5) | 59.1 | 46.9 | $4 / $20 |
| [GPT-6.2 Sol](https://artificialanalysis.ai/models/gpt-6-2-sol) | 60.1 | 44.4 | $2 / $10 |
| [Gemini 4 Neon](https://artificialanalysis.ai/models/gemini-4-neon) | 65.2 | 44.4 | $3 / $15 |
| **Biggest** |  |  |  |
| [Fable 5.2](https://artificialanalysis.ai/models/claude-fable-5-2) | 61.6 | 48.8 | $8 / $40 |
| [GPT-6.3 Astra](https://artificialanalysis.ai/models/gpt-6-3-astra) | 63.6 | 48.1 | $8 / $40 |
| [Gemini 4 Carbon](https://artificialanalysis.ai/models/gemini-4-carbon) | 66.2 | 40.6 | $4 / $20 |
| **On my laptop** |  |  |  |
| DeepSeek V4.1 Flash | 53.0 | 28.4 | Electricity |
| Mistral 5 Nano | 32.8 | 28.2 | Electricity |
| Qwen3.8 Flash Next | 24.2 | 27.1 | Electricity |

Cloud scores are at the highest effort Artificial Analysis tested, and prices are the base API rates. The groups are mine, the vendors don't map their models to each other. Google was the hardest one, because nothing in its Gemini 4 family is as cheap as Haiku or as expensive as Fable.

Now it looks different. Nano is basically Haiku on Terminal-Bench, and a few points behind it on FrontierCode. All three local models beat Luna on both. The usual caveat applies, those are the scores of the full models and not of the compressed files I'd run, but "a small cloud model that never leaves my laptop" is a much fairer way to look at Nano than "a bad Opus".

Haiku and Luna also cost ten cents per million input tokens. Nobody should buy a MacBook to beat that price.

Speed is the other surprise. The cloud models in that table go from 53 tokens per second for Terra to 326 for Flash-Lite. Nano at 80 on a laptop writes faster than Terra, Sol and Astra do at max effort.

## If you want DeepSeek anyway

There are three builds and all of them stream from the SSD on 128 GB.

| | Q2 | Q4 | MXFP4 |
| --- | --- | --- | --- |
| Checkpoint | 1214, newest | Original release | 1214, newest |
| File size | 341 GiB | 483 GiB | 467 GiB |
| Free disk to install it | 341 GiB | About 520 GiB | About 935 GiB |
| Prefill on long prompts, tok/s | Up to 486 | Not published | Up to 283 |
| Generation without DSpark, tok/s | 17 to 20 | Not published | 11 to 14, my estimate |

Skip Q4. It's built from the original release, two checkpoints behind. [DeepSeek's own numbers](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214) on Terminal-Bench 4.1 go from 39.2 with the October checkpoint to 61.1 with the December one. That 61.1 is higher than the 53.0 Artificial Analysis got, but DeepSeek also gives Opus 66.4 instead of 59.1, so the gap between the two is about the same.

MXFP4 keeps the original expert weights, so it's very likely better than Q2. It's also slower, and the download script needs about 935 GiB free because it keeps the pieces while it merges them. On a 1 TB Mac, forget it.

DSpark isn't a checkbox either. There's no ready-made file for it, so you [convert the drafter yourself](https://dwarfstar.sh/docs/deepseek-v4-1-flash/) from DeepSeek's checkpoint, and it takes another 8 GiB of memory.

I'd use Q2 if I'm sitting there waiting, and MXFP4 for something that can run overnight.

## What I'd use for what

- **Finances, photos, vacation plans.** Mistral 5 Nano. It reads images too, and my files never have to leave the laptop.
- **Small edits and scripts.** Nano again, MXFP4, with MTP on.
- **Routine work.** Dependency management, issue triage, local cleanups, generic automation. All very doable with a local model, I maintain most of my projects like this now. With DeepSeek, slowly. I fed some of these tasks to Nano too and it did as well as DeepSeek. Maybe slightly faster, but I didn't measure it as much.
- **Study material.** Same. [Denote Web](https://github.com/denote-io/denote-web) summarizes YouTube videos and web pages with a local model and saves the notes in [Denote](https://denote.synctune.it).
- **Hard tasks offline, or overnight.** DeepSeek 1214.
- **Research.** Opus. Or Nano with web search, if it has to stay local.
- **Big refactors and long agent runs.** Opus.

Qwen isn't bad, it just has no job here. It's about as fast as Nano and behind it on every benchmark above except raw accuracy.

Local models can help, but for speed of execution and proper engineering work you still need a frontier model, with a high level of reasoning too. That doesn't mean everything needs GPT-6.3 Astra or Fable 5.2. Opus 5.5 and GPT-6.2 Sol do great at most tasks without much re-prompting. Last February I was prompting 10 times for a simple change, which is very funny to think about now.

## The boring reason: money

With the routine stuff running on my laptop, I can probably get away with a cheap subscription from Anthropic or OpenAI and save some money at the end of the day.

Which subscriptions would I cancel first? All the ones I can. Probably the AI ones too, if in a year we get to Opus 5.6, GPT-6.3 Astra or Gemini 4 Neon level of intelligence running locally.

The part that makes this very handy is [Moguri](https://moguri.synctune.it), the harness I built for coding agents. I can use any of my personal subs or a local model without changing my workflow. I keep the session data, I send as little as possible to the model providers, and I even get additional telemetry for myself.

## How to try Nano

You need a Mac with Xcode's command line tools, the Hugging Face CLI and 55 GiB of disk. I've run these commands on another machine, similar to mine, and it works well:

```bash
git clone https://github.com/antirez/ds4.git
cd ds4
make
hf download antirez/mistral-5-nano-gguf NemoChonk-Nano-95B-A7B-Preview-Q8_0-MXFP4.gguf --local-dir gguf
./ds4 -m gguf/NemoChonk-Nano-95B-A7B-Preview-Q8_0-MXFP4.gguf --mtp --ctx 8192 -p 'Explain a radix tree.'
```

DwarfStar calls itself beta quality, and Nano is a preview. Read [the license](https://huggingface.co/antirez/mistral-5-nano-gguf/blob/main/LICENSE.md) too if this is for work. You need a separate deal with Mistral if you sell access to the model or if your company makes more than a billion dollars a year. Not my problem, sadly.

## So, was the RAM a waste?

No. DEFINITELY not. A model that fits in less than half of my memory, writes at 80 tokens per second and admits when it doesn't know something is useful. And a painfully slow one that takes care of my side projects is useful too. They're just not Opus.

Sure, if I had infinite tokens I wouldn't even think about this. But that doesn't last forever, and when the AI bubble bursts I'll look back at this choice with a pinch of pride, and some thankfulness towards my past self.

Oh, one more thing: I now work at [Grafana Labs](https://grafana.com/) as a Member of Technical Staff. The laptop and the opinions in this blog are still mine.

Numbers checked on December 19, 2026. They'll be old by the time you read them.
