---
id: agentic-claude-code-playbook
title: "Agentic round: the Claude Code playbook"
category: Agentic (Claude Code)
tags: [agentic, claude-code, human-in-the-loop, codesignal]
created: 2026-12-22
updated: 2026-12-22
---

## Cornell Notes

<!-- cornell-row id="row-ag-01" card="true" -->
### Cue
What is the exact format of the Agentic Technical round?

### Notes
- **60 min live in CodeSignal** with Claude Code, sharing your **full screen** and using the **default model**.
- **2 independent tasks**: one to **build**, one to **diagnose / fix / improve**. Each is **20 min of work + 5 min of technical discussion**.
- **The repo resets between tasks.**

<!-- cornell-row id="row-ag-02" card="true" -->
### Cue
What are they really evaluating in the Agentic round?

### Notes
Whether you act like a **Staff engineer directing a fast but fallible engineer**:
1. **Technical judgment:** you never accept output blindly.
2. **Plan, direct, human-in-the-loop:** inspect the repo and plan before prompting; clear, scoped prompts that don't break existing behavior; verify, test and review every line of the diff.
3. **Claude Code fluency:** shortcuts and commands.
4. **Discussion (5 min):** follow-up improvements and edge cases.

<!-- cornell-row id="row-ag-03" card="true" -->
### Cue
How do you budget the 20 + 5 minutes of each task?

### Notes
| Min | Phase | What you do |
|---|---|---|
| 0–3 | **Inspect** | Read the prompt and `CLAUDE.md`, run the baseline tests, ask 1–2 clarifying questions |
| 3–6 | **Plan** | Plan Mode, `@` the exact files, ask for a scoped plan + edge cases + tests, critique it out loud |
| 6–15 | **Execute** | Small incremental edits; for a bug, failing test first |
| 15–20 | **Verify** | Full test suite, review the diff line by line |
| 20–25 | **Discuss** | Why each change, edge cases covered, production improvements |

<!-- cornell-row id="row-ag-04" card="true" -->
### Cue
Which Claude Code shortcuts are safe to rely on, and how do you confirm the rest?

### Notes
- **`Shift+Tab`**: cycles permission modes (Normal → Accept edits → **Plan Mode**).
- **`Esc`**: interrupts Claude mid-generation.
- **`Esc Esc`**: opens **rewind** to restore code and conversation to an earlier checkpoint.
- **`@file`**: puts an exact file in context.
- **`!command`**: runs a shell command and feeds the output to Claude.
- **`?`** on an empty prompt: shows the available shortcuts.

**Confirm in the first minute with `?`** — the CodeSignal version may differ. `/plan` and `/diff` may not exist; `!git diff` always works.

<!-- cornell-row id="row-ag-05" card="true" -->
### Cue
Why does `!test` not run your tests, and what do you type instead?

### Notes
`!` runs a **shell command**, and `test` is a shell built-in that evaluates an expression and prints nothing. So `!test` "succeeds" silently and proves nothing.

Type the repo's **real** test command, found during inspection in `CLAUDE.md`, `package.json` or `build.gradle`: `!./gradlew test`, `!npm test` or `!pytest`.

<!-- cornell-row id="row-ag-06" card="true" -->
### Cue
When do you use `/clear`, `/compact` and `/context`?

### Notes
- **`/clear`**: wipes the conversation. **Mandatory between task 1 and task 2** so the build task doesn't bias the diagnosis.
- **`/compact [focus]`**: summarizes the conversation keeping what you name, e.g. `/compact keep the root cause and the test plan`.
- **`/context`**: shows what is filling the context window.

Treat context as a **finite resource**: reference exact files with `@` instead of letting Claude scan the whole repo.

<!-- cornell-row id="row-ag-07" card="true" -->
### Cue
Walk through the playbook for the **build** task.

### Notes
1. **Anchor (2 min):** read the structure and `CLAUDE.md`, confirm the baseline is green, clarify requirements, edge cases and non-functionals out loud.
2. **Plan in Plan Mode (5 min):** `@` the exact files and ask for a scoped plan (interfaces, error handling, edge cases, test plan) **without code**. Critique it: unnecessary dependencies, naming, coupling, missed edge cases.
3. **Direct incremental execution (10 min):** domain logic + unit tests first, then the adapter/endpoint. No blind auto-accept on critical changes; `Esc` if it drifts.
4. **Verify and harden (5 min):** full suite with the real command; review the diff for precision, nulls, concurrency, idempotency, PII in logs.

