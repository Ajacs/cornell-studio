---
id: behavioral-brandon-remediation
title: "Behavioral: fixing Brandon's feedback and STAR pacing"
category: Behavioral
tags: [behavioral, star, brandon-feedback, ai-adoption]
created: 2026-12-22
updated: 2026-12-22
---

## Cornell Notes

<!-- cornell-row id="row-bh-01" card="true" -->
### Cue
What were Brandon's three "weak or unproven" points, and why do they matter on Power Day?

### Notes
1. **"No number on outcomes"** — no metrics for the modular monolith proposal; not STAR enough.
2. **"Moved teams before projects finished, unclear if they were completed."**
3. **"AI answer: little on diagnosing which teams were doing it well vs struggling."**

Power Day interviewers **read the hiring manager notes before they walk in**: these are exactly the areas they'll probe to move from "weak" to "strong / proven".

<!-- cornell-row id="row-bh-02" card="true" -->
### Cue
How do you fix "no number on outcomes"?

### Notes
**Root cause:** strong technical analysis, but a qualitative Result ("it improved maintainability").

**Rule:** no STAR story without **at least 2 real numbers in the Result** — business, engineering, adoption, incidents, time or operational surface.

**Closing formula:**
> *"As a result, we reduced [metric] from X to Y (Z %), cutting [cost / risk / time] and enabling [adoption across N devs / teams]."*

<!-- cornell-row id="row-bh-03" card="true" -->
### Cue
How do you fix "moved teams before projects finished"?

### Notes
Three honest moves:
1. **Lead Result Focus with projects shipped and operated end to end:** Clip (−50 % delivery time), Walmart quality gates and incident fixes, Openbank v1.
2. **Reframe Sam's One Up as sound judgment + a blueprint that reached production:** the data showed rewriting it had no ROI, so the validated architecture went into Control Tower from day one.
3. **Close every story with sustained ownership.**

<!-- cornell-row id="row-bh-04" card="true" -->
### Cue
How do you tell the Sam's One Up story so it shows judgment, not an unfinished project?

### Notes
- **The numbers:** 15 Java microservices, ~250 internal users, **0.001 RPS**.
- **The decision:** the quantitative analysis showed rewriting the legacy system had **no positive ROI**, versus applying the validated architecture from day one in the next strategic product.
- **What was delivered:** the diagnosis that stopped the waste, plus a validated Spring Modulith + outbox POC that **went to production in Control Tower**. Proposal: **15 → 1** (−93 % services and pipelines).

Say *why* it stopped, *what* was completed, and *where* it lives today.

<!-- cornell-row id="row-bh-05" card="true" -->
### Cue
What sustained-ownership line closes every story?

### Notes
> *"Even after I transitioned, the system kept running in production with our runbooks and playbook, and with zero regressions."*

It answers Brandon's point #2 before anyone asks: **the work outlived your involvement**.

<!-- cornell-row id="row-bh-06" card="true" -->
### Cue
How do you tell teams that use AI well from teams that struggle?

### Notes
| Signal | High-maturity teams | Struggling ("fast garbage") |
|---|---|---|
| **DORA** | Shorter PR lead time **without** a higher change failure rate or rework | Bigger PRs, longer reviews, more rework, rollbacks and escaped defects |
| **Quality and security** | Stable coverage, no new SAST findings, no PII or secrets leaked | More smells and duplicated generated code, edge-case bugs from blind accepts |
| **Practices** | Repo context and guardrails (`CLAUDE.md`), plan first, tests first | Idle licenses or generic prompts, frustration with hallucinations, unclear security policy |

<!-- cornell-row id="row-bh-07" card="true" -->
### Cue
After diagnosing AI adoption, what do you do as a Staff engineer?

### Notes
1. **Measure combined signals, never lines of code per person:** adoption telemetry crossed with PR size, review turnaround, rework, defect escape rate, SonarQube findings and DORA, plus short 1:1s to find real friction.
2. **Scale what works (innersource):** interview the champion teams and turn their prompts, guardrails and workflows into a shared playbook.
3. **Targeted enablement:** hands-on sessions **in the struggling teams' own repos** on spec-first, automated tests and critical diff review.

<!-- cornell-row id="row-bh-08" card="true" -->
### Cue
Give the 45-second answer: "How do you know which teams are using AI well?"

### Notes
> *"I don't measure AI success by licenses or lines generated — AI can help teams ship tech debt faster. I triangulate three signals: **DORA paired with quality** — healthy teams shorten lead time while PR size, rework, findings and change failure rate stay flat; **workflow maturity** — repo context, guardrails and test-first verification; and **qualitative friction** from short 1:1s with leads. Then I turn the best teams' workflows into an innersource playbook and run hands-on enablement in the struggling teams' repos."*

<!-- cornell-row id="row-bh-09" card="true" -->
### Cue
How do you pace a 2.5–3 minute STAR answer?

### Notes
- **S (~20 s):** company, scope, stakes.
- **T (~15 s):** the exact ambiguity, conflict or risk **you** owned.
- **A (~90–105 s, 60 %+):** what **I** did — analysis, options weighed, alignment, handling pushback.
- **R (~25 s):** concrete metrics and lasting impact.
- **L (~10 s):** one sentence on how it scaled or what you'd do differently.

<!-- cornell-row id="row-bh-10" card="true" -->
### Cue
What are the four behavioral axes, and the question each one hides?

### Notes
1. **Result Focus** — *"Tell me about a time you balanced attention to detail with the big picture."*
2. **Judgement** — *"Tell me about a decision you made with incomplete information."*
3. **Influence** — *"Tell me about a time you drove a change that was unpopular at first."*
4. **Developing others** — *"Tell me about someone you helped grow. How do you know it worked?"*

Two behavioral rounds × four axes = **8 distinct stories**: interviewers compare notes, so never repeat one.

<!-- cornell-row id="row-bh-11" card="true" -->
### Cue
What red flags sink a behavioral answer at Staff level?

### Notes
- Spending most of the time on Situation and rushing Action and Result.
- Saying **"we"** throughout, so your ownership is invisible.
- A Result with no numbers or no final state of the project.
- A fake failure (*"I'm too much of a perfectionist"*).
- Repeating the same stories across both behavioral rounds.

<!-- cornell-row id="row-bh-12" card="false" -->
### Cue
Numbers still to confirm (not a card until filled)

### Notes
- **Control Tower:** is it in production? How many users, stores or teams use it? Test coverage, onboarding time, OpenFeature/BDD adoption.
- **Quality gates:** test coverage from 0 % to X % (JaCoCo); latency or timeouts before vs. after fixing the 97 % index fragmentation; devs or teams using the playbook.
- **Clip:** team size, traffic, VWO A/B tests (−50 % delivery time is confirmed).
- **Openbank v1:** number of base components and the teams that reused them.
- **Coaching story:** the concrete change (e.g. from not speaking in dailies to presenting).

When a number is confirmed, move it into its story and turn this row back into a card.

## Summary

Brandon's three gaps become strengths when **every Result has 2 real numbers**, every story ends with **the project's final state and who runs it today**, and the AI answer shows **how you diagnose teams with DORA + quality + workflow signals** and then scale the good practices. Pace STAR at **60 %+ Action, in first person**.
