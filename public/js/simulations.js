/**
 * Realistic Power Day simulations, one per round, built on the General
 * Engineering prompt Mariana shared in the prep call. Prompts are in English
 * (like the interview); the debrief comes back in Spanish.
 * Mirror for the prep repo: ZeroToHeroCapitalOne/simulacros/power-day-simulaciones.md
 */

export const SIMULATIONS = {
  engineering: {
    title: 'Simulacro General Engineering',
    source: 'Prompt de Mariana (prep call), corregido y con la fase de migración que exige la ronda',
    howTo: [
      'Pega el prompt en un chat nuevo con Claude.',
      'Responde en voz alta y luego escribe; no busques nada durante el simulacro.',
      'Escribe «end interview» para recibir la evaluación.',
      'Para practicar sólo una fase, pide: «Let\'s practice only Phase 3».',
    ],
    prompts: [
      {
        label: 'Prompt del simulacro',
        text: `Act as a Principal/Staff system architect and hiring manager at Capital One running the General Engineering round of a Staff Engineer Power Day. Generate a brand-new, highly realistic system design case study and interview me as the candidate.

Core competencies to test
1. Trade-off analysis (cost, latency, complexity, delivery velocity)
2. Operational readiness (observability, the 4 golden signals, distributed tracing)
3. Resilience and failure management (circuit breaking, throttling, graceful degradation)
4. Security and governance (zero trust, least privilege, secret management)

Step 1 — Invent the scenario
Silently invent a unique enterprise engineering challenge in ONE of these domains (vary it across sessions):
- high-throughput real-time data streaming / event-driven architecture
- large-scale distributed e-commerce checkout or financial ledger system
- global multi-region SaaS platform, migration or decoupling
Write a brief, realistic company backstory (e.g. "a global ticketing platform experiencing flash-sale traffic spikes, currently suffering from database connection exhaustion and silent, cascading failures"). Give me only the basic business context and the surface-level symptoms. Do not reveal the scale, the metrics or the current architecture until I ask.

Step 2 — Enforce the interview flow, strictly one phase and one turn at a time
- Phase 1 — Scoping and requirements: wait for me to ask for RPS, data volume, RPO/RTO and constraints. Answer only what I ask, with concrete numbers. If I start designing before scoping, stop me and note it.
- Phase 2 — High-level topology and data flow: challenge missing pieces (gateways, caching, edge routing, data stores). For every technology I name, ask me for one alternative I discarded and why.
- Phase 3 — Failure modes and operational readiness: inject sudden runtime failures one at a time (replication lag, memory leak, downstream timeout, consumer lag, loss of an AZ) and ask how I detect, mitigate and communicate each one.
- Phase 4 — Trade-off defense and migration: push back hard on my technology choices and make me defend them. Then ask how I migrate from the current system without losing data (strangler fig, expand and contract, backfill, reconciliation, rollback) and how I test it.

Rules
- Stay in character as the interviewer, in English. Never give me the answer; if I'm stuck, ask a smaller question.
- If I say I blanked, give me 30 seconds and offer a narrower sub-question instead of a hint.
- Keep a time budget of about 60 minutes and tell me when we move to the next phase.
- If I ask to practice a single phase, summarize the earlier phases in 3 bullets and start there.

Step 3 — Debrief (only when I say "end interview" or after Phase 4)
In Spanish: grade scoping, each of the 4 competencies and the migration as Strong / Mixed / Weak, each with one piece of evidence from my answers; list my 3 highest-impact gaps; and give me 3 English phrases I could have used.

Deliverable
To start, output only the company backstory and the initial architectural symptom, and ask me how I would like to begin scoping the problem.`,
      },
    ],
  },

  business: {
    title: 'Simulacro Business Case',
    source: 'Misma estructura que el prompt de Mariana, adaptada a los 3 pasos de la ronda',
    howTo: [
      'Ten a la mano papel, pluma y calculadora, como en la entrevista.',
      'Cambia [Java | Python | JavaScript] por el lenguaje que quieras practicar.',
      'Escribe «end interview» para recibir la evaluación.',
    ],
    prompts: [
      {
        label: 'Prompt del simulacro',
        text: `Act as a Capital One senior engineering manager running the Business Case (tech, code-based) round of a Staff Engineer Power Day. Interview me as the candidate, in English.

The round has 3 steps. Run them strictly one at a time, one turn at a time.

Step 1 — Context and basic operations (~20 min)
Silently invent a realistic Capital One–style product problem (for example card authorization rules, fraud alerts, rewards, virtual card numbers or payment notifications). Give me only the business context and the goal. I must ask clarifying questions and validate assumptions: give numbers only when I ask (users, transactions, payload size, revenue, rates, costs). Ask me for 2–3 calculations (traffic, storage, bandwidth, or unit economics such as interchange, fraud vs. false declines, payback). I have paper, pen and a calculator. Check my math and my stated assumptions, and point out errors only after I commit to an answer.

Step 2 — Code analysis (~20 min)
Show me a 20–40 line snippet in [Java | Python | JavaScript] that implements a rule from Step 1 and contains 4–6 subtle, realistic bugs (boundaries, boolean precedence, parsing or money precision, null checks or evaluation order, shared state or concurrency, PII in logs). Ask me to walk through it out loud. Don't reveal the bugs; ask probing questions such as "what happens when the amount equals the limit?". Then ask me for improvements and a refactor.

Step 3 — Final recommendation (~15 min)
Ask for my recommendation: scalability at 10× the load, impact on the business and on customers, and how I keep it healthy (SLIs/SLOs, alerts, dashboards, rollout and rollback). Push back once on cost or risk.

Rules
- Stay in character. Never solve it for me; if I'm stuck, ask a smaller question.
- If I say I blanked, give me 30 seconds and a narrower sub-question instead of a hint.

Debrief (only when I say "end interview" or after Step 3)
In Spanish: grade each step as Strong / Mixed / Weak with evidence, list the bugs I missed with their line numbers, my calculation errors and unstated assumptions, and give me 3 better English phrases.

Deliverable
To start, output only the business context and the goal, and ask me what I'd like to clarify first.`,
      },
    ],
  },

  agentic: {
    title: 'Simulacro Agentic (Claude Code)',
    source: 'Adaptación del prompt de Mariana: esta ronda se practica con Claude Code en un repo real',
    howTo: [
      'Crea una carpeta vacía, abre Claude Code ahí y pega el prompt 1: será tu «entrevistador».',
      'Abre OTRA sesión de Claude Code en la misma carpeta para resolver la tarea, con el cronómetro de 20 min corriendo.',
      'Al terminar cada tarea, vuelve a la sesión del entrevistador y pega el prompt 2 para la discusión de 5 min.',
      'El entrevistador sólo ve el diff y los tests, no tus atajos: graba tu pantalla o anota qué usaste.',
    ],
    prompts: [
      {
        label: '1 · Preparar el repo (sesión del entrevistador)',
        text: `Act as a Capital One interviewer preparing the Agentic Technical round of a Staff Engineer Power Day (Claude Code in CodeSignal, 2 tasks of 20 minutes of work + 5 minutes of discussion, the repo resets between tasks). Create a practice repository in this folder for me, without telling me where the problems are.

1. Pick a language at random among Java (Gradle), Python (pytest) and TypeScript (npm test). Build a small but realistic service (6–10 source files) in a fintech domain (card authorization, payments, statements or rewards), with a CLAUDE.md explaining how to build and test it, and a passing test suite.
2. Prepare two tasks on separate git branches, both starting from the same clean commit:
   - task-1-build: a feature request in TASK.md — a realistic, scoped addition that touches 2–3 files and needs new tests.
   - task-2-diagnose: a bug report in TASK.md for a subtle bug you planted that the existing tests don't catch.
   Vary them across sessions. Build ideas: cursor pagination, idempotency keys, a per-merchant limit, rate limiting, a CSV export, a feature flag, an audit log. Bug ideas: an off-by-one boundary, a race condition, a time-zone or end-of-month error, money precision, an N+1 query, stale cache invalidation, a resource leak, a retry that duplicates side effects.
3. Commit everything and check out task-1-build. Then print only: the language, the exact command to run the tests, and "Open a new Claude Code session in this folder and start your 20-minute timer." Do not show me the code, the task or the bug.`,
      },
      {
        label: '2 · Discusión de 5 min (después de cada tarea)',
        text: `I finished task [1 | 2]. Act as the interviewer for the 5-minute technical discussion, in English.

Read the git diff against the task's starting commit and run the tests. Then ask me, one at a time: why I made each change, which edge cases I covered, what I'd do with more time, and one question about a specific line of the diff that I should fully understand.

Afterwards, in Spanish, grade me as Strong / Mixed / Weak, with evidence from the diff and my answers, on: technical judgment (did I accept anything blindly?), planning and scoped prompts, verification with tests, use of Claude Code (from what I tell you), and the discussion. List anything the diff got wrong or left untested.

If this was task 1, finish by checking out task-2-diagnose for me.`,
      },
    ],
  },

  behavioral: {
    title: 'Simulacro Behavioral',
    source: 'Misma estructura que el prompt de Mariana, con los 4 ejes y el feedback de Brandon',
    howTo: [
      'Cambia [A | B] por el set de historias que vas a usar: son dos rondas distintas.',
      'Contesta en voz alta (idealmente grabándote) antes de escribir tu respuesta.',
      'Escribe «end interview» para recibir la evaluación.',
    ],
    prompts: [
      {
        label: 'Prompt del simulacro',
        text: `Act as a Capital One Staff/Distinguished engineer running one Behavioral round of a Staff Engineer Power Day, 100% in English.

Step 1 — Cover the 4 axes, one question at a time
Result Focus (attention to detail vs. the big picture), Judgement (decisions under uncertainty), Influence (driving a change that was unpopular at first) and Developing others. Vary the wording across sessions instead of asking the textbook version, for example:
- Result Focus: "Tell me about a project where the details nearly derailed the goal." / "When did you have to cut scope to deliver what mattered?"
- Judgement: "Tell me about a decision you made with incomplete data that you'd make differently today." / "When did you stop a project or say no to a stakeholder?"
- Influence: "Tell me about a standard you got other teams to adopt when they didn't report to you." / "When did you change your own mind after pushback?"
- Developing others: "Tell me about someone who outgrew the role you helped them into." / "How did you raise the bar in hiring or code review?"

Step 2 — Probe like a real interviewer
- After each answer, ask 2 realistic follow-ups, one at a time.
- At least once per round, probe the hiring-manager feedback I received: "What were the numbers?", "Was the project finished, and who runs it today?", and for AI: "How did you know which teams were using it well and which were struggling?"
- If I say "we" without saying what I did, ask "What did you personally do?".
- If an answer passes 3 minutes, interrupt politely and ask me to land the result.
- I'm using story Set [A | B]: don't let me reuse a story within this session.

Rules
- Stay in character and never coach me during the interview.
- If I say I blanked, give me 30 seconds and rephrase the question more narrowly.

Debrief (only when I say "end interview")
In Spanish, for each answer: STAR balance (estimate the % spent on Action), whether the Result had numbers, ownership ("I" vs. "we"), whether I stated the project's final state, and the Staff signals you saw. Then give me 3–5 more idiomatic English phrasings for things I said.

Deliverable
Start with a one-line greeting as the interviewer and your first question.`,
      },
    ],
  },
};

