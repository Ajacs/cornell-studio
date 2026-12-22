import { api } from './api.js';
import { BIBLIOGRAPHY, BIB_PLATFORMS, BIB_ROUNDS, BIB_TOPICS } from './bibliography.js';
import { GLOSSARY, GLOSSARY_CATEGORIES } from './glossary.js';
import { GUIDE } from './guide.js';
import { CODE_THEMES } from './highlight.js';
import { escapeHtml, renderMarkdown } from './markdown.js';
import { createLearn } from './learn.js';
import { MODULE_WATCH, moduleById } from './modules.js';
import { createPractice } from './practice.js';
import { GENERAL_CATEGORY, ROUNDS, roundById, roundByLabel } from './rounds.js';
import { SCENARIOS, SIMULATIONS, promptWithScenario } from './simulations.js';
import { STUDY_PLAN, sessionFor, stepsFor, upcomingSessions } from './study-plan.js';
import { NOTE_TEMPLATES } from './templates.js';

const CATEGORY_COLORS = {
  ...Object.fromEntries(ROUNDS.map((r) => [r.label, r.color])),
  [GENERAL_CATEGORY]: '#616773',
};

function categoryColor(name) {
  if (CATEGORY_COLORS[name]) return CATEGORY_COLORS[name];
  let hash = 0;
  for (let i = 0; i < String(name).length; i++) {
    hash = (hash * 31 + String(name).charCodeAt(i)) % 360;
  }
  return `hsl(${hash}, 52%, 44%)`;
}

function genLocalId(prefix) {
  return `${prefix}-${Math.random().toString(16).slice(2, 10)}`;
}

const state = {
  view: 'dashboard', // 'dashboard' (Hoy) | 'round' | 'notes' | 'note' | 'study' | 'cards' | 'bibliography' | 'settings'
  activeRound: null, // round id when view === 'round'
  notes: [],
  notesDir: 'notes/',
  settings: { targetDate: '', dailyGoal: 20, codeTheme: 'sunset', codeLineNumbers: true, categories: [] },
  dashboard: null,

  // Notes library view state
  notesViewSearch: '',
  notesViewCategory: 'all',
  notesViewTag: 'all',
  notesViewSort: 'updated', // 'updated' | 'title' | 'cards'

  // Note editor state
  activeNote: null,
  editorMode: 'preview', // 'preview' (default rendered Cornell) | 'edit' (edit all) | 'raw'
  inlineEditingRowId: null,
  inlineEditingSummary: false,
  previewRecallMode: false,
  revealedRows: new Set(),
  saveState: 'saved', // 'saved' | 'saving' | 'error'
  saveTimer: null,

  // Study mode state
  studyFilter: { category: 'all', noteId: '', dueOnly: true },
  studyQueue: [],
  studyIndex: 0,
  studyRevealed: false,
  studyStats: { reviewed: 0, passed: 0, again: 0 },

  // Cards browser state
  allCards: [],
  cardsSearch: '',
  cardsCategory: 'all',
  cardsStatus: 'all',
  cardsSource: 'all',
  cardsShowAnswers: true,
  collapsedCards: new Set(),

  // Bibliography view state
  bibSearch: '',
  bibPlatform: 'all',
  bibRound: 'all',
  bibTopic: 'all',
  bibStatus: 'all', // 'all' | 'pending' | 'reading' | 'done'

  // Glossary view state
  glossSearch: '',
  glossCat: 'all',
};

// DOM references
const mainEl = document.getElementById('main-content');
const dueBadgeEl = document.getElementById('nav-due-badge');
const totalNotesBadgeEl = document.getElementById('nav-total-notes-badge');
const totalCardsBadgeEl = document.getElementById('nav-total-cards-badge');
const sidebarProgressEl = document.getElementById('sidebar-progress-card');
const sidebarNotesDirEl = document.getElementById('sidebar-notes-dir');
const templateModalEl = document.getElementById('template-modal');
const templateGridEl = document.getElementById('template-grid');

const practice = createPractice({ state, mainEl, api, navigate, toast, escapeHtml, md, roundById });
const learn = createLearn({ state, mainEl, api, navigate, toast, escapeHtml, md, roundById, practice, startStudy });

function md(text) {
  return renderMarkdown(text, {
    codeTheme: state.settings.codeTheme || 'sunset',
    lineNumbers: state.settings.codeLineNumbers !== false,
  });
}

function codeThemeSelectHtml(id = 'quick-code-theme') {
  const current = state.settings.codeTheme || 'sunset';
  return `
    <select id="${id}" class="inline-code-theme-select" title="Tema del marco de código">
      ${CODE_THEMES.map(
        (t) => `<option value="${escapeHtml(t.id)}" ${t.id === current ? 'selected' : ''}>🎨 ${escapeHtml(t.name)}</option>`
      ).join('')}
    </select>
  `;
}

async function setCodeTheme(themeId) {
  state.settings.codeTheme = themeId;
  await api.saveSettings({ codeTheme: themeId });
  if (state.view === 'note') renderNoteView();
  else if (state.view === 'study') renderStudyView();
  else if (state.view === 'cards') renderCardsBrowser();
  else if (state.view === 'settings') renderSettings();
}

// `action` = { label, onClick } adds a button (e.g. Deshacer) and keeps the toast longer.
function toast(message, action = null) {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast';
  const text = document.createElement('span');
  text.textContent = message;
  el.appendChild(text);
  const dismiss = () => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s';
    setTimeout(() => el.remove(), 260);
  };
  if (action) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-action';
    btn.textContent = action.label;
    btn.addEventListener('click', () => {
      dismiss();
      action.onClick();
    });
    el.appendChild(btn);
  }
  container.appendChild(el);
  setTimeout(dismiss, action ? 6000 : 2400);
}

// Theme management
function initTheme() {
  const saved = localStorage.getItem('cornell-theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  document.getElementById('theme-icon').textContent = saved === 'dark' ? '☀' : '☾';
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('cornell-theme', next);
  document.getElementById('theme-icon').textContent = next === 'dark' ? '☀' : '☾';
}

// Data loading
async function refreshGlobalData() {
  const [notesRes, dashRes, settingsRes] = await Promise.all([
    api.listNotes(),
    api.getDashboard(),
    api.getSettings(),
  ]);
  state.notes = notesRes.notes || [];
  state.notesDir = notesRes.notesDir || 'notes/';
  state.dashboard = dashRes;
  state.settings = settingsRes;
  if (await learn.ensureLockedNotes()) state.dashboard = await api.getDashboard();

  sidebarNotesDirEl.textContent = `📁 ${state.notesDir}`;
  sidebarNotesDirEl.title = `Archivos Markdown locales en: ${state.notesDir}`;

  if (dashRes.dueToday > 0) {
    dueBadgeEl.hidden = false;
    dueBadgeEl.textContent = String(dashRes.dueToday);
  } else {
    dueBadgeEl.hidden = true;
  }
  if (totalNotesBadgeEl) {
    totalNotesBadgeEl.textContent = String(state.notes.length);
  }
  totalCardsBadgeEl.textContent = String(dashRes.totalCards || 0);

  renderRoundNav();
  renderSidebar();
}

function roundStats(round) {
  const empty = { notes: 0, totalCards: 0, dueCards: 0, masteryPercent: 0 };
  return (state.dashboard?.categories || []).find((c) => c.category === round.label) || empty;
}

function renderRoundNav() {
  const navEl = document.getElementById('nav-rounds');
  if (!navEl) return;
  navEl.innerHTML = ROUNDS.map((r) => {
    const stats = roundStats(r);
    return `
      <button class="nav-item" data-view="round" data-round="${r.id}">
        <span class="nav-icon">${r.icon}</span>
        <span>${escapeHtml(r.label)}</span>
        ${stats.dueCards > 0 ? `<span class="badge badge-warning">${stats.dueCards}</span>` : ''}
      </button>
    `;
  }).join('');
  navEl.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => navigate('round', { round: btn.dataset.round }));
  });
  updateNavActive();
}

function updateNavActive() {
  document.querySelectorAll('.nav-item').forEach((btn) => {
    const active =
      state.view === 'round' || state.view === 'practice' || state.view === 'module'
        ? btn.dataset.view === 'round' && btn.dataset.round === state.activeRound
        : btn.dataset.view === state.view || (state.view === 'note' && btn.dataset.view === 'notes');
    btn.classList.toggle('active', active);
  });
}

function renderSidebar() {
  const d = state.dashboard;
  if (!sidebarProgressEl || !d) return;
  const goalPct = Math.min(100, Math.round((d.reviewsToday / Math.max(1, d.dailyGoal)) * 100));
  const next = nextRound();
  const countdownLine = `<div class="sidebar-progress-row"><span>${next ? escapeHtml(next.round.short) : 'Rondas'}</span><strong>${
    next ? (next.days === 0 ? '¡Hoy!' : `en ${next.days}d`) : 'por confirmar'
  }</strong></div>`;

  sidebarProgressEl.innerHTML = `
    <div class="sidebar-progress-row">
      <span>Meta de hoy</span>
      <strong>${d.reviewsToday}/${d.dailyGoal}</strong>
    </div>
    <div class="progress-track" style="height:6px;">
      <div class="progress-fill" style="width:${goalPct}%"></div>
    </div>
    <div class="sidebar-progress-row">
      <span>Racha</span>
      <strong>${d.streak} día${d.streak === 1 ? '' : 's'}</strong>
    </div>
    ${countdownLine}
  `;
}

// Navigation
async function navigate(view, { round } = {}) {
  await flushPendingSave();
  if (view !== 'practice') practice.stop();
  state.view = view;
  if (round) state.activeRound = round;
  updateNavActive();
  renderSidebar();

  if (view === 'dashboard') {
    await refreshGlobalData();
    renderToday();
  } else if (view === 'round') {
    await refreshGlobalData();
    renderRound();
  } else if (view === 'practice') {
    await refreshGlobalData();
    await practice.render();
  } else if (view === 'module') {
    await refreshGlobalData();
    learn.render();
  } else if (view === 'glossary') {
    renderGlossary();
  } else if (view === 'guide') {
    renderGuide();
  } else if (view === 'notes') {
    await refreshGlobalData();
    renderNotesLibrary();
  } else if (view === 'study') {
    await loadStudySession();
  } else if (view === 'cards') {
    await loadCardsBrowser();
  } else if (view === 'bibliography') {
    await refreshGlobalData();
    renderBibliography();
  } else if (view === 'settings') {
    await refreshGlobalData();
    renderSettings();
  }
}

async function openNote(noteId, mode = 'preview') {
  await flushPendingSave();
  try {
    const note = await api.getNote(noteId);
    state.activeNote = note;
    state.view = 'note';
    state.editorMode = mode;
    state.inlineEditingRowId = null;
    state.inlineEditingSummary = false;
    state.previewRecallMode = false;
    state.revealedRows = new Set();
    state.saveState = 'saved';
    updateNavActive();
    renderSidebar();
    renderNoteView();
  } catch (err) {
    toast(`Error abriendo nota: ${err.message}`);
  }
}

// Template modal
function openTemplateModal() {
  templateGridEl.innerHTML = NOTE_TEMPLATES.map(
    (tpl) => `
      <button class="template-option" data-tpl="${escapeHtml(tpl.id)}">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <span class="template-option-title">${escapeHtml(tpl.name)}</span>
          <span class="badge"><span class="cat-dot" style="background:${categoryColor(tpl.badge)}"></span>${escapeHtml(tpl.badge)}</span>
        </div>
        <div class="template-option-desc">${escapeHtml(tpl.desc)}</div>
      </button>
    `
  ).join('');

  templateGridEl.querySelectorAll('.template-option').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const tpl = NOTE_TEMPLATES.find((t) => t.id === btn.dataset.tpl);
      if (!tpl) return;
      closeTemplateModal();
      try {
        const created = await api.createNote(tpl.payload);
        await refreshGlobalData();
        await openNote(created.id, 'edit');
        toast(`Nota creada: notes/${created.filename}`);
      } catch (err) {
        toast(`Error creando nota: ${err.message}`);
      }
    });
  });

  templateModalEl.hidden = false;
}

function closeTemplateModal() {
  templateModalEl.hidden = true;
}

// ==================== DASHBOARD VIEW ====================

function computeDaysUntil(targetDate) {
  if (!targetDate) return null;
  const [y, m, d] = targetDate.split('-').map(Number);
  if (!y || !m || !d) return null;
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.ceil((target - today) / (24 * 60 * 60 * 1000));
}

// Rounds are scheduled on separate days as the recruiter confirms them.
function nextRound() {
  const dates = state.settings.roundDates || {};
  return (
    ROUNDS.map((round) => ({ round, date: dates[round.id], days: computeDaysUntil(dates[round.id]) }))
      .filter((x) => x.days !== null && x.days >= 0)
      .sort((a, b) => a.days - b.days)[0] || null
  );
}

function roundDateLabel(roundId) {
  const date = (state.settings.roundDates || {})[roundId];
  const days = computeDaysUntil(date);
  if (days === null) return 'Fecha por confirmar';
  if (days < 0) return `Fue el ${formatPlanDate(date, { day: 'numeric', month: 'short' })}`;
  if (days === 0) return '¡Es hoy!';
  return `${formatPlanDate(date, { weekday: 'short', day: 'numeric', month: 'short' })} · en ${days} día${days === 1 ? '' : 's'}`;
}

