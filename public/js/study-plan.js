/**
 * Day-by-day coach plan (mirror of ZeroToHeroCapitalOne/tracking/PLAN_SESIONES_COACH.md).
 * Until Dec 27 sessions run in the evening (7 to 10 pm, 3 h); from Dec 28 to Jan 10 they are
 * full-time days built around one realistic simulation and its error log.
 * `reading[].bib` is an id from bibliography.js; `simulation` points to a
 * round and a scenario id from simulations.js. Round 'weakest' is resolved in
 * the app to the round with the lowest card mastery.
 */

export const SESSION_STEPS = [
  { id: 'cards', label: 'Repaso de tarjetas', minutes: 30, fullMinutes: 30, hint: 'Contesta en voz alta y en inglés antes de revelar.' },
  { id: 'reading', label: 'Lectura dirigida', minutes: 45, fullMinutes: 75, hint: 'Sólo los capítulos de hoy. Al terminar, escribe 3 tarjetas.' },
  { id: 'practice', label: 'Práctica activa', minutes: 90, fullMinutes: 45, hint: 'Siempre hablando: es lo que llega a la entrevista.' },
  { id: 'simulation', label: 'Simulacro realista', only: 'simulation', fullMinutes: 75, hint: 'Como si fuera la entrevista: sin buscar nada y en inglés.' },
  { id: 'debrief', label: 'Error log', only: 'simulation', fullMinutes: 30, hint: 'Pega la evaluación en el error log de la ronda y conviértela en 3–5 tarjetas.' },
  { id: 'star', label: 'STAR del día', minutes: 15, fullMinutes: 15, hint: 'Graba 2–3 min. ¿Action ≥ 60 %? ¿2 números en el Result?' },
];

/**
 * Tutorial steps for days with study modules, in the order that builds skill:
 * read → (watch) → write → practice → (simulate) → say → review cards.
 */
export const TUTORIAL_STEPS = [
  { id: 'read', icon: '📖', label: 'Leer', minutes: 40, fullMinutes: 45, hint: 'Abre el módulo: lee los capítulos indicados y tu nota del tema. Busca la respuesta a «¿por qué?», no memorices.' },
  { id: 'watch', icon: '🎥', label: 'Ver', only: 'watch', minutes: 15, fullMinutes: 15, hint: 'Opcional: el video o lección indicada, buscando lo que dice el módulo.' },
  { id: 'write', icon: '✍️', label: 'Escribir', minutes: 30, fullMinutes: 30, hint: 'Responde las preguntas del módulo de memoria, por escrito; luego compara con la respuesta modelo y califícate.' },
  { id: 'practice', icon: '🧮', label: 'Practicar y calcular', minutes: 50, fullMinutes: 30, hint: 'Los ejercicios del módulo: cálculos con calculadora, code review o explicaciones en voz alta.' },
  { id: 'simulation', icon: '🎯', label: 'Simulacro realista', only: 'simulation', fullMinutes: 75, hint: 'Como si fuera la entrevista: sin buscar nada y en inglés.' },
  { id: 'debrief', icon: '🗂️', label: 'Error log', only: 'simulation', fullMinutes: 30, hint: 'Pega la evaluación en el error log de la ronda y conviértela en 3–5 tarjetas.' },
  { id: 'star', icon: '🗣️', label: 'Decir en voz alta: STAR del día', minutes: 15, fullMinutes: 15, hint: 'Grábate 2–3 min. ¿Action ≥ 60 %? ¿2 números en el Result?' },
  { id: 'cards', icon: '🔁', label: 'Repasar tarjetas', minutes: 30, fullMinutes: 30, hint: 'Al final: termina el módulo para activar sus tarjetas y repasa las de hoy en voz alta.' },
];