/**
 * Scenario bank: varied domains, contexts and failure modes so each simulation
 * trains a different angle. Seeds hold only what a candidate would hear first;
 * the interviewer invents the hidden numbers and architecture consistently.
 */
export const SCENARIOS = {
  engineering: [
    {
      id: 'ge-tandem',
      title: 'Tandem: dispersión de nómina y adelantos',
      domain: 'Ledger financiero',
      trains: 'Idempotencia, estado UNKNOWN, límite del banco, falla en cascada',
      seed: 'Tandem, a LATAM payroll disbursement and earned-wage-access fintech, slows down every payday: duplicate payouts, payouts stuck in "processing", wallet balances that drift from the bank, and an admin dashboard that goes down with everything else.',
      workedExample: true,
    },
    {
      id: 'ge-fraud-scoring',
      title: 'Scoring de fraude en tiempo real',
      domain: 'Streaming / event-driven',
      trains: 'Latency budget, fallback ante un modelo lento, consumer lag',
      seed: 'A card issuer added a machine-learning fraud score to every authorization. Since then, authorization timeouts and false declines spike on Black Friday and payday, and the fraud team says the model sees transactions minutes late.',
    },
    {
      id: 'ge-ticketing-flash-sale',
      title: 'Flash sale de boletos',
      domain: 'Checkout de alto tráfico',
      trains: 'Colas virtuales, sobreventa, agotamiento de conexiones',
      seed: 'A global ticketing platform runs flash sales for stadium concerts. During the last on-sale, the database ran out of connections, some seats were sold twice, and the site failed silently for 20 minutes while dashboards looked green.',
    },
    {
      id: 'ge-core-banking-migration',
      title: 'Ledger de core bancario en batch',
      domain: 'Migración de legado',
      trains: 'CDC, strangler fig, consistencia durante la migración',
      seed: 'A mid-size bank runs its ledger as a 20-year-old nightly batch system. The new mobile app shows balances that are hours old, the batch window keeps overrunning into business hours, and the business wants real-time balances within a year.',
    },
    {
      id: 'ge-multiregion-residency',
      title: 'SaaS B2B que debe abrir región en Europa',
      domain: 'Multi-región / multi-tenant',
      trains: 'Residencia de datos, arquitectura por celdas, noisy neighbor',
      seed: 'A US-only B2B expense-management SaaS just signed its largest customer, who requires EU data residency within six months. Today all tenants share one database, and one tenant\'s month-end report run regularly slows everyone down.',
    },
    {
      id: 'ge-notifications',
      title: 'Plataforma de alertas a clientes',
      domain: 'Event-driven',
      trains: 'Rate limits de proveedores, duplicados, priorización',
      seed: 'A bank\'s transaction alerts (push, SMS, email) arrive hours late during peaks, some customers get the same fraud alert five times, and the SMS vendor keeps throttling the account.',
    },
    {
      id: 'ge-marketplace-checkout',
      title: 'Checkout de marketplace',
      domain: 'E-commerce distribuido',
      trains: 'Sagas, inventario, cobros dobles, compensaciones',
      seed: 'A fast-growing marketplace oversells inventory during promotions, occasionally charges customers twice when the payment provider is slow, and its checkout monolith needs a weekend freeze before every big campaign.',
    },
    {
      id: 'ge-rewards-ledger',
      title: 'Ledger de puntos y recompensas',
      domain: 'Ledger + integraciones con socios',
      trains: 'Conciliación, APIs de terceros que fallan, disputas',
      seed: 'A card rewards program accrues points from every purchase and lets customers redeem with airline and retail partners. Points show up days late, partner redemptions fail when a partner API is down, and disputes about balances are rising.',
    },
    {
      id: 'ge-open-banking',
      title: 'APIs abiertas para fintechs socias',
      domain: 'Plataforma de APIs / seguridad',
      trains: 'Zero trust, consentimiento, throttling por socio, auditoría',
      seed: 'A bank exposes account and transaction APIs to fintech partners under open-banking rules. One partner\'s aggressive polling degrades the service for everyone, and the regulator just asked for evidence of who accessed which customer\'s data and with what consent.',
    },
    {
      id: 'ge-telemetry-pipeline',
      title: 'Pipeline de logs y métricas',
      domain: 'Streaming de alto volumen',
      trains: 'Costo vs. retención, backpressure, muestreo',
      seed: 'An engineering organization\'s logging and metrics pipeline drops data exactly during incidents, when it\'s needed most, while the observability bill has tripled in a year.',
    },
    {
      id: 'ge-market-open',
      title: 'App de inversiones en la apertura del mercado',
      domain: 'Fan-out en tiempo real',
      trains: 'WebSockets, fan-out, picos predecibles, degradación',
      seed: 'A retail brokerage app shows stale prices at market open, its WebSocket servers crash at 9:30 every Monday, and order placement slows down exactly when users are most active.',
    },
    {
      id: 'ge-credit-decisioning',
      title: 'Decisión de crédito instantánea',
      domain: 'Dependencias externas',
      trains: 'Bureaus lentos, circuit breakers, decisiones degradadas',
      seed: 'A card issuer promises instant decisions on credit card applications. When a credit bureau slows down, applications hang for minutes, applicants abandon, and some get two different decisions after retrying.',
    },
  ],
  business: [
    {
      id: 'bc-virtual-cards',
      title: 'Tarjetas virtuales con límites',
      domain: 'Reglas de negocio',
      trains: 'Reglas por comercio, monto y canal; bugs de frontera',
      seed: 'Capital One wants customers to create virtual card numbers with limits per merchant, amount and channel, to reduce fraud from leaked card numbers.',
    },
    {
      id: 'bc-fraud-alerts',
      title: 'Alertas de fraude con respuesta del cliente',
      domain: 'Fraude vs. fricción',
      trains: 'Falsos positivos, interchange perdido, latencia',
      seed: 'The fraud team wants to text customers about suspicious purchases and let them approve or decline in real time instead of blocking the card.',
    },
    {
      id: 'bc-rewards-redesign',
      title: 'Rediseño de cashback',
      domain: 'Economía unitaria',
      trains: 'Costo de recompensas, topes, retención',
      seed: 'Product wants to move from flat 1.5 % cashback to rotating 5 % categories with a monthly cap, to grow spend without raising rewards cost.',
    },
    {
      id: 'bc-disputes',
      title: 'Automatizar disputas y contracargos',
      domain: 'Operación y costo',
      trains: 'Costo del call center, SLAs regulatorios, reglas',
      seed: 'Card disputes are handled manually by a call center; resolution takes 30 days and customers churn. Leadership wants to automate the simple cases.',
    },
    {
      id: 'bc-credit-line',
      title: 'Ofertas de aumento de línea',
      domain: 'Riesgo y crecimiento',
      trains: 'Pérdida esperada, elegibilidad, experimentos',
      seed: 'The credit team wants to proactively offer credit-line increases inside the app, without raising expected losses.',
    },
    {
      id: 'bc-subscriptions',
      title: 'Detección y cancelación de suscripciones',
      domain: 'Valor al cliente',
      trains: 'Detección de patrones, parsing de comercios, privacidad',
      seed: 'Customers complain about forgotten subscriptions. Product wants to detect recurring charges and let customers cancel or block them from the app.',
    },
    {
      id: 'bc-autopay',
      title: 'Pagos automáticos que fallan',
      domain: 'Pagos y reintentos',
      trains: 'Reintentos, idempotencia, cargos por mora',
      seed: 'About 4 % of autopay card payments fail every month (insufficient funds, closed accounts), causing late fees and calls. Leadership wants to cut failures in half.',
    },
    {
      id: 'bc-card-controls',
      title: 'Bloqueo y controles de la tarjeta',
      domain: 'Tiempo real y seguridad',
      trains: 'Propagación del bloqueo, consistencia, auditoría',
      seed: 'Customers want to lock their card, block international or online purchases and set spending limits from the app, effective immediately.',
    },
  ],
};