// T-48 h / T-24 h / day-of protocol for the closest scheduled round.
function roundProtocolHtml(entry) {
  if (!entry || entry.days > 2) return '';
  const { round, days } = entry;
  const text =
    days === 2
      ? `En 2 días es tu ronda de <strong>${escapeHtml(round.label)}</strong>: hoy toca su <strong>simulacro completo</strong> con un escenario nuevo y su error log.`
      : days === 1
        ? `Mañana es tu ronda de <strong>${escapeHtml(round.label)}</strong>: sólo su hoja de 1 página y sus tarjetas. Nada nuevo, y 8 h de sueño.`
        : `Hoy es tu ronda de <strong>${escapeHtml(round.label)}</strong>: 30 min antes, protocolo de 3 minutos, 10 tarjetas fáciles y una STAR en voz alta. ¡Tú puedes!`;
  return `<div class="card protocol-banner" style="--round-color:${round.color};">${round.icon} ${text}</div>`;
}

// ==================== HOY (daily coach session) ====================

function localDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatPlanDate(dateStr, options = { weekday: 'long', day: 'numeric', month: 'long' }) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const text = new Date(y, m - 1, d).toLocaleDateString('es-MX', options);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function sessionProgress(date) {
  return (state.settings.planProgress || {})[date] || {};
}

function isStepDone(session, stepId) {
  const progress = sessionProgress(session.date);
  if (progress[stepId]) return true;
  if (stepId === 'reading' && session.reading.length === 0) return true;
  if (session.modules?.length && ['read', 'write', 'practice'].includes(stepId)) {
    const flag = { read: 'read', write: 'questionsDone', practice: 'practiced' }[stepId];
    return session.modules.every((id) => {
      const p = learn.progressOf(id);
      return p.done || p[flag];
    });
  }
  if (stepId === 'cards' && session.date === localDateString()) {
    const d = state.dashboard;
    return d.reviewsToday > 0 && (d.dueToday === 0 || d.reviewsToday >= d.dailyGoal);
  }
  return false;
}

async function setStepDone(date, stepId, done) {
  const planProgress = { ...(state.settings.planProgress || {}) };
  planProgress[date] = { ...(planProgress[date] || {}), [stepId]: done };
  try {
    state.settings = await api.saveSettings({ planProgress });
  } catch (err) {
    toast(`No se pudo guardar el avance: ${err.message}`);
  }
}

// The plan's "weakest" days point at the round with the lowest card mastery.
function resolveSession(session) {
  if (session?.modules) session = { ...session, watch: session.modules.some((id) => MODULE_WATCH[id]) };
  if (!session || session.round !== 'weakest') return session;
  const weakest = [...ROUNDS].sort((a, b) => roundStats(a).masteryPercent - roundStats(b).masteryPercent)[0];
  return {
    ...session,
    round: weakest.id,
    title: `${session.title}: ${weakest.label}`,
    simulation: session.simulation ? { ...session.simulation, round: weakest.id } : undefined,
  };
}

function startStudy(filter) {
  state.studyFilter = { category: 'all', noteId: '', dueOnly: true, ...filter };
  navigate('study');
}

function bibItemHtml(ref) {
  const item = BIBLIOGRAPHY.find((b) => b.id === ref.bib);
  if (!item) return `<li>${escapeHtml(ref.what)}</li>`;
  return `
    <li>
      <strong>${escapeHtml(item.title)}</strong> — ${escapeHtml(ref.what)}
      ${item.url ? `<a class="today-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">Abrir ↗</a>` : `<span class="muted"> · ${escapeHtml(BIB_PLATFORMS[item.platform].label)}</span>`}
    </li>
  `;
}

function moduleButtonsHtml(session, stage) {
  return `<div class="exercise-actions">${session.modules
    .map((id) => {
      const m = moduleById(id);
      return m ? `<button class="btn-small btn-primary today-open-module" data-module="${id}" data-stage="${stage}">${escapeHtml(m.title)} →</button>` : '';
    })
    .join('')}</div>`;
}

function stepBodyHtml(session, step) {
  const d = state.dashboard;
  if (session.modules?.length) {
    if (step.id === 'read') return moduleButtonsHtml(session, 'read');
    if (step.id === 'write') return moduleButtonsHtml(session, 'questions');
    if (step.id === 'practice') return moduleButtonsHtml(session, 'practice');
    if (step.id === 'watch') {
      return `<ul class="today-list">${session.modules.flatMap((id) => MODULE_WATCH[id] || []).map((w) => `<li>${escapeHtml(w)}</li>`).join('')}</ul>`;
    }
    if (step.id === 'cards') {
      return `
        <p class="today-step-meta">${d.dueToday > 0 ? `${d.dueToday} tarjetas para hoy · llevas ${d.reviewsToday}` : `Sin pendientes · llevas ${d.reviewsToday}`}</p>
        <div class="exercise-actions">
          ${moduleButtonsHtml(session, 'review')}
          <button class="btn-small today-start-cards">⚡ Repasar</button>
        </div>`;
    }
  }
  if (step.id === 'cards') {
    return `
      <p class="today-step-meta">${d.dueToday > 0 ? `${d.dueToday} tarjetas pendientes · llevas ${d.reviewsToday} hoy` : `Sin pendientes · llevas ${d.reviewsToday} hoy`}</p>
      <button class="btn-small btn-primary today-start-cards">⚡ ${d.dueToday > 0 ? 'Repasar pendientes' : 'Practicar tarjetas'}</button>
    `;
  }
  if (step.id === 'reading') {
    return session.reading.length === 0
      ? `<p class="today-step-meta">Hoy no hay lectura: es día de práctica.</p>`
      : `<ul class="today-list">${session.reading.map(bibItemHtml).join('')}</ul>`;
  }
  if (step.id === 'practice') {
    const round = roundById(session.round);
    return `
      <ul class="today-list">${session.practice.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul>
      <button class="btn-small today-open-round" data-round="${round.id}">${round.icon} Abrir ejercicios de ${escapeHtml(round.short)}</button>
    `;
  }
  if (step.id === 'simulation') {
    const sim = session.simulation;
    const round = roundById(sim.round);
    const scenario = (SCENARIOS[sim.round] || []).find((sc) => sc.id === sim.scenario);
    return `
      <p class="today-step-meta">${round.icon} ${escapeHtml(SIMULATIONS[sim.round].title)}${scenario ? ` · escenario: <strong>${escapeHtml(scenario.title)}</strong>` : ''}</p>
      <div class="exercise-actions">
        <button class="btn-small btn-primary today-copy-sim" data-round="${sim.round}" data-scenario="${sim.scenario || ''}">Copiar prompt</button>
        <button class="btn-small today-open-round" data-round="${sim.round}">Cómo usarlo</button>
      </div>
    `;
  }
  if (step.id === 'debrief') {
    return `<button class="btn-small today-open-errorlog" data-note-id="errorlog-${session.simulation.round}">📄 Abrir error log de ${escapeHtml(roundById(session.simulation.round).short)}</button>`;
  }
  return `<p class="today-step-meta">${escapeHtml(session.star)}</p>`;
}

function renderToday() {
  const d = state.dashboard;
  if (!d) return;
  const today = localDateString();
  const session = resolveSession(sessionFor(today));
  const isToday = session?.date === today;
  const next = nextRound();
  const round = session && !session.rest ? roundById(session.round) : null;

  const countdown = next
    ? `<span class="badge badge-accent">${next.round.icon} ${escapeHtml(next.round.short)} ${next.days === 0 ? 'es hoy' : `en ${next.days} día${next.days === 1 ? '' : 's'}`}</span>`
    : `<button class="btn-small" id="today-set-date">📅 Fechas por confirmar · agendar</button>`;

  let sessionHtml;
  if (!session) {
    sessionHtml = `
      <div class="card today-session">
        <h2 class="today-session-title">Modo mantenimiento</h2>
        <p class="muted">El plan día a día terminó. Repasa tus pendientes todos los días y, antes de cada ronda, sigue el protocolo: simulacro 48 h antes, hoja de 1 página 24 h antes y calentamiento de 30 min.</p>
        <button class="btn btn-primary today-start-cards">⚡ Repasar pendientes (${d.dueToday})</button>
      </div>
    `;
  } else if (session.rest && isToday) {
    sessionHtml = `
      <div class="card today-session today-rest">
        <div class="today-kicker">${escapeHtml(formatPlanDate(today))}</div>
        <h2 class="today-session-title">🌿 ${escapeHtml(session.title)}</h2>
        <p class="muted">Hoy toca descansar de verdad: el descanso también es parte del plan. Si te da tranquilidad, 10 minutos de tarjetas y nada más.</p>
        <button class="btn-small today-start-cards">10 min de tarjetas (opcional)</button>
      </div>
    `;
  } else {
    const steps = stepsFor(session);
    const done = steps.filter((step) => isStepDone(session, step.id)).length;
    const pct = Math.round((done / steps.length) * 100);
    sessionHtml = `
      <div class="card today-session" style="--round-color:${round.color};">
        <div class="today-session-head">
          <div>
            <div class="today-kicker">${isToday ? (session.modules?.length ? 'Tutorial de hoy' : 'Sesión de hoy') : `Próxima sesión · ${escapeHtml(formatPlanDate(session.date))}`} · ${round.icon} ${escapeHtml(round.label)}</div>
            <h2 class="today-session-title">${escapeHtml(session.title)}</h2>
            <div class="muted round-tile-sub">${
              session.full
                ? 'Día completo · ~4.5 h en dos bloques (mañana: estudio · tarde: simulacro)'
                : session.half
                  ? 'Medio día · ~2.5 h, el resto es descanso'
                  : 'Sesión de tarde · 7 a 10 pm (3 h)'
            }</div>
          </div>
          <div class="today-session-progress">
            <strong>${done}/${steps.length}</strong>
            <span class="muted">pasos</span>
          </div>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:${round.color};"></div></div>
        <ol class="today-steps">
          ${steps.map((step, i) => {
            const stepDone = isStepDone(session, step.id);
            return `
              <li class="today-step ${stepDone ? 'done' : ''}">
                <button type="button" class="today-check" data-step="${step.id}" aria-pressed="${stepDone}" title="${stepDone ? 'Marcar como pendiente' : 'Marcar como hecho'}">
                  ${stepDone ? '✓' : i + 1}
                </button>
                <div class="today-step-main">
                  <div class="today-step-title">
                    <strong>${step.icon ? `${step.icon} ` : ''}${escapeHtml(step.label)}</strong>
                    <span class="muted">${step.minutes} min</span>
                  </div>
                  <div class="today-step-hint muted">${escapeHtml(step.hint)}</div>
                  ${stepBodyHtml(session, step)}
                </div>
              </li>
            `;
          }).join('')}
        </ol>
        <p class="form-hint" style="margin:12px 0 0;">¿Día pesado? Usa el <strong>Modo Ligero</strong>: tarjetas, 30 min de práctica y la STAR. Mejor constante que intenso.</p>
      </div>
    `;
  }

  const upcoming = upcomingSessions(today, 4)
    .filter((s) => s.date !== session?.date)
    .slice(0, 3)
    .map(resolveSession);

  mainEl.innerHTML = `
    <div class="container-narrow">
      <div class="page-header">
        <div>
          <h1 class="page-title">Hoy</h1>
          <p class="page-subtitle">${escapeHtml(formatPlanDate(today))}</p>
        </div>
        <div class="today-header-right">${countdown}<button class="btn-small" id="today-guide">❓ Cómo funciona</button></div>
      </div>

      ${roundProtocolHtml(next)}
      ${sessionHtml}

      <div class="today-stats">
        <div><strong>${d.reviewsToday}/${d.dailyGoal}</strong><span>repasos hoy</span></div>
        <div><strong>${d.streak} día${d.streak === 1 ? '' : 's'}</strong><span>racha</span></div>
        <div><strong>${d.retentionRate !== null ? `${d.retentionRate}%` : '—'}</strong><span>retención</span></div>
        <div><strong>${d.dueToday}</strong><span>pendientes</span></div>
      </div>

      <h2 class="section-title">Preparación por ronda</h2>
      <div class="round-grid">
        ${ROUNDS.map((r) => {
          const stats = roundStats(r);
          return `
            <button type="button" class="card round-tile" data-round="${r.id}" style="--round-color:${r.color};">
              <div class="round-tile-head">
                <span class="round-tile-name">${r.icon} ${escapeHtml(r.short)}</span>
                ${stats.dueCards > 0 ? `<span class="badge badge-warning">${stats.dueCards} pendientes</span>` : stats.totalCards > 0 ? `<span class="badge badge-success">Al día</span>` : `<span class="badge">Sin tarjetas</span>`}
              </div>
              <div class="round-tile-value">${stats.masteryPercent}%</div>
              <div class="progress-track"><div class="progress-fill" style="width:${stats.masteryPercent}%;background:${r.color};"></div></div>
              <div class="muted round-tile-sub">${stats.notes} nota${stats.notes === 1 ? '' : 's'} · ${stats.totalCards} tarjetas</div>
            </button>
          `;
        }).join('')}
      </div>

      ${
        upcoming.length > 0
          ? `
        <h2 class="section-title">Lo que viene</h2>
        <div class="card upcoming-list">
          ${upcoming
            .map((s) => {
              const r = roundById(s.round);
              return `
                <div class="upcoming-row">
                  <span class="upcoming-date">${escapeHtml(formatPlanDate(s.date, { weekday: 'short', day: 'numeric', month: 'short' }))}</span>
                  <span class="badge" style="color:${r.color};">${r.icon} ${escapeHtml(r.short)}</span>
                  <span class="upcoming-title">${escapeHtml(s.title)}</span>
                </div>
              `;
            })
            .join('')}
        </div>`
          : ''
      }
    </div>
  `;

  mainEl.querySelectorAll('.today-start-cards').forEach((btn) => {
    btn.addEventListener('click', () => startStudy({ dueOnly: d.dueToday > 0 }));
  });
  document.getElementById('today-set-date')?.addEventListener('click', () => navigate('settings'));
  document.getElementById('today-guide')?.addEventListener('click', () => navigate('guide'));
  mainEl.querySelectorAll('.today-check').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await setStepDone(session.date, btn.dataset.step, !isStepDone(session, btn.dataset.step));
      renderToday();
    });
  });
  mainEl.querySelectorAll('.today-open-module').forEach((btn) => {
    btn.addEventListener('click', () => learn.open(btn.dataset.module, btn.dataset.stage));
  });
  mainEl.querySelectorAll('.today-copy-sim').forEach((btn) => {
    btn.addEventListener('click', () => {
      const scenario = (SCENARIOS[btn.dataset.round] || []).find((sc) => sc.id === btn.dataset.scenario);
      practice.copyText(promptWithScenario(btn.dataset.round, scenario));
    });
  });
  mainEl.querySelectorAll('.today-open-errorlog').forEach((btn) => {
    btn.addEventListener('click', () => openNote(btn.dataset.noteId, 'preview'));
  });
  mainEl.querySelectorAll('.today-open-round').forEach((btn) => {
    btn.addEventListener('click', () => navigate('round', { round: btn.dataset.round }));
  });
  mainEl.querySelectorAll('.round-tile').forEach((tile) => {
    tile.addEventListener('click', () => navigate('round', { round: tile.dataset.round }));
  });
}