export const STUDY_PLAN = [
  {
    date: '2026-12-22',
    modules: ['m-ag-playbook'],
    round: 'agentic',
    title: 'Agentic I — Flujo y atajos reales',
    reading: [
      { bib: 'claude-code-best-practices', what: 'Secciones «Explore, plan, code, commit» y «Write tests, commit; code, iterate, commit».' },
      { bib: 'claude-code-docs', what: 'Páginas Interactive mode y Checkpointing.' },
    ],
    practice: [
      'En card-auth-platform presiona ? y corrige tu cheat sheet con los atajos que tu versión tiene de verdad.',
      '1 tarea de construir cronometrada 20 + 5, narrando en inglés: inspeccionar → Plan Mode → ejecutar por partes → tests → diff.',
    ],
    star: 'Brandon #1 — el monolito modular con 2 números en el Result.',
  },
  {
    date: '2026-12-23',
    modules: ['m-ge-migration'],
    round: 'engineering',
    title: 'General Engineering I — Migración',
    reading: [{ bib: 'monolith-to-microservices', what: 'Cap. 3 Splitting the Monolith: strangler fig, parallel run, branch by abstraction.' }],
    practice: [
      'Dibuja de memoria la secuencia Strangler → ACL → Shadow → Canary → Rollback y explícala en 5 min.',
      'Recita la tabla de alternativas descartadas sin verla; graba 10 min y escucha dónde dudas.',
    ],
    star: 'Brandon #2 — un proyecto terminado en producción (Clip −50 % delivery time) con cierre de sustained ownership.',
  },
  { date: '2026-12-24', rest: true, title: 'Descanso · Nochebuena' },
  { date: '2026-12-25', rest: true, title: 'Descanso · Navidad' },
  {
    date: '2026-12-26',
    modules: ['m-bc-framework'],
    round: 'business',
    title: 'Business Case I — Code review y cálculos',
    reading: [
      { bib: 'refactoring-fowler', what: 'Cap. 10 Simplifying Conditional Logic.' },
      { bib: 'google-code-review', what: 'What to look for in a code review.' },
    ],
    practice: [
      '3 drills de code review en Hoja de trabajo: dry-run en voz alta con el checklist de 6 trampas.',
      '2 cálculos de tu hoja de números con calculadora, 3 min cada uno.',
    ],
    star: 'Influence — un cambio poco popular que lograste impulsar.',
  },
  {
    date: '2026-12-27',
    modules: ['m-bh-brandon'],
    round: 'behavioral',
    title: 'Behavioral — Matriz de 8 historias',
    reading: [
      { bib: 'staff-engineers-path', what: 'Cap. 6 Why Have We Stopped? (Brandon #2).' },
      { bib: 'accelerate', what: 'Cap. 2 Measuring Performance (métricas DORA para Brandon #1 y #3).' },
    ],
    practice: ['Matriz Set A + Set B (4 ejes × 2 historias) en la app, cada una con 2 números en el Result. Ensaya 4 con cronómetro.'],
    star: 'Brandon #3 — cómo diagnosticas qué equipos usan bien la IA y cuáles batallan.',
  },

  // ---- Tiempo completo: un simulacro realista por día, rotando rondas ----
  {
    date: '2026-12-28',
    modules: ['m-ge-fundamentals', 'm-ge-resilience'],
    full: true,
    round: 'engineering',
    title: 'General Engineering — Primer simulacro completo',
    reading: [
      { bib: 'sre-book', what: 'Cap. 22 Addressing Cascading Failures.' },
      { bib: 'aws-builders-library', what: 'Timeouts, retries, and backoff with jitter.' },
    ],
    practice: ['2 cálculos de General Engineering en Modo entrevista (capacidad y Tandem).'],
    simulation: { round: 'engineering', scenario: 'ge-fraud-scoring' },
    star: 'Judgement (Set A) — una decisión con información incompleta.',
  },
  {
    date: '2026-12-29',
    modules: ['m-bc-numbers', 'm-bc-java-concurrency'],
    full: true,
    round: 'business',
    title: 'Business Case — Primer simulacro completo',
    reading: [{ bib: 'refactoring-fowler', what: 'Cap. 3 Bad Smells in Code (vocabulario para el code review).' }],
    practice: ['2 drills de code review en Modo entrevista (Java y Python).'],
    simulation: { round: 'business', scenario: 'bc-virtual-cards' },
    star: 'Developing others (Set A) — alguien que creció gracias a ti, con evidencia.',
  },
  {
    date: '2026-12-30',
    full: true,
    round: 'agentic',
    title: 'Agentic — Primer simulacro con repo real',
    reading: [
      { bib: 'legacy-code-feathers', what: 'Cap. 13: characterization tests antes de tocar código ajeno.' },
      { bib: 'claude-code-best-practices', what: 'Relee «Course correct early and often».' },
    ],
    practice: ['Recorre el Simulacro 20 + 5 en Hoja de trabajo para fijar las 5 fases.'],
    simulation: { round: 'agentic' },
    star: 'Result Focus (Set A) — detalle vs. visión general.',
  },
  {
    date: '2026-12-31',
    half: true,
    round: 'behavioral',
    title: 'Medio día — Simulacro Behavioral (Set A)',
    reading: [],
    practice: ['Repaso de tarjetas débiles y nada más: la tarde es libre.'],
    simulation: { round: 'behavioral' },
    star: 'La historia que salga más débil en el simulacro.',
  },
  { date: '2027-01-01', rest: true, title: 'Descanso · Año Nuevo' },
  {
    date: '2027-01-02',
    modules: ['m-ge-data'],
    full: true,
    round: 'engineering',
    title: 'General Engineering — Migración de legado',
    reading: [
      { bib: 'monolith-to-microservices', what: 'Cap. 4 Decomposing the Database.' },
      { bib: 'outbox-pattern', what: 'Transactional outbox (10 min).' },
    ],
    practice: ['Dibuja de memoria expand and contract con CDC, backfill y reconciliación; explícalo en 5 min.'],
    simulation: { round: 'engineering', scenario: 'ge-core-banking-migration' },
    star: 'Influence (Set B) — un estándar que otros equipos adoptaron sin reportarte.',
  },
  {
    date: '2027-01-03',
    modules: ['m-bc-ops'],
    full: true,
    round: 'business',
    title: 'Business Case — Fraude vs. fricción',
    reading: [
      { bib: 'sre-book', what: 'Cap. 4 Service Level Objectives.' },
      { bib: 'sre-workbook', what: 'Cap. 5 Alerting on SLOs (para la recomendación final).' },
    ],
    practice: ['2 cálculos de economía unitaria en Modo entrevista (regla antifraude y tasa de aprobación).'],
    simulation: { round: 'business', scenario: 'bc-fraud-alerts' },
    star: 'Judgement (Set B) — cuando dijiste que no o detuviste un proyecto.',
  },
  {
    date: '2027-01-04',
    full: true,
    round: 'agentic',
    title: 'Agentic — Segundo simulacro (otro lenguaje)',
    reading: [{ bib: 'claude-code-docs', what: 'Páginas Slash commands y Common workflows.' }],
    practice: ['Relee tu error log de Agentic y escribe tus 3 reglas personales para el siguiente intento.'],
    simulation: { round: 'agentic' },
    star: 'Developing others (Set B) — cómo subiste la barra en code review o contratación.',
  },
  {
    date: '2027-01-05',
    full: true,
    round: 'behavioral',
    title: 'Behavioral — Simulacro Set B',
    reading: [{ bib: 'staff-engineers-path', what: 'Cap. 8 Good Influence at Scale y cap. 5 Leading Big Projects.' }],
    practice: ['Pule la matriz de 8 historias: cada Result con 2 números y el estado final del proyecto.'],
    simulation: { round: 'behavioral' },
    star: 'Repite la que salió más débil en el simulacro.',
  },
  {
    date: '2027-01-06',
    modules: ['m-ge-ops-security', 'm-ge-tandem'],
    full: true,
    round: 'engineering',
    title: 'General Engineering — Multi-región y residencia de datos',
    reading: [{ bib: 'hard-parts', what: 'Cap. 15 Build Your Own Trade-Off Analysis.' }],
    practice: ['Recita la tabla de alternativas descartadas sin verla; agrega una nueva por cada tecnología del simulacro anterior.'],
    simulation: { round: 'engineering', scenario: 'ge-multiregion-residency' },
    star: 'Result Focus (Set B) — cuando recortaste alcance para entregar lo que importaba.',
  },
  {
    date: '2027-01-07',
    full: true,
    round: 'business',
    title: 'Business Case — Operación y costo',
    reading: [{ bib: 'observability-engineering', what: 'Cap. 12 Using Service-Level Objectives for Reliability.' }],
    practice: ['Los drills de code review que te falten, en Modo entrevista.'],
    simulation: { round: 'business', scenario: 'bc-autopay' },
    star: 'Influence (Set A) — repítela con números más precisos.',
  },
  {
    date: '2027-01-08',
    full: true,
    round: 'agentic',
    title: 'Agentic — Tercer simulacro (el que menos has practicado)',
    reading: [{ bib: 'google-code-review', what: 'Relee «What to look for in a code review» antes de revisar tu diff.' }],
    practice: ['Relee tus reglas personales del error log de Agentic y apúntalas en una tarjeta.'],
    simulation: { round: 'agentic' },
    star: 'Influence (B) — con la versión pulida.',
  },
  {
    date: '2027-01-09',
    full: true,
    round: 'weakest',
    title: 'Refuerzo — Tu ronda más débil',
    reading: [],
    practice: ['Repasa el error log de la ronda y practica sus ejercicios en Modo entrevista.'],
    simulation: { round: 'weakest' },
    star: 'La historia que más te cueste de la matriz.',
  },
  {
    date: '2027-01-10',
    half: true,
    round: 'behavioral',
    title: 'Medio día — Integración y hojas de 1 página',
    reading: [],
    practice: [
      '4 mini-simulacros de 30 min, uno por ronda (en General Engineering pide «Let\'s practice only Phase 3»).',
      'Una hoja de 1 página por ronda: qué decir y hacer en los primeros 3 minutos.',
      'Agenda en Ajustes las fechas de ronda que ya tengas confirmadas.',
    ],
    star: 'Tu historia ancla, la que más confianza te da.',
  },
];

/** The steps that apply to a session, with the right duration. */
export function stepsFor(session) {
  if (session.modules?.length) {
    const steps = TUTORIAL_STEPS.filter((s) => !s.only || session[s.only]).map((s) => ({
      ...s,
      minutes: session.full ? s.fullMinutes : s.minutes ?? s.fullMinutes,
    }));
    // Without a "ver" step, its 15 minutes go to practice.
    if (!session.watch) steps.find((s) => s.id === 'practice').minutes += 15;
    return steps;
  }
  return SESSION_STEPS.filter((s) => !s.only || session[s.only]).map((s) => ({
    ...s,
    minutes: session.full ? s.fullMinutes : s.minutes ?? s.fullMinutes,
  }));
}

/** The session for `date`, or the next one if `date` has none. */
export function sessionFor(date) {
  return STUDY_PLAN.find((s) => s.date === date) || STUDY_PLAN.find((s) => s.date > date) || null;
}

export function upcomingSessions(date, count = 3) {
  return STUDY_PLAN.filter((s) => s.date > date && !s.rest).slice(0, count);
}
