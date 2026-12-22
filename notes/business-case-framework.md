---
id: business-case-framework
title: "Business Case: framework, code review and recommendation"
category: Business Case
tags: [business-case, code-review, framework, codesignal]
created: 2026-12-22
updated: 2026-12-22
---

## Cornell Notes

<!-- cornell-row id="row-bc-01" card="true" -->
### Cue
What are the three steps of the Business Case round, and what does each test?

### Notes
In CodeSignal, acting as a **Staff engineer / consultant at Capital One**:
1. **Context + basic operations:** ask questions, validate assumptions and do quick math (business, storage, users, transfer) with **paper, pen and calculator**.
2. **Code analysis** (Java / JS / Python): read a snippet, explain what it does, find bugs, improvements and refactors.
3. **Final recommendation:** scalability, impact on the business and the users, and how you keep it healthy (monitoring, alerts, observability).

<!-- cornell-row id="row-bc-02" card="true" -->
### Cue
How do you open the Business Case before touching any architecture or code?

### Notes
Frame **customer and business** first:
- **Customer value:** what friction it removes; what trust, speed or safety the user gains.
- **Customer risks:** false positives, latency, extra steps.
- **Business value:** which metric moves (fraud losses, retention, conversion, operating cost, time-to-market).
- **Business risk / well-managed:** regulation, PII exposure, auditability, blast radius, cloud cost.

> *"Before diving into the architecture, I'd like to frame this from the customer and business perspectives so our trade-offs align with the right outcomes and risks."*

<!-- cornell-row id="row-bc-03" card="true" -->
### Cue
Which clarifying questions do you ask before calculating?

### Notes
- **Scale:** users, transactions per user, peak vs. average.
- **Latency target:** real-time (p99 < 200 ms) or async?
- **Consistency:** strong or eventual? What is the source of truth?
- **Data:** payload size and retention.
- **Constraints:** budget, timeline, regulation.

Then **say your assumptions out loud** before any number: the interviewer grades the reasoning, not only the result.

<!-- cornell-row id="row-bc-04" card="true" -->
### Cue
How do you read a code snippet in the interview?

### Notes
**Never in silence.** Do a **dry-run out loud** with a tiny sample input and one boundary case:
1. Say what the code is supposed to do (the business rule).
2. Trace it line by line with a normal input.
3. Trace it again with a **boundary** input (exactly at the limit, empty, null).
4. Name each problem with its line and the trap it belongs to.
5. Close with a short Staff refactor.

> *"Let me trace this line by line with a boundary case so I don't miss an off-by-one or a boolean bug."*

<!-- cornell-row id="row-bc-05" card="true" -->
### Cue
List the 6 classic traps to hunt for in a code snippet.

### Notes
1. **Boundaries / off-by-one:** `>` vs `>=`, 0- vs 1-based indexes in substrings and arrays.
2. **Boolean logic and precedence:** `&&` vs `||`, double negations, missing parentheses.
3. **Parsing:** wrong digits of an ID, lexicographic vs. numeric comparison (`"100" < "20"`), time zones, `float` vs `Decimal` for money.
4. **Null and evaluation order:** check null or length **before** dereferencing; wrong `if / else if` order.
5. **Shared state and mutation:** reused mutable structures, concurrency, retries.
6. **Staff close:** make it maintainable and testable (named domain predicates, parameterized boundary tests, explicit errors).

<!-- cornell-row id="row-bc-06" card="true" -->
### Cue
How do you turn "I found the bugs" into a Staff-level close on the code step?

### Notes
In 2 sentences, propose how to keep it correct **as the rules change**:
- Extract each rule into a **named predicate** (or a rule chain) so business rules read like the spec.
- **Parameterized tests** for every boundary found.
- **Money as decimal**, explicit error handling, no PII in logs.
- If rules change weekly: a **config/rule boundary with auditability and feature flags** instead of hardcoded conditionals.

<!-- cornell-row id="row-bc-07" card="true" -->
### Cue
How do you present architecture options in the Business Case?

### Notes
Always **two credible options with an explicit trade-off**, then **commit**:
- **Option A:** simpler and faster to launch (pragmatic MVP).
- **Option B:** more scale and less coupling (decoupled, event-driven).

> *"Option A optimizes for time-to-market; Option B for independent scaling. Given today's load, I recommend A behind an anti-corruption layer, so we keep the option to move to B."*

Anchor in real numbers: 15 microservices at 0.001 RPS hurt velocity; at 50k TPS you need partitioning and async.

<!-- cornell-row id="row-bc-08" card="true" -->
### Cue
What must the final recommendation always include?

### Notes
1. **The decision**, stated clearly (no "it depends" without a pick).
2. **Scalability:** what happens at 3–10× the load and where it breaks first.
3. **Impact:** on the business metric and on the users (friction, trust).
4. **Keeping it healthy:** SLIs/SLOs, golden signals, business metrics, alerts and runbooks.
5. **Rollout:** shadow mode / canary behind a feature flag, with a rollback trigger.
6. **Top 3 risks and mitigations.**

<!-- cornell-row id="row-bc-09" card="true" -->
### Cue
What red flags sink the Business Case?

### Notes
- Jumping to AWS boxes or code in minute 1 without customer and business outcomes.
- A single "textbook" solution with no trade-offs or failure modes.
- Reading the snippet in silence.
- Ignoring cost, rollback or compliance/PII.
- Calculating without stating assumptions.

<!-- cornell-row id="row-bc-10" card="true" -->
### Cue
Which three practice cases mirror what Capital One asks?

### Notes
1. **Product + rules + code review:** a rules engine for virtual card numbers with limits by merchant, amount and channel, plus a buggy snippet.
2. **Staff migration (your JD's core):** move a legacy service layer used by React apps and partners to a new API layer on AWS with zero downtime.
3. **Scale + well-managed:** a real-time alerts and notifications platform with traffic spikes, idempotency, PII protection and controlled cost.

## Summary

Frame **customer and business** first, ask and state assumptions before calculating, **dry-run code out loud** against the 6 traps, offer **two options and commit**, and close with a recommendation that covers scale, impact, observability and a reversible rollout.
