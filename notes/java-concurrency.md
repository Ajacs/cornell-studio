---
id: java-concurrency
title: "Java concurrency: threads, races, CompletableFuture and virtual threads"
category: Business Case
tags: [java, concurrency, virtual-threads, code-review]
created: 2026-12-22
updated: 2026-12-22
---

## Cornell Notes

<!-- cornell-row id="row-jc-01" card="true" -->
### Cue
What is a race condition, and what are its two classic shapes?

### Notes
Two threads touch shared state and the result depends on who runs first.
- **Read-modify-write:** `count++` is read → add → write; two threads can read the same value and one update is lost.
- **Check-then-act:** `if (spent + amount <= limit) spent += amount;` — both threads pass the check before either writes, and the limit is exceeded.

Fix: make the check and the change **one atomic step** (`ConcurrentHashMap.compute`, `AtomicLong`, a lock, or a conditional `UPDATE` in the database).

<!-- cornell-row id="row-jc-02" card="true" -->
### Cue
`volatile` vs. `AtomicLong` vs. `synchronized`: what does each guarantee?

### Notes
- **`volatile`:** **visibility** — every thread sees the latest write. **Not atomicity**: `volatile long count; count++` still loses updates.
- **`AtomicLong` / `AtomicReference`:** atomic single-variable operations (`incrementAndGet`, `compareAndSet`) without locks.
- **`synchronized` / `ReentrantLock`:** mutual exclusion for a block touching several fields; `ReentrantLock` adds `tryLock` with timeout and fairness.

<!-- cornell-row id="row-jc-03" card="true" -->
### Cue
Why is `HashMap` dangerous across threads, and how do you update a `ConcurrentHashMap` safely?

### Notes
`HashMap` is not thread-safe: concurrent `put`s can lose entries or corrupt the structure. `ConcurrentHashMap` is safe for individual operations, but **`get` then `put` is still a check-then-act race**.

Use the atomic methods:
```java
spent.merge(cardId, amount, Long::sum);              // atomic add
spent.compute(cardId, (k, v) -> v == null ? amount : v + amount);
```

<!-- cornell-row id="row-jc-04" card="true" -->
### Cue
What is a deadlock, and how do you prevent it?

### Notes
Two threads each hold a lock the other needs, and both wait forever. Transfer A→B locks A then B; transfer B→A locks B then A.

Prevention: **always acquire locks in the same global order** (e.g. by account id), use `tryLock` with a timeout, keep locked sections small, and never call external services while holding a lock.

<!-- cornell-row id="row-jc-05" card="true" -->
### Cue
How do you size a thread pool for CPU-bound vs. I/O-bound work?

### Notes
- **CPU-bound** (calculations): about the number of cores — more threads only add context switching.
- **I/O-bound** (HTTP, database): many more threads, because most of them are waiting. Rule of thumb: threads ≈ cores × (1 + wait time ÷ compute time).

And remember the downstream: 200 threads calling a database with a pool of 40 connections means 160 threads waiting on the pool.

<!-- cornell-row id="row-jc-06" card="true" -->
### Cue
What is the classic `CompletableFuture.supplyAsync` pitfall?

### Notes
Without an executor argument it runs on the **common ForkJoinPool**, sized for CPU work (cores − 1). Put blocking calls (HTTP, JDBC) there and you starve every other user of the common pool, including parallel streams.

Fix: pass your own executor (or a virtual-thread executor), add timeouts with `orTimeout` / `completeOnTimeout`, and handle failures with `exceptionally` / `handle`.

<!-- cornell-row id="row-jc-07" card="true" -->
### Cue
What are virtual threads (Java 21), and when do they help?

### Notes
Lightweight threads managed by the JVM and mounted on a few **carrier threads**. When a virtual thread blocks on I/O, it is unmounted and the carrier runs another one, so you can have hundreds of thousands of them.

**They help with I/O-bound, thread-per-request code** (calling a bank, a database): simple blocking style with the scalability of async code. **They don't make CPU-bound work faster.**

```java
try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    executor.submit(() -> bankClient.pay(instruction));
}
```

<!-- cornell-row id="row-jc-08" card="true" -->
### Cue
What are the pitfalls of virtual threads?

### Notes
- **Don't pool them:** create one per task; pools exist for expensive threads.
- **Limit the downstream, not the threads:** a `Semaphore` caps calls to the bank or the database pool; 100,000 virtual threads can still overwhelm 150 TPS or 40 connections.
- **Pinning:** up to Java 23, blocking inside `synchronized` pins the carrier thread (fixed in Java 24); prefer `ReentrantLock` around blocking calls.
- **`ThreadLocal`:** with millions of threads, heavy thread-locals cost memory.

<!-- cornell-row id="row-jc-09" card="true" -->
### Cue
How do you enable virtual threads in Spring Boot, and what do you watch afterward?

### Notes
Spring Boot 3.2+ on Java 21: `spring.threads.virtual.enabled=true` — Tomcat and `@Async` tasks run on virtual threads.

Then watch the **real limits**: the database connection pool (HikariCP), rate limits of external APIs and memory. The 200-thread ceiling disappears, so the next bottleneck shows up sooner.

<!-- cornell-row id="row-jc-10" card="true" -->
### Cue
Your in-memory lock works in tests but the limit is exceeded in production. Why?

### Notes
`synchronized`, `AtomicLong` and `ConcurrentHashMap` only protect **one JVM**. With 3 instances behind a load balancer, each has its own counter, so each approves up to the limit.

Shared limits need a shared source of truth: a conditional `UPDATE … WHERE spent + :amount <= limit` in the database, a unique constraint, or an atomic operation in Redis.

## Summary

Concurrency bugs come from **shared state changed in more than one step**. Make check-and-change atomic, know what `volatile`, atomics and locks guarantee, keep blocking calls off the common pool, use **virtual threads for I/O-bound work while limiting the downstream**, and remember that in-JVM locks don't protect a limit across instances.