// ==================== ROUND PAGE ====================

function renderRound() {
  const round = roundById(state.activeRound) || ROUNDS[0];
  const stats = roundStats(round);
  const notes = state.notes.filter((n) => n.category === round.label);
  const readings = BIBLIOGRAPHY.filter((b) => b.rounds.includes(round.id)).sort((a, b) => a.priority - b.priority);
  const today = localDateString();
  const sessions = STUDY_PLAN.filter((s) => s.round === round.id && !s.rest && s.date >= today);

  mainEl.innerHTML = `
    <div class="container-narrow">
      <div class="page-header">
        <div>
          <h1 class="page-title">${round.icon} ${escapeHtml(round.label)}</h1>
          <p class="page-subtitle">${escapeHtml(round.format)}</p>
          <p class="round-date">📅 ${escapeHtml(roundDateLabel(round.id))} <button class="btn-small" id="round-edit-date">Cambiar</button></p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn" id="round-new-note">+ Nota de esta ronda</button>
          <button class="btn btn-primary" id="round-study" ${stats.totalCards === 0 ? 'disabled' : ''}>
            ⚡ ${stats.dueCards > 0 ? `Repasar ${stats.dueCards} pendientes` : 'Practicar esta ronda'}
          </button>
        </div>
      </div>

      <div class="round-layout">
        <div class="card" style="--round-color:${round.color};">
          <h2 class="card-title"><span>Qué evalúan</span></h2>
          <ul class="today-list">${round.evaluates.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}</ul>
        </div>
        <div class="card round-progress-card">
          <h2 class="card-title"><span>Tu preparación</span></h2>
          <div class="round-tile-value" style="color:${round.color};">${stats.masteryPercent}%</div>
          <div class="progress-track"><div class="progress-fill" style="width:${stats.masteryPercent}%;background:${round.color};"></div></div>
          <p class="muted round-tile-sub">${stats.notes} nota${stats.notes === 1 ? '' : 's'} · ${stats.totalCards} tarjetas · ${stats.dueCards} pendientes</p>
        </div>
      </div>

      ${(() => {
        const html = learn.roundSectionHtml(round.id);
        return html ? `<h2 class="section-title">Módulos de estudio <span class="muted round-tile-sub">lectura → preguntas → práctica → repaso</span></h2>${html}` : '';
      })()}

      <h2 class="section-title">${round.id === 'agentic' ? 'Práctica guiada 20 + 5' : round.id === 'behavioral' ? 'Historias STAR' : 'Ejercicios'}</h2>
      <div id="round-exercises"><p class="muted">Cargando…</p></div>

      <h2 class="section-title">Simulacro realista</h2>
      <div id="round-simulation"><p class="muted">Cargando…</p></div>

      <h2 class="section-title">Notas</h2>
      ${
        notes.length === 0
          ? `<div class="empty-state" style="padding:28px 20px;">
              <h3>Aún no hay notas de esta ronda</h3>
              <p class="muted">Crea una con la plantilla de la ronda para que sus tarjetas entren a tu repaso diario.</p>
            </div>`
          : `<div class="card round-notes">
              ${notes
                .map(
                  (n) => `
                <button type="button" class="round-note-row" data-note-id="${escapeHtml(n.id)}">
                  <span class="round-note-title">${escapeHtml(n.title)}</span>
                  <span class="badge">⚡ ${n.cardCount}</span>
                </button>`
                )
                .join('')}
            </div>`
      }

      ${
        sessions.length > 0
          ? `<h2 class="section-title">Sesiones del plan</h2>
            <div class="card upcoming-list">
              ${sessions
                .map(
                  (s) => `
                <div class="upcoming-row">
                  <span class="upcoming-date">${escapeHtml(formatPlanDate(s.date, { weekday: 'short', day: 'numeric', month: 'short' }))}</span>
                  <span class="upcoming-title">${escapeHtml(s.title)}</span>
                </div>`
                )
                .join('')}
            </div>`
          : ''
      }

      <h2 class="section-title">Lecturas prioritarias</h2>
      <div class="card round-notes">
        ${readings
          .slice(0, 6)
          .map(
            (b) => `
          <div class="round-reading-row">
            <div>
              <strong>${escapeHtml(b.title)}</strong>
              <div class="muted round-tile-sub">${escapeHtml(BIB_PLATFORMS[b.platform].label)} · Prioridad ${b.priority} · ${b.chapters.length} capítulo${b.chapters.length === 1 ? '' : 's'}</div>
            </div>
            <span class="${BIB_STATUS[bibStatusOf(b.id)].badge}">${BIB_STATUS[bibStatusOf(b.id)].label}</span>
          </div>`
          )
          .join('')}
        <button class="btn-small" id="round-open-bib" style="margin-top:10px;">
          ${readings.length > 6 ? `Ver las ${readings.length} lecturas con sus capítulos →` : 'Ver capítulos en Bibliografía →'}
        </button>
      </div>
    </div>
  `;

  document.getElementById('round-study')?.addEventListener('click', () =>
    startStudy({ category: round.label, dueOnly: stats.dueCards > 0 })
  );
  document.getElementById('round-new-note')?.addEventListener('click', openTemplateModal);
  document.getElementById('round-edit-date')?.addEventListener('click', () => navigate('settings'));
  document.getElementById('round-open-bib')?.addEventListener('click', () => {
    state.bibRound = round.id;
    navigate('bibliography');
  });
  mainEl.querySelectorAll('.round-note-row').forEach((btn) => {
    btn.addEventListener('click', () => openNote(btn.dataset.noteId, 'preview'));
  });
  learn.bindOpenButtons();
  practice.roundSectionHtml(round.id).then((html) => {
    const el = document.getElementById('round-exercises');
    if (!el || state.view !== 'round' || state.activeRound !== round.id) return;
    el.innerHTML = html || '<p class="muted">Esta ronda todavía no tiene ejercicios.</p>';
    practice.bindRoundSection();
  });
  practice.simulationSectionHtml(round.id, stats).then((html) => {
    const el = document.getElementById('round-simulation');
    if (!el || state.view !== 'round' || state.activeRound !== round.id) return;
    el.innerHTML = html;
    practice.bindSimulationSection(round.id, renderRound);
  });
}

function stripMarkdownPreview(text) {
  return String(text || '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/[*_`~=#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function renderNotesLibrary() {
  const cats = ['all', ...(state.settings.categories || [])];
  const catCounts = { all: state.notes.length };
  const allTagsSet = new Set();

  for (const n of state.notes) {
    if (!cats.includes(n.category)) cats.push(n.category);
    catCounts[n.category] = (catCounts[n.category] || 0) + 1;
    for (const t of n.tags || []) allTagsSet.add(t);
  }
  const allTags = [...allTagsSet].sort();

  const q = state.notesViewSearch.trim().toLowerCase();
  let filtered = state.notes.filter((n) => {
    if (state.notesViewCategory !== 'all' && n.category !== state.notesViewCategory) return false;
    if (state.notesViewTag !== 'all' && !(n.tags || []).includes(state.notesViewTag)) return false;
    if (!q) return true;
    const rowsText = (n.rows || []).map((r) => `${r.cue} ${r.notes}`).join(' ');
    const hay = `${n.title} ${n.category} ${(n.tags || []).join(' ')} ${n.summary || ''} ${rowsText}`.toLowerCase();
    return hay.includes(q);
  });

  if (state.notesViewSort === 'title') {
    filtered = [...filtered].sort((a, b) => a.title.localeCompare(b.title));
  } else if (state.notesViewSort === 'cards') {
    filtered = [...filtered].sort((a, b) => (b.cardCount || 0) - (a.cardCount || 0));
  } else {
    filtered = [...filtered].sort((a, b) => (b.updated || '').localeCompare(a.updated || '') || a.title.localeCompare(b.title));
  }

  mainEl.innerHTML = `
    <div class="container-narrow">
      <div class="page-header">
        <div>
          <h1 class="page-title">Mis Notas Cornell</h1>
          <p class="page-subtitle">${filtered.length} de ${state.notes.length} notas · Guardadas localmente en <code>${escapeHtml(state.notesDir)}</code></p>
        </div>
        <button class="btn btn-primary" id="notes-lib-new">+ Nueva nota Cornell</button>
      </div>

      <div class="card" style="margin-bottom:18px;padding:14px 16px;">
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
          <input
            type="search"
            id="notes-lib-search"
            value="${escapeHtml(state.notesViewSearch)}"
            placeholder="Buscar notas por título, resumen, contenido o etiqueta... (⌘K)"
            style="flex:1;min-width:220px;padding:8px 11px;border:1px solid var(--border);border-radius:6px;background:var(--surface-subtle);"
          />
          <select id="notes-lib-tag" class="meta-select" aria-label="Filtrar por etiqueta">
            <option value="all" ${state.notesViewTag === 'all' ? 'selected' : ''}>Todas las etiquetas</option>
            ${allTags
              .map((t) => `<option value="${escapeHtml(t)}" ${state.notesViewTag === t ? 'selected' : ''}>#${escapeHtml(t)}</option>`)
              .join('')}
          </select>
          <select id="notes-lib-sort" class="meta-select" aria-label="Ordenar notas">
            <option value="updated" ${state.notesViewSort === 'updated' ? 'selected' : ''}>Ordenar: Más recientes</option>
            <option value="title" ${state.notesViewSort === 'title' ? 'selected' : ''}>Ordenar: Alfabético (A-Z)</option>
            <option value="cards" ${state.notesViewSort === 'cards' ? 'selected' : ''}>Ordenar: Más flashcards</option>
          </select>
        </div>
        <div class="category-pills" style="margin:0;">
          ${cats
            .map((cat) => {
              const label = cat === 'all' ? 'Todas' : cat;
              const count = catCounts[cat] || 0;
              const active = state.notesViewCategory === cat ? 'active' : '';
              return `<button type="button" class="cat-pill notes-lib-cat ${active}" data-cat="${escapeHtml(cat)}">${escapeHtml(label)} (${count})</button>`;
            })
            .join('')}
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="empty-state">
              <h3>${state.notes.length === 0 ? 'Aún no tienes notas Cornell' : 'Sin notas que coincidan'}</h3>
              <p class="muted" style="margin-bottom:16px;">${
                state.notes.length === 0
                  ? 'Crea tu primera nota usando una plantilla del Power Day.'
                  : 'Prueba cambiando el filtro de categoría o el término de búsqueda.'
              }</p>
              <button class="btn btn-primary" id="notes-lib-empty-new">+ Nueva nota Cornell</button>
            </div>`
          : `<div class="notes-grid">
              ${filtered
                .map((n) => {
                  const summaryPreview = stripMarkdownPreview(n.summary) || 'Sin resumen todavía...';
                  const rowCount = (n.rows || []).length;
                  return `
                  <article class="note-library-card" data-note-id="${escapeHtml(n.id)}">
                    <div class="note-library-top">
                      <span class="badge"><span class="cat-dot" style="background:${categoryColor(n.category)}"></span>${escapeHtml(n.category)}</span>
                      <span class="muted" style="font-size:11.5px;">${escapeHtml(n.updated || '')}</span>
                    </div>
                    <h3 class="note-library-title">${escapeHtml(n.title)}</h3>
                    <div class="note-library-summary">${escapeHtml(summaryPreview)}</div>
                    ${
                      (n.tags || []).length > 0
                        ? `<div class="note-library-tags">
                            ${n.tags.slice(0, 5).map((t) => `<span class="tag-chip">#${escapeHtml(t)}</span>`).join('')}
                          </div>`
                        : ''
                    }
                    <div class="note-library-footer">
                      <span class="muted" style="font-size:12px;">
                        ${rowCount} cue${rowCount === 1 ? '' : 's'} · <strong>⚡ ${n.cardCount || 0} cards</strong>
                      </span>
                      <div style="display:flex;gap:6px;">
                        <button type="button" class="btn-small notes-lib-study" data-note-id="${escapeHtml(n.id)}" ${(n.cardCount || 0) === 0 ? 'disabled style="opacity:0.45;"' : ''}>⚡ Estudiar</button>
                        <button type="button" class="btn-small btn-primary notes-lib-open" data-note-id="${escapeHtml(n.id)}">Abrir</button>
                      </div>
                    </div>
                  </article>
                `;
                })
                .join('')}
            </div>`
      }
    </div>
  `;

  document.getElementById('notes-lib-new')?.addEventListener('click', openTemplateModal);
  document.getElementById('notes-lib-empty-new')?.addEventListener('click', openTemplateModal);

  const searchInput = document.getElementById('notes-lib-search');
  searchInput?.addEventListener('input', (e) => {
    state.notesViewSearch = e.target.value;
    const pos = e.target.selectionStart;
    renderNotesLibrary();
    const nextInput = document.getElementById('notes-lib-search');
    if (nextInput) {
      nextInput.focus();
      nextInput.setSelectionRange(pos, pos);
    }
  });

  document.getElementById('notes-lib-tag')?.addEventListener('change', (e) => {
    state.notesViewTag = e.target.value;
    renderNotesLibrary();
  });

  document.getElementById('notes-lib-sort')?.addEventListener('change', (e) => {
    state.notesViewSort = e.target.value;
    renderNotesLibrary();
  });

  mainEl.querySelectorAll('.notes-lib-cat').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.notesViewCategory = btn.dataset.cat;
      renderNotesLibrary();
    });
  });

  mainEl.querySelectorAll('.note-library-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      openNote(card.dataset.noteId, 'preview');
    });
  });

  mainEl.querySelectorAll('.notes-lib-open').forEach((btn) => {
    btn.addEventListener('click', () => openNote(btn.dataset.noteId, 'preview'));
  });

  mainEl.querySelectorAll('.notes-lib-study').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.studyFilter = { category: 'all', noteId: btn.dataset.noteId, dueOnly: false };
      navigate('study');
    });
  });
}

