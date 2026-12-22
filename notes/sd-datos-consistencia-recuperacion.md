---
id: sd-datos-consistencia-recuperacion
title: "Data: replication, consistency and recovery"
category: General Engineering
tags: [system-design, data, consistency, replication, rpo-rto]
created: 2026-12-22
updated: 2026-12-22
---

## Cornell Notes

<!-- cornell-row id="row-dc-01" card="true" -->
### Cue
Synchronous vs. asynchronous replication: what does each guarantee and what does it cost?

### Notes
- **Synchronous:** the primary waits for the replica to acknowledge before committing. **No data loss** (RPO 0), but adds latency to every write.
- **Asynchronous:** the primary commits without waiting. Fast, but **can lose the last writes** if the primary dies.

**Hidden trade-off:** with a single synchronous replica, if the replica goes down, **the primary stops accepting writes**. Fix: two replicas and wait for either (`synchronous_standby_names = 'ANY 1 (r1, r2)'`).

<!-- cornell-row id="row-dc-02" card="true" -->
### Cue
Why can the balance screen use eventual consistency while the advance check can't? Give the example.

### Notes
Showing a stale balance **confuses** the user but moves no money. Deciding on stale data **does** move money.

Example: balance $1,000 → $800 advance on the primary ($200 left) → 2 s later another $800 request checked against a **lagging replica** that still says $1,000 → approved → balance **−$600**.

**Rule:** never decide a debit by reading from a replica or the cache.

<!-- cornell-row id="row-dc-03" card="true" -->
### Cue
Even reading from the primary, how do you stop two concurrent advances from overdrawing?

### Notes
The check and the debit must be **atomic**; otherwise both requests read $1,000 before either one writes.

```sql
UPDATE wallet SET available = available - 800
WHERE id = ? AND available >= 800;   -- 0 rows affected = insufficient funds
```
Alternatives: `SELECT … FOR UPDATE` or optimistic concurrency control with a version column.

<!-- cornell-row id="row-dc-04" card="true" -->
### Cue
What is read-your-writes consistency and how do you implement it with replicas?

### Notes
A guarantee that **you** see your own changes immediately, even if others see them later.

Implementation: after a write, the client keeps a **version token** (or timestamp). If the replica or projection is behind that token, read from the primary. E.g. you requested an advance and your balance already reflects it.

<!-- cornell-row id="row-dc-05" card="true" -->
### Cue
"We can be down for 30 minutes, but we can't lose a single confirmed payout." What are the RPO and RTO, and what does each imply?

### Notes
- **RPO = 0** → **synchronous** replication.
- **RTO = 30 min** → doesn't require automatic failover, but **does** require a replica ready to be promoted (restoring 3.5 TB from backup takes hours) and a **tested failover**. A plan that's never been rehearsed doesn't count as an RTO.

<!-- cornell-row id="row-dc-06" card="true" -->
### Cue
Multi-AZ vs. multi-region, active-active vs. active-passive: what would you pick for a ledger?

### Notes
- **Multi-AZ:** independent data centers in the same region; low latency → synchronous replication is viable.
- **Multi-region:** survives losing a region; synchronous replication across regions costs a lot of latency.
- **Active-active:** several regions accept writes → conflicts on balances (unacceptable for money).
- **Active-passive:** one region serves traffic, the other stands by.

**For a ledger:** synchronous multi-AZ (RPO 0) + asynchronous active-passive DR (RPO of seconds, documented) + reconciliation as a compensating control.

<!-- cornell-row id="row-dc-07" card="true" -->
### Cue
What does the CAP theorem say, and what does a ledger choose?

### Notes
During a network **partition**, you choose between **consistency** (reject operations) and **availability** (accept them even if they may diverge).

A ledger chooses **consistency**: better to reject an advance than to grant one without funds. The balance screen can choose **availability** (show a stale value with a notice).

<!-- cornell-row id="row-dc-08" card="true" -->
### Cue
How do you handle 10-year retention of transactions without the database growing out of control?

### Notes
- **Partition** the journal by month (`journal_2026_12`…): queries and maintenance per partition.
- **Cold storage archiving:** old partitions go to object storage in an immutable, columnar format.
- Recent queries hit Postgres; historical audits hit the archive.

## Summary

Consistency is chosen **per operation**: strong and atomic to **decide** on money, eventual to **display**. RPO drives the **replication strategy**; RTO drives **how ready and tested** recovery is.
