---
id: sd-caso-tandem-staff
title: "Staff Case: Tandem (payroll disbursement and ledger)"
category: General Engineering
tags: [system-design, case-study, ledger, staff, payments]
created: 2026-12-22
updated: 2026-12-22
---

## Cornell Notes

<!-- cornell-row id="row-tan-01" card="true" -->
### Cue
What is the Tandem scenario and what symptoms does it show?

### Notes
LATAM fintech for **payroll disbursement** and **earned wage access (EWA)**. Java monolith, ~8 instances, **a single Postgres primary** with one async replica, in one region.

Symptoms on payday:
1. The app slows down and users keep retrying.
2. **Duplicate payouts** and payouts stuck "processing" that never arrive.
3. **Balance drift**: the sum of wallet balances doesn't match the bank.
4. The employer dashboard and the back-office go down too.
5. They find out **from LinkedIn**, not from their own alerts.
6. The regulator asks who can move money and how secrets are stored.

<!-- cornell-row id="row-tan-02" card="true" -->
### Cue
How does a Staff engineer reframe Tandem's six symptoms?

### Notes
Into **three distinct problems**, each with its own solution:

| Problem | Symptoms | Nature |
|---|---|---|
| **A. Money correctness** | Duplicates, lost payouts, drift | Data model and semantics |
| **B. Capacity and isolation** | Slowness, cascading failure | Architecture and bottlenecks |
| **C. Operations and governance** | LinkedIn, regulator | Observability, security, process |

> "If I scale the infrastructure without fixing the money model, I'll just duplicate payouts faster."

<!-- cornell-row id="row-tan-03" card="true" -->
### Cue
Which invariants would you write down before drawing a payments architecture?

### Notes
1. **Conservation:** every movement sums to zero (double-entry).
2. **One effect per intent:** a payroll line produces at most one real payout.
3. **No forgotten unknown states:** every `UNKNOWN` is resolved within a deadline.
4. **No overdraft:** balance checks use strongly consistent reads.
5. **Closed reconciliation:** every mismatch against the bank has an owner and a ticket.

<!-- cornell-row id="row-tan-04" card="true" -->
### Cue
Beyond RPS, data volume and RPO/RTO, which scoping questions set a Staff candidate apart in a payments case?

### Notes
- Does the bank accept an **idempotency key** or unique reference? For how long?
- Does the bank expose a **status query endpoint**? With what rate limit?
- When does the **settlement file** arrive (T+0, T+1)?
- Is there **data residency** per country?
- Who **approves** payroll before it's paid (maker-checker)?
- Is the employer's **pre-funding** validated?
- What does **one hour of downtime cost** (churn, ARR)?
- Infrastructure **budget**, **team** size and **deadline**?

<!-- cornell-row id="row-tan-05" card="true" -->
### Cue
Do the back-of-the-envelope for Tandem's disbursement (2.2M payouts, 6-hour window, bank capped at 150 TPS).

### Notes
- 6 h ≈ 21,600 s → 2.2M ÷ 21,600 ≈ **102 payouts/s** on average.
- If half arrive in the last hour: 1.1M ÷ 3,600 ≈ **305/s**, twice the limit.
- Bank capacity over the window: 150 × 21,600 ≈ **3.24M**. At 3× growth (6.6M) it **doesn't fit even on average**.
- A 1-hour bank outage = ~540K payouts of lost capacity.

**Staff conclusion:** capacity is a **business** problem: a second bank, earlier file uploads, starting earlier, negotiating more TPS.

<!-- cornell-row id="row-tan-06" card="true" -->
### Cue
Why does Tandem run out of database connections on payday? (with numbers)

### Notes
- **Little's Law:** 150 payouts/s × 8 s bank latency = **1,200 in-flight calls**, each holding a connection or a lock.
- **CPU-based autoscaling:** 30 instances × pool of 40 = **1,200 connections** against `max_connections = 500`.
- `/health` queries the database → the load balancer **kills healthy instances** → traffic concentrates → more failures.

It's not CPU: it's **resources held while waiting on the bank**, plus autoscaling that **makes it worse** (positive feedback loop).

<!-- cornell-row id="row-tan-07" card="true" -->
### Cue
What are the components of Tandem's target architecture and why each one?

### Notes
- **Edge** (WAF + API Gateway): per-user and per-tenant rate limiting, priority-based load shedding, `traceparent`.
- **Ledger** (own service and database): double-entry, append-only, holds, outbox.
- **Payment orchestrator:** state machine, idempotency, queues per bank and priority.
- **Bank adapters:** global token bucket, circuit breaker, status queries, settlement file ingestion.
- **Balance projection** (Redis + replica) for the ~10K reads/s.
- **Back-office** with its own replica and pool (bulkhead).
- Everything else stays a **modular monolith**.

Principle: **split by criticality and load pattern, not by nouns.**