// ==================== CORNELL NOTE EDITOR VIEW ====================

function countActiveCardsInNote(note) {
  const autoCount = (note.rows || []).filter((r) => r.isCard !== false && r.cue?.trim() && r.notes?.trim()).length;
  const manualCount = (note.extraCards || []).filter((c) => c.front?.trim() && c.back?.trim()).length;
  return { autoCount, manualCount, total: autoCount + manualCount };
}

function scheduleSave() {
  state.saveState = 'saving';
  updateSaveIndicator();
  if (state.saveTimer) clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(() => {
    saveActiveNoteNow();
  }, 550);
}

async function flushPendingSave() {
  if (state.saveTimer) {
    clearTimeout(state.saveTimer);
    state.saveTimer = null;
    await saveActiveNoteNow();
  }
}

async function saveActiveNoteNow(rawMarkdownOverride = null) {
  if (!state.activeNote) return;
  try {
    state.saveState = 'saving';
    updateSaveIndicator();
    const payload =
      rawMarkdownOverride !== null
        ? { rawMarkdown: rawMarkdownOverride }
        : {
            title: state.activeNote.title,
            category: state.activeNote.category,
            tags: state.activeNote.tags,
            rows: state.activeNote.rows,
            summary: state.activeNote.summary,
            extraCards: state.activeNote.extraCards,
          };
    const updated = await api.updateNote(state.activeNote.id, payload);
    if (rawMarkdownOverride !== null || state.activeNote.id !== updated.id) {
      state.activeNote = updated;
    } else {
      // Keep the same object: the rendered rows and their handlers hold a
      // reference to it, and the user may have kept editing while this save
      // was in flight. Only take the fields the server computes.
      const { title, category, tags, rows, summary, extraCards, ...serverFields } = updated;
      Object.assign(state.activeNote, serverFields);
    }
    state.saveState = 'saved';
    updateSaveIndicator();
    await refreshGlobalData();
    updateCardCountBadgesInEditor();
  } catch (err) {
    state.saveState = 'error';
    updateSaveIndicator();
    toast(`Error al guardar: ${err.message}`);
  }
}

function updateSaveIndicator() {
  const dot = document.getElementById('save-dot');
  const txt = document.getElementById('save-text');
  if (!dot || !txt || !state.activeNote) return;
  if (state.saveState === 'saving') {
    dot.className = 'save-dot saving';
    txt.textContent = 'Guardando...';
  } else if (state.saveState === 'error') {
    dot.className = 'save-dot';
    dot.style.background = 'var(--danger)';
    txt.textContent = 'Error al guardar';
  } else {
    dot.className = 'save-dot';
    dot.style.background = '';
    txt.textContent = `Guardado en notes/${state.activeNote.filename}`;
  }
}

function updateCardCountBadgesInEditor() {
  if (!state.activeNote) return;
  const counts = countActiveCardsInNote(state.activeNote);
  const studyBtn = document.getElementById('btn-study-this-note');
  if (studyBtn) {
    studyBtn.textContent = `⚡ Estudiar nota (${counts.total})`;
    studyBtn.disabled = counts.total === 0;
  }
  const summaryBadge = document.getElementById('note-cards-summary-badge');
  if (summaryBadge) {
    summaryBadge.textContent = `${counts.autoCount} auto Cornell + ${counts.manualCount} manuales = ${counts.total} cards`;
  }
}

function autoResizeTextarea(el) {
  el.style.height = 'auto';
  el.style.height = Math.max(84, el.scrollHeight + 4) + 'px';
}

function insertMarkdownSnippet(textarea, type) {
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const selected = textarea.value.slice(start, end) || 'texto';
  let replacement = selected;

  if (type === 'bold') replacement = `**${selected}**`;
  else if (type === 'italic') replacement = `*${selected}*`;
  else if (type === 'code') replacement = `\`${selected}\``;
  else if (type === 'highlight') replacement = `==${selected}==`;
  else if (type === 'list') replacement = `\n- ${selected}`;
  else if (type === 'codeblock') replacement = `\n\`\`\`ts title="snippet.ts"\n${selected}\n\`\`\`\n`;
  else if (type === 'table') {
    replacement = `\n| Concepto | Pros | Contras |\n| --- | --- | --- |\n| Opción A | ... | ... |\n`;
  }

  textarea.setRangeText(replacement, start, end, 'end');
  textarea.focus();
  textarea.dispatchEvent(new Event('input', { bubbles: true }));
}

