---
id: sd-fundamentos-escala
title: "Fundamentals: scale, latency and capacity"
category: General Engineering
tags: [system-design, fundamentals, latency, capacity]
created: 2026-12-22
updated: 2026-12-22
---

## Cornell Notes

<!-- cornell-row id="row-fe-01" card="true" -->
### Cue
Why is average latency misleading, and what do you measure instead?

### Notes
The average mixes fast and slow requests and **hides the tail**. Use **percentiles**: p99 = 99 % of requests take this long or less (the boundary of the slowest 1 %).

Example: 95 requests at 100 ms and 5 at 2,100 ms →
- Average = (95×100 + 5×2,100) ÷ 100 = **200 ms** (looks healthy).
- p99 = **2,100 ms** (1 in 20 users waits over 2 s).

<!-- cornell-row id="row-fe-02" card="true" -->
### Cue
What is tail latency amplification?

### Notes
If a page calls **N services in parallel**, it only takes **one** slow call for the whole page to be slow.

With 10 calls and a p99 tail on each: P(at least one slow) = 1 − 0.99¹⁰ ≈ **10 %**. Each service's p99 becomes the page's **p90**.

Defenses: less fan-out, timeouts, *hedged requests*, caching.

<!-- cornell-row id="row-fe-03" card="true" -->
### Cue
State Little's Law and apply it: 200 req/s at 0.5 s, then at 5 s.

### Notes
**Concurrency = throughput × latency** (L = λ × W).

- 200 × 0.5 = **100 concurrent requests** (in flight at the same time, not "per second").
- 200 × 5 = **1,000 concurrent requests**.

If latency goes up 10×, you need 10× the threads, connections and memory **for the same traffic**.

<!-- cornell-row id="row-fe-04" card="true" -->
### Cue
If concurrency jumps from 100 to 1,000, which resource runs out first?

### Notes
**The smallest pool in the chain**, almost never memory:

| Resource | Typical limit |
|---|---|
| Tomcat threads | **200** by default → exhausted first |
| DB pool (HikariCP) | 10–40 |
| Outbound HTTP pool | 20–200 |
| Memory | GBs, later |

Vicious cycle: threads exhausted → queueing → more latency → more concurrency. **Short timeouts** cap how long each request holds a resource.

<!-- cornell-row id="row-fe-05" card="true" -->
### Cue
Which shortcuts do you use for back-of-the-envelope estimation?

### Notes
- One day ≈ **86,400 s ≈ 100K s**. 6 h ≈ **20K s**. 1 h = 3,600 s.
- 1M requests/day ≈ **12 req/s** on average; peak is usually **2–10×** the average.
- One month ≈ **43,200 min** (for SLOs).
- Round aggressively and **state your assumptions out loud**; a well-reasoned approximation beats a precise number you can't explain.

<!-- cornell-row id="row-fe-06" card="true" -->
### Cue
Vertical vs. horizontal scaling: what is each, and what's the autoscaling trap?

### Notes
- **Vertical (scale up):** a bigger machine (16 → 64 CPUs). Simple, but has a ceiling.
- **Horizontal (scale out):** more machines (8 → 30 instances). Requires stateless services.

**Trap:** scaling the app out **multiplies the connections** to a database that doesn't scale (30 × 40 = 1,200 vs. 500). Scale on **latency or queue depth**, with a cap that respects shared resources.

<!-- cornell-row id="row-fe-07" card="true" -->
### Cue
What is a connection pool and what problem does PgBouncer solve?

### Notes
- **Connection pool:** open, reusable connections to the database (opening one is expensive).
- Postgres `max_connections` caps how many it accepts; each connection uses server memory.
- **PgBouncer** (transaction mode): multiplexes **many app connections** over **few real connections**. E.g. 1,200 from the app over 200 real ones.

<!-- cornell-row id="row-fe-08" card="true" -->
### Cue
What is a thundering herd and how do you mitigate it?

### Notes
Many clients do the same thing **at the same instant**: 1M users open the app when "your salary has arrived" lands, or every instance reconnects to the database after a restart.

Mitigation: **jitter** (randomness), **staggered** notifications, caching with *request coalescing*, gradual instance startup.

## Summary

Measure with **percentiles**, not averages. **Little's Law** ties latency to resources: when latency rises, the **smallest pool** runs out first. Scaling the app without protecting shared resources **makes the failure worse**.