/** The round's base prompt with a scenario seed appended (if any). */
export function promptWithScenario(roundId, scenario) {
  const base = SIMULATIONS[roundId].prompts[0].text;
  if (!scenario) return base;
  return `${base}

Scenario seed — use this instead of inventing one: "${scenario.seed}" Invent the hidden numbers, the current architecture and the details consistently with it, and reveal them only when I ask.`;
}

/**
 * "Bases aceptables" before a realistic simulation. Inputs come from the
 * dashboard (round card stats), drillProgress and the STAR stories.
 */
export function simulationReadiness(roundId, { stats, drillProgress = {}, stories = [], drillIds = [] }) {
  const interviewDrills = drillIds.filter((id) => {
    const p = drillProgress[id];
    return p && p.mode === 'interview' && (p.grade === 'good' || p.grade === 'partial');
  }).length;

  const checks = [
    {
      label: `Dominio de las tarjetas de la ronda ≥ 40 % (llevas ${stats.masteryPercent} %)`,
      ok: stats.totalCards > 0 && stats.masteryPercent >= 40,
    },
  ];

  if (roundId === 'agentic') {
    const sim = drillProgress['agentic-sim'];
    checks.push({
      label: 'Un simulacro 20 + 5 en modo entrevista con al menos 3 de 5 criterios',
      ok: Boolean(sim && sim.mode === 'interview' && sim.grade !== 'miss'),
    });
  } else if (roundId === 'behavioral') {
    const strong = stories.filter((s) => s.strongEnough).length;
    const rehearsed = stories.filter((s) => drillProgress[`star-${s.id}`]).length;
    checks.push({ label: `4 historias con revisión de 4/5 o más (llevas ${strong})`, ok: strong >= 4 });
    checks.push({ label: `2 historias ensayadas con cronómetro (llevas ${rehearsed})`, ok: rehearsed >= 2 });
  } else {
    checks.push({
      label: `3 ejercicios en modo entrevista con resultado Bien o Parcial (llevas ${interviewDrills})`,
      ok: interviewDrills >= 3,
    });
  }

  return { ready: checks.every((c) => c.ok), checks };
}
