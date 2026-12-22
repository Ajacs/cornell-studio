/**
 * Study module screen: Lectura → Preguntas → Práctica → Repaso. Questions you
 * miss go to the round's error log as cards; finishing the module unlocks the
 * module's note cards for the daily review (settings.lockedNotes).
 */

import { BIBLIOGRAPHY, BIB_PLATFORMS } from './bibliography.js';
import { MODULES, MODULE_STAGES, MODULE_WATCH, initialLockedNotes, moduleById } from './modules.js';

const GRADES = {
  good: { label: 'Lo sabía', cls: 'badge-success' },
  partial: { label: 'A medias', cls: 'badge-warning' },
  miss: { label: 'No lo sabía', cls: 'badge-danger' },
};

export function createLearn({ state, mainEl, api, navigate, toast, escapeHtml, md, roundById, practice, startStudy }) {
  let ls = null; // { id, stage, answers: {}, revealed: Set }

  function progressOf(id) {
    return (state.settings.moduleProgress || {})[id] || {};
  }

  async function saveProgress(id, patch) {
    const moduleProgress = { ...(state.settings.moduleProgress || {}) };
    moduleProgress[id] = { ...(moduleProgress[id] || {}), ...patch };
    state.settings = await api.saveSettings({ moduleProgress });
  }

  /** First run (or a fresh server): lock every module's notes until it's done. */
  async function ensureLockedNotes() {
    if (Array.isArray(state.settings.lockedNotes)) return false;
    state.settings = await api.saveSettings({ lockedNotes: initialLockedNotes(state.settings.moduleProgress || {}) });
    return true;
  }

  function stageIndex(progress) {
    if (progress.done) return 4;
    if (progress.practiced) return 3;
    if (progress.questionsDone) return 2;
    if (progress.read) return 1;
    return 0;
  }

  function status(id) {
    const p = progressOf(id);
    if (p.done) return { label: 'Completado', cls: 'badge-success', step: 4 };
    const step = stageIndex(p);
    return step === 0 ? { label: 'Sin empezar', cls: '', step } : { label: `En ${MODULE_STAGES[step].label}`, cls: 'badge-warning', step };
  }

  function open(id, stage) {
    const p = progressOf(id);
    state.activeRound = moduleById(id)?.round || state.activeRound;
    ls = { id, stage: stage || MODULE_STAGES[Math.min(stageIndex(p), 3)].id, answers: {}, revealed: new Set() };
    navigate('module');
  }

  async function addToErrorLog(module, idx) {
    const noteId = `errorlog-${module.round}`;
    const rowId = `row-mq-${module.id}-${idx}`;
    try {
      const note = await api.getNote(noteId);
      if (note.rows.some((r) => r.id === rowId)) return;
      const q = module.questions[idx];
      const rows = [...note.rows, { id: rowId, cue: q.q, notes: `${q.model}\n\n*Módulo: ${module.title}*`, isCard: true }];
      await api.updateNote(noteId, { rows });
    } catch {
      toast('No encontré el error log de esta ronda: la pregunta no se guardó como tarjeta');
    }
  }

  // ---------- stages ----------

  function readStage(module) {
    const notes = module.notes.map((id) => state.notes.find((n) => n.id === id)).filter(Boolean);
    const watch = MODULE_WATCH[module.id] || [];
    return `
      <div class="card">
        <div class="practice-label">📖 Lee (capítulos con pregunta en mente)</div>
        <ul class="today-list">
          ${module.reading
            .map((r) => {
              const item = BIBLIOGRAPHY.find((b) => b.id === r.bib);
              if (!item) return `<li>${escapeHtml(r.what)}</li>`;
              return `<li><strong>${escapeHtml(item.title)}</strong> — ${escapeHtml(r.what)} ${
                item.url ? `<a class="today-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">Abrir ↗</a>` : `<span class="muted">· ${escapeHtml(BIB_PLATFORMS[item.platform].label)}</span>`
              }</li>`;
            })
            .join('')}
        </ul>
        ${watch.length ? `<div class="practice-label">🎥 Ve (opcional, 15 min)</div><ul class="today-list">${watch.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}</ul>` : ''}
      </div>
      ${notes
        .map(
          (n) => `
        <div class="card module-note">
          <div class="practice-label">📄 Tu nota: ${escapeHtml(n.title)}</div>
          ${n.summary ? `<div class="md-body module-summary">${md(n.summary)}</div>` : ''}
          ${n.rows
            .filter((r) => r.cue && r.notes)
            .map((r) => `<details class="module-row"><summary>${escapeHtml(r.cue)}</summary><div class="md-body">${md(r.notes)}</div></details>`)
            .join('')}
        </div>`
        )
        .join('')}
      <button class="btn btn-primary" id="module-next">Ya lo leí → Preguntas</button>
    `;
  }

  function questionsStage(module) {
    const graded = progressOf(module.id).questions || {};
    return `
      <p class="muted">✍️ Escribe tu respuesta <strong>de memoria</strong> antes de ver la modelo. Si es una frase en inglés, dila en voz alta. Lo que marques «A medias» o «No lo sabía» se va a tu error log como tarjeta.</p>
      ${module.questions
        .map((q, i) => {
          const grade = graded[i];
          const shown = ls.revealed.has(i) || grade;
          return `
            <div class="card module-question">
              <div class="module-q-head"><strong>${i + 1}. ${escapeHtml(q.q)}</strong>${grade ? `<span class="badge ${GRADES[grade].cls}">${GRADES[grade].label}</span>` : ''}</div>
              <textarea class="practice-textarea" data-answer="${i}" rows="4" placeholder="Tu respuesta…">${escapeHtml(ls.answers[i] || '')}</textarea>
              ${
                shown
                  ? `<div class="module-model"><div class="practice-label">Respuesta modelo</div><div class="md-body">${md(q.model)}</div></div>
                     <div class="practice-grade">
                       <span>¿Cómo te fue?</span>
                       ${Object.entries(GRADES).map(([g, v]) => `<button class="btn-small ${grade === g ? 'btn-primary' : ''}" data-grade-q="${i}" data-grade="${g}">${v.label}</button>`).join('')}
                     </div>`
                  : `<button class="btn-small" data-reveal-q="${i}">Ver respuesta modelo</button>`
              }
            </div>`;
        })
        .join('')}
      <button class="btn btn-primary" id="module-next">Continuar a la práctica →</button>
    `;
  }

  function practiceStage(module) {
    const done = progressOf(module.id).practice || {};
    return `
      <p class="muted">🎯 Úsalo: cada ejercicio se hace hablando en voz alta. Marca los que completes.</p>
      <div class="card exercise-list">
        ${module.practice
          .map(
            (p, i) => `
          <div class="exercise-row">
            <label class="check-inline"><input type="checkbox" data-practice-done="${i}" ${done[i] ? 'checked' : ''} /> ${escapeHtml(p.label)}</label>
            <span></span>
            ${p.kind === 'text' ? '' : `<button class="btn-small btn-primary" data-practice-open="${i}">Abrir</button>`}
          </div>`
          )
          .join('')}
      </div>
      <button class="btn btn-primary" id="module-next">Continuar al repaso →</button>
    `;
  }

  function reviewStage(module) {
    const p = progressOf(module.id);
    const grades = Object.values(p.questions || {});
    const cards = module.notes.reduce((sum, id) => sum + (state.notes.find((n) => n.id === id)?.cardCount || 0), 0);
    return `
      <div class="card">
        <div class="practice-label">🔁 Repaso</div>
        <p>Preguntas: <strong>${grades.filter((g) => g === 'good').length}</strong> lo sabías · <strong>${grades.filter((g) => g === 'partial').length}</strong> a medias · <strong>${grades.filter((g) => g === 'miss').length}</strong> no lo sabías${
          grades.filter((g) => g !== 'good').length ? ' (ya están en tu error log como tarjetas)' : ''
        }.</p>
        ${
          p.done
            ? `<p class="star-checks"><span class="ok">✓ Módulo completado: sus ${cards} tarjetas ya están en tu repaso diario.</span></p>
               <button class="btn btn-primary" id="module-study">⚡ Repasar ahora</button>`
            : `<p>Al terminar, las <strong>${cards} tarjetas</strong> de este tema entran a tu repaso diario: el repaso espaciado se encarga de que no se te olviden.</p>
               <button class="btn btn-primary" id="module-finish">Terminar módulo y activar sus tarjetas</button>`
        }
      </div>
    `;
  }

  function render() {
    const module = moduleById(ls?.id);
    if (!module) return navigate('dashboard');
    const round = roundById(module.round);
    const st = status(module.id);
    const body =
      ls.stage === 'read' ? readStage(module) : ls.stage === 'questions' ? questionsStage(module) : ls.stage === 'practice' ? practiceStage(module) : reviewStage(module);

    mainEl.innerHTML = `
      <div class="container-narrow practice module">
        <div class="practice-top">
          <button class="btn-small" id="module-back">← ${escapeHtml(round.label)}</button>
          <span class="badge ${st.cls}">${escapeHtml(st.label)}</span>
        </div>
        <div class="page-header practice-header">
          <div>
            <h1 class="page-title">${escapeHtml(module.title)}</h1>
            <p class="page-subtitle">${round.icon} ${escapeHtml(module.why)}</p>
          </div>
        </div>
        <div class="module-stages">
          ${MODULE_STAGES.map(
            (s, i) => `<button class="module-stage ${s.id === ls.stage ? 'current' : ''} ${i < st.step ? 'done' : ''}" data-stage="${s.id}"><span>${i < st.step ? '✓' : i + 1}</span>${s.label}</button>`
          ).join('')}
        </div>
        ${body}
      </div>
    `;

    document.getElementById('module-back').addEventListener('click', () => navigate('round', { round: module.round }));
    mainEl.querySelectorAll('[data-stage]').forEach((btn) =>
      btn.addEventListener('click', () => {
        ls.stage = btn.dataset.stage;
        render();
      })
    );
    mainEl.querySelectorAll('[data-answer]').forEach((ta) => ta.addEventListener('input', () => (ls.answers[ta.dataset.answer] = ta.value)));
    mainEl.querySelectorAll('[data-reveal-q]').forEach((btn) =>
      btn.addEventListener('click', () => {
        ls.revealed.add(Number(btn.dataset.revealQ));
        render();
      })
    );
    mainEl.querySelectorAll('[data-grade-q]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const i = Number(btn.dataset.gradeQ);
        const questions = { ...(progressOf(module.id).questions || {}), [i]: btn.dataset.grade };
        const questionsDone = Object.keys(questions).length === module.questions.length;
        await saveProgress(module.id, { questions, questionsDone, read: true });
        if (btn.dataset.grade !== 'good') await addToErrorLog(module, i);
        render();
      })
    );
    mainEl.querySelectorAll('[data-practice-done]').forEach((cb) =>
      cb.addEventListener('change', async () => {
        const practiceDone = { ...(progressOf(module.id).practice || {}), [cb.dataset.practiceDone]: cb.checked };
        const practiced = module.practice.every((_, i) => practiceDone[i]);
        await saveProgress(module.id, { practice: practiceDone, practiced });
      })
    );
    mainEl.querySelectorAll('[data-practice-open]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const item = module.practice[Number(btn.dataset.practiceOpen)];
        practice.open(item.kind, item.id, item.mode || 'sheet');
      })
    );
    document.getElementById('module-next')?.addEventListener('click', async () => {
      const order = MODULE_STAGES.map((s) => s.id);
      if (ls.stage === 'read') await saveProgress(module.id, { read: true });
      if (ls.stage === 'questions') await saveProgress(module.id, { questionsDone: true, read: true });
      if (ls.stage === 'practice') await saveProgress(module.id, { practiced: true });
      ls.stage = order[order.indexOf(ls.stage) + 1];
      window.scrollTo?.(0, 0);
      mainEl.scrollTop = 0;
      render();
    });
    document.getElementById('module-finish')?.addEventListener('click', async () => {
      const lockedNotes = (state.settings.lockedNotes || []).filter((n) => !module.notes.includes(n));
      await saveProgress(module.id, { done: true, read: true, questionsDone: true, practiced: true, doneDate: new Date().toISOString().slice(0, 10) });
      state.settings = await api.saveSettings({ lockedNotes });
      toast('Módulo completado: sus tarjetas ya están en tu repaso');
      render();
    });
    document.getElementById('module-study')?.addEventListener('click', () => startStudy({ dueOnly: true }));
  }

  // ---------- round page and "Hoy" helpers ----------

  function roundSectionHtml(roundId) {
    const mods = MODULES.filter((m) => m.round === roundId);
    if (mods.length === 0) return '';
    return `
      <div class="card exercise-list">
        ${mods
          .map((m) => {
            const st = status(m.id);
            return `
            <div class="exercise-row">
              <div>
                <strong>${escapeHtml(m.title)}</strong>
                <div class="muted round-tile-sub">${m.questions.length} preguntas · ${m.practice.length} ejercicios</div>
              </div>
              <span class="badge ${st.cls}">${escapeHtml(st.label)}</span>
              <button class="btn-small btn-primary" data-open-module="${m.id}">${st.step === 0 ? 'Empezar' : st.step === 4 ? 'Ver' : 'Continuar'}</button>
            </div>`;
          })
          .join('')}
      </div>`;
  }

  function bindOpenButtons() {
    mainEl.querySelectorAll('[data-open-module]').forEach((btn) => btn.addEventListener('click', () => open(btn.dataset.openModule)));
  }

  return { open, render, status, ensureLockedNotes, roundSectionHtml, bindOpenButtons, progressOf };
}
