---
title: "WTF is Open Field Engineer?"
date: "YYYY-MM-DDT09:00:00+02:00"
editedAt: null
author: "Matteo Bianchi"
category: "Open Source"
excerpt: "Software engineers have an IDE, field engineers have 40 open tabs and a CRM they hate. So I built them something, and it's open source."
image: "/images/blog/open-field-engineer.webp"
imageAlt: "The Open Field Engineer overview page with a synthetic workspace, next steps and pre-sales and post-sales playbooks"
tags:
  - Open Source
  - AI
  - Sales Engineering
---

> **Full disclosure**: this is a personal project. It has nothing to do with my current or past employers, there's no code or customer data from any of them in it. **TODO(Matteo):** double check this one before publishing, you know, legal and doorbells.

Let's start from the basics.

## WTF is a field engineer?

It's the engineer that talks to customers.

Before they buy, it's a Sales Engineer, or Solutions Engineer, or Solutions Architect. After they buy, it's Customer Success, support, Technical Account Manager. If they also write code for the customer then it's a Forward Deployed Engineer, which is what all the AI companies call it now because it sounds like you are going to war.

Different titles, a lot of the same work: understand what the customer needs, show them how the product does it (or tell them that it doesn't!), help them when it breaks and then bring the feedback back to the product team, who may or may not listen.

The talking part is the good one: you meet people, you see a lot of different companies and you still get to play with tech. The part around it? Not so much.

## Why did I build it

Because of the tabs.

Seriously. What did we say in the last call? It's in the transcript. Did they open a ticket about it? Other tab. What about that feature they asked for, did we ship it? Changelog, or ask on Slack and hope. Then somebody needs a report and you have to put it together from five different places, and one of them is Salesforce.

Every. Single. Time.

You spend more time looking for stuff and updating stuff than doing the actual job.

> **TODO(Matteo):** put a real story here, no customer names. The worst RFP, the follow-up you forgot, whatever hurts the most.

"There are a thousand AI tools for sales!" Yep, and I have two problems with those.

One, they make shit up. If an AI makes something up in your code, the tests fail (hopefully). If it makes something up about a customer, you end up promising a feature that doesn't exist, to somebody who's going to remember it forever.

Two, they want you to work their way. Their model, their sales methodology with a weird acronym, their pipeline stages. No thanks.

So I made [Open Field Engineer](https://github.com/open-sales-engineering/open-field-engineer).

## What is it for

It's one place for all the customer stuff: calls, demos, tickets, follow-ups, RFPs, notes. You connect the tools your company already uses (Slack, GitHub, Salesforce, Zendesk and a bunch more) and AI helps you with the boring parts.

![The Open Field Engineer overview page, showing a synthetic workspace with next steps and playbooks. All the data is made up.](/images/blog/open-field-engineer.webp)

*All fake customers, don't get excited.*

You tell it what your role is and it changes based on that. If you're in pre-sales you see opportunities, if you're in customer success you see renewals, if you're a forward deployed engineer you see projects and nobody bothers you with RFPs. Lucky you.

The model is up to you: OpenAI, Anthropic, Gemini or a local one. I [like local ones](/blog/2026-ai-sucks/), as you may know, especially when there's customer data involved.

And there's no methodology inside. You call your stages whatever you want.

## Ok but is it useful?

I think so! Let me give you some examples:

- **Morning.** You get a brief with what matters today, based on your calendar, the follow-ups you owe and your reminders. It tells you why something is at the top. If you don't agree you change it and it remembers.
- **Before a call.** It prepares you a summary with what happened before, so you don't have to scroll through three months of notes while the customer is already saying "can you hear me?".
- **After a call.** It drafts the follow-up from your notes. A draft! You read it, you fix it, you send it.
- **RFPs.** If you never had to fill one, imagine an Excel with hundreds of questions, half of which are the same question. It drafts the answers and shows you where it got them from.
- **New releases.** It keeps track of what's shipping and helps you explain why a customer should care. If a date is only planned, it says planned. You don't want to be the one who said "it's coming in Q3".
- **Performance review.** My favorite. It keeps a private list of the things you did, with proof. Because in December nobody remembers that deal you saved in March, not even you.

## It doesn't bullshit you

I hate when AI is confident and wrong, so I've put a lot of effort into this.

If it doesn't know a number, it says that it doesn't know. It doesn't write zero, it doesn't guess. If the source of a draft changes, it tells you that the draft is old.

It even knows that accepting a calendar invite doesn't mean that you showed up at the meeting. _We've all been there, no judgment._

It also doesn't do things behind your back. Everything is off by default, you choose what it can use, and when it wants to call something external it shows you exactly what it's going to send and asks first. Is it a bit annoying? Yeah. Is it better than an AI agent emailing a customer by itself at 3am? I'd say so.

As I [already said](/blog/2026-ai-sucks/), humans must be _the_ loop.

## Why open source

First of all because I like open source, duh.

But also because I bet your company has its own version of this. An internal tool, a script, a horrible spreadsheet that somebody made and that dies the day they leave. Why should everybody build the same thing over and over? Let's build it once, together.

And it's a tool with your customers' data in it. You should be able to read the code and run it on your own server, without having to trust me.

It's under the MIT license and it lives in its own org, [Open Sales Engineering](https://open-sales-engineering.synctune.it), because I hope it won't be just my thing forever.

## Can I use it?

Yes, but it's early, so expect some bugs.

There's no installer yet, you have to run it from source with Node.js 26 and Docker Compose. The instructions are in the README. There's a demo workspace with fake customers so you can click around without connecting anything.

Before you put real customers in there, read the [privacy page](https://github.com/open-sales-engineering/open-field-engineer/blob/main/docs/privacy.md) (your credentials are encrypted, the whole database is not, unless you set that up) and please ask your company if you can. I don't want to get you fired.

If you do this job, try it and tell me what sucks. [Issues](https://github.com/open-sales-engineering/open-field-engineer/issues) are open and PRs are very welcome!

Ciao!
