---
id: frontend-react-vue-architecture
title: "Frontend at Staff Scale: React, Vue.js, Innersource and Performance"
category: General
tags: [react, vue, typescript, micro-frontends, innersource]
created: 2026-12-18
updated: 2026-12-22
---

## Cornell Notes

<!-- cornell-row id="row-fe1" card="true" -->
### Cue
How do you explain the key trade-offs between React and Vue.js, and strategies when both coexist in a company?

### Notes
- **Mental model:** React bets on **explicit immutability + functional composition** (JSX, hooks, a large enterprise ecosystem); Vue offers **fine-grained reactivity** (Proxy/signals in the Composition API) with fewer accidental re-renders and a very fast learning curve.
- **Coexistence / migration (Vue ↔ React):**
  1. **By route (app shell / reverse proxy):** the cleanest option — each domain or route runs on its own stack, sharing the session and the design system.
  2. **Web Components (custom elements):** encapsulate shared, framework-agnostic widgets (ideal for innersource design systems).
  3. **Module Federation (micro-frontends):** only when you really need independent deploys from several squads on the same screen; avoid it when it adds unnecessary versioning and bundle-size complexity.

<!-- cornell-row id="row-fe2" card="true" -->
### Cue
How do you structure state and data management in a modern React/Vue application at scale?

### Notes
Strictly separating **4 kinds of state** avoids the anti-pattern of putting everything in Redux/Pinia:
1. **Server state (remote cache):** TanStack Query / SWR — handles deduplication, caching, revalidation, retries and optimistic updates.
2. **URL state:** filters, pagination, tabs and searches (shareable and bookmarkable).
3. **Local UI state:** modals, controlled forms, toggles (`useState` / `ref`).
4. **Global client state (minimal):** session, theme, feature flags, permissions (`Context` / Zustand / Pinia).

<!-- cornell-row id="row-fe3" card="true" -->
### Cue
What Staff strategy do you propose for innersourcing components and for web performance (Core Web Vitals)?

### Notes
- **Innersource (reuse across teams):**
  - A monorepo with strict **TypeScript** contracts, framework-agnostic design tokens, Storybook, accessibility tests (`WCAG AA` / axe) and clear governance (lightweight RFC + maintainers + semantic versioning + migration guides).
- **Performance (Core Web Vitals):**
  - **LCP** (`<2.5s`): SSR/streaming, preloading critical resources, optimized images and fonts, and a fast BFF.
  - **INP** (`<200ms`): route-based code splitting, virtualized long lists, no main-thread blocking (`useTransition` / debouncing).
  - **CLS** (`<0.1`): reserved dimensions for skeletons and images.

## Summary

A Staff frontend engineer thinks beyond components: **separates server state from UI state**, promotes **well-governed innersourcing** (accessibility, TS, contracts) and chooses **pragmatic coexistence** between React and Vue based on team autonomy and user experience.

## Extra Flashcards

<!-- flashcard id="fc-fe1" -->
### Q
Why is storing access JWTs in `localStorage` dangerous in financial applications, and what is the recommended alternative?

### A
`localStorage` is readable by any JavaScript running on the page: an **XSS** vulnerability (even in a third-party library) lets an attacker exfiltrate the token.

**Recommended alternative:** the **BFF** pattern with `HttpOnly`, `Secure`, `SameSite=Lax/Strict` cookies, plus **CSRF** protection and a strict **CSP (Content Security Policy)**.
