---
id: business-numbers-unit-economics
title: "Numbers to know: estimation, AWS costs and unit economics"
category: Business Case
tags: [business-case, estimation, unit-economics, aws, finops]
created: 2026-12-22
updated: 2026-12-22
---

## Cornell Notes

<!-- cornell-row id="row-bn-01" card="true" -->
### Cue
Convert requests per day into RPS fast: 1M, 10M and 100M per day.

### Notes
One day ≈ 86,400 s ≈ **10⁵ s**.
- 1M/day ≈ **10 RPS** (exact 11.6)
- 10M/day ≈ **115 RPS**
- 100M/day ≈ **1,150 RPS**

Peaks: normal daily peak **3–5×** the average; extreme events (payday, Buen Fin, flash sales) **10–20×**.

> *"We average ~35 RPS, so I'll size normal peak at 5–10× and design burst capacity for 1,000 RPS."*

<!-- cornell-row id="row-bn-02" card="true" -->
### Cue
How do you estimate storage, and what multiplier do people forget?

### Notes
Powers of 10 with **1 record ≈ 1 KB**:
- 1M records × 1 KB = **1 GB**
- 1B records × 1 KB = **1 TB**

Then multiply raw size by **2–3×** for indexes, Multi-AZ replicas, backups and WAL.

Staff move: keep only **recent data hot** (e.g. 90 days in Aurora) and archive the rest to **S3 Glacier**.

<!-- cornell-row id="row-bn-03" card="true" -->
### Cue
What is the classic bandwidth trap, and how do you compute it?

### Notes
**Bytes vs. bits: 1 B = 8 b.**

`Bandwidth (MB/s) = peak RPS × payload (MB)` → **× 8 for Mbps**.

Example: 1,000 RPS × 10 KB = 10 MB/s = **80 Mbps** — easy for one load balancer (1–10 Gbps).

<!-- cornell-row id="row-bn-04" card="true" -->
### Cue
Which reference latencies justify design decisions?

### Notes
| Operation | Typical latency |
|---|---|
| In-memory rule | < 1 ms |
| Redis / ElastiCache (same AZ) | 0.5–2 ms |
| DynamoDB single item | 3–10 ms |
| Aurora PostgreSQL indexed query | 5–20 ms (with `FOR UPDATE` + outbox: 20–60 ms) |
| Cross-AZ hop | 1–2 ms |
| Cross-region (US East ↔ West) | 60–80 ms |
| Java Lambda cold start (no SnapStart) | 1,000–3,000 ms |

Use them to build a **latency budget** and to discard options (cold starts kill a p99 < 150 ms hot path).

<!-- cornell-row id="row-bn-05" card="true" -->
### Cue
What are the rough capacity ceilings of Postgres, Redis, DynamoDB partitions and SQS?

### Notes
| Resource | Reference ceiling | Real bottleneck |
|---|---|---|
| One Postgres / Aurora instance | 5k–15k read QPS · 1k–5k write TPS | Connection pool, IOPS, row locks on hot accounts |
| One Redis node | 50k–100k ops/s | RAM and hot keys (single-threaded) |
| One DynamoDB partition | 3,000 RCU · 1,000 WCU | Hot partition key |
| SQS | Standard ≈ unlimited · FIFO 300 msg/s (3,000 with batching; more in high-throughput mode) | 256 KB max message (bigger payloads go to S3 + pointer) |

<!-- cornell-row id="row-bn-06" card="true" -->
### Cue
Which AWS costs and FinOps traps earn Staff points?

### Notes
- **S3 Standard ≈ $0.023/GB-month** (1 TB ≈ $23); lifecycle to **Glacier ≈ $0.004/GB**.
- **NAT Gateway ≈ $32/month each + $0.045/GB processed** → trap #1: S3/DynamoDB traffic through NAT instead of a **free VPC Gateway Endpoint**.
- **Cross-AZ transfer $0.01/GB each way** → avoid chatty services across AZs.
- **ALB ≈ $16/month + LCUs** vs. **API Gateway REST ≈ $3.50 per million requests** at high volume.
- **CloudWatch Logs ≈ $0.50/GB ingested** → set retention (30–90 days) and no DEBUG payloads in prod.

<!-- cornell-row id="row-bn-07" card="true" -->
### Cue
State the five unit-economics formulas for a card business.

### Notes
1. **Interchange revenue** = purchase volume × interchange rate (1.5–2.5 %).
2. **Rewards cost** = purchase volume × cashback rate (1–2 %).
3. **Net value of a fraud rule** = fraud prevented − revenue lost to false declines − operating/cloud cost.
4. **Payback (months)** = upfront build cost ÷ net monthly benefit (revenue or savings − monthly opex).
5. **Approval lift** = extra approved volume × interchange rate.

<!-- cornell-row id="row-bn-08" card="true" -->
### Cue
Why is a false decline more expensive than the lost interchange?

### Notes
Blocking a legitimate purchase loses today's interchange **and** risks the customer moving to another card: **churn and lost lifetime value (LTV)**.

So a fraud rule is judged on **fraud prevented vs. false-decline cost vs. operating cost**, and launched in **shadow mode / canary** while you watch the false-positive rate and churn.

<!-- cornell-row id="row-bn-09" card="true" -->
### Cue
Worked example: $500M/month volume, 2 % interchange, $2M/month fraud. A rule stops 30 % of fraud, costs $50K to build and $5K/month to run, with 0.5 % false declines. Launch?

### Notes
- Fraud prevented: 30 % × $2M = **+$600K/month**
- Legit volume blocked: 0.5 % × $500M = $2.5M → interchange lost 2 % × $2.5M = **−$50K/month**
- Opex: **−$5K/month**
- **Net +$545K/month**, payback $50K ÷ $545K ≈ **3 days**

**Yes, behind shadow mode / canary** — if false declines reached 6 %, lost interchange ($600K) would erase the benefit.

<!-- cornell-row id="row-bn-10" card="true" -->
### Cue
Worked example: approval rate from 90 % to 92 % on $100M/month, 2 % interchange. What's it worth?

### Notes
- Extra approved volume: 2 % × $100M = **$2M/month**
- Extra interchange: 2 % × $2M = **$40K/month ($480K/year)**

Plus fewer frustrated customers (retention). Compare against build and run cost to get the payback.

## Summary

Estimate with **10⁵ s per day, 1 KB per record and ×8 for bits**, multiply storage by 2–3×, justify choices with **reference latencies and capacity ceilings**, spot **AWS cost traps** (NAT, cross-AZ, logs), and judge business ideas with **unit economics**: net value, payback and the hidden cost of false declines.
