/**
 * Practice screens for the Power Day rounds: calculation and code-review drills,
 * the Agentic 20 + 5 simulation and STAR stories. Every exercise has two modes:
 * 'sheet' (Hoja de trabajo, untimed, everything visible) and 'interview'
 * (Modo entrevista, countdown, one step at a time).
 */

import {
  AGENTIC_CRITERIA,
  AGENTIC_PHASES,
  AGENTIC_TASKS,
  BRANDON_POINTS,
  CALC_DRILLS,
  CODE_DRILLS,
  CODE_TRAPS,
  STAR_AXES,
  drillsForRound,
  starChecks,
} from './drills.js';
import { SCENARIOS, SIMULATIONS, promptWithScenario, simulationReadiness } from './simulations.js';

const MODES = { sheet: 'Hoja de trabajo', interview: 'Modo entrevista' };
const CODE_STEPS = [
  { id: 'dryrun', label: 'Dry-run en voz alta', minutes: 2, hint: 'Recorre el código línea por línea, en inglés, como si el entrevistador te escuchara.' },
  { id: 'findings', label: 'Lista tus hallazgos', minutes: 3, hint: 'Escribe cada problema con su línea. Usa las 6 trampas como checklist mental.' },
  { id: 'refactor', label: 'Propón el refactor', minutes: 2, hint: 'Cómo lo harías mantenible y testeable, en 2–3 frases.' },
];
const STORY_FIELDS = [
  { id: 'situation', label: 'Situation', hint: '~10 %: contexto mínimo.' },
  { id: 'task', label: 'Task', hint: '~10 %: tu responsabilidad concreta.' },
  { id: 'action', label: 'Action', hint: '60 %: lo que TÚ hiciste, en primera persona («I…»).' },
  { id: 'result', label: 'Result', hint: '~20 %: al menos 2 números y el estado final del proyecto.' },
];

