---
id: coding-staff-craft-and-patterns
title: "Coding & Craft (TypeScript): concurrency, patterns and code review"
category: Business Case
tags: [typescript, concurrency, algorithms, code-review, testing]
created: 2026-12-18
updated: 2026-12-22
---

## Cornell Notes

<!-- cornell-row id="row-cc1" card="true" -->
### Cue
How do you show Staff level during a live coding round in TypeScript / JavaScript?

### Notes
1. **Before typing (3–5 min):** clarify contracts, input/output types, expected scale, error handling and edge cases.
2. **Modular design:** small pure functions with descriptive names and explicit types instead of one monolithic block.
3. **Talk about trade-offs:** explain the complexity `O(t)` / `O(m)` and why you chose that data structure (e.g. `Map` vs. a plain object, `Set`, sliding window).
4. **Professional close:** mentally run 3–4 test cases (empty, duplicates, limits, async errors) and say what you'd add in production (metrics, timeouts, rate limits).

<!-- cornell-row id="row-cc2" card="true" -->
### Cue
How do you implement an async task runner with a concurrency limit (very common in JS/TS interviews)?

### Notes
```ts title="mapWithConcurrency.ts"
export async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  if (limit <= 0) throw new RangeError('limit must be > 0');
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  async function runWorker() {
    while (nextIndex < items.length) {
      const current = nextIndex++;
      results[current] = await worker(items[current], current);
    }
  }

  const poolSize = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: poolSize }, () => runWorker()));
  return results;
}
```

- **Time:** driven by the `worker`, with at most `limit` promises active at once.
- **Advantage:** keeps the **original order** in `results` and avoids saturating downstream APIs or database connections.

<!-- cornell-row id="row-cc3" card="true" -->
### Cue
What does an interviewer look for when the technical round includes code review / refactoring of existing code?

### Notes
Prioritize your findings in **3 levels** (don't get stuck on style nitpicks):
1. **Correctness and risk (P0):** race conditions, memory/listener leaks, numeric precision bugs in money amounts (use integer cents instead of floats), XSS/injection, missing validation or error handling.
2. **Architecture and scalability (P1):** tight coupling to external APIs, N+1 calls, unnecessary re-renders in React/Vue, missing idempotency or timeouts.
3. **Maintainability and testing (P2):** functions with too many responsibilities, weak typing (`any`), no tests on error paths — always giving **constructive, empathetic** feedback.

## Summary

In Staff-level coding, solving the algorithm is only the baseline: you stand out with **structured clarification, clean typed code, control of concurrency and edge cases** and **production judgment** in your comments.