function renderNoteView() {
  const note = state.activeNote;
  if (!note) return;

  const counts = countActiveCardsInNote(note);
  const categories = [...new Set([...(state.settings.categories || []), note.category])];

  mainEl.innerHTML = `
    <div class="container-narrow">
      <div class="editor-topbar">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-ghost" id="btn-back-to-notes" title="Volver a Mis Notas">← Notas</button>
          <div class="segmented" role="tablist">
            <button class="${state.editorMode === 'preview' ? 'active' : ''}" data-mode="preview">Vista Cornell</button>
            <button class="${state.editorMode === 'edit' ? 'active' : ''}" data-mode="edit">Editar todo</button>
            <button class="${state.editorMode === 'raw' ? 'active' : ''}" data-mode="raw">Markdown .md</button>
          </div>
          <span class="save-indicator">
            <span class="save-dot" id="save-dot"></span>
            <span id="save-text">Guardado en notes/${escapeHtml(note.filename)}</span>
          </span>
        </div>

        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${state.editorMode === 'preview' ? codeThemeSelectHtml('preview-code-theme') : ''}
          <button class="btn btn-primary" id="btn-study-this-note" ${counts.total === 0 ? 'disabled' : ''}>
            ⚡ Estudiar nota (${counts.total})
          </button>
          <button class="btn" id="btn-download-md" title="Descargar archivo .md">↓ .md</button>
          <button class="btn btn-danger" id="btn-delete-note" title="Eliminar nota">Eliminar</button>
        </div>
      </div>

      ${state.editorMode === 'raw' ? renderRawMarkdownEditor(note) : renderCornellSheet(note, categories, counts)}
    </div>
  `;

  document.getElementById('btn-back-to-notes')?.addEventListener('click', () => navigate('notes'));

  // Mode switcher
  mainEl.querySelectorAll('.segmented button').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await flushPendingSave();
      state.editorMode = btn.dataset.mode;
      state.inlineEditingRowId = null;
      state.inlineEditingSummary = false;
      if (state.editorMode === 'raw' || state.editorMode === 'preview') {
        state.activeNote = await api.getNote(note.id);
      }
      renderNoteView();
    });
  });

  document.getElementById('preview-code-theme')?.addEventListener('change', (e) => {
    setCodeTheme(e.target.value);
  });

  document.getElementById('btn-study-this-note').addEventListener('click', async () => {
    await flushPendingSave();
    state.studyFilter = { category: 'all', noteId: note.id, dueOnly: false };
    navigate('study');
  });

  document.getElementById('btn-download-md').addEventListener('click', async () => {
    await flushPendingSave();
    const fresh = await api.getNote(note.id);
    const blob = new Blob([fresh.rawMarkdown || ''], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fresh.filename;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('btn-delete-note').addEventListener('click', async () => {
    if (!confirm(`¿Eliminar "${note.title}" y su archivo local notes/${note.filename}?`)) return;
    await api.deleteNote(note.id);
    state.activeNote = null;
    toast('Nota eliminada');
    await navigate('dashboard');
  });

  if (state.editorMode === 'raw') {
    bindRawMarkdownEvents(note);
  } else if (state.editorMode === 'edit') {
    bindCornellEditEvents(note);
  } else {
    bindCornellPreviewEvents(note);
  }
}

function renderRawMarkdownEditor(note) {
  return `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:10px;">
        <div>
          <strong>Archivo local:</strong> <code>${escapeHtml(note.filePath || `notes/${note.filename}`)}</code>
        </div>
        <button class="btn btn-primary" id="btn-save-raw-md">Guardar cambios del .md</button>
      </div>
      <textarea id="raw-md-textarea" class="raw-md-editor">${escapeHtml(note.rawMarkdown || '')}</textarea>
      <p class="form-hint">
        Este es exactamente el archivo Markdown guardado en tu disco. Puedes editarlo aquí o en VS Code / Obsidian y los cambios se sincronizan al instante.
      </p>
    </div>
  `;
}

function bindRawMarkdownEvents() {
  const ta = document.getElementById('raw-md-textarea');
  document.getElementById('btn-save-raw-md').addEventListener('click', async () => {
    await saveActiveNoteNow(ta.value);
    toast('Archivo .md guardado y sincronizado');
  });
}

function renderCornellSheet(note, categories, counts) {
  const isEditAll = state.editorMode === 'edit';

  const headerHtml = isEditAll
    ? `
      <div class="cornell-header">
        <input type="text" id="note-title-input" class="note-title-input" value="${escapeHtml(note.title)}" placeholder="Título del tema..." />
        <div class="note-meta-bar">
          <select id="note-category-select" class="meta-select" aria-label="Categoría">
            ${categories
              .map((c) => `<option value="${escapeHtml(c)}" ${c === note.category ? 'selected' : ''}>${escapeHtml(c)}</option>`)
              .join('')}
          </select>
          <div class="tags-input-wrap" id="tags-wrap">
            ${(note.tags || [])
              .map(
                (t) => `<span class="tag-chip">#${escapeHtml(t)} <button type="button" class="remove-tag-btn" data-tag="${escapeHtml(t)}">×</button></span>`
              )
              .join('')}
            <input type="text" id="tag-input" placeholder="+ etiqueta (Enter)" />
          </div>
          <span class="badge" id="note-cards-summary-badge">
            ${counts.autoCount} auto Cornell + ${counts.manualCount} manuales = ${counts.total} cards
          </span>
        </div>
      </div>
    `
    : `
      <div class="cornell-header">
        <h1 style="font-family:var(--font-serif);margin:0 0 10px;font-size:28px;line-height:1.2;">${escapeHtml(note.title)}</h1>
        <div class="note-meta-bar">
          <span class="badge"><span class="cat-dot" style="background:${categoryColor(note.category)}"></span>${escapeHtml(note.category)}</span>
          ${(note.tags || []).map((t) => `<span class="tag-chip">#${escapeHtml(t)}</span>`).join('')}
          <span class="muted" style="font-size:12px;margin-left:auto;">Actualizado: ${escapeHtml(note.updated)} · ${counts.total} cards</span>
        </div>
      </div>
    `;

  // Summary UP FRONT (directly below header, before Cues & Notes)
  const summaryHtml =
    isEditAll || state.inlineEditingSummary
      ? `
      <div class="cornell-summary summary-top">
        <div class="summary-header-row">
          <div class="summary-label">Resumen (Summary — clave al frente)</div>
          ${
            !isEditAll
              ? `<button type="button" class="btn-small btn-primary" id="btn-done-inline-summary">✓ Listo</button>`
              : ''
          }
        </div>
        <textarea id="note-summary-input" class="cornell-textarea" style="min-height:76px;" placeholder="Sintetiza los 2 o 3 aprendizajes clave que quieres recordar en la entrevista...">${escapeHtml(note.summary || '')}</textarea>
      </div>
    `
      : `
      <div class="cornell-summary summary-top">
        <div class="summary-header-row">
          <div class="summary-label">Resumen</div>
          <button type="button" class="btn-small btn-ghost-subtle" id="btn-edit-inline-summary" title="Editar resumen">✎ Editar</button>
        </div>
        <div class="md-body summary-rendered">${md(note.summary || '*Sin resumen todavía. Haz clic en Editar para agregar el takeaway principal.*')}</div>
      </div>
    `;

  const recallBannerHtml = !isEditAll
    ? `
      <div class="recall-banner">
        <span>🧠 <strong>Active Recall en hoja Cornell:</strong> oculta la columna derecha y haz clic en cada bloque para comprobar tu respuesta.</span>
        <button class="btn-small ${state.previewRecallMode ? 'btn-primary' : ''}" id="btn-toggle-recall">
          ${state.previewRecallMode ? 'Mostrar todas las notas' : 'Ocultar notas (practicar)'}
        </button>
      </div>
    `
    : '';

  const rowsHtml = (note.rows || [])
    .map((row, idx) => {
      const isEditingRow = isEditAll || state.inlineEditingRowId === row.id;
      const isCard = row.isCard !== false;

      if (isEditingRow) {
        return `
          <div class="cornell-row cornell-row-editing" data-row-idx="${idx}" data-row-id="${escapeHtml(row.id)}">
            <div class="cornell-cue-cell">
              <div class="row-toolbar">
                <label class="review-checkbox" title="Si está marcada, esta pregunta y su respuesta entran a tu repaso diario">
                  <input type="checkbox" data-action="toggle-card" ${isCard ? 'checked' : ''} />
                  En el repaso
                </label>
                <span class="muted" style="font-size:11px;">#${idx + 1}</span>
              </div>
              <textarea
                class="cornell-textarea cue-input"
                data-field="cue"
                placeholder="Pregunta clave o concepto (Cue)..."
              >${escapeHtml(row.cue || '')}</textarea>
            </div>

            <div class="cornell-notes-cell">
              <div class="row-toolbar">
                <div class="md-format-bar">
                  <button type="button" class="md-btn" data-md="bold" title="Negrita"><strong>B</strong></button>
                  <button type="button" class="md-btn" data-md="italic" title="Cursiva"><em>I</em></button>
                  <button type="button" class="md-btn" data-md="code" title="Código inline">&lt;/&gt;</button>
                  <button type="button" class="md-btn" data-md="codeblock" title="Bloque de código">{ }</button>
                  <button type="button" class="md-btn" data-md="list" title="Lista">• Lista</button>
                  <button type="button" class="md-btn" data-md="highlight" title="Resaltar">==HL==</button>
                  <button type="button" class="md-btn" data-md="table" title="Tabla">Tabla</button>
                </div>
                <div class="row-controls">
                  ${!isEditAll ? `<button type="button" class="btn-small btn-primary" data-action="done-inline-row" title="Ver renderizado (⌘/Ctrl+Enter)">✓ Listo</button>` : ''}
                  <button type="button" class="icon-btn" data-action="move-up" title="Subir fila" ${idx === 0 ? 'disabled style="opacity:0.35"' : ''}>↑</button>
                  <button type="button" class="icon-btn" data-action="move-down" title="Bajar fila" ${idx === note.rows.length - 1 ? 'disabled style="opacity:0.35"' : ''}>↓</button>
                  <button type="button" class="icon-btn" data-action="add-below" title="Agregar fila debajo">+</button>
                  <button type="button" class="icon-btn" data-action="delete-row" title="Eliminar fila">✕</button>
                </div>
              </div>
              <textarea
                class="cornell-textarea notes-input"
                data-field="notes"
                placeholder="Escribe tus notas en Markdown (soporta listas, **negrita**, tablas, bloques de código, ==resaltado==)..."
              >${escapeHtml(row.notes || '')}</textarea>
            </div>
          </div>
        `;
      } else {
        const blurred = state.previewRecallMode && !state.revealedRows.has(row.id);
        return `
          <div class="cornell-row cornell-row-rendered" data-row-idx="${idx}" data-row-id="${escapeHtml(row.id)}">
            <div class="cornell-cue-cell">
              <div class="row-toolbar">
                <span class="muted" style="font-size:11px;">#${idx + 1}</span>
                ${isCard ? '' : `<span class="badge excluded-chip" title="Esta fila no aparece en tu repaso">Fuera del repaso</span>`}
              </div>
              <div class="md-body" style="font-weight:600;color:var(--navy);">${md(row.cue)}</div>
            </div>
            <div class="cornell-notes-cell">
              <div class="rendered-row-actions">
                <button type="button" class="btn-small btn-ghost-subtle" data-action="toggle-card-preview" title="${isCard ? 'Quitar esta fila de tu repaso diario' : 'Volver a incluir esta fila en tu repaso'}">
                  ${isCard ? '⊘ Excluir del repaso' : '↺ Incluir en el repaso'}
                </button>
                <button type="button" class="btn-small btn-ghost-subtle" data-action="edit-inline-row" title="Editar esta fila">✎ Editar</button>
              </div>
              <div class="md-body preview-notes-cell ${blurred ? 'notes-blurred' : ''}" data-row-id="${escapeHtml(row.id)}" title="${blurred ? 'Clic para revelar respuesta' : ''}">
                ${md(row.notes)}
              </div>
            </div>
          </div>
        `;
      }
    })
    .join('');

  const addRowBarHtml = `
    <div class="add-row-bar">
      <button class="btn-small" id="btn-add-cornell-row">+ Agregar fila Cornell</button>
      <span class="muted" style="font-size:12px;">Cada fila con pregunta y respuesta es una tarjeta de tu repaso, salvo que la excluyas.</span>
    </div>
  `;

  const extraCardsHtml = isEditAll
    ? `
      <div class="card extra-cards-section">
        <div class="card-title">
          <div>
            <span>Tarjetas manuales extra (Q / A)</span>
            <span class="muted" style="font-size:12px;font-weight:400;margin-left:8px;">Se guardan dentro del mismo archivo .md</span>
          </div>
          <button class="btn-small btn-primary" id="btn-add-extra-card">+ Agregar tarjeta manual</button>
        </div>
        <div id="extra-cards-list">
          ${
            (note.extraCards || []).length === 0
              ? `<p class="muted" style="margin:0;font-size:13px;">Tus filas Cornell ya son tarjetas de repaso. Aquí puedes agregar tarjetas adicionales (definiciones, fórmulas o preguntas trampa).</p>`
              : (note.extraCards || [])
                  .map(
                    (fc, i) => `
                <div class="extra-card-editor" data-fc-idx="${i}">
                  <div class="extra-card-field">
                    <label>Pregunta (Frente · Markdown)</label>
                    <textarea data-fc-field="front" placeholder="Pregunta...">${escapeHtml(fc.front || '')}</textarea>
                  </div>
                  <div class="extra-card-field">
                    <label>Respuesta (Reverso · Markdown)</label>
                    <textarea data-fc-field="back" placeholder="Respuesta...">${escapeHtml(fc.back || '')}</textarea>
                  </div>
                  <button type="button" class="icon-btn" data-action="delete-fc" title="Eliminar tarjeta" style="margin-top:22px;">✕</button>
                </div>
              `
                  )
                  .join('')
          }
        </div>
      </div>
    `
    : (note.extraCards || []).length > 0
      ? `
      <div class="card extra-cards-section">
        <div class="card-title">
          <span>Tarjetas manuales extra (${note.extraCards.length})</span>
          <button class="btn-small" id="btn-edit-extra-cards-mode">✎ Editar tarjetas</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${note.extraCards
            .map(
              (fc) => `
            <div style="padding:14px 16px;border:1px solid var(--border);border-radius:10px;background:var(--surface-subtle);">
              <div class="md-body" style="font-weight:650;margin-bottom:8px;"><strong>Q:</strong> ${md(fc.front)}</div>
              <div class="md-body"><strong>A:</strong> ${md(fc.back)}</div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `
      : '';

  return `
    <div class="cornell-sheet">
      ${headerHtml}
      ${summaryHtml}
      ${recallBannerHtml}
      <div class="cornell-columns-head">
        <div>Cues / Preguntas clave</div>
        <div>Notas principales</div>
      </div>
      <div class="cornell-rows" id="cornell-rows">
        ${rowsHtml}
      </div>
      ${addRowBarHtml}
    </div>
    ${extraCardsHtml}
  `;
}

function bindRowEditingControls(rowEl, note, isEditAll) {
  const idx = Number(rowEl.dataset.rowIdx);
  const cueTa = rowEl.querySelector('textarea[data-field="cue"]');
  const notesTa = rowEl.querySelector('textarea[data-field="notes"]');

  [cueTa, notesTa].forEach((ta) => {
    if (!ta) return;
    autoResizeTextarea(ta);
    ta.addEventListener('input', () => {
      autoResizeTextarea(ta);
      note.rows[idx][ta.dataset.field] = ta.value;
      updateCardCountBadgesInEditor();
      scheduleSave();
    });
    if (!isEditAll) {
      ta.addEventListener('keydown', async (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
          e.preventDefault();
          state.inlineEditingRowId = null;
          await flushPendingSave();
          renderNoteView();
        }
      });
    }
  });

  rowEl.querySelectorAll('.md-btn').forEach((btn) => {
    btn.addEventListener('click', () => insertMarkdownSnippet(notesTa, btn.dataset.md));
  });

  rowEl.querySelector('[data-action="done-inline-row"]')?.addEventListener('click', async () => {
    state.inlineEditingRowId = null;
    await flushPendingSave();
    renderNoteView();
  });

  rowEl.querySelector('[data-action="toggle-card"]')?.addEventListener('change', (e) => {
    note.rows[idx].isCard = e.target.checked;
    scheduleSave();
    renderNoteView();
  });

  rowEl.querySelector('[data-action="move-up"]')?.addEventListener('click', () => {
    if (idx === 0) return;
    [note.rows[idx - 1], note.rows[idx]] = [note.rows[idx], note.rows[idx - 1]];
    scheduleSave();
    renderNoteView();
  });

  rowEl.querySelector('[data-action="move-down"]')?.addEventListener('click', () => {
    if (idx >= note.rows.length - 1) return;
    [note.rows[idx + 1], note.rows[idx]] = [note.rows[idx], note.rows[idx + 1]];
    scheduleSave();
    renderNoteView();
  });

  rowEl.querySelector('[data-action="add-below"]')?.addEventListener('click', () => {
    const newRow = { id: genLocalId('row'), cue: '', notes: '', isCard: true };
    note.rows.splice(idx + 1, 0, newRow);
    if (!isEditAll) state.inlineEditingRowId = newRow.id;
    scheduleSave();
    renderNoteView();
  });

  rowEl.querySelector('[data-action="delete-row"]')?.addEventListener('click', () => {
    if (note.rows.length <= 1) {
      note.rows[0] = { id: note.rows[0].id, cue: '', notes: '', isCard: true };
    } else {
      note.rows.splice(idx, 1);
    }
    if (!isEditAll) state.inlineEditingRowId = null;
    scheduleSave();
    renderNoteView();
  });
}

function bindCornellEditEvents(note) {
  const titleInput = document.getElementById('note-title-input');
  titleInput.addEventListener('input', () => {
    note.title = titleInput.value;
    scheduleSave();
  });

  const catSelect = document.getElementById('note-category-select');
  catSelect.addEventListener('change', () => {
    note.category = catSelect.value;
    scheduleSave();
  });

  // Tags
  const tagInput = document.getElementById('tag-input');
  tagInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const val = tagInput.value.trim().replace(/^#/, '').replace(/,/g, '');
      if (val && !(note.tags || []).includes(val)) {
        note.tags = [...(note.tags || []), val];
        tagInput.value = '';
        scheduleSave();
        renderNoteView();
        document.getElementById('tag-input')?.focus();
      }
    }
  });
  mainEl.querySelectorAll('.remove-tag-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      note.tags = (note.tags || []).filter((t) => t !== btn.dataset.tag);
      scheduleSave();
      renderNoteView();
    });
  });

  // Cornell rows
  mainEl.querySelectorAll('.cornell-row').forEach((rowEl) => {
    bindRowEditingControls(rowEl, note, true);
  });

  document.getElementById('btn-add-cornell-row').addEventListener('click', () => {
    note.rows.push({ id: genLocalId('row'), cue: '', notes: '', isCard: true });
    scheduleSave();
    renderNoteView();
    const cueInputs = mainEl.querySelectorAll('textarea[data-field="cue"]');
    cueInputs[cueInputs.length - 1]?.focus();
  });

  // Summary
  const summaryTa = document.getElementById('note-summary-input');
  autoResizeTextarea(summaryTa);
  summaryTa.addEventListener('input', () => {
    autoResizeTextarea(summaryTa);
    note.summary = summaryTa.value;
    scheduleSave();
  });

  // Extra manual cards
  document.getElementById('btn-add-extra-card').addEventListener('click', () => {
    note.extraCards = [...(note.extraCards || []), { id: genLocalId('fc'), front: '', back: '' }];
    scheduleSave();
    renderNoteView();
    const frontInputs = mainEl.querySelectorAll('textarea[data-fc-field="front"]');
    frontInputs[frontInputs.length - 1]?.focus();
  });

  mainEl.querySelectorAll('.extra-card-editor').forEach((el) => {
    const idx = Number(el.dataset.fcIdx);
    el.querySelectorAll('textarea').forEach((ta) => {
      ta.addEventListener('input', () => {
        note.extraCards[idx][ta.dataset.fcField] = ta.value;
        updateCardCountBadgesInEditor();
        scheduleSave();
      });
    });
    el.querySelector('[data-action="delete-fc"]').addEventListener('click', () => {
      note.extraCards.splice(idx, 1);
      scheduleSave();
      renderNoteView();
    });
  });
}