<!-- cornell-row id="row-tan-08" card="true" -->
### Cue
What is the root cause of Tandem's duplicate payouts and how do you fix it?

### Notes
**Cause:** timeout with the bank → the system assumes "failed" → retries → but the bank **had already paid**.

**Fix:**
- An explicit **`UNKNOWN`** state in the state machine.
- **An `UNKNOWN` payout is never blindly resent:** it's resolved by querying the bank or via the settlement file.
- **Deterministic instruction ID:** `hash(employer, payroll_run, employee, period)` with a `UNIQUE` constraint, sent to the bank as the reference.

Duplicates and "stuck" payouts are **the same bug seen from two sides**.

<!-- cornell-row id="row-tan-09" card="true" -->
### Cue
Describe the states of a payout state machine.

### Notes
```text
CREATED → FUNDS_RESERVED → QUEUED → SUBMITTED ──▶ ACCEPTED → SETTLED
                                       │                    └▶ RETURNED (compensate)
                                       ├──▶ REJECTED (release hold)
                                       └──▶ UNKNOWN ──(query / settlement file)──▶ ACCEPTED | REJECTED
```
With the breaker open, payouts **stay in `QUEUED`**: they're delayed, but they neither fail nor duplicate.

<!-- cornell-row id="row-tan-10" card="true" -->
### Cue
Walk through the full payroll disbursement flow in the target design.

### Notes
1. The employer uploads the file → **object storage**, async validation → `STAGED`.
2. **Maker-checker:** a second person at the employer approves it.
3. **Pre-funding** is validated against the bank statement.
4. Payouts are queued **from the afternoon** (the window grows from 6 to ~12 h).
5. Ledger **holds** → orchestrator enqueues → adapter dispatches at the bank's pace → response or settlement file closes the state → ledger **captures** → event updates the projection → employee notification.

<!-- cornell-row id="row-tan-11" card="true" -->
### Cue
Walk through the earned wage access (EWA) flow in the target design.

### Notes
1. The app sends the advance with its **`Idempotency-Key`**.
2. Earned wages are computed against a **precomputed snapshot** of the employer's HR data (not live: keep fragile dependencies off the critical path).
3. The ledger **places a hold** with a strongly consistent read.
4. Immediate **202 "processing"** response, without waiting on the bank.
5. Orchestrator → bank → push notification closes the loop.

<!-- cornell-row id="row-tan-12" card="true" -->
### Cue
How do you migrate from the monolith to the new ledger without a big bang?

### Notes
**Strangler fig:**
1. A ledger interface inside the monolith; every movement goes through it.
2. **Shadow mode:** the new ledger receives writes in parallel and a nightly job compares it against the old `balance`.
3. Once it matches for N payroll cycles in a row: **cutover** per country or per employer with feature flags.
4. Old columns are **switched off before they're deleted**.

<!-- cornell-row id="row-tan-13" card="true" -->
### Cue
The next payday is in 10 days. What do you do right now (phase 0)?

### Notes
- **PgBouncer**, an autoscaling cap and a **liveness** health check without the database.
- Batch workers on **separate instances** with their own pool (bulkhead).
- Bank calls **outside** database transactions and with **short timeouts**.
- **Turn off automatic retries** on timeouts.
- `UNIQUE` constraint on the payment instruction.
- **Global rate limit** toward the bank and start the batch at 4 p.m.
- Secrets into Vault and a war room with **saturation** dashboards.

Then: 1–3 months fix the money (ledger, outbox, SLOs) → 3–6 months scale and isolate → 6–12 months cells and DR.

<!-- cornell-row id="row-tan-14" card="true" -->
### Cue
"Why not move everything to microservices?" Defend the decision.

### Notes
With 14 engineers, 20 services = 20 pipelines, 20 on-call rotations and **distributed transactions** where today there's one local transaction. I extract **three things by criticality** (ledger, orchestrator, bank adapters) and the rest stays a **modular monolith** with clear boundaries, ready to be extracted when a module needs it.

<!-- cornell-row id="row-tan-15" card="true" -->
### Cue
"Why not active-active multi-region, or a distributed database (Spanner/CockroachDB)?"

### Notes
- **Active-active on balances** = resolving conflicts on money: unacceptable.
- The volume (hundreds of writes/s) **fits in Postgres**; a distributed database adds latency, cost and a learning curve, and **doesn't address the real bottleneck (the bank)**.
- I choose **synchronous multi-AZ** (RPO 0 if a zone fails) + **asynchronous DR** (RPO of seconds if a region fails), backed by **reconciliation**, plus **cells per country** for blast radius and data residency.

## Summary

A Staff engineer **reframes** (correctness / capacity / operations), writes **invariants and SLOs** before drawing, **quantifies** (Little's Law, bank capacity vs. 3×), finds the root cause of duplicates (**an `UNKNOWN` retried blindly**), says what they **won't** do and delivers a **phased plan** with a phase 0 that's doable in 10 days.
