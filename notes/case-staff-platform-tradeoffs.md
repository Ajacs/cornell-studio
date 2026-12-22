---
id: case-staff-platform-tradeoffs
title: "Staff Case Interview: Build vs Buy vs Innersource and ROI"
category: Business Case
tags: [capital-one, case, roi, innersource, well-managed]
created: 2026-12-18
updated: 2026-12-22
---

## Cornell Notes

<!-- cornell-row id="row-cs1" card="true" -->
### Cue
How do you structure an "answer-first" response in Capital One's case interview at Staff level?

### Notes
Use a framework in **5 clear blocks** (ask for 1–2 minutes to structure before you speak):
1. **Clarify the goal and constraints:** business KPI, timeline, regulation/compliance, existing teams.
2. **Break the problem down:** revenue/value, total cost (**TCO** = development + cloud + maintenance + onboarding), operational risks.
3. **Evaluate the options with numbers:** state explicit assumptions and quickly compute **break-even / ROI**.
4. **Direct recommendation:** pick one clear option (no hedging) and explain why it wins over a 12–24 month horizon.
5. **Adoption plan and mitigations:** a measurable pilot, success metrics, a rollback plan and how you'll get buy-in from teams and executives.

<!-- cornell-row id="row-cs2" card="true" -->
### Cue
Which criteria does a Staff engineer use to decide between build, buy or innersource?

### Notes
- **Buy (SaaS / vendor):** when it is NOT a core business differentiator, you need fast time-to-market and the vendor meets Capital One's compliance and security bar (evaluate vendor lock-in and cost at scale).
- **Innersource (reuse or extend an internal platform):** the preferred option when a capability already exists at 70–80 % in another area — it avoids duplication, raises **well-managed** standards and speeds up the whole organization.
- **Build (your own):** when it is a direct competitive advantage (e.g. the core customer experience or a decision engine) or needs integrations and latencies no vendor can meet.

<!-- cornell-row id="row-cs3" card="true" -->
### Cue
How do you quickly compute the ROI of a platform investment or technical migration to convince executives?

### Notes
Always translate technical metrics into **business impact and hours/cost**:

```text
Annual savings = (Hours saved per dev per week × 50 × #devs × cost per hour)
               + (Annual AWS cloud savings)
               + (Incidents avoided × cost per incident)
               + (Incremental revenue from higher conversion / lower latency)

Payback (months) = Upfront migration cost / (Net annual savings / 12)
```

> **Staff tip:** always mention the **opportunity cost** (which product features slip if 6 engineers migrate for 2 quarters) and propose incremental delivery to capture value from month 1.

## Summary

In Capital One's case at Staff level, show **business judgment + technical rigor**: quantify **TCO and payback**, favor **innersourcing and incremental delivery**, and always close with mitigated risks and success metrics.
