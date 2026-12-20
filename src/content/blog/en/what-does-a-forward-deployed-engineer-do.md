---
id: forward-deployed-engineer
title: What Does a Forward Deployed Engineer Actually Do?
description: A plain explanation of the Forward Deployed Engineer role, how it differs from a software or solutions engineer, and what the work looks like day to day.
date: 2026-12-20
tags: forward deployed engineer, FDE, AI agents, careers
---

A Forward Deployed Engineer (FDE) is an engineer who works inside the customer's problem instead of inside the product team. The job is to take a capable but generic technology, sit with the people who need it, and ship something that works in their real environment, with their data, their tools and their constraints.

The title comes from Palantir, which built its business on sending engineers to work next to customers. AI companies have adopted it because large language models have the same gap: the model is impressive in a demo and unfinished in a real company. Someone has to close that gap, and [demand for the role has grown fast](https://thenewstack.io/why-the-forward-deployed-engineer-is-techs-hottest-job/) as a result.

## What an FDE does day to day

The work follows the life of a deployment, not a sprint board:

1. **Discovery.** Talk to the people who do the work today. Find out what they actually do, which is rarely what the process document says.
2. **Scoping.** Turn a vague goal ("use AI in support") into one narrow, measurable problem ("score every support conversation and show the team where they lose customers").
3. **Building.** Write the integration, the agent, the prompts, the data pipeline. Usually alone or in a very small team, and usually on top of systems you did not choose.
4. **Deployment.** Get it running in production, with real users, real permissions and real edge cases.
5. **Ownership.** Watch the metrics after launch, fix what breaks, and carry what you learn back to the product team.

The last step is what separates the role from consulting. An FDE does not hand over a slide deck. They are accountable for whether the thing is used.

## FDE vs. software engineer vs. solutions engineer

| | Software engineer | Solutions engineer | Forward Deployed Engineer |
|---|---|---|---|
| Works mostly with | The product team | Sales and prospects | One customer's operators |
| Builds | The core product | Demos and proofs of concept | Production code for a specific customer |
| Measured by | Features shipped | Deals supported | Customer outcome after launch |
| Typical ambiguity | Low to medium | Medium | High |

A solutions engineer helps a customer decide to buy. A forward deployed engineer makes sure the purchase turns into a working system.

## The skills that matter

Most job descriptions list a stack. The stack matters less than these four things:

- **Asking why before how.** The first request is almost never the real problem.
- **End-to-end building.** You need to be able to move from a database schema to an API to an interface without waiting for another team.
- **Integration work.** REST APIs, webhooks, authentication, messy exports. Most of the job is connecting systems that were never designed to talk to each other.
- **Clear communication.** You explain trade-offs to an operations manager in the morning and debug a webhook in the afternoon.

For AI-focused FDE roles, add prompt and tool design, evaluating agent output against real cases, and knowing when a plain automation is better than an agent.

## What the work looks like in practice

My own projects follow this shape. For a gallery platform for photographers, the request was "help support with AI". After watching how the team worked, the useful version was an agent that reads each support conversation, evaluates it, and feeds a dashboard the team uses for feedback. For a certification body, the request was a new website; the bigger win was a custom CRM that tracks each certification file and automates onboarding, reminders and document review.

In both cases the valuable part was not the model. It was finding the narrow problem, connecting to the systems already in use, and staying until it worked.

## FAQ

### Is a Forward Deployed Engineer a sales role?

No. FDEs often join customer calls, but they write and ship production code. They are measured by whether the deployment works, not by closing deals.

### Do you need a computer science degree to be an FDE?

Many postings ask for one, and many companies hire on evidence of shipped work instead. What you must show is that you can take an ambiguous business problem and deliver working software for it on your own.

### What is a Forward Deployed AI Engineer?

It is the same role focused on LLM products: deploying agents, building retrieval and tool integrations, and evaluating model behavior inside a specific customer's workflows.
