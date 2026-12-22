---
id: ge-alternatives-and-migration
title: "General Engineering: discarded alternatives, migration and testing"
category: General Engineering
tags: [general-engineering, trade-offs, migration, testing, aws]
created: 2026-12-22
updated: 2026-12-22
---

## Cornell Notes

<!-- cornell-row id="row-ge-01" card="true" -->
### Cue
What are the three phases of the General Engineering round and its golden rule?

### Notes
1. **Analysis:** problems and metrics first — ask context, RPS, data volume, RPO/RTO **before** designing.
2. **Solution design:** Staff-level architecture covering trade-offs, operational readiness, resilience, and security & governance.
3. **Migration, testing and quality:** move from the monolith without losing data, with tests and quality gates.

**Golden rule:** for **every technology** you put on the board, have **one discarded alternative and why**. Never "X is better" — always "I chose X over Y because Z".

<!-- cornell-row id="row-ge-02" card="true" -->
### Cue
Edge: why ALB + WAF + CloudFront, and what did you discard?

### Notes
**Chosen:** ALB + WAF + CloudFront.
**Discarded:** API Gateway REST alone, or an NLB.
- ALB gives **weighted routing** for canary/blue-green, L7 path/header routing and lower cost at high volume.
- NLB is L4: no path or header routing.
- **API Gateway wins** when you need usage plans, API keys or per-partner throttling for external consumers.

<!-- cornell-row id="row-ge-03" card="true" -->
### Cue
Compute: why ECS Fargate, and what did you discard?

### Notes
**Chosen:** ECS Fargate (running a modular monolith or a few services).
**Discarded:** AWS Lambda, or self-managed EKS.
- Fargate avoids **cold starts** on a p99 < 150 ms path and keeps stable connection pools to RDS.
- Lambda: Java cold starts of 1–3 s and connection storms against the database (needs RDS Proxy).
- EKS: operational overhead the team can't justify without a real need for the Kubernetes ecosystem.

<!-- cornell-row id="row-ge-04" card="true" -->
### Cue
Core database: why Aurora PostgreSQL Multi-AZ, and what did you discard?

### Notes
**Chosen:** Aurora PostgreSQL Multi-AZ.
**Discarded:** DynamoDB.
- Aurora gives **local ACID transactions** across entities (account + outbox in one commit, `SELECT … FOR UPDATE`) and flexible queries.
- DynamoDB wins for **massive key-value scale with < 10 ms latency**, but makes multi-entity transactions and ad-hoc queries harder.

<!-- cornell-row id="row-ge-05" card="true" -->
### Cue
Cache and rate limiting: why Redis/Valkey, and what did you discard?

### Notes
**Chosen:** ElastiCache Redis / Valkey.
**Discarded:** Memcached (or DynamoDB DAX).
- Redis has **atomic data structures** (sorted sets, Lua scripts for a sliding-window rate limiter) plus replication and persistence.
- Memcached has no replication and no advanced structures; DAX only accelerates DynamoDB reads.

<!-- cornell-row id="row-ge-06" card="true" -->
### Cue
Async messaging: why SQS/SNS/EventBridge, and when would Kafka (MSK) win instead?

### Notes
**Chosen:** SQS + SNS / EventBridge.
**Discarded:** Amazon MSK (Kafka).
- SQS/EventBridge are **serverless** (no brokers or partitions to run) with native DLQs.
- **Kafka wins** only when you need **event replay** for multiple consumers, **strict ordering per partition** above ~10k msg/s, or streaming analytics.

<!-- cornell-row id="row-ge-07" card="true" -->
### Cue
Secrets: why Secrets Manager + KMS, and what did you discard?

### Notes
**Chosen:** AWS Secrets Manager + KMS customer-managed keys.
**Discarded:** environment variables, or standard Parameter Store.
- Secrets Manager gives **automatic rotation** (including RDS credentials), CloudTrail audit and KMS encryption — the well-managed standard.
- Env vars are readable by anyone with deploy access and never rotate.

