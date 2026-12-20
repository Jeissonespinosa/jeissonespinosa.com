---
id: whatsapp-ai-agent
title: WhatsApp AI Agents for Business: How They Work and What to Know First
description: How an AI agent on WhatsApp is built, the official API versus unofficial connections, how Meta charges for messages, and where an agent helps or hurts.
date: 2026-12-20
tags: WhatsApp, AI agents, customer service, WhatsApp Business API
---

A WhatsApp AI agent is a program that reads the messages customers send to your business number, understands them with a language model, and replies or takes an action: answering a question, booking an appointment, checking an order, or passing the chat to a person. Unlike the old button-based chatbots, it understands free text, voice notes and photos.

In Latin America, where most customers would rather write on WhatsApp than fill in a form, it is usually the first place an agent pays for itself.

## The four pieces

Every WhatsApp agent has the same parts:

1. **A connection to WhatsApp.** Your number has to be reachable by software. This is the WhatsApp Business Platform (the official API), not the WhatsApp Business app on your phone.
2. **A webhook.** When a customer writes, WhatsApp sends the message to your server.
3. **The agent.** A language model with instructions, your business knowledge, and a set of tools it can call: look up an order, check the calendar, create a lead in the CRM.
4. **A handoff.** A rule for when the agent stops and a person takes over, and a place where your team sees those chats.

The model is the easy part. The quality of the agent depends on the tools you give it and on how clearly you define what it must not do.

## Official API vs. unofficial connections

There are two ways to connect software to a WhatsApp number, and the difference matters.

| | Official WhatsApp Business Platform | Unofficial libraries |
|---|---|---|
| How it connects | Meta's Cloud API, directly or through a provider | Emulates WhatsApp Web on a normal number |
| Risk to your number | Low, if you follow Meta's policies | Real risk of the number being banned |
| Cost | Meta charges per message, plus the provider's fee if you use one | No Meta fee |
| Starting conversations | Only with approved message templates | No formal rules, which is exactly the risk |
| Right for | A business talking to customers | Personal tools and internal experiments |

I use an unofficial connection for a personal assistant of my own: it logs my expenses from receipt photos and voice notes. Only I write to it, so the risk is acceptable. For a business number that customers depend on, use the official API. Losing your main sales number to a ban is not worth the savings.

## How Meta charges

Meta charges per message, and the price depends on the **category** of the message and the **country** of the recipient. The categories are marketing, utility (order updates, reminders) and authentication (verification codes). Marketing messages cost the most.

Rates and rules have changed several times, including how replies inside a customer-initiated conversation are billed, and they differ by country. Check [Meta's official pricing page](https://developers.facebook.com/docs/whatsapp/pricing) for your market instead of trusting a number in a blog post, including this one. If you connect through a provider, add their monthly fee.

For a business that mostly answers customers who write first, the Meta fees are usually a small part of the total. The cost that matters is building the agent well.

## Where an agent helps

- **Answering the same questions at any hour.** Prices, opening hours, requirements, order status.
- **Qualifying leads.** Asking the three questions your sales team always asks, and passing on only the serious ones.
- **Booking and reminders.** Checking availability and confirming appointments.
- **Reading what customers send.** Photos of documents, receipts, voice notes.

## Where it hurts

- **When it pretends to be a person.** Say it is an assistant. Customers forgive a bot; they do not forgive being fooled.
- **When there is no way out.** Always offer a path to a human, and trigger it automatically when the customer is upset or asks twice.
- **When it invents answers.** An agent should answer only from your information and say "I will check with the team" when it does not know.
- **When it sends promotions nobody asked for.** Unwanted marketing messages get your number reported, and reports lower your quality rating with Meta.

## FAQ

### Can I use my current WhatsApp number?

Yes, a number can be moved to the official API. Depending on how you connect it, the number may stop working in the regular WhatsApp app, so plan the change and tell your team first.

### Do I need a verified business?

To use the official platform at any real volume, Meta asks you to verify your business with legal documents. The exact requirements depend on your country.

### Can the agent understand voice notes and photos?

Yes. Voice notes are transcribed to text and images are read by a model that understands pictures, so the agent can work with receipts, IDs or product photos.
