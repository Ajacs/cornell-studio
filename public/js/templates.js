export const NOTE_TEMPLATES = [
  {
    id: 'arch-apis',
    name: 'Architecture, APIs & Migration',
    badge: 'General Engineering',
    desc: 'Service layers, patrones de integración, migración sin downtime y AWS Well-Managed.',
    payload: {
      title: 'Architecture: ',
      category: 'General Engineering',
      tags: ['architecture', 'apis', 'aws', 'migration'],
      rows: [
        {
          cue: '¿Qué problema de negocio resuelve y cuáles son los requisitos no funcionales (SLA, latencia, compliance)?',
          notes: '- **Contexto / Escala (QPS, p99):** \n- **Requisitos Well-Managed:** observabilidad, seguridad/PII, auditoría, blast radius\n- **Restricciones organizacionales:** equipos involucrados y contratos',
          isCard: true,
        },
        {
          cue: '¿Cómo diseñar la capa de servicios y el patrón de integración / migración?',
          notes: '- **Patrón:** Strangler Fig / BFF / Anti-Corruption Layer / Event-Driven\n- **Contratos API:** versionado, idempotencia, backward compatibility\n- **Infraestructura Cloud (AWS):** ',
          isCard: true,
        },
        {
          cue: '¿Cuáles son los trade-offs clave, puntos de falla y estrategia de rollout?',
          notes: '- **Trade-off principal:** \n- **Resiliencia:** circuit breaker, retries con jitter, DLQ, feature flags\n- **Rollout por fases:** shadow traffic → canary 5% → 100%',
          isCard: true,
        },
      ],
      summary: 'Decisión arquitectónica central + cómo reduce riesgo y habilita reutilización (innersource).',
      extraCards: [],
    },
  },
  {
    id: 'frontend-staff',
    name: 'Frontend a escala (React / Vue / TS)',
    badge: 'General',
    desc: 'Arquitectura frontend, estado, rendimiento, micro-frontends y librerías innersource.',
    payload: {
      title: 'Frontend: ',
      category: 'General',
      tags: ['react', 'vue', 'typescript', 'performance'],
      rows: [
        {
          cue: '¿Qué problema frontend ataca y qué trade-offs existen entre React y Vue / SSR vs CSR?',
          notes: '- **Renderizado:** CSR vs SSR vs RSC / Islands\n- **Estado:** server state (TanStack Query/SWR) vs client state\n- **Ecosistema / Coexistencia:** React + Vue (Web Components / Module Federation / BFF)',
          isCard: true,
        },
        {
          cue: '¿Cómo garantizar performance, accesibilidad y mantenibilidad entre múltiples equipos?',
          notes: '- **Performance:** Core Web Vitals (LCP, INP, CLS), code splitting, memoización\n- **Innersource / Design System:** versionado semántico, contratos TypeScript, testing\n- **Seguridad frontend:** XSS, CSP, manejo seguro de tokens (HttpOnly cookies)',
          isCard: true,
        },
      ],
      summary: 'Criterio Staff para escalar frontend entre múltiples equipos sin crear deuda técnica.',
      extraCards: [],
    },
  },
  {
    id: 'staff-case',
    name: 'Staff Case Interview (Capital One)',
    badge: 'Business Case',
    desc: 'Trade-offs técnico-negocio, Build vs Buy vs Innersource, ROI/Break-Even y plan de adopción.',
    payload: {
      title: 'Case: ',
      category: 'Business Case',
      tags: ['case', 'roi', 'trade-offs', 'well-managed'],
      rows: [
        {
          cue: '¿Cuál es el objetivo ejecutivo y qué métricas definen el éxito?',
          notes: '- **Objetivo de negocio:** \n- **Métricas cliente:** conversión, latencia, disponibilidad\n- **Métricas financieras / ingeniería:** TCO, costo cloud, time-to-market, riesgo',
          isCard: true,
        },
        {
          cue: '¿Cómo comparar opciones (Build vs Buy vs Innersource) y calcular el impacto numérico?',
          notes: '```\nROI / Break-Even = Inversión Inicial / Beneficio Mensual Neto\n```\n| Opción | Pros | Contras | Riesgo |\n| --- | --- | --- | --- |\n| A | ... | ... | ... |\n| B | ... | ... | ... |',
          isCard: true,
        },
        {
          cue: '¿Cuál es tu recomendación directa, mitigación de riesgos y roadmap por fases?',
          notes: '1. **Recomendación (Answer-First):** \n2. **Mitigaciones Well-Managed:** \n3. **Fases (0-30-90 días) y cómo ganar buy-in:** ',
          isCard: true,
        },
      ],
      summary: 'Conclusión ejecutiva en 2 frases (Answer-First) con números y mitigación de riesgo.',
      extraCards: [],
    },
  },
  {
    id: 'staff-behavioral',
    name: 'Staff Leadership (STAR + English Cues)',
    badge: 'Behavioral',
    desc: 'Historias de influencia cross-org, mentoría, RFCs/buy-in ejecutivo y frases clave en inglés.',
    payload: {
      title: 'STAR (Staff): ',
      category: 'Behavioral',
      tags: ['star', 'influence', 'mentoring', 'english'],
      rows: [
        {
          cue: '¿A qué competencias del JD responde esta historia?',
          notes: '- Influenciar sin autoridad / cross-org alignment\n- Mentoring / elevar la barra técnica\n- Comunicación con ejecutivos / trade-offs difíciles\n- Cultura inclusiva / *Doing the Right Thing*',
          isCard: true,
        },
        {
          cue: 'Situation & Task (Contexto + Scope organizacional en 30s)',
          notes: '- **Escala / Equipos impactados:** \n- **Riesgo de negocio si no se actuaba:** \n- **Mi rol como líder técnico:** ',
          isCard: true,
        },
        {
          cue: 'Action & Result (Decisiones, buy-in inclusivo e impacto cuantificado)',
          notes: '- **Cómo generé buy-in:** RFC, prototipo, métricas compartidas, escuchar objeciones\n- **Cómo crecí al equipo (mentoring/delegación):** \n- **Resultado medible:** ==+X% / -$Y / N equipos adoptando==',
          isCard: true,
        },
        {
          cue: 'Key English Power Phrases (para fluidez en la entrevista)',
          notes: '- *"To align stakeholders across teams, I framed the trade-offs around customer impact and operational risk..."*\n- *"Rather than dictating the architecture, I facilitated an RFC process so..."*',
          isCard: true,
        },
      ],
      summary: 'Titular de 1 línea para recordar esta historia y su métrica estrella en inglés.',
      extraCards: [],
    },
  },
  {
    id: 'coding-craft',
    name: 'Coding & Code Review (TS / JS / Algos)',
    badge: 'Business Case',
    desc: 'Patrones algorítmicos, concurrencia async, TypeScript limpio, testing y edge cases.',
    payload: {
      title: 'Coding: ',
      category: 'Business Case',
      tags: ['typescript', 'algorithms', 'testing'],
      rows: [
        {
          cue: '¿Cuándo aplica este patrón y qué preguntas clarificadoras hacer primero?',
          notes: '- **Señales del problema:** \n- **Clarificaciones Staff:** tamaño de entrada, memoria, concurrencia, contrato de errores',
          isCard: true,
        },
        {
          cue: '¿Implementación limpia (TypeScript/JS) y complejidad?',
          notes: '```ts\n// Implementación idiomática y tipada\n```\n- **Tiempo:** `O(...)`\n- **Espacio:** `O(...)`',
          isCard: true,
        },
        {
          cue: '¿Qué edge cases, tests y mejoras de mantenibilidad mencionar?',
          notes: '- Inputs vacíos, duplicados, límites numéricos, timeouts/errores async\n- Separación de responsabilidades y legibilidad para el equipo',
          isCard: true,
        },
      ],
      summary: 'Invariante del algoritmo + 1 detalle de ingeniería que demuestra nivel Staff.',
      extraCards: [],
    },
  },
  {
    id: 'agentic-claude-code',
    name: 'Agentic: tarea con Claude Code',
    badge: 'Agentic (Claude Code)',
    desc: 'Cómo resolviste una tarea de construir o de diagnóstico: plan, prompts, verificación y mejoras.',
    payload: {
      title: 'Agentic: ',
      category: 'Agentic (Claude Code)',
      tags: ['claude-code', 'agentic'],
      rows: [
        {
          cue: 'How did I inspect the repo and plan before prompting?',
          notes: '- **Baseline:** tests green? (`!` + the real test command)\n- **Plan Mode prompt:** \n- **What I challenged in the plan:** ',
          isCard: true,
        },
        {
          cue: 'Which scoped prompts did I use, and what did I reject in the diff?',
          notes: '- **Prompt 1:** \n- **Rejected / corrected:** \n- **Why:** ',
          isCard: true,
        },
        {
          cue: 'What edge cases and follow-up improvements would I discuss in the last 5 minutes?',
          notes: '- **Edge cases:** \n- **Production hardening:** observability, performance, security',
          isCard: true,
        },
      ],
      summary: 'The decision I owned as the human in the loop, and the evidence that it works.',
      extraCards: [],
    },
  },
  {
    id: 'blank',
    name: 'Nota Cornell en blanco',
    badge: 'General',
    desc: 'Hoja Cornell limpia con 2 filas Cue ↔ Nota y espacio de resumen.',
    payload: {
      title: 'Nueva Nota Cornell',
      category: 'General',
      tags: [],
      rows: [
        { cue: '', notes: '', isCard: true },
        { cue: '', notes: '', isCard: true },
      ],
      summary: '',
      extraCards: [],
    },
  },
];
