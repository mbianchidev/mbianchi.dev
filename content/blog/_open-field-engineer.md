---
title: "Open Field Engineer: more fieldwork, less busywork"
date: "YYYY-MM-DDT09:00:00+02:00"
editedAt: null
author: "Matteo Bianchi"
category: "Open Source"
excerpt: "Open Field Engineer is an open-source workbench for pre-sales and post-sales engineers. Bring your own model, keep the evidence, and review everything before it leaves."
image: "/images/blog/open-field-engineer.webp"
imageAlt: "The Open Field Engineer overview page with a synthetic workspace, next steps and pre-sales and post-sales playbooks"
tags:
  - Open Source
  - AI
  - Sales Engineering
---

# Open Field Engineer: more fieldwork, less busywork

> Open Field Engineer is a personal open-source project. It isn't affiliated with or endorsed by any current or former employer, and it uses no employer code or customer data. [TODO: confirm this wording against your current and next employer's policies before publishing.]

If you've never met a field engineer, you've probably been on the other side of their demo.

They're the engineers who stand between a product and the people buying or running it. Before the deal they're called sales engineers, solutions engineers or solutions architects. After the deal they're customer success architects or technical account managers. The titles change every couple of years. The job doesn't.

They run discovery calls, build demos, design evaluations, answer RFPs with two hundred questions, write follow-ups, file tickets, carry product feedback back to engineering, and read every release note so a customer doesn't surprise them with a feature they've never heard of.

The work is deeply technical. Most of the tooling around it is a CRM, a calendar and a lot of tabs.

[TODO: your own moment. What did your week look like before this? Which part of the job made you start building, and when? One concrete scene, a specific RFP, a follow-up you forgot, a call where the context was in five places.]

## What it is

[Open Field Engineer](https://github.com/open-sales-engineering/open-field-engineer) is a workbench for that job. It keeps customer work, the evidence behind it, calendars and AI drafts in one place, and it doesn't care which model provider you use.

The sidebar tells you most of the story:

- **Customers.** Accounts, pipeline, engagements, next steps, follow-ups, drafts, demos, tickets and RFI/RFP answers.
- **Product.** Product feedback, and a Release Radar for keeping up with what shipped.
- **My work.** Private reminders, daily briefs, a work week view, career notes and memory.
- **Events.** Recorded events, analytics and call-for-papers suggestions, for the field engineers who also end up on stage.
- **Knowledge.** A shared Markdown note vault and private source discovery.

There are playbooks for both halves of the job. Pre-sales gets a discovery brief, an evaluation plan, a demo plan and an RFI answer. Post-sales gets a follow-up draft, a delivery handoff, an adoption review and a renewal brief.

Under the hood it's TypeScript. An Express and PostgreSQL server owns identity, credentials, integrations and background jobs. A React web client and a thin Electron desktop shell both talk to the same authenticated API. Jobs run on the server, so closing your laptop doesn't kill the research you started.

## Bring your own model

Open Field Engineer works with OpenAI, Anthropic, Gemini and any OpenAI-compatible endpoint, including a local model on your own machine. It connects to Slack, GitHub, Zendesk, Salesforce and generic REST APIs, plus MCP tools.

[TODO: say why provider-neutral matters to you. Lock-in, cost, your customers' policies, or just stubbornness. An opinion here is better than a feature list.]

## Evidence, not vibes

A lot of AI tooling for sales is very confident and very wrong. I wanted the opposite.

The app is strict about the difference between what happened and what a model guessed. Engagements are labeled "recorded, not inferred". The morning brief ranks your day using calls actually on your calendar, follow-ups actually due and reminders you actually set, and it shows the reason next to every score. A missing number stays unknown instead of becoming zero. My favorite rule in the docs: a calendar acceptance is not proof that you attended the meeting.

Anyone who has updated a CRM on a Friday afternoon knows why that rule exists.

## Keep a hand on the wheel

Nothing leaves without you.

- Integrations start disabled. You review the exact operations you allow before turning a connection on.
- Every external call needs explicit approval, and changing an endpoint means re-entering its credential instead of quietly reusing it somewhere new.
- If an API call fails, the app fails visibly. It never retries the same thing through an MCP server behind your back.
- AI drafts are saved for review. Sending is still your job.

Personal pages like reminders, career notes and memory are private to you, even inside a shared workspace. There's no analytics script, credentials are encrypted on the server, and the demo workspace is fully fictional, so you can try it without pasting in anything real.

## Why open

The [Open Sales Engineering](https://open-sales-engineering.synctune.it) site puts it better than I would: sales engineers, solutions architects and technical account teams solve different problems, but a lot of the work around those problems is the same.

That shared part shouldn't be locked inside one vendor's product or one company's internal tool. [TODO: your take, a sentence or two. Why MIT, why a separate org, what you hope other field engineers do with it.]

## Where it is today

It's early. You run it from source with Node.js 26 and Docker Compose. There's no installer, no app store listing and no Homebrew tap yet, and some of the more ambitious features are behind explicit experimental opt-ins.

If you do this job, clone it, create the demo workspace and [open an issue](https://github.com/open-sales-engineering/open-field-engineer/issues) for the first thing that annoys you. If you don't, now you know who's on the other side of the demo, and what they'd rather be doing.