export function createPractice({ state, mainEl, api, navigate, toast, escapeHtml, md, roundById }) {
  // Current exercise; inputs survive re-renders because they live here.
  let ps = null;
  let timerId = null;
  let stories = [];
  let recorder = null;

  // ---------- helpers ----------

  function fmtClock(totalSeconds) {
    const s = Math.max(0, Math.round(totalSeconds));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function elapsedSeconds() {
    return ps ? (Date.now() - ps.startedAt) / 1000 : 0;
  }

  function stop() {
    if (timerId) clearInterval(timerId);
    timerId = null;
    if (recorder && recorder.state === 'recording') recorder.stop();
  }

  // countdown: seconds or null (stopwatch). onTimeUp fires once when it reaches 0.
  function startTimer(countdown, onTimeUp) {
    if (timerId) clearInterval(timerId);
    const startedAt = Date.now();
    let fired = false;
    const tick = () => {
      const el = document.getElementById('practice-timer');
      const passed = (Date.now() - startedAt) / 1000;
      if (countdown == null) {
        if (el) el.textContent = fmtClock(passed);
        return;
      }
      const left = countdown - passed;
      if (el) {
        el.textContent = fmtClock(left);
        el.classList.toggle('warn', left <= 30 && left > 0);
        el.classList.toggle('over', left <= 0);
      }
      if (left <= 0 && !fired) {
        fired = true;
        onTimeUp?.();
      }
    };
    tick();
    timerId = setInterval(tick, 1000);
  }

  function progressOf(id) {
    return (state.settings.drillProgress || {})[id] || null;
  }

  async function saveResult(id, result, mode = ps?.mode) {
    const drillProgress = { ...(state.settings.drillProgress || {}) };
    const prev = drillProgress[id] || { attempts: 0 };
    drillProgress[id] = { ...result, attempts: prev.attempts + 1, date: new Date().toISOString().slice(0, 10), mode };
    try {
      state.settings = await api.saveSettings({ drillProgress });
      toast('Resultado guardado');
    } catch (err) {
      toast(`No se pudo guardar: ${err.message}`);
    }
  }

  function resultBadge(id) {
    const p = progressOf(id);
    if (!p) return '<span class="badge">Sin intentos</span>';
    const cls = p.grade === 'good' ? 'badge-success' : p.grade === 'partial' ? 'badge-warning' : 'badge-danger';
    return `<span class="badge ${cls}">${escapeHtml(p.label || '')} · ${p.attempts} intento${p.attempts === 1 ? '' : 's'}</span>`;
  }

  function bindInputs() {
    mainEl.querySelectorAll('[data-input]').forEach((el) => {
      el.addEventListener('input', () => {
        ps.inputs[el.dataset.input] = el.value;
      });
    });
  }

  function inputValue(key) {
    return escapeHtml(ps.inputs[key] || '');
  }

  function header({ backLabel, title, subtitle, modes = true, timer = true }) {
    return `
      <div class="practice-top">
        <button class="btn-small" id="practice-back">← ${escapeHtml(backLabel)}</button>
        ${
          modes
            ? `<div class="segmented practice-modes">
                ${Object.entries(MODES)
                  .map(([id, label]) => `<button data-mode="${id}" class="${ps.mode === id ? 'active' : ''}">${label}</button>`)
                  .join('')}
              </div>`
            : ''
        }
      </div>
      <div class="page-header practice-header">
        <div>
          <h1 class="page-title">${escapeHtml(title)}</h1>
          ${subtitle ? `<p class="page-subtitle">${subtitle}</p>` : ''}
        </div>
        ${timer ? `<div class="practice-timer ${ps.mode === 'interview' ? 'big' : ''}" id="practice-timer">00:00</div>` : ''}
      </div>
    `;
  }

  function bindHeader(roundId) {
    document.getElementById('practice-back')?.addEventListener('click', () => {
      stop();
      navigate('round', { round: roundId });
    });
    mainEl.querySelectorAll('.practice-modes [data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.mode === ps.mode) return;
        open(ps.kind, ps.id, btn.dataset.mode);
      });
    });
  }

  function gradeButtons() {
    return `
      <div class="practice-grade">
        <span>¿Cómo te fue?</span>
        <button class="btn-small" data-grade="miss">No lo saqué</button>
        <button class="btn-small" data-grade="partial">Parcial</button>
        <button class="btn-small btn-primary" data-grade="good">Lo tuve bien</button>
      </div>
    `;
  }

  // ---------- entry points ----------

  function open(kind, id, mode = 'sheet', extra = {}) {
    stop();
    const drill = [...CALC_DRILLS, ...CODE_DRILLS].find((d) => d.id === id);
    state.activeRound = kind === 'agentic' ? 'agentic' : kind === 'story' || kind === 'rehearse' ? 'behavioral' : drill?.rounds[0] || state.activeRound;
    ps = { kind, id, mode, startedAt: Date.now(), step: 0, revealed: false, inputs: {}, found: new Set(), checked: new Set(), task: null, ...extra };
    navigate('practice');
  }

  async function render() {
    if (!ps) return navigate('dashboard');
    if (ps.kind === 'calc') renderCalc();
    else if (ps.kind === 'code') renderCode();
    else if (ps.kind === 'agentic') renderAgentic();
    else if (ps.kind === 'story') await renderStoryEditor();
    else if (ps.kind === 'rehearse') await renderRehearsal();
  }

  // ---------- calculations ----------

  function renderCalc() {
    const drill = CALC_DRILLS.find((d) => d.id === ps.id);
    const roundId = drill.rounds[0];
    const interview = ps.mode === 'interview';
    mainEl.innerHTML = `
      <div class="container-narrow practice">
        ${header({ backLabel: roundById(roundId).label, title: drill.title, subtitle: `🧮 Cálculo · ${interview ? `${drill.minutes} min, como en la entrevista` : 'sin límite de tiempo'} · ${escapeHtml(drill.source)}` })}
        ${interview ? `<blockquote class="interviewer">“${escapeHtml(drill.interviewer)}”</blockquote>` : ''}
        <div class="card">
          <p class="practice-prompt">${escapeHtml(drill.prompt)}</p>
          <div class="practice-label">Te piden</div>
          <ul class="today-list">${drill.ask.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}</ul>
        </div>
        <div class="card">
          <div class="practice-label">Tu razonamiento ${interview ? '(dilo en voz alta mientras escribes)' : '(supuestos primero, luego números)'}</div>
          <textarea class="practice-textarea" data-input="work" rows="7" placeholder="Supuestos: … · Cálculo: …" ${ps.revealed ? 'readonly' : ''}>${inputValue('work')}</textarea>
          ${!ps.revealed ? `<button class="btn btn-primary" id="calc-reveal">${interview ? 'Terminé' : 'Ver solución'}</button>` : ''}
        </div>
        ${
          ps.revealed
            ? `<div class="card practice-solution">
                <div class="practice-label">Solución paso a paso</div>
                <ol class="today-list">${drill.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>
                <p class="practice-answer"><strong>Respuesta:</strong> ${escapeHtml(drill.answer)}</p>
                ${interview ? `<p class="muted">Tardaste ${fmtClock(ps.seconds || 0)} de ${drill.minutes}:00.</p>` : ''}
                ${gradeButtons()}
              </div>`
            : ''
        }
      </div>
    `;
    bindHeader(roundId);
    bindInputs();
    const reveal = () => {
      ps.seconds = elapsedSeconds();
      ps.revealed = true;
      stop();
      renderCalc();
    };
    document.getElementById('calc-reveal')?.addEventListener('click', reveal);
    mainEl.querySelectorAll('[data-grade]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const labels = { good: 'Bien', partial: 'Parcial', miss: 'Repasar' };
        await saveResult(drill.id, { grade: btn.dataset.grade, label: labels[btn.dataset.grade], seconds: Math.round(ps.seconds || 0) });
        navigate('round', { round: roundId });
      });
    });
    if (!ps.revealed) {
      startTimer(interview ? drill.minutes * 60 : null, () => {
        toast('Se acabó el tiempo: revisa la solución');
        reveal();
      });
    }
  }

  // ---------- code review ----------

  function codeBlock(drill) {
    return md(`\`\`\`${drill.lang}\n${drill.code}\n\`\`\``);
  }

  function codeResults(drill) {
    const score = ps.found.size;
    return `
      <div class="card practice-solution">
        ${
          ps.inputs.findings || ps.inputs.refactor
            ? `<div class="practice-label">Lo que escribiste</div>
               <pre class="your-notes">${escapeHtml([ps.inputs.findings, ps.inputs.refactor].filter(Boolean).join('\n\n'))}</pre>`
            : ''
        }
        <div class="practice-label">Bugs sembrados: marca los que encontraste</div>
        <div class="bug-list">
          ${drill.bugs
            .map((bug, i) => {
              const trap = CODE_TRAPS.find((t) => t.id === bug.trap);
              return `
                <label class="bug-row ${ps.found.has(i) ? 'found' : ''}">
                  <input type="checkbox" data-bug="${i}" ${ps.found.has(i) ? 'checked' : ''} />
                  <span class="bug-line">L${bug.line}</span>
                  <span><span class="badge badge-info">${escapeHtml(trap?.label || bug.trap)}</span> ${escapeHtml(bug.desc)}</span>
                </label>`;
            })
            .join('')}
        </div>
        <p class="practice-answer"><strong>Refactor Staff:</strong> ${escapeHtml(drill.refactor)}</p>
        <div class="practice-grade">
          <span id="code-score">Encontraste ${score} de ${drill.bugs.length}</span>
          <button class="btn-small btn-primary" id="code-save">Guardar resultado</button>
        </div>
      </div>
    `;
  }

  function bindCodeResults(drill, roundId) {
    mainEl.querySelectorAll('[data-bug]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const i = Number(cb.dataset.bug);
        if (cb.checked) ps.found.add(i);
        else ps.found.delete(i);
        cb.closest('.bug-row').classList.toggle('found', cb.checked);
        document.getElementById('code-score').textContent = `Encontraste ${ps.found.size} de ${drill.bugs.length}`;
      });
    });
    document.getElementById('code-save')?.addEventListener('click', async () => {
      const ratio = ps.found.size / drill.bugs.length;
      await saveResult(drill.id, {
        grade: ratio >= 0.8 ? 'good' : ratio >= 0.5 ? 'partial' : 'miss',
        label: `${ps.found.size}/${drill.bugs.length}`,
        seconds: Math.round(ps.seconds || 0),
      });
      navigate('round', { round: roundId });
    });
  }

  function renderCode() {
    const drill = CODE_DRILLS.find((d) => d.id === ps.id);
    const roundId = drill.rounds[0];
    if (ps.mode === 'interview') return renderCodeInterview(drill, roundId);

    mainEl.innerHTML = `
      <div class="container-narrow practice">
        ${header({ backLabel: roundById(roundId).label, title: drill.title, subtitle: `🐞 Code review · ${escapeHtml(drill.lang)} · ${drill.bugs.length} problemas sembrados` })}
        <p class="muted">${escapeHtml(drill.context)}</p>
        <div class="practice-split">
          <div class="md-body">${codeBlock(drill)}</div>
          <div class="card">
            <div class="practice-label">Tus hallazgos (con número de línea)</div>
            <textarea class="practice-textarea" data-input="findings" rows="9" placeholder="L5: …">${inputValue('findings')}</textarea>
            <div class="practice-label">Checklist de trampas</div>
            <ul class="trap-list">${CODE_TRAPS.map((t) => `<li>${escapeHtml(t.label)}</li>`).join('')}</ul>
            ${!ps.revealed ? `<button class="btn btn-primary" id="code-reveal">Ver respuesta y comparar</button>` : ''}
          </div>
        </div>
        ${ps.revealed ? codeResults(drill) : ''}
      </div>
    `;
    bindHeader(roundId);
    bindInputs();
    document.getElementById('code-reveal')?.addEventListener('click', () => {
      ps.seconds = elapsedSeconds();
      ps.revealed = true;
      stop();
      renderCode();
    });
    if (ps.revealed) bindCodeResults(drill, roundId);
    else startTimer(null);
  }

  function renderCodeInterview(drill, roundId) {
    const done = ps.step >= CODE_STEPS.length;
    const step = CODE_STEPS[Math.min(ps.step, CODE_STEPS.length - 1)];
    mainEl.innerHTML = `
      <div class="container-narrow practice">
        ${header({ backLabel: roundById(roundId).label, title: drill.title, subtitle: `🐞 Code review · ${escapeHtml(drill.lang)} · 7 min en 3 pasos` })}
        <div class="stepper">
          ${CODE_STEPS.map((s, i) => `<span class="stepper-bar ${i < ps.step ? 'done' : i === ps.step ? 'current' : ''}" title="${escapeHtml(s.label)}"></span>`).join('')}
        </div>
        ${
          done
            ? ''
            : `<div class="practice-step-head">
                <strong>Paso ${ps.step + 1} de ${CODE_STEPS.length} · ${escapeHtml(step.label)}</strong>
                <span class="muted">${escapeHtml(step.hint)}</span>
              </div>
              <blockquote class="interviewer">“${escapeHtml(step.id === 'dryrun' ? drill.interviewer : step.id === 'findings' ? 'What would you flag in a code review here?' : 'How would you make this maintainable and testable?')}”</blockquote>`
        }
        <div class="md-body">${codeBlock(drill)}</div>
        ${
          !done && step.id !== 'dryrun'
            ? `<textarea class="practice-textarea" data-input="${step.id}" rows="6" placeholder="${step.id === 'findings' ? 'L5: …' : 'I would…'}">${inputValue(step.id)}</textarea>`
            : ''
        }
        ${!done ? `<button class="btn btn-primary" id="code-next">${ps.step === CODE_STEPS.length - 1 ? 'Terminar y ver resultado' : 'Siguiente paso'}</button>` : ''}
        ${done ? codeResults(drill) : ''}
      </div>
    `;
    bindHeader(roundId);
    bindInputs();
    const next = () => {
      ps.step += 1;
      if (ps.step >= CODE_STEPS.length) {
        ps.seconds = elapsedSeconds();
        stop();
      }
      renderCodeInterview(drill, roundId);
    };
    document.getElementById('code-next')?.addEventListener('click', next);
    if (done) bindCodeResults(drill, roundId);
    else
      startTimer(step.minutes * 60, () => {
        toast(`Tiempo del paso «${step.label}»`);
      });
  }

  // ---------- Agentic 20 + 5 ----------

  function renderAgentic() {
    const interview = ps.mode === 'interview';
    if (!ps.task) ps.task = { type: 'build', index: 0 };
    const taskText = AGENTIC_TASKS[ps.task.type][ps.task.index];
    const done = interview && ps.step >= AGENTIC_PHASES.length;
    const phase = AGENTIC_PHASES[Math.min(ps.step, AGENTIC_PHASES.length - 1)];

    const phasesHtml = AGENTIC_PHASES.map((p, i) => {
      const current = interview && i === ps.step;
      if (interview && !current) return '';
      return `
        <div class="card agentic-phase ${current ? 'current' : ''}">
          <div class="agentic-phase-head">
            <strong>${i + 1}. ${escapeHtml(p.label)}</strong>
            <span class="muted">${p.minutes} min</span>
          </div>
          <ul class="check-list">
            ${p.checklist
              .map((c, j) => {
                const key = `${p.id}-${j}`;
                return `<li><label><input type="checkbox" data-check="${key}" ${ps.checked.has(key) ? 'checked' : ''} /> ${escapeHtml(c)}</label></li>`;
              })
              .join('')}
          </ul>
          <div class="say-line">🗣️ “${escapeHtml(p.say)}”</div>
        </div>
      `;
    }).join('');

    mainEl.innerHTML = `
      <div class="container-narrow practice">
        ${header({
          backLabel: roundById('agentic').label,
          title: 'Simulacro Agentic · 20 + 5',
          subtitle: interview ? '25 min en 5 fases, con cronómetro por fase' : 'Guía de las 5 fases con su checklist, sin reloj',
        })}
        <div class="card agentic-task">
          <div class="practice-label">Tarea ${ps.task.type === 'build' ? 'de construir' : 'de diagnóstico'} (practícala en card-auth-platform)</div>
          <p class="practice-prompt">${escapeHtml(taskText)}</p>
          <div class="agentic-task-actions">
            <button class="btn-small" data-task="build">Otra de construir</button>
            <button class="btn-small" data-task="diagnose">Otra de diagnóstico</button>
          </div>
        </div>
        ${
          interview
            ? `<div class="stepper">${AGENTIC_PHASES.map((p, i) => `<span class="stepper-bar ${i < ps.step ? 'done' : i === ps.step ? 'current' : ''}" style="flex:${p.minutes};" title="${escapeHtml(p.label)}"></span>`).join('')}</div>`
            : ''
        }
        ${done ? '' : phasesHtml}
        ${interview && !done ? `<button class="btn btn-primary" id="agentic-next">${ps.step === AGENTIC_PHASES.length - 1 ? 'Terminar y autoevaluarme' : 'Siguiente fase'}</button>` : ''}
        ${
          done || !interview
            ? `<div class="card">
                <div class="practice-label">Autoevaluación (lo que califican)</div>
                <ul class="check-list">
                  ${AGENTIC_CRITERIA.map((c, i) => `<li><label><input type="checkbox" data-criterion="${i}" ${ps.found.has(i) ? 'checked' : ''} /> ${escapeHtml(c)}</label></li>`).join('')}
                </ul>
                <button class="btn-small btn-primary" id="agentic-save">Guardar resultado</button>
              </div>`
            : ''
        }
      </div>
    `;
    bindHeader('agentic');
    mainEl.querySelectorAll('[data-check]').forEach((cb) => {
      cb.addEventListener('change', () => (cb.checked ? ps.checked.add(cb.dataset.check) : ps.checked.delete(cb.dataset.check)));
    });
    mainEl.querySelectorAll('[data-criterion]').forEach((cb) => {
      cb.addEventListener('change', () => (cb.checked ? ps.found.add(Number(cb.dataset.criterion)) : ps.found.delete(Number(cb.dataset.criterion))));
    });
    mainEl.querySelectorAll('[data-task]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.task;
        const index = type === ps.task.type ? (ps.task.index + 1) % AGENTIC_TASKS[type].length : 0;
        ps.task = { type, index };
        renderAgentic();
      });
    });
    document.getElementById('agentic-next')?.addEventListener('click', () => {
      ps.step += 1;
      if (ps.step >= AGENTIC_PHASES.length) stop();
      renderAgentic();
    });
    document.getElementById('agentic-save')?.addEventListener('click', async () => {
      const n = ps.found.size;
      await saveResult('agentic-sim', {
        grade: n >= 4 ? 'good' : n >= 3 ? 'partial' : 'miss',
        label: `${n}/${AGENTIC_CRITERIA.length}`,
        seconds: Math.round(elapsedSeconds()),
      });
      navigate('round', { round: 'agentic' });
    });
    if (!interview) startTimer(null);
    else if (!done) startTimer(phase.minutes * 60, () => toast(`Tiempo de «${phase.label}»: pasa a la siguiente fase`));
  }

  // ---------- STAR stories ----------

  async function loadStories() {
    try {
      stories = (await api.listStories()).stories || [];
    } catch (err) {
      toast(`No se pudieron cargar tus historias: ${err.message}`);
    }
    return stories;
  }

  function checksHtml(story) {
    const result = starChecks(story);
    const items = [
      ...result.checks,
      { ok: story.completed, label: 'Dejo claro el estado final del proyecto y quién lo sigue operando' },
    ];
    return `
      <ul class="star-checks">
        ${items.map((c) => `<li class="${c.ok ? 'ok' : ''}">${c.ok ? '✓' : '○'} ${escapeHtml(c.label)}</li>`).join('')}
      </ul>
    `;
  }

  function draftFromInputs() {
    return { ...ps.story, ...ps.inputs };
  }

  async function renderStoryEditor() {
    if (!ps.story) {
      await loadStories();
      ps.story = stories.find((s) => s.id === ps.id) || { title: '', axis: ps.axis || 'result', set: 'A', brandon: [], completed: false };
      ps.inputs = {};
    }
    const story = draftFromInputs();
    mainEl.innerHTML = `
      <div class="container-narrow practice">
        ${header({ backLabel: 'Behavioral', title: story.id ? 'Editar historia STAR' : 'Nueva historia STAR', subtitle: 'Escríbela en inglés, como la vas a contar.', modes: false, timer: false })}
        <div class="practice-split story-layout">
          <div class="card">
            <label class="practice-label" for="story-title">Título</label>
            <input id="story-title" class="practice-input" data-input="title" value="${escapeHtml(story.title)}" placeholder="Modular monolith at Walmart" />
            <div class="story-meta">
              <label>Eje
                <select data-input="axis" class="meta-select">
                  ${STAR_AXES.map((a) => `<option value="${a.id}" ${story.axis === a.id ? 'selected' : ''}>${escapeHtml(a.label)}</option>`).join('')}
                </select>
              </label>
              <label>Set
                <select data-input="set" class="meta-select">
                  <option value="A" ${story.set === 'A' ? 'selected' : ''}>A (Behavioral 1)</option>
                  <option value="B" ${story.set === 'B' ? 'selected' : ''}>B (Behavioral 2)</option>
                </select>
              </label>
            </div>
            ${STORY_FIELDS.map(
              (f) => `
              <label class="practice-label" for="story-${f.id}">${f.label} <span class="muted">· ${escapeHtml(f.hint)}</span></label>
              <textarea id="story-${f.id}" class="practice-textarea" data-input="${f.id}" rows="${f.id === 'action' ? 8 : 3}">${escapeHtml(story[f.id] || '')}</textarea>`
            ).join('')}
            <label class="check-inline"><input type="checkbox" id="story-completed" ${story.completed ? 'checked' : ''} /> Dejo claro el estado final del proyecto y quién lo sigue operando</label>
            <div class="story-brandon">
              <span class="practice-label">Responde al feedback de Brandon</span>
              ${BRANDON_POINTS.map((b) => `<label class="check-inline"><input type="checkbox" data-brandon="${b.id}" ${(story.brandon || []).includes(b.id) ? 'checked' : ''} /> #${b.id} ${escapeHtml(b.label)}</label>`).join('')}
            </div>
            <div class="story-actions">
              <button class="btn btn-primary" id="story-save">Guardar historia</button>
              ${story.id ? '<button class="btn" id="story-rehearse">Ensayar con cronómetro</button><button class="btn-small btn-danger" id="story-delete">Eliminar</button>' : ''}
            </div>
          </div>
          <div class="card story-side">
            <div class="practice-label">Revisión en vivo</div>
            <div id="story-checks">${checksHtml(story)}</div>
            <div class="practice-label">La pregunta que te harían</div>
            <p class="interviewer-inline">“${escapeHtml(STAR_AXES.find((a) => a.id === story.axis).question)}”</p>
          </div>
        </div>
      </div>
    `;
    document.getElementById('practice-back')?.addEventListener('click', () => navigate('round', { round: 'behavioral' }));
    bindInputs();
    const refreshChecks = () => {
      const draft = { ...draftFromInputs(), completed: document.getElementById('story-completed').checked };
      document.getElementById('story-checks').innerHTML = checksHtml(draft);
    };
    mainEl.querySelectorAll('[data-input]').forEach((el) => el.addEventListener('input', refreshChecks));
    mainEl.querySelector('[data-input="axis"]').addEventListener('change', (e) => {
      ps.inputs.axis = e.target.value;
      renderStoryEditor();
    });
    mainEl.querySelector('[data-input="set"]').addEventListener('change', (e) => (ps.inputs.set = e.target.value));
    document.getElementById('story-completed').addEventListener('change', (e) => {
      ps.inputs.completed = e.target.checked;
      refreshChecks();
    });
    mainEl.querySelectorAll('[data-brandon]').forEach((cb) => {
      cb.addEventListener('change', () => {
        ps.inputs.brandon = [...mainEl.querySelectorAll('[data-brandon]:checked')].map((c) => c.dataset.brandon);
      });
    });
    document.getElementById('story-save').addEventListener('click', async () => {
      try {
        const saved = await api.saveStory(draftFromInputs());
        ps.story = saved;
        ps.id = saved.id;
        ps.inputs = {};
        toast('Historia guardada');
        renderStoryEditor();
      } catch (err) {
        toast(`No se pudo guardar: ${err.message}`);
      }
    });
    document.getElementById('story-rehearse')?.addEventListener('click', () => open('rehearse', story.id, 'interview'));
    document.getElementById('story-delete')?.addEventListener('click', async () => {
      const removed = ps.story;
      await api.deleteStory(removed.id);
      navigate('round', { round: 'behavioral' });
      toast('Historia eliminada', {
        label: 'Deshacer',
        onClick: async () => {
          await api.saveStory({ ...removed, id: undefined });
          navigate('round', { round: 'behavioral' });
        },
      });
    });
  }

  async function renderRehearsal() {
    if (!ps.story) {
      await loadStories();
      ps.story = stories.find((s) => s.id === ps.id);
      if (!ps.story) return navigate('round', { round: 'behavioral' });
    }
    const story = ps.story;
    const axis = STAR_AXES.find((a) => a.id === story.axis);
    const canRecord = typeof window.MediaRecorder !== 'undefined' && navigator.mediaDevices?.getUserMedia;
    mainEl.innerHTML = `
      <div class="container-narrow practice">
        ${header({ backLabel: 'Behavioral', title: 'Ensayo STAR', subtitle: `${escapeHtml(axis.label)} · Set ${story.set} · 3 min hablando`, modes: false })}
        <blockquote class="interviewer">“${escapeHtml(axis.question)}”</blockquote>
        <div class="card">
          <p class="practice-prompt">Tu historia: <strong>${escapeHtml(story.title)}</strong></p>
          <p class="muted">Cuéntala en voz alta, en inglés, sin leer. Apunta a 60 % Action y cierra con 2 números y el estado final.</p>
          ${canRecord ? `<div class="story-actions"><button class="btn" id="rec-toggle">${ps.recording ? '⏹ Detener grabación' : '⏺ Grabarme (opcional)'}</button></div>` : ''}
          ${ps.audioUrl ? `<audio controls src="${ps.audioUrl}" class="rehearsal-audio"></audio>` : ''}
          ${!ps.revealed ? '<button class="btn btn-primary" id="rehearse-done">Terminé: comparar con lo escrito</button>' : ''}
        </div>
        ${
          ps.revealed
            ? `<div class="card practice-solution">
                <div class="practice-label">Lo que tienes escrito</div>
                ${STORY_FIELDS.map((f) => `<p><strong>${f.label}.</strong> ${escapeHtml(story[f.id] || '—')}</p>`).join('')}
                ${checksHtml(story)}
                <div class="practice-label">Al contarla en voz alta…</div>
                <ul class="check-list">
                  ${['Dije al menos 2 números en el resultado', 'La mayor parte fue lo que YO hice', 'Cerré con el estado final del proyecto', 'No me pasé de 3 minutos'].map((c, i) => `<li><label><input type="checkbox" data-self="${i}" /> ${c}</label></li>`).join('')}
                </ul>
                <button class="btn-small btn-primary" id="rehearse-save">Guardar ensayo</button>
              </div>`
            : ''
        }
      </div>
    `;
    document.getElementById('practice-back')?.addEventListener('click', () => {
      stop();
      navigate('round', { round: 'behavioral' });
    });
    document.getElementById('rec-toggle')?.addEventListener('click', async () => {
      if (recorder && recorder.state === 'recording') {
        recorder.stop();
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const chunks = [];
        recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (e) => chunks.push(e.data);
        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          ps.recording = false;
          ps.audioUrl = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }));
          renderRehearsal();
        };
        recorder.start();
        ps.recording = true;
        renderRehearsal();
      } catch {
        toast('No hay acceso al micrófono: ensaya en voz alta sin grabar');
      }
    });
    document.getElementById('rehearse-done')?.addEventListener('click', () => {
      ps.seconds = elapsedSeconds();
      ps.revealed = true;
      stop();
      renderRehearsal();
    });
    document.getElementById('rehearse-save')?.addEventListener('click', async () => {
      const n = mainEl.querySelectorAll('[data-self]:checked').length;
      await saveResult(`star-${story.id}`, { grade: n === 4 ? 'good' : n >= 2 ? 'partial' : 'miss', label: `${n}/4`, seconds: Math.round(ps.seconds || 0) });
      navigate('round', { round: 'behavioral' });
    });
    if (!ps.revealed && !timerId) startTimer(180, () => toast('3 minutos: cierra con el resultado'));
  }

  // ---------- round page section ----------

  function modeButtons(kind, id) {
    return `
      <div class="exercise-actions">
        <button class="btn-small" data-open="${kind}" data-id="${id}" data-mode="sheet">Hoja de trabajo</button>
        <button class="btn-small btn-primary" data-open="${kind}" data-id="${id}" data-mode="interview">Modo entrevista</button>
      </div>
    `;
  }

  async function roundSectionHtml(roundId) {
    if (roundId === 'agentic') {
      return `
        <div class="card exercise-list">
          <div class="exercise-row">
            <div>
              <strong>🤖 Simulacro 20 + 5 con Claude Code</strong>
              <div class="muted round-tile-sub">5 fases con checklist y frases en inglés · tareas de construir y de diagnóstico</div>
            </div>
            ${resultBadge('agentic-sim')}
            ${modeButtons('agentic', 'agentic-sim')}
          </div>
        </div>`;
    }
    if (roundId === 'behavioral') {
      await loadStories();
      const cell = (axisId, set) => {
        const found = stories.filter((s) => s.axis === axisId && s.set === set);
        return found.length > 0
          ? `<span class="matrix-cell ok" title="${escapeHtml(found.map((s) => s.title).join(', '))}">✓ ${escapeHtml(found[0].title)}</span>`
          : `<button class="matrix-cell" data-new-story="${axisId}" data-set="${set}">+ Escribir</button>`;
      };
      return `
        <div class="card">
          <div class="practice-label">Matriz de 8 historias (4 ejes × 2 rondas, sin repetir)</div>
          <div class="story-matrix">
            <span></span><strong>Set A</strong><strong>Set B</strong>
            ${STAR_AXES.map((a) => `<strong>${escapeHtml(a.label)}</strong>${cell(a.id, 'A')}${cell(a.id, 'B')}`).join('')}
          </div>
        </div>
        <div class="card exercise-list">
          ${
            stories.length === 0
              ? '<p class="muted">Aún no tienes historias. Empieza por la del monolito modular con 2 números en el Result (punto 1 de Brandon).</p>'
              : stories
                  .map((s) => {
                    const ok = starChecks(s).checks.filter((c) => c.ok).length + (s.completed ? 1 : 0);
                    return `
                    <div class="exercise-row">
                      <div>
                        <strong>${escapeHtml(s.title)}</strong>
                        <div class="muted round-tile-sub">${escapeHtml(STAR_AXES.find((a) => a.id === s.axis).label)} · Set ${s.set} · revisión ${ok}/5</div>
                      </div>
                      ${resultBadge(`star-${s.id}`)}
                      <div class="exercise-actions">
                        <button class="btn-small" data-open="story" data-id="${s.id}" data-mode="sheet">Editar</button>
                        <button class="btn-small btn-primary" data-open="rehearse" data-id="${s.id}" data-mode="interview">Ensayar</button>
                      </div>
                    </div>`;
                  })
                  .join('')
          }
          <button class="btn-small" id="story-new" style="margin-top:10px;">+ Nueva historia</button>
        </div>`;
    }
    const drills = drillsForRound(roundId);
    if (drills.length === 0) return '';
    return `
      <div class="card exercise-list">
        ${drills
          .map(
            ({ kind, drill }) => `
          <div class="exercise-row">
            <div>
              <strong>${kind === 'calc' ? '🧮' : '🐞'} ${escapeHtml(drill.title)}</strong>
              <div class="muted round-tile-sub">${kind === 'calc' ? `Cálculo · ${drill.minutes} min en modo entrevista` : `Code review · ${escapeHtml(drill.lang)} · ${drill.bugs.length} problemas`}</div>
            </div>
            ${resultBadge(drill.id)}
            ${modeButtons(kind, drill.id)}
          </div>`
          )
          .join('')}
      </div>`;
  }

  function bindRoundSection() {
    mainEl.querySelectorAll('[data-open]').forEach((btn) => {
      btn.addEventListener('click', () => open(btn.dataset.open, btn.dataset.id, btn.dataset.mode));
    });
    mainEl.querySelectorAll('[data-new-story]').forEach((btn) => {
      btn.addEventListener('click', () =>
        open('story', null, 'sheet', {
          story: { title: '', axis: btn.dataset.newStory, set: btn.dataset.set, brandon: [], completed: false },
        })
      );
    });
    document.getElementById('story-new')?.addEventListener('click', () => open('story', null, 'sheet'));
  }

  // ---------- realistic simulations (Mariana's prompt) ----------

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    toast('Prompt copiado: pégalo en un chat nuevo con Claude');
  }

  const SIM_GRADES = { good: 'Strong', partial: 'Mixed', miss: 'Weak' };

  function simGradeButtons(id) {
    return `
      <div class="exercise-actions">
        ${Object.entries(SIM_GRADES)
          .map(([grade, label]) => `<button class="btn-small" data-sim-grade="${grade}" data-sim-id="${id}">${label}</button>`)
          .join('')}
      </div>`;
  }

  function drillIdsFor(roundId) {
    return drillsForRound(roundId).map(({ drill }) => drill.id);
  }

  async function simulationSectionHtml(roundId, stats) {
    const sim = SIMULATIONS[roundId];
    if (!sim) return '';
    if (roundId === 'behavioral') await loadStories();
    const readiness = simulationReadiness(roundId, {
      stats,
      drillProgress: state.settings.drillProgress || {},
      drillIds: drillIdsFor(roundId),
      stories: stories.map((st) => ({
        ...st,
        strongEnough: starChecks(st).checks.filter((c) => c.ok).length + (st.completed ? 1 : 0) >= 4,
      })),
    });
    const scenarios = SCENARIOS[roundId] || [];
    return `
      <div class="card sim-card ${readiness.ready ? 'ready' : ''}">
        <div class="sim-head">
          <div>
            <strong>${escapeHtml(sim.title)}</strong>
            <div class="muted round-tile-sub">${escapeHtml(sim.source)}</div>
          </div>
          <span class="badge ${readiness.ready ? 'badge-success' : 'badge-warning'}">${readiness.ready ? 'Bases listas' : 'Todavía no: refuerza las bases'}</span>
        </div>
        <ul class="star-checks">
          ${readiness.checks.map((c) => `<li class="${c.ok ? 'ok' : ''}">${c.ok ? '✓' : '○'} ${escapeHtml(c.label)}</li>`).join('')}
        </ul>
        <p class="form-hint">Puedes simular antes, pero rinde más cuando las bases están: si no, el simulacro sólo te confirma lo que todavía no sabes.</p>
        <div class="practice-label">Cómo usarlo</div>
        <ol class="today-list">${sim.howTo.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ol>
        <div class="sim-prompts">
          ${sim.prompts
            .map(
              (p, i) => `
            <div class="sim-prompt-row">
              <span>${escapeHtml(p.label)}</span>
              <button class="btn-small btn-primary" data-copy-prompt="${i}">Copiar prompt</button>
            </div>`
            )
            .join('')}
        </div>
        <div class="sim-prompt-row">
          <span>¿Cómo te fue en tu último simulacro? ${resultBadge(`sim-${roundId}`)}</span>
          ${simGradeButtons(`sim-${roundId}`)}
        </div>
      </div>
      ${
        scenarios.length > 0
          ? `<div class="card exercise-list">
              <div class="practice-label">Banco de escenarios: uno distinto en cada simulacro</div>
              ${scenarios
                .map(
                  (sc) => `
                <div class="exercise-row">
                  <div>
                    <strong>${escapeHtml(sc.title)}</strong>${sc.workedExample ? ' <span class="badge badge-info">Ejemplo resuelto</span>' : ''}
                    <div class="muted round-tile-sub">${escapeHtml(sc.domain)} · entrena: ${escapeHtml(sc.trains)}</div>
                  </div>
                  ${resultBadge(`scn-${sc.id}`)}
                  <div class="exercise-actions">
                    <button class="btn-small btn-primary" data-copy-scenario="${sc.id}">Copiar prompt</button>
                    ${simGradeButtons(`scn-${sc.id}`)}
                  </div>
                </div>`
                )
                .join('')}
            </div>`
          : ''
      }
    `;
  }

  function bindSimulationSection(roundId, rerender) {
    const sim = SIMULATIONS[roundId];
    mainEl.querySelectorAll('[data-copy-prompt]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(sim.prompts[Number(btn.dataset.copyPrompt)].text));
    });
    mainEl.querySelectorAll('[data-copy-scenario]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const scenario = (SCENARIOS[roundId] || []).find((sc) => sc.id === btn.dataset.copyScenario);
        copyText(promptWithScenario(roundId, scenario));
      });
    });
    mainEl.querySelectorAll('[data-sim-grade]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await saveResult(btn.dataset.simId, { grade: btn.dataset.simGrade, label: SIM_GRADES[btn.dataset.simGrade] }, 'simulation');
        rerender();
      });
    });
  }

  return {
    open,
    render,
    stop,
    roundSectionHtml,
    bindRoundSection,
    simulationSectionHtml,
    bindSimulationSection,
    copyText,
  };
}
