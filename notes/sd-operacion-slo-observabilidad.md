---
id: sd-operacion-slo-observabilidad
title: "Operations: SLOs, error budgets and observability"
category: General Engineering
tags: [system-design, slo, observability, sre, tracing]
created: 2026-12-22
updated: 2026-12-22
---

## Cornell Notes

<!-- cornell-row id="row-op-01" card="true" -->
### Cue
What are the four golden signals, and which one was Tandem missing?

### Notes
1. **Latency** (p50, p99; separate successful from failed requests).
2. **Traffic** (RPS, payouts/min).
3. **Errors** (5xx rate, bank rejections).
4. **Saturation** (connections in use, queue depth, bucket tokens, breaker state).

Tandem was missing **saturation**: they watched CPU and memory while the problem was connections and queues.

<!-- cornell-row id="row-op-02" card="true" -->
### Cue
SLI, SLO and SLA: the difference, with an example.

### Notes
- **SLI:** a measurable indicator. % of balance requests served in < 500 ms.
- **SLO:** the internal target. 99.5 % of those requests in < 500 ms per month.
- **SLA:** a **contractual** commitment with penalties. "If disbursement isn't done by 6 a.m., 10 % credit."

The SLO should be **stricter** than the SLA, to leave headroom.

<!-- cornell-row id="row-op-03" card="true" -->
### Cue
How many minutes of downtime does a 99.9 % monthly SLO allow? And 99.99 %, 99.95 %, 99 %?

### Notes
One month ≈ 30 × 24 × 60 = **43,200 min**.

| SLO | Per month | Per year |
|---|---|---|
| 99 % | ~7.2 h | ~3.65 days |
| 99.5 % | ~3.6 h | ~1.8 days |
| **99.9 %** | **~43 min** | ~8.8 h |
| 99.95 % | ~22 min | ~4.4 h |
| 99.99 % | **~4.3 min** | ~53 min |

Each extra nine divides the allowed downtime by 10 and **multiplies the cost**.

<!-- cornell-row id="row-op-04" card="true" -->
### Cue
What is an error budget and what is it for?

### Notes
The **flip side of the SLO**: at 99.9 % you're allowed to fail 0.1 % of the time. That allowance gets **spent** on risk: deploys, experiments, migrations.

- Budget left? → ship faster.
- Budget gone? → slow down and invest in reliability.

> "The error budget turns reliability into a business decision instead of an argument about opinions."

<!-- cornell-row id="row-op-05" card="true" -->
### Cue
Halfway through the month you've burned 90 % of the error budget. What does a mature team do?

### Notes
Burn rate: 90 % in 15 days = **1.8×** the sustainable pace → exhausted around day 17.

Follow the **error budget policy agreed in advance** with product:
1. **Feature freeze**; only reliability and security fixes ship.
2. **Postmortems** for what consumed the budget.
3. Move the team onto root causes and missing alerts.
4. Extra caution on critical systems (payday).
5. Revisit whether the SLO is **realistic**.

<!-- cornell-row id="row-op-06" card="true" -->
### Cue
What is burn rate and how do you alert on it?

### Notes
**How fast you consume the budget** relative to the sustainable pace (1× = spent exactly at the end of the period).

**Multi-window alerts**: a fast one (5 min–1 h, high burn → page now) and a slow one (6 h, moderate burn → ticket). Replaces "CPU > 80 %" alerts, which create noise and "mostly green" dashboards.

<!-- cornell-row id="row-op-07" card="true" -->
### Cue
Which business signals would you watch during a payroll disbursement?

### Notes
- Payouts per minute **vs. the payday forecast** (if you're behind at 11 p.m., you know at 11 p.m.).
- Count and **age** of payouts in `UNKNOWN`.
- **Ledger imbalance ≠ 0 → immediate P1.**
- Unowned reconciliation mismatches.
- **Synthetic probes** of the real flow every minute.

<!-- cornell-row id="row-op-08" card="true" -->
### Cue
What is distributed tracing and how do you propagate it through a queue?

### Notes
Following **one request** across several services with chained spans: "the advance took 7 s; 6.5 s were the bank".

- Standard: **OpenTelemetry** and the W3C **`traceparent`** header.
- With queues: the trace context travels **in the message headers** and in the **outbox** row, so async hops don't break the trace.
- Use a **business correlation ID** (`payment_id`) in every log line.

<!-- cornell-row id="row-op-09" card="true" -->
### Cue
How do you prepare for payday (operational readiness)?

### Notes
- **Readiness review** 72 h before: volume forecast, capacity confirmed with the banks, release **freeze**.
- **Load tests at 3×** with a **bank simulator** that injects latency and errors.
- Monthly **game days**: kill the primary, add 10 s of bank latency, flood the queue.
- **Runbooks** per failure mode and a **war room** during the window.
- **Blameless postmortem** after every incident.

## Summary

Measure the **four golden signals** (especially **saturation**) and **business signals**. Define **SLOs**, spend them as an **error budget** and alert on **burn rate**. Trace end-to-end, even across queues, and practice failure before it arrives.