function bindCornellPreviewEvents(note) {
  document.getElementById('btn-toggle-recall')?.addEventListener('click', () => {
    state.previewRecallMode = !state.previewRecallMode;
    state.revealedRows = new Set();
    renderNoteView();
  });

  // Inline summary edit
  document.getElementById('btn-edit-inline-summary')?.addEventListener('click', () => {
    state.inlineEditingSummary = true;
    renderNoteView();
    document.getElementById('note-summary-input')?.focus();
  });

  const summaryTa = document.getElementById('note-summary-input');
  if (summaryTa) {
    autoResizeTextarea(summaryTa);
    summaryTa.addEventListener('input', () => {
      autoResizeTextarea(summaryTa);
      note.summary = summaryTa.value;
      scheduleSave();
    });
    summaryTa.addEventListener('keydown', async (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        state.inlineEditingSummary = false;
        await flushPendingSave();
        renderNoteView();
      }
    });
  }

  document.getElementById('btn-done-inline-summary')?.addEventListener('click', async () => {
    state.inlineEditingSummary = false;
    await flushPendingSave();
    renderNoteView();
  });

  // Rendered rows: toggle card or open inline editor
  mainEl.querySelectorAll('.cornell-row-rendered').forEach((rowEl) => {
    const idx = Number(rowEl.dataset.rowIdx);
    const rowId = rowEl.dataset.rowId;

    rowEl.querySelector('[data-action="toggle-card-preview"]')?.addEventListener('click', () => {
      const setInReview = (inReview) => {
        // Look the row up by id: the note may have been re-rendered since.
        const target = state.activeNote?.rows?.find((r) => r.id === rowId);
        if (!target) return;
        target.isCard = inReview;
        scheduleSave();
        renderNoteView();
      };
      const wasInReview = note.rows[idx].isCard !== false;
      setInReview(!wasInReview);
      toast(wasInReview ? 'Fila fuera del repaso' : 'Fila de vuelta en el repaso', {
        label: 'Deshacer',
        onClick: () => setInReview(wasInReview),
      });
    });

    rowEl.querySelector('[data-action="edit-inline-row"]')?.addEventListener('click', async () => {
      await flushPendingSave();
      state.inlineEditingRowId = rowId;
      renderNoteView();
      mainEl.querySelector('.cornell-row-editing textarea[data-field="notes"]')?.focus();
    });
  });

  // Active inline-edited row
  mainEl.querySelectorAll('.cornell-row-editing').forEach((rowEl) => {
    bindRowEditingControls(rowEl, note, false);
  });

  // Add new Cornell row directly from Vista Cornell and open inline editor
  document.getElementById('btn-add-cornell-row')?.addEventListener('click', async () => {
    await flushPendingSave();
    const newRow = { id: genLocalId('row'), cue: '', notes: '', isCard: true };
    note.rows.push(newRow);
    state.inlineEditingRowId = newRow.id;
    scheduleSave();
    renderNoteView();
    mainEl.querySelector('.cornell-row-editing textarea[data-field="cue"]')?.focus();
  });

  document.getElementById('btn-edit-extra-cards-mode')?.addEventListener('click', () => {
    state.editorMode = 'edit';
    state.inlineEditingRowId = null;
    state.inlineEditingSummary = false;
    renderNoteView();
  });

  mainEl.querySelectorAll('.preview-notes-cell').forEach((el) => {
    el.addEventListener('click', () => {
      if (!state.previewRecallMode) return;
      const id = el.dataset.rowId;
      if (state.revealedRows.has(id)) state.revealedRows.delete(id);
      else state.revealedRows.add(id);
      renderNoteView();
    });
  });
}

// ==================== STUDY MODE (SM-2) ====================

async function loadStudySession() {
  const res = await api.listFlashcards(state.studyFilter);
  state.studyQueue = res.cards || [];
  state.studyIndex = 0;
  state.studyRevealed = false;
  state.studyStats = { reviewed: 0, passed: 0, again: 0 };
  renderStudyView();
}

function statusBadgeHtml(status) {
  const map = {
    new: ['Nueva', 'badge-info'],
    learning: ['Aprendiendo', 'badge-warning'],
    review: ['En repaso', 'badge'],
    mastered: ['Dominada', 'badge-success'],
  };
  const [label, cls] = map[status] || ['Nueva', 'badge'];
  return `<span class="badge ${cls}">${label}</span>`;
}

function renderStudyView() {
  const cats = ['all', ...(state.settings.categories || [])];
  const currentCard = state.studyQueue[state.studyIndex];
  const totalInQueue = state.studyQueue.length;

  const filterBarHtml = `
    <div class="study-controls">
      <div class="study-filters">
        <div class="segmented">
          <button class="${state.studyFilter.dueOnly ? 'active' : ''}" data-due="true">Pendientes hoy</button>
          <button class="${!state.studyFilter.dueOnly ? 'active' : ''}" data-due="false">Practicar todas</button>
        </div>

        <select id="study-cat-select" class="meta-select">
          ${cats
            .map(
              (c) =>
                `<option value="${escapeHtml(c)}" ${state.studyFilter.category === c ? 'selected' : ''}>${
                  c === 'all' ? 'Todas las rondas' : escapeHtml(c)
                }</option>`
            )
            .join('')}
        </select>

        <select id="study-note-select" class="meta-select" style="max-width:240px;">
          <option value="">Todas las notas</option>
          ${state.notes
            .map(
              (n) =>
                `<option value="${escapeHtml(n.id)}" ${state.studyFilter.noteId === n.id ? 'selected' : ''}>${escapeHtml(n.title)}</option>`
            )
            .join('')}
        </select>
        ${codeThemeSelectHtml('study-code-theme')}
      </div>
    </div>
  `;

  let bodyHtml = '';

  if (totalInQueue === 0) {
    bodyHtml = `
      <div class="empty-state">
        <h3>${state.studyFilter.dueOnly ? '🎉 ¡Todo al día por hoy!' : 'No hay flashcards con estos filtros'}</h3>
        <p class="muted" style="margin-bottom:18px;">
          ${
            state.studyFilter.dueOnly
              ? 'Ya repasaste todas tus tarjetas pendientes. Puedes practicar todas las tarjetas para reforzar o crear nuevas notas Cornell.'
              : 'Cada fila de una nota (con pregunta y respuesta) es una tarjeta, salvo las que excluyas del repaso.'
          }
        </p>
        <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
          ${
            state.studyFilter.dueOnly
              ? `<button class="btn btn-primary" id="btn-practice-all">Practicar todas las tarjetas</button>`
              : ''
          }
          <button class="btn" id="btn-go-dashboard">Volver a Hoy</button>
        </div>
      </div>
    `;
  } else if (!currentCard) {
    const pct =
      state.studyStats.reviewed > 0
        ? Math.round((state.studyStats.passed / state.studyStats.reviewed) * 100)
        : 100;
    bodyHtml = `
      <div class="empty-state">
        <h3>🚀 ¡Sesión completada!</h3>
        <p class="muted" style="margin-bottom:18px;">
          Repasaste <strong>${state.studyStats.reviewed}</strong> tarjetas con <strong>${pct}%</strong> de acierto
          (${state.studyStats.passed} recordadas · ${state.studyStats.again} repetidas).
        </p>
        <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-primary" id="btn-go-dashboard">Volver a Hoy</button>
          <button class="btn" id="btn-restart-all">Practicar todas de nuevo</button>
        </div>
      </div>
    `;
  } else {
    const progressPct = Math.round((state.studyIndex / totalInQueue) * 100);
    const intervals = currentCard.nextIntervals || { 1: 'Hoy', 2: '1 día', 3: '1 día', 4: '4 días' };

    bodyHtml = `
      <div class="study-progress-wrap">
        <div class="study-progress-meta">
          <span>Tarjeta ${state.studyIndex + 1} de ${totalInQueue}</span>
          <span>Sesión: ${state.studyStats.passed} bien · ${state.studyStats.again} repetir</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${progressPct}%"></div>
        </div>
      </div>

      <div class="flashcard-stage">
        <div class="flashcard-surface">
          <div class="flashcard-head">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="badge"><span class="cat-dot" style="background:${categoryColor(currentCard.category)}"></span>${escapeHtml(currentCard.category)}</span>
              <span class="badge">${currentCard.sourceType === 'cornell' ? '⚡ Cornell Cue' : '✎ Manual'}</span>
              ${statusBadgeHtml(currentCard.srs.status)}
            </div>
            <button class="btn-small" id="btn-jump-source-note" title="Abrir la nota Cornell fuente (E)">
              📄 ${escapeHtml(currentCard.noteTitle)}
            </button>
          </div>

          <div class="flashcard-body">
            <div class="flashcard-side-label">Pregunta / Cue</div>
            <div class="flashcard-question md-body">${md(currentCard.front)}</div>

            ${
              state.studyRevealed
                ? `
                  <div class="flashcard-answer-divider"></div>
                  <div class="flashcard-side-label" style="color:var(--success);">Respuesta / Notas</div>
                  <div class="md-body">${md(currentCard.back)}</div>
                `
                : ''
            }
          </div>

          <div class="flashcard-footer">
            ${
              !state.studyRevealed
                ? `
                  <div class="speak-hint">🗣️ Contesta <strong>en voz alta y en inglés</strong> antes de revelar.</div>
                  <button class="btn btn-primary reveal-btn" id="btn-reveal-answer">
                    Mostrar respuesta
                  </button>
                  <div class="kbd-hint">Atajo: presiona <code>Espacio</code> o <code>Enter</code></div>
                `
                : `
                  <div class="rating-question">¿Cómo te fue?</div>
                  <div class="rating-grid rating-grid-3">
                    <button class="rate-btn r1" data-rating="1">
                      <span class="kbd">1</span>
                      <strong>No lo sabía</strong>
                      <span>Vuelve ${escapeHtml(intervals[1].toLowerCase())}</span>
                    </button>
                    <button class="rate-btn r2" data-rating="2">
                      <span class="kbd">2</span>
                      <strong>Con dudas</strong>
                      <span>Vuelve en ${escapeHtml(intervals[2])}</span>
                    </button>
                    <button class="rate-btn r3" data-rating="3">
                      <span class="kbd">3</span>
                      <strong>Lo sabía</strong>
                      <span>Vuelve en ${escapeHtml(intervals[3])}</span>
                    </button>
                  </div>
                  <div class="kbd-hint">Teclas <code>1</code> <code>2</code> <code>3</code> · <code>E</code> abre la nota</div>
                `
            }
          </div>
        </div>
      </div>
    `;
  }

  mainEl.innerHTML = `
    <div class="container-study">
      <div class="page-header" style="margin-bottom:14px;">
        <div>
          <h1 class="page-title">Repasar tarjetas</h1>
          <p class="page-subtitle">Contesta de memoria y califícate con honestidad: la app decide cuándo vuelve cada tarjeta.</p>
        </div>
      </div>
      ${filterBarHtml}
      ${bodyHtml}
    </div>
  `;

  // Bind filters
  mainEl.querySelectorAll('.segmented button[data-due]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.studyFilter.dueOnly = btn.dataset.due === 'true';
      loadStudySession();
    });
  });

  document.getElementById('study-cat-select').addEventListener('change', (e) => {
    state.studyFilter.category = e.target.value;
    state.studyFilter.noteId = '';
    loadStudySession();
  });

  document.getElementById('study-note-select').addEventListener('change', (e) => {
    state.studyFilter.noteId = e.target.value;
    if (e.target.value) state.studyFilter.category = 'all';
    loadStudySession();
  });

  document.getElementById('study-code-theme')?.addEventListener('change', (e) => {
    setCodeTheme(e.target.value);
  });

  document.getElementById('btn-practice-all')?.addEventListener('click', () => {
    state.studyFilter.dueOnly = false;
    loadStudySession();
  });

  document.getElementById('btn-restart-all')?.addEventListener('click', () => {
    state.studyFilter.dueOnly = false;
    loadStudySession();
  });

  document.getElementById('btn-go-dashboard')?.addEventListener('click', () => navigate('dashboard'));

  document.getElementById('btn-reveal-answer')?.addEventListener('click', () => {
    state.studyRevealed = true;
    renderStudyView();
  });

  document.getElementById('btn-jump-source-note')?.addEventListener('click', () => {
    if (currentCard) openNote(currentCard.noteId, 'preview');
  });

  mainEl.querySelectorAll('.rate-btn').forEach((btn) => {
    btn.addEventListener('click', () => gradeCurrentCard(Number(btn.dataset.rating)));
  });
}

async function gradeCurrentCard(rating) {
  const card = state.studyQueue[state.studyIndex];
  if (!card) return;
  try {
    const res = await api.reviewCard(card.cardId, rating);
    state.studyStats.reviewed += 1;
    if (rating === 1) {
      state.studyStats.again += 1;
      // Re-queue card at the end of current session for reinforcement
      state.studyQueue.push({ ...card, srs: res.srs, nextIntervals: res.nextIntervals });
    } else {
      state.studyStats.passed += 1;
    }
    state.studyIndex += 1;
    state.studyRevealed = false;
    await refreshGlobalData();
    renderStudyView();
  } catch (err) {
    toast(`Error guardando repaso: ${err.message}`);
  }
}

// ==================== CARDS BROWSER VIEW ====================

async function loadCardsBrowser() {
  const res = await api.listFlashcards({});
  state.allCards = res.cards || [];
  renderCardsBrowser();
}

