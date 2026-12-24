---
title: "Why I built Open Field Engineer"
date: "YYYY-MM-DDT09:00:00+02:00"
editedAt: null
author: "Matteo Bianchi"
category: "Open Source"
excerpt: "Field engineers do deeply technical work with a CRM, a calendar and forty tabs. Open Field Engineer is my open-source attempt at giving them a proper workbench."
image: "/images/blog/open-field-engineer.webp"
imageAlt: "The Open Field Engineer overview page with a synthetic workspace, next steps and pre-sales and post-sales playbooks"
tags:
  - Open Source
  - AI
  - Sales Engineering
---

# Why I built Open Field Engineer

> Open Field Engineer is a personal open-source project. It isn't affiliated with or endorsed by any current or former employer, and it uses no employer code or customer data. **TODO(Matteo):** confirm this wording is true and fits your employer's policies before publishing.

Software engineers have IDEs. Designers have Figma. Field engineers have a CRM somebody else configured, a calendar, a chat app and forty open tabs.

If you've never met one, you've probably been on the other side of their demo. They're the engineers between a product and the people buying it or running it. Before the deal they're called sales engineers or solutions architects. After the deal they're customer success or support. If they write code at the customer's side, they're forward deployed engineers this year. The titles change every couple of years. The job doesn't.

It's technical work. You design an evaluation, debug somebody else's setup live on a call, and explain honestly what the product can't do. Then you spend the rest of the day proving that you did it, in three different systems.

> **TODO(Matteo):** Your own scene goes here. A specific week, an RFP, a follow-up you forgot, a call where the context was in five places. Keep customers unnamed. This is the paragraph that makes the post yours.

## Why

The hard part of the job is judgment. The part that eats the day is putting context back together.

What did we promise them on the last call? Who asked for that feature, and did it ship? Which answer did we give to this same question in the previous RFP? The information exists. It's in a transcript, a ticket, a thread and somebody's head, and you rebuild it by hand before every single meeting.

AI looks like the obvious fix, and there are plenty of AI sales tools. Two things bother me about them.

**They're too confident.** A tool that invents a customer commitment is worse than no tool. In this job you say things to customers, and then they remember.

**They come with somebody else's process.** You get their model, their sales methodology and their idea of what your pipeline stages should be called.

So I wanted something open, that works with the tools a team already has, and that knows the difference between a fact and a guess.

> **TODO(Matteo):** Is this the real order of your reasons? Add the one that made you start on October 31, if it's a different one.

## What it's for

[Open Field Engineer](https://github.com/open-sales-engineering/open-field-engineer) is a workbench for people who work close to customers. It keeps customers, calls, demos, tickets, follow-ups, RFP answers and notes in one place, together with the evidence behind them. AI drafts live there too, and they stay drafts until you've reviewed them.

You choose your role and the app adapts. A field engineer sees accounts and opportunities. A forward deployed engineer sees projects and work items, and the RFP section is hidden. Customer success gets renewals. There are also roles for support, software engineers and product people, because they talk to customers too.

It doesn't bring a sales methodology. The stages and engagement types are whatever your team calls them.

It doesn't bring a model either. It works with OpenAI, Anthropic, Gemini or any OpenAI-compatible endpoint, including one running on your own machine. If you've read anything else I've written lately, you know why I care about that last one.

## Why it's useful

Here's a normal day with it.

**In the morning** you get a brief. It ranks your day using calls that are actually on your calendar, follow-ups that are actually due and reminders you actually set. Every score shows its reason. If you don't agree, you override it and it remembers.

**Before a call** you open the customer and the history is there. Previous calls, open tickets, what you demoed, what you still owe them.

**After the call** you get a follow-up drafted from your notes. You fix it and you send it. The app doesn't send it for you.

**When an RFP lands** with two hundred questions, you get draft answers with their sources attached, so you can check where an answer comes from before you put the company's name on it.

**When product ships something**, the Release Radar helps you work out what it's worth to customers. A planned date is shown as planned. Anyone who ever told a customer "it's coming in Q3" knows why that matters.

**When review season comes**, there's a private place with what you did and the evidence for it. Field work is mostly invisible, and nobody remembers in December the evaluation you saved in March.

![The Open Field Engineer overview page, showing a synthetic workspace with next steps and playbooks. All the data is made up.](/images/blog/open-field-engineer.webp)

*Fake customers. The next steps are painfully realistic.*

## It's allowed to say "I don't know"

This is the part I care about the most.

If a number is missing, the app says it's unknown instead of showing a zero. If a source changed after the AI wrote a draft, the draft is stale and you're told so. My favorite rule in the docs is that accepting a calendar invite doesn't prove you attended the meeting. If you've ever updated a CRM on a Friday afternoon, you know exactly why somebody had to write that down.

The same goes for actions. Connections start with nothing allowed. You choose which tools the app may use, and each external call still asks you first and shows you exactly what it's about to send. When an API call fails, you see that it failed.

It's slower than an assistant that just does things. I'm fine with that. The cost of a wrong email to a customer isn't paid by the assistant.

## Why open source

Because the boring half of this job is the same everywhere. Teams keep rebuilding the same internal tool, with the same spreadsheet behind it, and it dies when the person who made it changes jobs.

It's also a tool that holds customer conversations. I think you should be able to read its code and run it on your own server. It's MIT licensed, and it lives under [Open Sales Engineering](https://open-sales-engineering.synctune.it) instead of my personal account because I'd like it to become more than my project.

> **TODO(Matteo):** Confirm the reason for the separate org, or replace it with the real one.

## Where it is today

It's early. You run it from source, with Node.js 26 and Docker Compose, and there's no public installer yet. The regular setup doesn't encrypt the whole database on disk, only the saved credentials, so read the [privacy page](https://github.com/open-sales-engineering/open-field-engineer/blob/main/docs/privacy.md) before you put real customers in it. And ask your company first. Please.

You can try it without any of that. There's a demo workspace full of invented customers, and it doesn't connect to anything.

If you do this job, open it and find the first thing that annoys you. Then [tell me](https://github.com/open-sales-engineering/open-field-engineer/issues). You've been working around bad tools for years, so I expect the list to be long.