<!-- cornell-row id="row-ag-08" card="true" -->
### Cue
Walk through the playbook for the **diagnose / fix** task.

### Notes
1. **Reproduce with evidence first:** run the tests or reproduce the failure before touching anything. **State your own hypothesis out loud** — never just "fix it".
2. **Diagnose in Plan Mode:** ask Claude to confirm the root cause, side effects and **2 fix options with trade-offs** (tactical fix vs. structural refactor). Pick one and justify it.
3. **Regression test first:** *"Write a minimal failing test that reproduces this exact bug without changing production code."* Watch it **fail for the right reason**.
4. **Minimal safe fix:** apply it, run the full suite green, review the diff for collateral changes.

<!-- cornell-row id="row-ag-09" card="true" -->
### Cue
What makes a prompt "scoped" in this round? Give an example.

### Notes
It names **the files, the behavior to keep, the change, and how to verify it** — and forbids extra work.

> "In `@AuthorizationService.java`, add a per-merchant daily limit. Keep the existing daily-limit behavior unchanged. Add unit tests for exactly-at-limit and over-limit. Don't touch other files. Plan first; no code yet."

Red flag: *"fix all bugs in this repo"*.

<!-- cornell-row id="row-ag-10" card="true" -->
### Cue
What do you check when reviewing the diff as the human in the loop?

### Notes
- **Correctness at the edges:** nulls, boundaries (`>` vs `>=`), empty inputs.
- **Concurrency and idempotency:** races, retries, double effects.
- **Contracts:** no breaking change to APIs, schemas or behavior other callers rely on.
- **Money and precision:** `BigDecimal`/`Decimal`, rounding.
- **Security:** no PII or secrets in logs, inputs validated.
- **Scope creep:** unrequested abstractions or files.

Say it out loud: *"I'm reviewing this diff as a human reviewer before accepting it."*

<!-- cornell-row id="row-ag-11" card="true" -->
### Cue
What signals shine, and what red flags cost the offer, in the Agentic round?

### Notes
| ✅ Staff signal | ❌ Red flag |
|---|---|
| Plan Mode before editing | 10 files edited on auto-accept without reading the plan |
| `@`, `!`, `/clear`, `Esc Esc` used fluently | One-line generic prompt and hoping |
| Catching and correcting Claude's mistake out loud | Defending code you don't understand |
| Failing test before the fix | Trusting *"Done, all fixed!"* without running tests |
| Checking PII, input validation, errors, observability | Only the happy path |

<!-- cornell-row id="row-ag-12" card="true" -->
### Cue
What do you cover in the 5-minute discussion?

### Notes
1. **Why** each change was made — proving you understand every line.
2. **Edge cases** covered, and the ones still open.
3. **What you'd do with more time:** observability (metrics on the new path), performance (load test), security (input validation, PII), and a contract test for consumers.

> "With more time I'd add metrics on this path, a load test at 2–3× peak, and a contract test so consumers can't break."

<!-- cornell-row id="row-ag-13" card="true" -->
### Cue
Give four phrases to narrate your process live.

### Notes
- **Start:** *"Before any edit, I'm switching to Plan Mode and referencing the exact files so we agree on design, edge cases and tests."*
- **Course-correct:** *"I'm pressing Esc — this abstraction isn't needed. Let's constrain it to the clean fix."*
- **Diagnose:** *"My hypothesis is a race condition here. Let's reproduce it with a failing test before changing production code."*
- **Switch task:** *"I'm running /clear so the build task doesn't pollute this diagnosis."*

## Summary

The Agentic round rewards a **tech lead directing a fast, fallible engineer**: inspect and confirm the baseline, **plan in Plan Mode**, prompt narrowly, prove with **real tests** (never `!test`), review every line of the diff, and use the last 5 minutes to show judgment on edge cases and production hardening.