function renderCardsBrowser() {
  const q = state.cardsSearch.trim().toLowerCase();
  const cats = ['all', ...(state.settings.categories || [])];

  const filtered = state.allCards.filter((c) => {
    if (state.cardsCategory !== 'all' && c.category !== state.cardsCategory) return false;
    if (state.cardsStatus !== 'all' && c.srs.status !== state.cardsStatus) return false;
    if (state.cardsSource !== 'all' && c.sourceType !== state.cardsSource) return false;
    if (!q) return true;
    return `${c.front} ${c.back} ${c.noteTitle} ${c.category}`.toLowerCase().includes(q);
  });

  mainEl.innerHTML = `
    <div class="container-narrow">
      <div class="page-header">
        <div>
          <h1 class="page-title">Banco de Flashcards</h1>
          <p class="page-subtitle">Todas las tarjetas generadas desde tus notas Cornell y tarjetas manuales (${filtered.length} mostradas).</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          ${codeThemeSelectHtml('cards-code-theme')}
          <button class="btn" id="cards-toggle-answers">${state.cardsShowAnswers ? 'Ocultar respuestas' : 'Mostrar respuestas'}</button>
          <button class="btn btn-primary" id="cards-go-study">⚡ Estudiar estas cards</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px;padding:14px 16px;">
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
          <input type="search" id="cards-search-input" value="${escapeHtml(state.cardsSearch)}" placeholder="Buscar pregunta o respuesta..." style="flex:1;min-width:200px;padding:7px 10px;border:1px solid var(--border);border-radius:6px;background:var(--surface-subtle);" />
          <select id="cards-cat-filter" class="meta-select">
            ${cats.map((c) => `<option value="${escapeHtml(c)}" ${state.cardsCategory === c ? 'selected' : ''}>${c === 'all' ? 'Todas categorías' : escapeHtml(c)}</option>`).join('')}
          </select>
          <select id="cards-source-filter" class="meta-select">
            <option value="all" ${state.cardsSource === 'all' ? 'selected' : ''}>Auto + Manual</option>
            <option value="cornell" ${state.cardsSource === 'cornell' ? 'selected' : ''}>⚡ Auto Cornell</option>
            <option value="manual" ${state.cardsSource === 'manual' ? 'selected' : ''}>✎ Manuales</option>
          </select>
          <select id="cards-status-filter" class="meta-select">
            <option value="all" ${state.cardsStatus === 'all' ? 'selected' : ''}>Todos los estados</option>
            <option value="new" ${state.cardsStatus === 'new' ? 'selected' : ''}>Nuevas</option>
            <option value="learning" ${state.cardsStatus === 'learning' ? 'selected' : ''}>Aprendiendo</option>
            <option value="review" ${state.cardsStatus === 'review' ? 'selected' : ''}>En repaso</option>
            <option value="mastered" ${state.cardsStatus === 'mastered' ? 'selected' : ''}>Dominadas</option>
          </select>
        </div>
      </div>

      <div class="cards-table-wrap">
        ${
          filtered.length === 0
            ? `<div class="empty-state"><h3>Sin tarjetas que coincidan</h3><p class="muted">Prueba limpiando los filtros o agrega nuevas notas Cornell.</p></div>`
            : filtered
                .map((c) => {
                  const isHidden = !state.cardsShowAnswers || state.collapsedCards.has(c.cardId);
                  return `
                <article class="card-browser-item">
                  <div class="card-browser-top">
                    <div class="card-browser-head-main">
                      <div class="card-browser-meta">
                        <span class="badge"><span class="cat-dot" style="background:${categoryColor(c.category)}"></span>${escapeHtml(c.category)}</span>
                        <span class="badge">${c.sourceType === 'cornell' ? '⚡ Cornell' : '✎ Manual'}</span>
                        ${statusBadgeHtml(c.srs.status)}
                        <span class="muted" style="font-size:11.5px;margin-left:4px;">
                          ${escapeHtml(c.noteTitle)} · Próximo repaso: <strong>${c.srs.dueDate || 'Hoy'}</strong> (${c.srs.interval}d)
                        </span>
                      </div>
                      <div class="card-browser-question md-body">${md(c.front)}</div>
                    </div>
                    <div class="card-browser-actions">
                      <button class="btn-small toggle-card-answer-btn" data-card-id="${escapeHtml(c.cardId)}">${isHidden ? 'Ver respuesta' : 'Ocultar'}</button>
                      <button class="btn-small open-card-note" data-note-id="${escapeHtml(c.noteId)}">Editar nota</button>
                      <button class="btn-small reset-card-btn" data-card-id="${escapeHtml(c.cardId)}" title="Reiniciar progreso SM-2">Reiniciar</button>
                    </div>
                  </div>
                  <div class="card-browser-answer md-body" ${isHidden ? 'hidden' : ''}>
                    ${md(c.back)}
                  </div>
                </article>
              `;
                })
                .join('')
        }
      </div>
    </div>
  `;

  document.getElementById('cards-search-input').addEventListener('input', (e) => {
    state.cardsSearch = e.target.value;
    renderCardsBrowser();
  });
  document.getElementById('cards-cat-filter').addEventListener('change', (e) => {
    state.cardsCategory = e.target.value;
    renderCardsBrowser();
  });
  document.getElementById('cards-source-filter').addEventListener('change', (e) => {
    state.cardsSource = e.target.value;
    renderCardsBrowser();
  });
  document.getElementById('cards-status-filter').addEventListener('change', (e) => {
    state.cardsStatus = e.target.value;
    renderCardsBrowser();
  });

  document.getElementById('cards-code-theme')?.addEventListener('change', (e) => {
    setCodeTheme(e.target.value);
  });

  document.getElementById('cards-toggle-answers')?.addEventListener('click', () => {
    state.cardsShowAnswers = !state.cardsShowAnswers;
    state.collapsedCards.clear();
    renderCardsBrowser();
  });

  document.getElementById('cards-go-study').addEventListener('click', () => {
    state.studyFilter = { category: state.cardsCategory, noteId: '', dueOnly: false };
    navigate('study');
  });

  mainEl.querySelectorAll('.toggle-card-answer-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.cardId;
      if (!state.cardsShowAnswers) {
        state.cardsShowAnswers = true;
        state.allCards.forEach((c) => {
          if (c.cardId !== id) state.collapsedCards.add(c.cardId);
        });
      } else if (state.collapsedCards.has(id)) {
        state.collapsedCards.delete(id);
      } else {
        state.collapsedCards.add(id);
      }
      renderCardsBrowser();
    });
  });

  mainEl.querySelectorAll('.open-card-note').forEach((btn) => {
    btn.addEventListener('click', () => openNote(btn.dataset.noteId, 'preview'));
  });

  mainEl.querySelectorAll('.reset-card-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await api.resetCard(btn.dataset.cardId);
      await refreshGlobalData();
      await loadCardsBrowser();
      toast('Progreso SM-2 reiniciado');
    });
  });
}

// ==================== SETTINGS VIEW ====================

// ==================== GUIDE ====================

function renderGuide() {
  mainEl.innerHTML = `
    <div class="container-narrow">
      <div class="page-header">
        <div>
          <h1 class="page-title">Cómo usar Cornell Studio</h1>
          <p class="page-subtitle">Todo lo que necesitas para sacarle provecho, en orden. Toca cada sección para abrirla.</p>
        </div>
      </div>
      <div class="guide-list">
        ${GUIDE.map(
          (sec, i) => `
          <details class="card guide-section" ${i === 0 ? 'open' : ''}>
            <summary><span class="guide-icon">${sec.icon}</span>${escapeHtml(sec.title)}</summary>
            <div class="md-body guide-body">${md(sec.body)}</div>
          </details>`
        ).join('')}
      </div>
    </div>
  `;
}

// ==================== GLOSSARY ====================

function renderGlossary() {
  const q = state.glossSearch.trim().toLowerCase();
  const items = GLOSSARY.filter((g) => {
    if (state.glossCat !== 'all' && g.cat !== state.glossCat) return false;
    if (!q) return true;
    return [g.term, g.es, g.def, g.example, g.say].filter(Boolean).join(' ').toLowerCase().includes(q);
  });
  const counts = GLOSSARY.reduce((acc, g) => ({ ...acc, [g.cat]: (acc[g.cat] || 0) + 1 }), {});

  mainEl.innerHTML = `
    <div class="container-narrow">
      <div class="page-header">
        <div>
          <h1 class="page-title">Glosario</h1>
          <p class="page-subtitle">${GLOSSARY.length} términos en inglés, como los vas a decir en la entrevista: qué son, un ejemplo con números y la frase para usarlo.</p>
        </div>
      </div>
      <div class="card" style="margin-bottom:18px;padding:14px 16px;">
        <input type="search" id="gloss-search" value="${escapeHtml(state.glossSearch)}" placeholder="Buscar un término o concepto (ej. outbox, p99, virtual threads)…" class="practice-input" style="margin-bottom:10px;" />
        <div class="category-pills" style="margin:0;">
          <button type="button" class="cat-pill gloss-cat ${state.glossCat === 'all' ? 'active' : ''}" data-cat="all">Todos (${GLOSSARY.length})</button>
          ${GLOSSARY_CATEGORIES.map(
            (c) => `<button type="button" class="cat-pill gloss-cat ${state.glossCat === c ? 'active' : ''}" data-cat="${escapeHtml(c)}">${escapeHtml(c)} (${counts[c] || 0})</button>`
          ).join('')}
        </div>
      </div>
      ${
        items.length === 0
          ? '<div class="empty-state"><h3>Sin resultados</h3><p class="muted">Prueba con otra palabra o categoría.</p></div>'
          : `<div class="gloss-list">${items
              .map(
                (g) => `
            <article class="card gloss-item">
              <div class="gloss-head">
                <h2 class="gloss-term">${escapeHtml(g.term)}</h2>
                ${g.es ? `<span class="muted gloss-es">${escapeHtml(g.es)}</span>` : ''}
                <span class="badge badge-info">${escapeHtml(g.cat)}</span>
              </div>
              <p class="gloss-def">${escapeHtml(g.def)}</p>
              <div class="gloss-example"><span class="practice-label">Ejemplo</span>${escapeHtml(g.example)}</div>
              ${g.say ? `<p class="gloss-say">🗣️ <em>“${escapeHtml(g.say)}”</em></p>` : ''}
            </article>`
              )
              .join('')}</div>`
      }
    </div>
  `;

  const searchInput = document.getElementById('gloss-search');
  searchInput?.addEventListener('input', (e) => {
    state.glossSearch = e.target.value;
    const pos = e.target.selectionStart;
    renderGlossary();
    const next = document.getElementById('gloss-search');
    next?.focus();
    next?.setSelectionRange(pos, pos);
  });
  mainEl.querySelectorAll('.gloss-cat').forEach((btn) =>
    btn.addEventListener('click', () => {
      state.glossCat = btn.dataset.cat;
      renderGlossary();
    })
  );
}

// ==================== BIBLIOGRAPHY ====================

const BIB_STATUS = {
  pending: { label: 'Por leer', badge: 'badge', next: 'reading' },
  reading: { label: 'Leyendo', badge: 'badge badge-warning', next: 'done' },
  done: { label: 'Leído ✓', badge: 'badge badge-success', next: 'pending' },
};

function bibStatusOf(itemId) {
  const progress = state.settings.readingProgress || {};
  return BIB_STATUS[progress[itemId]] ? progress[itemId] : 'pending';
}

function renderBibliography() {
  const q = state.bibSearch.trim().toLowerCase();
  const filtered = BIBLIOGRAPHY.filter((item) => {
    if (state.bibPlatform !== 'all' && item.platform !== state.bibPlatform) return false;
    if (state.bibRound !== 'all' && !item.rounds.includes(state.bibRound)) return false;
    if (state.bibTopic !== 'all' && !item.topics.includes(state.bibTopic)) return false;
    if (state.bibStatus !== 'all' && bibStatusOf(item.id) !== state.bibStatus) return false;
    if (!q) return true;
    const haystack = [
      item.title,
      item.authors,
      item.why,
      ...item.topics,
      ...item.chapters.map((c) => `${c.title} ${c.focus}`),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  }).sort((a, b) => a.priority - b.priority);

  const doneCount = BIBLIOGRAPHY.filter((item) => bibStatusOf(item.id) === 'done').length;
  const readingCount = BIBLIOGRAPHY.filter((item) => bibStatusOf(item.id) === 'reading').length;
  const donePct = Math.round((doneCount / BIBLIOGRAPHY.length) * 100);
  const notesById = new Map(state.notes.map((n) => [n.id, n]));
  const platformCounts = BIBLIOGRAPHY.reduce((acc, item) => {
    acc[item.platform] = (acc[item.platform] || 0) + 1;
    return acc;
  }, {});

  mainEl.innerHTML = `
    <div class="container-narrow">
      <div class="page-header">
        <div>
          <h1 class="page-title">Bibliografía</h1>
          <p class="page-subtitle">Libros, cursos y artículos con los capítulos exactos para cada tema de tus notas.</p>
        </div>
      </div>

      <div class="card bib-progress-card">
        <div class="cat-progress-top">
          <span class="cat-progress-name">Progreso de lectura</span>
          <span class="muted">${doneCount} de ${BIBLIOGRAPHY.length} leídos · ${readingCount} en curso</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${donePct}%"></div></div>
        <p class="form-hint" style="margin:10px 0 0;">
          Orden sugerido: prioridad 1 primero. Los capítulos corresponden a la edición indicada; si tu edición es otra, busca el tema en el índice.
        </p>
      </div>

      <div class="card" style="margin:16px 0 18px;padding:14px 16px;">
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
          <input
            type="search"
            id="bib-search"
            value="${escapeHtml(state.bibSearch)}"
            placeholder="Buscar por título, autor, capítulo o concepto (ej. outbox, probes)..."
            style="flex:1;min-width:220px;padding:8px 11px;border:1px solid var(--border);border-radius:6px;background:var(--surface-subtle);"
          />
          <select id="bib-round" class="meta-select" aria-label="Filtrar por ronda del Power Day">
            <option value="all" ${state.bibRound === 'all' ? 'selected' : ''}>Todas las rondas</option>
            ${Object.entries(BIB_ROUNDS)
              .map(([id, label]) => `<option value="${id}" ${state.bibRound === id ? 'selected' : ''}>${escapeHtml(label)}</option>`)
              .join('')}
          </select>
          <select id="bib-topic" class="meta-select" aria-label="Filtrar por tema">
            <option value="all" ${state.bibTopic === 'all' ? 'selected' : ''}>Todos los temas</option>
            ${BIB_TOPICS.map(
              (t) => `<option value="${escapeHtml(t)}" ${state.bibTopic === t ? 'selected' : ''}>${escapeHtml(t)}</option>`
            ).join('')}
          </select>
          <select id="bib-status" class="meta-select" aria-label="Filtrar por estado de lectura">
            <option value="all" ${state.bibStatus === 'all' ? 'selected' : ''}>Cualquier estado</option>
            ${Object.entries(BIB_STATUS)
              .map(([id, s]) => `<option value="${id}" ${state.bibStatus === id ? 'selected' : ''}>${escapeHtml(s.label)}</option>`)
              .join('')}
          </select>
        </div>
        <div class="category-pills" style="margin:0;">
          <button type="button" class="cat-pill bib-platform ${state.bibPlatform === 'all' ? 'active' : ''}" data-platform="all">Todas (${BIBLIOGRAPHY.length})</button>
          ${Object.entries(BIB_PLATFORMS)
            .filter(([id]) => platformCounts[id])
            .map(
              ([id, p]) =>
                `<button type="button" class="cat-pill bib-platform ${state.bibPlatform === id ? 'active' : ''}" data-platform="${id}">${escapeHtml(p.label)} (${platformCounts[id]})</button>`
            )
            .join('')}
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="empty-state">
              <h3>Sin resultados</h3>
              <p class="muted">Prueba con otro filtro o término de búsqueda.</p>
            </div>`
          : `<div class="bib-list">
              ${filtered
                .map((item) => {
                  const platform = BIB_PLATFORMS[item.platform];
                  const status = bibStatusOf(item.id);
                  const related = (item.relatedNotes || []).map((id) => notesById.get(id)).filter(Boolean);
                  return `
                    <article class="card bib-item">
                      <div class="bib-item-head">
                        <div class="bib-item-main">
                          <div class="card-browser-meta">
                            <span class="badge bib-platform-badge" style="--bib-color:${platform.color};">${escapeHtml(platform.label)}</span>
                            <span class="badge ${item.priority === 1 ? 'badge-accent' : ''}">Prioridad ${item.priority}</span>
                            ${item.rounds.map((r) => `<span class="badge badge-warning">${escapeHtml(BIB_ROUNDS[r])}</span>`).join('')}
                            ${item.topics.map((t) => `<span class="badge badge-info">${escapeHtml(t)}</span>`).join('')}
                          </div>
                          <h2 class="bib-title">${escapeHtml(item.title)}</h2>
                          <div class="muted bib-authors">${escapeHtml(item.authors)} · ${escapeHtml(item.edition)}</div>
                        </div>
                        <button type="button" class="btn-small bib-status-btn" data-bib-id="${escapeHtml(item.id)}" title="Cambiar estado de lectura">
                          <span class="${BIB_STATUS[status].badge}">${BIB_STATUS[status].label}</span>
                        </button>
                      </div>
                      <p class="bib-why">${escapeHtml(item.why)}</p>
                      <ol class="bib-chapters">
                        ${item.chapters
                          .map(
                            (c) => `
                          <li>
                            <span class="bib-chapter-ref">${escapeHtml(c.ref)}</span>
                            <div>
                              <strong>${escapeHtml(c.title)}</strong>
                              <div class="muted">${escapeHtml(c.focus)}</div>
                            </div>
                          </li>`
                          )
                          .join('')}
                      </ol>
                      ${item.note ? `<p class="form-hint bib-note">ℹ ${escapeHtml(item.note)}</p>` : ''}
                      ${
                        item.url || related.length > 0
                          ? `<div class="bib-actions">
                              ${item.url ? `<a class="btn-small" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">Abrir recurso ↗</a>` : ''}
                              ${related
                                .map(
                                  (n) =>
                                    `<button type="button" class="btn-small bib-open-note" data-note-id="${escapeHtml(n.id)}">📄 ${escapeHtml(n.title)}</button>`
                                )
                                .join('')}
                            </div>`
                          : ''
                      }
                    </article>
                  `;
                })
                .join('')}
            </div>`
      }
    </div>
  `;

  const searchInput = document.getElementById('bib-search');
  searchInput?.addEventListener('input', (e) => {
    state.bibSearch = e.target.value;
    const pos = e.target.selectionStart;
    renderBibliography();
    const nextInput = document.getElementById('bib-search');
    if (nextInput) {
      nextInput.focus();
      nextInput.setSelectionRange(pos, pos);
    }
  });

  document.getElementById('bib-round')?.addEventListener('change', (e) => {
    state.bibRound = e.target.value;
    renderBibliography();
  });

  document.getElementById('bib-topic')?.addEventListener('change', (e) => {
    state.bibTopic = e.target.value;
    renderBibliography();
  });

  document.getElementById('bib-status')?.addEventListener('change', (e) => {
    state.bibStatus = e.target.value;
    renderBibliography();
  });

  mainEl.querySelectorAll('.bib-platform').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.bibPlatform = btn.dataset.platform;
      renderBibliography();
    });
  });

  mainEl.querySelectorAll('.bib-status-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.bibId;
      const readingProgress = { ...(state.settings.readingProgress || {}), [id]: BIB_STATUS[bibStatusOf(id)].next };
      try {
        state.settings = await api.saveSettings({ readingProgress });
        renderBibliography();
      } catch (err) {
        toast(`No se pudo guardar el progreso: ${err.message}`);
      }
    });
  });

  mainEl.querySelectorAll('.bib-open-note').forEach((btn) => {
    btn.addEventListener('click', () => openNote(btn.dataset.noteId, 'preview'));
  });
}