<!-- cornell-row id="row-ge-08" card="true" -->
### Cue
Initial architecture: modular monolith or microservices — and what is your real anchor?

### Notes
**Chosen:** modular monolith (Spring Modulith) for low traffic and a small team.
**Discarded:** premature microservices.

Split into services only with **stable domain boundaries**, **different SLAs** (150 ms sync vs. 5 s async) or **independent teams**.

Anchor: at Walmart, **15 microservices serving ~250 users at 0.001 RPS** — the consolidation proposal was **15 → 1** (−93 % services and pipelines).

<!-- cornell-row id="row-ge-09" card="true" -->
### Cue
How do you migrate code and traffic from a monolith with zero downtime?

### Notes
1. **Strangler fig behind a router** (API Gateway / ALB): intercept routes by path or header (`/v2/...`) without changing clients.
2. **Anti-corruption layer:** translate at the new service's edge so legacy models and bugs don't leak into the new bounded context.
3. **Shadow traffic (dark launch):** mirror real traffic **asynchronously** to the new service in dry-run (no external side effects) and diff responses and latency.
4. **Progressive cutover:** canary + feature flags, 1 % → 5 % → 25 % → 100 %, watching 5xx, p99 and business approval rate per target group, with **automatic rollback in < 2 min**.

<!-- cornell-row id="row-ge-10" card="true" -->
### Cue
How do you migrate the data without losing any? (expand and contract)

### Notes
1. **Expand:** add new tables/columns as **nullable** without breaking v1 (Liquibase/Flyway).
2. **Propagate writes:** CDC (Debezium / AWS DMS) to avoid touching fragile legacy code, or a transactional outbox.
3. **Backfill history** in small throttled batches with **idempotent upserts** (`ON CONFLICT`) so production IOPS aren't saturated.
4. **Continuous reconciliation:** counts, checksums and balances old vs. new until **0 % drift for consecutive days**.
5. **Switch reads, then writes:** shadow reads to verify parity, then cut writes and make the new store the **source of truth**.
6. **Contract:** drop old tables and code **only after** a safe stabilization window.

<!-- cornell-row id="row-ge-11" card="true" -->
### Cue
What testing strategy do you propose for the migration?

### Notes
- **Unit + domain tests** (< 100 ms) plus **ArchUnit** fitness functions for boundaries.
- **Contract tests** (Pact / OpenAPI schema): no breaking changes while monolith and new service coexist.
- **Integration tests with Testcontainers** (Postgres / LocalStack): migrations, `SELECT FOR UPDATE` locks, idempotency, outbox.
- **Load and chaos before cutover:** 2–3× peak, a downstream or AZ failure, and confirm alarms and automatic rollback fire.

<!-- cornell-row id="row-ge-12" card="true" -->
### Cue
Which quality gates belong in CI/CD for a well-managed migration?

### Notes
- **Coverage** thresholds (JaCoCo).
- **Static analysis and security** (SonarQube / SAST).
- **Verified migrations** (Liquibase/Flyway run against a real database).
- **No secrets in the repo** (secret scanning).
- Track **DORA**: deployment frequency, lead time, change failure rate and MTTR — the evidence that the migration made delivery better, not just different.

<!-- cornell-row id="row-ge-13" card="true" -->
### Cue
What is your Phase 2 checklist before moving on to migration?

### Notes
- **Failure modes:** an AZ goes down, replication lag, a full connection pool, a downstream taking 10 s → circuit breaker + timeout + bulkhead + graceful degradation.
- **Observability:** 4 golden signals + business metrics + distributed tracing with a `traceId`.
- **Security:** VPC in 3 tiers (public / private app / isolated data), security-group chaining, VPC endpoints / PrivateLink, zero trust, no PII/PAN in logs.

## Summary

In General Engineering, **analyze before designing**, defend every technology with **one discarded alternative**, and make migration **reversible and lossless**: strangler + ACL + shadow + canary for traffic, **expand and contract with CDC, backfill and reconciliation** for data, and contract tests, Testcontainers and load/chaos tests as proof.
