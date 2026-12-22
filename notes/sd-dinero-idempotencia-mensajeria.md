---
id: sd-dinero-idempotencia-mensajeria
title: "Money, idempotency and messaging (outbox)"
category: General Engineering
tags: [system-design, ledger, idempotency, outbox, kafka]
created: 2026-12-22
updated: 2026-12-22
---

## Cornell Notes

<!-- cornell-row id="row-dm-01" card="true" -->
### Cue
What is a double-entry ledger and why does it eliminate balance drift?

### Notes
Every movement is a **journal entry** whose lines **sum to zero**: a $500 advance → −500 on Tandem's account, +500 on the employee's. It's **append-only**: a mistake is fixed with a reversing entry, never with an `UPDATE`.

The balance is **derived** from the journal (materialized in the same transaction, with a version).

**Drift today:** `balance` is updated and the history is written separately; with timeouts, one gets written and the other doesn't. Double-entry makes that **impossible by construction**.

<!-- cornell-row id="row-dm-02" card="true" -->
### Cue
What are holds, captures and reconciliation?

### Notes
- **Hold:** reserve the funds before moving them, so nothing overdraws while the bank responds.
- **Capture:** the bank confirms → the hold becomes final. **Release:** the bank rejects → the hold is dropped.
- **Reconciliation:** match the ledger against the bank's **settlement file** (T+0 / T+1). Every mismatch gets an owner and a ticket.

<!-- cornell-row id="row-dm-03" card="true" -->
### Cue
An advance's response gets lost and the app retries. Walk through how you prevent two advances.

### Notes
1. The client generates an **`Idempotency-Key`** (one UUID per intent) and resends the same one on every retry.
2. The server **inserts the key first** with status `IN_PROGRESS` and a **`UNIQUE`** constraint: only one request wins.
3. The loser gets a **409** (still processing) or waits for the result.
4. The result is stored **in the same transaction** as the effect (the debit).
5. Later retries get **the same stored response**.
6. Check a **request fingerprint** (type + payload): same key with a different payload → error.
7. Give the key a **TTL** (e.g. 24 h).

<!-- cornell-row id="row-dm-04" card="true" -->
### Cue
What is a deterministic ID and what is it for in a payroll run?

### Notes
An ID **computed from the data itself**, so it always comes out the same:

`hash(employer_id, payroll_run_id, employee_id, period)`

If the employer uploads the file twice, it produces the **same ID** and the `UNIQUE` constraint rejects the duplicate. That ID travels to the bank as the **reference**.

<!-- cornell-row id="row-dm-05" card="true" -->
### Cue
At-most-once, at-least-once and exactly-once: what does each mean?

### Notes
- **At-most-once:** delivered once or not at all; can be lost (a marketing notification).
- **At-least-once:** delivered one or more times; can be duplicated (most queues).
- **Exactly-once:** in practice it's **at-least-once + an idempotent consumer**.

<!-- cornell-row id="row-dm-06" card="true" -->
### Cue
Your queue is at-least-once. How do you write the payment consumer?

### Notes
- **Deduplicate on a stable ID** (`eventId` or the payment instruction ID).
- Record "already processed" **in the same transaction** as the side effect.
- **Commit the offset after processing**, not before (before = at-most-once: if the pod dies, the message is lost).
- Don't assume ordering across partitions.

In Grumy: `EventIdempotencyGuard` + an `eventId` on every `DomainEvent`.

<!-- cornell-row id="row-dm-07" card="true" -->
### Cue
`repository.save(entry); kafkaTemplate.send(event);` — what can go wrong? (dual write)

### Notes
No transaction spans Postgres **and** Kafka:

- **A. Saved, event lost:** the pod dies between the two steps → the payout exists in the ledger but nobody sends it to the bank.
- **B. Published, database rolls back:** inside `@Transactional` the `send` happens before the commit → an event for a payout **that doesn't exist** → money paid out with no record (**drift**). Worse than A.
- **C. Silent failure:** `send()` is asynchronous and returns a `Future` nobody checks.

<!-- cornell-row id="row-dm-08" card="true" -->
### Cue
How does the Transactional Outbox pattern work?

### Notes
**Don't write to two systems: write two things to the same system, in the same transaction.**

```java
@Transactional
public void recordPayout(...) {
    ledgerRepository.save(entry);
    outboxRepository.save(new OutboxEvent(UUID.randomUUID(), "payouts", toJson(event)));
}
```
A **relay** reads the `outbox` table and publishes to Kafka:
- **Polling publisher:** `SELECT … WHERE status = 'PENDING' FOR UPDATE SKIP LOCKED`. Simple.
- **CDC / transaction log tailing (Debezium):** reads the Postgres WAL. Lower latency, more infrastructure.

The relay is **at-least-once** → consumers must be idempotent.

<!-- cornell-row id="row-dm-09" card="true" -->
### Cue
Where is the outbox in Grumy, and how would you describe it in an interview?

### Notes
Spring Modulith's **Event Publication Registry**: `registerEvent()` stores the event in `event_publication` **in the same transaction**; `@ApplicationModuleListener`s consume it afterward; incomplete publications are resubmitted every 10 min.

> "I implemented it with Spring Modulith's publication registry, which is an outbox. The trade-off was at-least-once delivery, so I made every listener idempotent with an `eventId` and a deduplication guard."

<!-- cornell-row id="row-dm-10" card="true" -->
### Cue
What are a DLQ and a poison message?

### Notes
- **Poison message:** a message that **always** fails (malformed record, invalid bank account). Retried forever, it **blocks the partition**.
- **DLQ (Dead Letter Queue):** after N attempts, the message is moved aside for manual review with a runbook; everything else keeps flowing.

<!-- cornell-row id="row-dm-11" card="true" -->
### Cue
Event sourcing and CQRS: what are they, and where would you use them (and not)?

### Notes
- **Event sourcing:** state is rebuilt from the sequence of events (balance = sum of the journal).
- **CQRS:** separate write and read models (the ledger writes; a Redis projection serves balances).

Use them **where auditability and replay are worth the cost** (money). Not for configuration or catalogs: they add complexity with no benefit.

## Summary

Model money with **append-only double-entry** and holds. Idempotency is **end-to-end** (client key, deterministic ID, `UNIQUE`, no blind retry of `UNKNOWN`). Never **dual write**: use an **outbox** and idempotent consumers, because all real-world delivery is at-least-once.