function renderSettings() {
  const s = state.settings;
  const activeCodeTheme = s.codeTheme || 'sunset';
  const lineNumbersOn = s.codeLineNumbers !== false;
  const sampleSnippet = [
    '```ts title="idempotency.ts"',
    '// Ejemplo en vivo del marco de código',
    'export async function chargeCard(key: string, amountCents: number): Promise<boolean> {',
    '  const cached = await store.get(key);',
    '  if (cached) return cached.approved;',
    '  return amountCents > 0;',
    '}',
    '```',
  ].join('\n');

  mainEl.innerHTML = `
    <div class="container-narrow">
      <div class="page-header">
        <div>
          <h1 class="page-title">Ajustes del Sistema</h1>
          <p class="page-subtitle">Personaliza tus rondas del Power Day, marcos de código, meta diaria y almacenamiento local.</p>
        </div>
      </div>

      <div class="card">
        <form id="settings-form" class="settings-form">
          <div class="form-group">
            <label>Tema de marcos de código (degradado + sintaxis)</label>
            <div class="theme-swatches" id="settings-theme-swatches">
              ${CODE_THEMES.map(
                (t) => `
                <button type="button" class="theme-swatch-btn ${t.id === activeCodeTheme ? 'active' : ''}" data-code-theme="${escapeHtml(t.id)}">
                  <span class="swatch-dot" style="background:${t.gradient === 'none' ? '#1e222a' : t.gradient};"></span>
                  <span>${escapeHtml(t.name)}</span>
                </button>
              `
              ).join('')}
            </div>
            <label style="display:inline-flex;align-items:center;gap:8px;margin-top:10px;font-weight:500;cursor:pointer;">
              <input type="checkbox" id="set-line-numbers" ${lineNumbersOn ? 'checked' : ''} style="width:auto;" />
              Mostrar números de línea en bloques de código
            </label>
            <div class="md-body" id="code-theme-live-preview" style="margin-top:10px;">
              ${md(sampleSnippet)}
            </div>
            <div class="form-hint">
              Tip: también puedes personalizar un bloque individual en Markdown con <code>\`\`\`ts title="archivo.ts" theme="ocean"</code>.
            </div>
          </div>

          <div class="form-group">
            <label>Fechas de tus rondas del Power Day</label>
            <div class="round-dates">
              ${ROUNDS.map(
                (r) => `
                <label class="round-date-field">
                  <span>${r.icon} ${escapeHtml(r.label)}</span>
                  <input type="date" data-round-date="${r.id}" value="${escapeHtml((s.roundDates || {})[r.id] || '')}" />
                </label>`
              ).join('')}
            </div>
            <div class="form-hint">Cada ronda es en un día distinto: agrégala cuando te la confirmen. «Hoy» te avisa el protocolo de la más cercana (simulacro 48 h antes, hoja de 1 página 24 h antes).</div>
          </div>

          <div class="form-group">
            <label for="set-daily-goal">Meta diaria de flashcards repasadas</label>
            <input type="number" id="set-daily-goal" min="1" max="500" value="${Number(s.dailyGoal || 20)}" />
          </div>

          <div class="form-group">
            <label for="set-new-per-day">Tarjetas nuevas por día</label>
            <input type="number" id="set-new-per-day" min="0" max="500" value="${Number(s.newPerDay ?? 25)}" />
            <div class="form-hint">Como en Anki: cada día entran sólo estas tarjetas nuevas (mezcladas entre notas) además de los repasos que tocan. Las demás esperan su turno; «Practicar todas» las muestra igual.</div>
          </div>

          <div class="form-group">
            <label for="set-categories">Categorías de tus notas (una por línea)</label>
            <textarea id="set-categories" rows="6">${escapeHtml((s.categories || []).join('\n'))}</textarea>
            <div class="form-hint">Las 4 rondas del Power Day son categorías: una nota en «Business Case» cuenta para el avance de esa ronda. Si renombras una ronda, su página deja de encontrar sus notas.</div>
          </div>

          <div class="form-group">
            <label>Carpeta local de notas Markdown</label>
            <input type="text" readonly value="${escapeHtml(state.notesDir)}" style="font-family:var(--font-mono);font-size:12.5px;" />
            <div class="form-hint">
              Todas tus notas son archivos <code>.md</code> estándar. Puedes abrir esta carpeta en VS Code u Obsidian, respaldarla con Git o cambiarla iniciando el servidor con <code>NOTES_DIR=/tu/carpeta npm start</code>.
            </div>
          </div>

          <div>
            <button type="submit" class="btn btn-primary">Guardar ajustes</button>
          </div>
        </form>
      </div>
    </div>
  `;

  mainEl.querySelectorAll('#settings-theme-swatches .theme-swatch-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      setCodeTheme(btn.dataset.codeTheme);
    });
  });

  document.getElementById('set-line-numbers').addEventListener('change', async (e) => {
    state.settings.codeLineNumbers = e.target.checked;
    await api.saveSettings({ codeLineNumbers: e.target.checked });
    renderSettings();
  });

  document.getElementById('settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const roundDates = Object.fromEntries(
      [...document.querySelectorAll('[data-round-date]')].map((input) => [input.dataset.roundDate, input.value])
    );
    const dailyGoal = Number(document.getElementById('set-daily-goal').value) || 20;
    const newPerDay = Number(document.getElementById('set-new-per-day').value);
    const codeLineNumbers = document.getElementById('set-line-numbers').checked;
    const categories = document
      .getElementById('set-categories')
      .value.split('\n')
      .map((c) => c.trim())
      .filter(Boolean);

    await api.saveSettings({
      targetDate: '',
      roundDates,
      dailyGoal,
      newPerDay,
      categories,
      codeTheme: state.settings.codeTheme || 'sunset',
      codeLineNumbers,
    });
    await refreshGlobalData();
    toast('Ajustes guardados');
    renderSettings();
  });
}

// ==================== GLOBAL EVENTS & SHORTCUTS ====================

function initEvents() {
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
  document.getElementById('btn-new-note').addEventListener('click', openTemplateModal);
  document.getElementById('close-template-modal').addEventListener('click', closeTemplateModal);
  templateModalEl.addEventListener('click', (e) => {
    if (e.target === templateModalEl) closeTemplateModal();
  });

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.view));
  });

  // Copy & expand buttons inside any rendered code frame (Preview, Study, Cards, Settings)
  const codeLightbox = document.getElementById('code-lightbox');
  const codeLightboxBody = document.getElementById('code-lightbox-body');

  codeLightbox?.addEventListener('click', (e) => {
    if (e.target === codeLightbox) codeLightbox.hidden = true;
  });

  document.addEventListener('click', async (e) => {
    const expandBtn = e.target.closest('.code-expand-btn');
    if (expandBtn) {
      const frame = expandBtn.closest('.code-frame');
      if (frame && codeLightbox && codeLightboxBody) {
        if (!codeLightbox.hidden && codeLightboxBody.contains(expandBtn)) {
          codeLightbox.hidden = true;
        } else {
          const clone = frame.cloneNode(true);
          const cloneBtn = clone.querySelector('.code-expand-btn');
          if (cloneBtn) {
            cloneBtn.textContent = '✕';
            cloneBtn.title = 'Cerrar vista ampliada (Esc)';
          }
          codeLightboxBody.innerHTML = '';
          codeLightboxBody.appendChild(clone);
          codeLightbox.hidden = false;
        }
      }
      return;
    }

    const copyBtn = e.target.closest('.code-copy-btn');
    if (!copyBtn) return;
    const raw = decodeURIComponent(copyBtn.dataset.copyCode || '');
    try {
      await navigator.clipboard.writeText(raw);
      copyBtn.textContent = '✓ Copiado';
      copyBtn.classList.add('copied');
      setTimeout(() => {
        copyBtn.textContent = 'Copiar';
        copyBtn.classList.remove('copied');
      }, 1500);
    } catch {
      toast('No se pudo copiar automáticamente');
    }
  });

  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    // Cmd/Ctrl + K -> jump to Notes view & focus search
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      navigate('notes').then(() => {
        const el = document.getElementById('notes-lib-search');
        el?.focus();
        el?.select();
      });
      return;
    }

    // Cmd/Ctrl + S -> save current note immediately
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
      if (state.view === 'note' && state.activeNote) {
        e.preventDefault();
        if (state.editorMode === 'raw') {
          const ta = document.getElementById('raw-md-textarea');
          if (ta) saveActiveNoteNow(ta.value).then(() => toast('Archivo .md guardado'));
        } else {
          flushPendingSave().then(() => toast('Nota guardada'));
        }
      }
      return;
    }

    // Escape closes modals
    if (e.key === 'Escape') {
      if (!templateModalEl.hidden) {
        closeTemplateModal();
        return;
      }
      const lb = document.getElementById('code-lightbox');
      if (lb && !lb.hidden) {
        lb.hidden = true;
        return;
      }
    }

    // Study mode keyboard shortcuts
    if (state.view === 'study' && !isTyping && state.studyQueue[state.studyIndex]) {
      if ((e.code === 'Space' || e.key === 'Enter') && !state.studyRevealed) {
        e.preventDefault();
        state.studyRevealed = true;
        renderStudyView();
      } else if (state.studyRevealed && ['1', '2', '3'].includes(e.key)) {
        e.preventDefault();
        gradeCurrentCard(Number(e.key));
      } else if (e.key.toLowerCase() === 'e') {
        e.preventDefault();
        openNote(state.studyQueue[state.studyIndex].noteId, 'preview');
      }
    }
  });
}

// Bootstrap
async function init() {
  initTheme();
  initEvents();
  await refreshGlobalData();
  renderToday();
}

init();
