---
id: sd-seguridad-gobierno
title: "Security and governance: zero trust, least privilege and secrets"
category: General Engineering
tags: [system-design, security, zero-trust, secrets, audit]
created: 2026-12-22
updated: 2026-12-22
---

## Cornell Notes

<!-- cornell-row id="row-sg-01" card="true" -->
### Cue
What is zero trust and how do you implement it between services?

### Notes
**Trust nothing just because it's "inside" the network**: every call is authenticated and authorized.

- **mTLS** between services: client and server verify each other with certificates.
- **Workload identity** (SPIFFE or a service mesh: Istio, Linkerd): "I am `payment-orchestrator` in production".
- Authorization **per service and per action**: only the orchestrator can ask to "capture"; the back-office is read-only.

<!-- cornell-row id="row-sg-02" card="true" -->
### Cue
How do you apply least privilege to the database and to humans?

### Notes
**Services:** one database user **per service**, with minimal grants. The ledger journal is `INSERT`-only; nobody has `UPDATE` or `DELETE`.

**Humans:** no production write access by default.
- **Just-in-time (JIT) access:** temporary, approved by someone else, auto-expiring, session recorded.
- **Break-glass:** emergency access that is audited and reviewed afterward.

<!-- cornell-row id="row-sg-03" card="true" -->
### Cue
What is maker-checker and where would you put it in a payroll system?

### Notes
**One person prepares, another approves** (four-eyes principle).

In payroll: approving the **payroll run** before it's paid, **manual adjustments** to the ledger and **changing destination accounts** (a classic insider-fraud vector).

<!-- cornell-row id="row-sg-04" card="true" -->
### Cue
How should bank credentials be stored and rotated?

### Notes
- Out of environment variables: **Vault or KMS**.
- Bank keys and certificates in an **HSM or KMS**: never leave in plaintext; signing happens inside.
- **Dynamic database credentials** with short lifetimes (1 h).
- **Automatic rotation** (e.g. every 90 days), tested in staging.
- **Secret scanning** in CI and in git history.

<!-- cornell-row id="row-sg-05" card="true" -->
### Cue
How do you protect sensitive data such as bank account numbers?

### Notes
- **Tokenization:** store `tok_8f2a…`; the real value lives in a separate vault with minimal access.
- **Field-level encryption** on top of disk encryption at rest.
- **Data residency** per country with cells when the law requires it.

<!-- cornell-row id="row-sg-06" card="true" -->
### Cue
What is a WORM audit log and what is it for?

### Notes
**Write Once, Read Many:** written once and **nobody can modify it**, not even an administrator. It records who moved money, who approved and who accessed what.

It's the **evidence** for the regulator and for fraud investigations. Together with signed images and an **SBOM**, it guarantees that what runs in production is what came out of your CI.

<!-- cornell-row id="row-sg-07" card="true" -->
### Cue
The regulator asks: "Who can move money in production, and how do you store secrets?" Answer like a Staff engineer.

### Notes
> "The only identities that can move money are the payment orchestrator and the bank adapter, with workload identity verified over mTLS. No human has standing access: access is just-in-time, approved by two people and recorded. Bank credentials live in an HSM and rotate automatically every 90 days. Here is the immutable log that proves it."

## Summary

Security as **design**, not a checklist: verifiable identity on every call (**zero trust**), **least privilege** for services and humans, **maker-checker** wherever money moves, secrets in **Vault/HSM** with rotation, and an **immutable audit log** as evidence.
