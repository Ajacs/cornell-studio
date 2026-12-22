/**
 * The four Power Day rounds. A note's category is the round's label, so the
 * existing per-category stats double as per-round progress.
 */

export const ROUNDS = [
  {
    id: 'agentic',
    label: 'Agentic (Claude Code)',
    short: 'Agentic',
    icon: '🤖',
    color: '#5b4bdb',
    format: '60 min en CodeSignal · 2 tareas de 20 min + 5 min de discusión · el repo se reinicia entre ambas',
    evaluates: [
      'Inspeccionar el repo y planear antes de promptear (Plan Mode)',
      'Prompts claros y acotados que no rompan lo existente',
      'Verificar con tests y revisar el diff entendiendo cada cambio',
      'Atajos de Claude Code y discusión de mejoras y edge cases',
    ],
  },
  {
    id: 'business',
    label: 'Business Case',
    short: 'Business',
    icon: '📊',
    color: '#c84b31',
    format: 'CodeSignal · 3 pasos: contexto y cálculos → análisis de código → recomendación final',
    evaluates: [
      'Preguntar, validar supuestos y calcular con papel y calculadora',
      'Leer un fragmento de código y encontrar errores, mejoras y refactors',
      'Recomendar con escalabilidad, impacto al negocio y observabilidad',
    ],
  },
  {
    id: 'engineering',
    label: 'General Engineering',
    short: 'Engineering',
    icon: '🏗️',
    color: '#1d5fa7',
    format: '3 fases: análisis y métricas → diseño Staff → migración, testing y calidad',
    evaluates: [
      'Preguntar RPS, volumen y RPO/RTO antes de diseñar',
      'Una alternativa descartada por cada tecnología, con su porqué',
      'Golden signals, tracing, resiliencia y zero trust',
      'Migrar sin perder datos: strangler, expand & contract, rollback',
    ],
  },
  {
    id: 'behavioral',
    label: 'Behavioral',
    short: 'Behavioral',
    icon: '🗣️',
    color: '#8a4baf',
    format: '2 rondas en inglés · STAR con 60 % Action',
    evaluates: [
      'Result Focus: detalle vs. visión general',
      'Judgement: decisiones con incertidumbre',
      'Influence: impulsar cambios poco populares',
      'Desarrollar a otras personas',
    ],
  },
];

export const GENERAL_CATEGORY = 'General';

export function roundById(id) {
  return ROUNDS.find((r) => r.id === id) || null;
}

export function roundByLabel(label) {
  return ROUNDS.find((r) => r.label === label) || null;
}
