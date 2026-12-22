---
id: sd-resiliencia-kubernetes-kafka
title: "Resilience: retries, breakers, probes and rebalances"
category: General Engineering
tags: [system-design, resilience, kubernetes, kafka, circuit-breaker]
created: 2026-12-22
updated: 2026-12-22
---

## Cornell Notes

<!-- cornell-row id="row-rs-01" card="true" -->
### Cue
The bank fails 60 % of calls and you have 3 retries. Why do retries make it worse?

### Notes
They **multiply the load** on a system that's already failing:
1 + 0.6 + 0.36 + 0.216 ≈ **2.2×** the original load.

With **layered** retries (app 3 × server 3 × HTTP client 3): up to **27 calls** per user tap.

Each retry also **holds a thread and a connection** (Little's Law). More load → more failures → more retries: a **retry storm**.

<!-- cornell-row id="row-rs-02" card="true" -->
### Cue
What are the rules for retrying safely?

### Notes
- Only **idempotent** operations.
- **Exponential backoff with jitter** (1 s, 2 s, 4 s… ± random).
- Retry at **a single layer**.
- **Retry budget:** e.g. at most 10 % of traffic may be retries.
- Always pair with a **circuit breaker**.
- A timeout on an operation with side effects → **`UNKNOWN`** state, not a blind retry.

<!-- cornell-row id="row-rs-03" card="true" -->
### Cue
Explain the three states of a circuit breaker.

### Notes
| State | Behavior | Transition |
|---|---|---|
| **Closed** | Lets calls through, counts errors | Error rate > threshold (e.g. 50 % in 10 s) → Open |
| **Open** | **Doesn't call**: fails fast or uses a fallback | After a wait (e.g. 30 s) → Half-open |
| **Half-open** | Lets a few trial calls through | Success → Closed; failure → Open |

Value: **fails fast** (frees resources), **gives the failing service room to recover** and enables a **fallback** (the payout stays queued). In Java: **Resilience4j**.

<!-- cornell-row id="row-rs-04" card="true" -->
### Cue
What is a bulkhead and how does it apply to Tandem?

### Notes
Isolating resources so one failure can't sink everything (like a ship's compartments).

In Tandem: **separate connection pools and instances** for the app, the batch and the back-office. Without bulkheads, the batch exhausted the connections and **took down the employer dashboard and the back-office**.

<!-- cornell-row id="row-rs-05" card="true" -->
### Cue
Rate limiting vs. throttling, and how does a global token bucket work?

### Notes
- **Rate limiting:** cap what you **accept** (10 req/min per user, per tenant).
- **Throttling:** slow down what you **send** to someone who can't take more (140/s to the bank even with 300/s pending).
- **Token bucket:** a bucket refills with tokens at a fixed rate; each request spends one.

**It must be global:** with 30 instances and a local 150/s limiter each, you send 4,500 TPS. Use Redis or a **single consumer per partition** that sets the pace.

<!-- cornell-row id="row-rs-06" card="true" -->
### Cue
What is load shedding, and in what order do you degrade Tandem?

### Notes
Dropping **low-priority** work under overload to protect what's critical (graceful degradation):

1. Turn off banners, recommendations and analytics.
2. Summarized history or served from cache.
3. Balance shown with "updated X s ago".
4. New advances queued with "processing".
5. **Never degraded:** ledger correctness and payroll disbursement.

<!-- cornell-row id="row-rs-07" card="true" -->
### Cue
What is a cascading failure with a positive feedback loop? (Tandem example)

### Notes
One failure triggers others, and **the symptom makes the cause worse**:

1. The database slows down → requests pile up → CPU rises.
2. Autoscaling **adds instances** → **more connections** to a database with no headroom.
3. `/health` queries the database and fails → the load balancer **kills healthy instances**.
4. Their traffic shifts to the survivors → they saturate → back to step 1.

<!-- cornell-row id="row-rs-08" card="true" -->
### Cue
Startup, liveness and readiness probes in Kubernetes: what does each ask and what happens when it fails?

### Notes
| Probe | Question | On failure |
|---|---|---|
| **Startup** | Has it finished starting? | Keeps waiting; restarts if the deadline passes |
| **Liveness** | Is the process alive or stuck? | **Restarts the container** |
| **Readiness** | Can it serve traffic right now? | **Removes it from the Service**, no restart |

**Rule:** liveness checks **only the process itself**; never external dependencies. Spring Boot already splits `/actuator/health/liveness` and `/actuator/health/readiness`.

<!-- cornell-row id="row-rs-09" card="true" -->
### Cue
Your `/health` runs `SELECT 1` and the database gets slow. What happens?

### Notes
1. `SELECT 1` exceeds the probe timeout on **every** instance at once (they share the database).
2. If it's the liveness probe, Kubernetes **restarts** them all; the JVM takes time to start and serves nothing.
3. The survivors get all the traffic and fail too.
4. On startup, they all open their pools **at the same time** (thundering herd) against the slow database.

A "slow" problem became an outage, **and you caused it**: restarting the app doesn't fix the database.

<!-- cornell-row id="row-rs-10" card="true" -->
### Cue
What is graceful shutdown in Kubernetes?

### Notes
Kubernetes sends **`SIGTERM`** and waits `terminationGracePeriodSeconds` (30 s by default) before killing the pod.

In that window the app must: stop accepting new work, **finish in-flight work**, commit offsets and close connections. Without it, **every deploy cuts requests** in half.

<!-- cornell-row id="row-rs-11" card="true" -->
### Cue
What are a consumer group and a rebalance in Kafka?

### Notes
- **Consumer group:** several pods read a topic and Kafka **assigns partitions** among them; each partition is read by a single consumer in the group.
- **Rebalance:** when a consumer joins or leaves, Kafka **reassigns** partitions; meanwhile, the affected consumers **stop processing**.

<!-- cornell-row id="row-rs-12" card="true" -->
### Cue
How does `max.poll.interval.ms` cause duplicate payouts at Tandem?

### Notes
Kafka requires `poll()` to be called again within **5 min** (default); otherwise it kicks the consumer out of the group.

A worker with `max.poll.records = 500` × 8 s per payout = **4,000 s** > 300 s → leaves the group → **rebalance** → another consumer takes the partition and **reprocesses uncommitted messages** → **duplicates** if not idempotent. The original rejoins → another rebalance: a **rebalance storm**.

<!-- cornell-row id="row-rs-13" card="true" -->
### Cue
How do you defend against rebalance storms?

### Notes
- **Low** `max.poll.records`, so each batch finishes in time.
- Slow calls **off the poll thread**, or with short timeouts.
- `CooperativeStickyAssignor`: **incremental** rebalances.
- **Static membership** (`group.instance.id`): a pod that restarts quickly doesn't trigger a rebalance.
- Consumer liveness = "the consumer thread is alive", not "Kafka responds" or "no lag".
- **Idempotent consumers, always.**

## Summary

Retries **multiply load**: use backoff, jitter, a budget, a single layer and a circuit breaker. Isolate with **bulkheads**, pace outbound calls with a **global token bucket** and degrade by priority. Liveness **never** depends on the database; in Kafka, slow processing = rebalances = duplicates.
