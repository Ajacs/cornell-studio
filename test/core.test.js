import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  extractFlashcardsFromNote,
  parseCornellMarkdown,
  serializeCornellMarkdown,
} from '../lib/markdown-cornell.js';
import { seedNotes, seedStories } from '../lib/seed.js';
import { starChecks } from '../public/js/drills.js';
import { SCENARIOS, SIMULATIONS, promptWithScenario, simulationReadiness } from '../public/js/simulations.js';
import { MODULES } from '../public/js/modules.js';
import { STUDY_PLAN, stepsFor } from '../public/js/study-plan.js';
import { computeNextState, defaultCardState, isCardDue } from '../lib/sm2.js';
import { LocalStorage } from '../lib/storage.js';
import { createAppServer } from '../server.js';
import { renderMarkdown } from '../public/js/markdown.js';
import { formatCodeForDisplay, highlightCode } from '../public/js/highlight.js';

test('Cornell Markdown round-trip preserves rows, card toggles, summary, and extra cards', () => {
  const original = {
    id: 'test-case',
    title: 'Case: Credit Card Risk',
    category: 'Case Interview',
    tags: ['metrics', 'risk'],
    created: '2026-12-18',
    updated: '2026-12-18',
    rows: [
      {
        id: 'row-1',
        cue: '¿Qué es CAC?',
        notes: '**Customer Acquisition Cost**.\n\n```python\nroi = ltv / cac\n```',
        isCard: true,
      },
      {
        id: 'row-2',
        cue: 'Nota auxiliar',
        notes: 'Esto no genera tarjeta.',
        isCard: false,
      },
    ],
    summary: 'Balancear crecimiento con riesgo.',
    extraCards: [
      {
        id: 'fc-1',
        front: '¿Fórmula de Break-Even?',
        back: '`CAC / Margen Mensual`',
      },
    ],
  };

  const md = serializeCornellMarkdown(original);
  const parsed = parseCornellMarkdown(md, 'test-case.md');

  assert.equal(parsed.id, 'test-case');
  assert.equal(parsed.title, 'Case: Credit Card Risk');
  assert.equal(parsed.category, 'Case Interview');
  assert.deepEqual(parsed.tags, ['metrics', 'risk']);
  assert.equal(parsed.rows.length, 2);
  assert.equal(parsed.rows[0].isCard, true);
  assert.equal(parsed.rows[1].isCard, false);
  assert.equal(parsed.summary, 'Balancear crecimiento con riesgo.');
  assert.equal(parsed.extraCards.length, 1);

  const cards = extractFlashcardsFromNote(parsed);
  assert.equal(cards.length, 2);
  assert.equal(cards[0].sourceType, 'cornell');
  assert.equal(cards[0].front, '¿Qué es CAC?');
  assert.equal(cards[1].sourceType, 'manual');
  assert.equal(cards[1].front, '¿Fórmula de Break-Even?');
});

test('Plain non-Cornell markdown files are safely preserved when imported', () => {
  const plainMd = '# Mis Apuntes Rápidos\n\n- Punto A\n- Punto B\n';
  const parsed = parseCornellMarkdown(plainMd, 'apuntes.md');
  assert.equal(parsed.title, 'Mis Apuntes Rápidos');
  assert.equal(parsed.rows.length, 1);
  assert.match(parsed.rows[0].notes, /Punto A/);
});

test('SM-2 spaced repetition schedules intervals and tracks lapses properly', () => {
  const now = new Date(2026, 11, 18); // 2026-12-18
  let s = defaultCardState();
  assert.equal(isCardDue(s, now), true);

  // First Good -> 1 day
  s = computeNextState(s, 3, now);
  assert.equal(s.interval, 1);
  assert.equal(s.dueDate, '2026-12-19');
  assert.equal(isCardDue(s, now), false);

  // Second Good -> 6 days
  s = computeNextState(s, 3, new Date(2026, 11, 19));
  assert.equal(s.interval, 6);
  assert.equal(s.status, 'review');

  // Third Easy -> mastered (>21 days)
  s = computeNextState(s, 4, new Date(2026, 11, 25));
  assert.ok(s.interval >= 19);
  assert.ok(s.easeFactor > 2.5);

  // Again -> resets interval & increments lapses
  s = computeNextState(s, 1, new Date(2027, 0, 15));
  assert.equal(s.interval, 0);
  assert.equal(s.repetitions, 0);
  assert.equal(s.lapses, 1);
  assert.equal(s.status, 'learning');
});

test('LocalStorage persists .md notes, extracts flashcards, reviews cards, and computes dashboard stats', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cornell-test-'));
  const storage = new LocalStorage({
    notesDir: path.join(tmpDir, 'notes'),
    dataDir: path.join(tmpDir, 'data'),
  });

  const created = storage.createNote({
    title: 'SQL Window Functions',
    category: 'Coding',
    tags: ['sql'],
    rows: [
      { cue: '¿Diferencia entre RANK y DENSE_RANK?', notes: 'RANK salta posiciones tras empate; DENSE_RANK no.', isCard: true },
    ],
    summary: 'Usa DENSE_RANK para top-N sin huecos.',
    extraCards: [{ front: '¿Cláusula para agrupar ventana?', back: '`PARTITION BY`' }],
  });

  assert.ok(fs.existsSync(created.filePath));
  assert.equal(created.cardCount, 2);

  const dueBefore = storage.listFlashcards({ dueOnly: true });
  assert.equal(dueBefore.length, 2);

  const reviewRes = storage.reviewCard(dueBefore[0].cardId, 3);
  assert.equal(reviewRes.srs.interval, 1);

  const stats = storage.getDashboardStats();
  assert.equal(stats.totalNotes, 1);
  assert.equal(stats.totalCards, 2);
  assert.equal(stats.dueToday, 1);
  assert.equal(stats.reviewsToday, 1);
  assert.equal(stats.streak, 1);
  assert.equal(stats.retentionRate, 100);

  assert.equal(storage.deleteNote(created.id), true);
  assert.equal(storage.listNotes().length, 0);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('Markdown renderer supports gradient code frames, syntax highlighting, tables, highlights, and escapes HTML', () => {
  const md = [
    'Texto con **negrita**, ==resaltado== y <script>alert(1)</script>.',
    '',
    '| Col A | Col B |',
    '| --- | --- |',
    '| 1 | 2 |',
    '',
    '```ts title="pool.ts" theme="ocean"',
    'export async function run(n: number): Promise<number> {',
    '  // keep <script> escaped',
    '  return n + 42;',
    '}',
    '```',
  ].join('\n');

  const html = renderMarkdown(md, { codeTheme: 'sunset', lineNumbers: true });
  assert.match(html, /<strong>negrita<\/strong>/);
  assert.match(html, /<mark>resaltado<\/mark>/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /<table>/);
  assert.match(html, /class="code-frame code-theme-ocean"/);
  assert.match(html, /<div class="code-window-title">pool\.ts<\/div>/);
  assert.match(html, /class="code-pre with-line-numbers"/);
  assert.match(html, /<span class="tok-keyword">export<\/span>/);
  assert.match(html, /<span class="tok-function">run<\/span>/);
  assert.match(html, /<span class="tok-number">42<\/span>/);
  assert.match(html, /<span class="tok-comment">\/\/ keep &lt;script&gt; escaped<\/span>/);
  assert.match(html, /class="code-copy-btn"/);
  assert.match(html, /class="code-expand-btn"/);
  // Ensure block-level code lines have no extra newline between them (prevents double spacing inside <pre>)
  assert.doesNotMatch(html, /<\/span>\n<span class="code-line">/);
});

test('Syntax highlighter formats JSON and highlights SQL and Python without corrupting strings', () => {
  const prettyJson = formatCodeForDisplay('{"service":"fraud","ms":42}', 'json');
  assert.match(prettyJson, /\n  "service": "fraud"/);
  const jsonHtml = highlightCode(prettyJson, 'json');
  assert.match(jsonHtml, /<span class="tok-property">&quot;service&quot;<\/span>/);
  assert.match(jsonHtml, /<span class="tok-number">42<\/span>/);

  const sqlHtml = highlightCode("SELECT id FROM tx WHERE status = 'SELECT_OK' -- comment", 'sql');
  assert.match(sqlHtml, /<span class="tok-keyword">SELECT<\/span>/);
  assert.match(sqlHtml, /<span class="tok-string">&#39;SELECT_OK&#39;<\/span>/);
  assert.match(sqlHtml, /<span class="tok-comment">-- comment<\/span>/);
});

test('seedNotes copies bundled notes once and never resurrects a deleted note', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cornell-seed-'));
  const seedDir = path.join(tmpDir, 'seed');
  const notesDir = path.join(tmpDir, 'disk', 'notes');
  const dataDir = path.join(tmpDir, 'disk', 'data');
  fs.mkdirSync(seedDir, { recursive: true });
  fs.writeFileSync(path.join(seedDir, 'a.md'), '# A\n');
  fs.writeFileSync(path.join(seedDir, 'b.md'), '# B\n');

  assert.deepEqual(seedNotes({ seedDir, notesDir, dataDir }), ['a.md', 'b.md']);

  // Edited notes are kept and deleted notes stay deleted on the next boot.
  fs.writeFileSync(path.join(notesDir, 'a.md'), '# A editada\n');
  fs.rmSync(path.join(notesDir, 'b.md'));
  fs.writeFileSync(path.join(seedDir, 'c.md'), '# C\n');

  assert.deepEqual(seedNotes({ seedDir, notesDir, dataDir }), ['c.md']);
  assert.equal(fs.readFileSync(path.join(notesDir, 'a.md'), 'utf8'), '# A editada\n');
  assert.equal(fs.existsSync(path.join(notesDir, 'b.md')), false);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('new cards are capped per day and mixed across notes', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cornell-newcap-'));
  const storage = new LocalStorage({ notesDir: path.join(tmpDir, 'notes'), dataDir: path.join(tmpDir, 'data') });
  const rows = (prefix) => Array.from({ length: 4 }, (_, i) => ({ cue: `${prefix} Q${i}`, notes: `A${i}`, isCard: true }));
  storage.createNote({ title: 'Alpha', rows: rows('alpha') });
  storage.createNote({ title: 'Beta', rows: rows('beta') });
  storage.saveSettings({ newPerDay: 3 });

  const due = storage.listFlashcards({ dueOnly: true });
  assert.equal(due.length, 3);
  assert.equal(new Set(due.map((c) => c.noteId)).size, 2);
  assert.equal(storage.getDashboardStats().dueToday, 3);

  storage.reviewCard(due[0].cardId, 3);
  storage.reviewCard(due[1].cardId, 1); // "again" stays due today as a review, not as a new card
  const after = storage.listFlashcards({ dueOnly: true });
  assert.equal(after.filter((c) => c.srs.status === 'new').length, 1);
  assert.equal(after.length, 2);
  assert.equal(storage.listFlashcards({}).length, 8);

  // A note locked behind an unfinished study module introduces no new cards.
  storage.saveSettings({ newPerDay: 10, lockedNotes: ['beta'] });
  const unlockedOnly = storage.listFlashcards({ dueOnly: true }).filter((c) => c.srs.status === 'new');
  assert.ok(unlockedOnly.every((c) => c.noteId === 'alpha'));

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('STAR stories are created, updated, sanitized and deleted', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cornell-stories-'));
  const storage = new LocalStorage({ notesDir: path.join(tmpDir, 'notes'), dataDir: path.join(tmpDir, 'data') });

  const created = storage.saveStory({ title: 'Modular monolith', axis: 'influence', set: 'B', brandon: ['1', '9'], action: 'I led it.' });
  assert.equal(created.axis, 'influence');
  assert.equal(created.set, 'B');
  assert.deepEqual(created.brandon, ['1']);

  const updated = storage.saveStory({ ...created, axis: 'nope', result: 'Cut services from 15 to 1 (93%).' });
  assert.equal(updated.id, created.id);
  assert.equal(updated.axis, 'result');
  assert.equal(storage.listStories().length, 1);

  assert.equal(storage.deleteStory(created.id), true);
  assert.equal(storage.deleteStory(created.id), false);
  assert.equal(storage.listStories().length, 0);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('starChecks flags Action share, numbers in Result and first person', () => {
  const weak = starChecks({ situation: 'We had a big monolith with many problems.', task: 'Fix it.', action: 'We migrated.', result: 'It was better.' });
  assert.equal(weak.checks.find((c) => c.id === 'action').ok, false);
  assert.equal(weak.checks.find((c) => c.id === 'numbers').ok, false);

  const strong = starChecks({
    situation: 'Legacy services.',
    task: 'Reduce cost.',
    action:
      'I measured real traffic per service, I wrote the consolidation proposal with the numbers, I paired with each team lead to address their concerns and I ran the pilot with two squads before scaling it.',
    result: 'We went from 15 services to 1 and cut deploy time by 80%.',
  });
  assert.equal(strong.checks.find((c) => c.id === 'action').ok, true);
  assert.equal(strong.checks.find((c) => c.id === 'numbers').ok, true);
  assert.equal(strong.checks.find((c) => c.id === 'i').ok, true);
});

test('seedStories copies bundled STAR stories once, preserves edits/deletes, and passes all 4 starChecks', () => {
  const bundledPath = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'seed', 'stories.json');
  const bundled = JSON.parse(fs.readFileSync(bundledPath, 'utf8'));
  assert.ok(bundled.length >= 5);

  for (const story of bundled) {
    const res = starChecks(story);
    for (const chk of res.checks) {
      assert.equal(chk.ok, true, `${story.id} failed check "${chk.id}": ${chk.label}`);
    }
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cornell-seed-stories-'));
  const dataDir = path.join(tmpDir, 'data');
  const firstRun = seedStories({ seedStoriesFile: bundledPath, dataDir });
  assert.equal(firstRun.length, bundled.length);

  // Edit one story and delete another — second boot must keep edit and not resurrect deleted story.
  const storage = new LocalStorage({ notesDir: path.join(tmpDir, 'notes'), dataDir });
  const list = storage.listStories();
  storage.saveStory({ ...list[0], title: 'Edited title' });
  storage.deleteStory(list[1].id);

  assert.deepEqual(seedStories({ seedStoriesFile: bundledPath, dataDir }), []);
  const after = storage.listStories();
  assert.equal(after.length, bundled.length - 1);
  assert.equal(after.find((s) => s.id === list[0].id).title, 'Edited title');
  assert.equal(after.find((s) => s.id === list[1].id), undefined);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('simulation readiness, scenario prompts and plan steps', () => {
  const drillIds = ['d1', 'd2', 'd3', 'd4'];
  const notReady = simulationReadiness('business', {
    stats: { totalCards: 20, masteryPercent: 55 },
    drillIds,
    drillProgress: { d1: { mode: 'interview', grade: 'good' }, d2: { mode: 'sheet', grade: 'good' } },
  });
  assert.equal(notReady.ready, false);

  const ready = simulationReadiness('business', {
    stats: { totalCards: 20, masteryPercent: 55 },
    drillIds,
    drillProgress: Object.fromEntries(drillIds.map((id) => [id, { mode: 'interview', grade: 'partial' }])),
  });
  assert.equal(ready.ready, true);

  const scenario = SCENARIOS.engineering.find((sc) => sc.id === 'ge-fraud-scoring');
  assert.match(promptWithScenario('engineering', scenario), /Scenario seed — use this instead of inventing one/);
  assert.equal(promptWithScenario('engineering', null), SIMULATIONS.engineering.prompts[0].text);

  // Module days follow the tutorial order: read → write → practice → … → cards last.
  const fullDay = STUDY_PLAN.find((s) => s.date === '2026-12-28');
  assert.deepEqual(stepsFor(fullDay).map((s) => s.id), ['read', 'write', 'practice', 'simulation', 'debrief', 'star', 'cards']);
  const eveningDay = STUDY_PLAN.find((s) => s.date === '2026-12-22');
  assert.deepEqual(stepsFor({ ...eveningDay, watch: true }).map((s) => s.id), ['read', 'watch', 'write', 'practice', 'star', 'cards']);
  assert.equal(stepsFor(eveningDay).reduce((sum, s) => sum + s.minutes, 0), 180);
  const simOnlyDay = STUDY_PLAN.find((s) => s.date === '2026-12-30');
  assert.deepEqual(stepsFor(simOnlyDay).map((s) => s.id), ['cards', 'reading', 'practice', 'simulation', 'debrief', 'star']);
  assert.ok(STUDY_PLAN.flatMap((s) => s.modules || []).every((id) => MODULES.some((m) => m.id === id)));
  assert.ok(STUDY_PLAN.filter((s) => s.simulation?.scenario).every((s) => SCENARIOS[s.simulation.round].some((sc) => sc.id === s.simulation.scenario)));
});

test('APP_PASSWORD protects every route except the health check', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cornell-auth-'));
  const { server } = createAppServer({
    notesDir: path.join(tmpDir, 'notes'),
    dataDir: path.join(tmpDir, 'data'),
    auth: { user: 'yo', password: 'secreto' },
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const basic = (user, pass) => ({ Authorization: `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}` });

  try {
    const health = await fetch(`${base}/api/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { ok: true });

    const anonymous = await fetch(`${base}/api/notes`);
    assert.equal(anonymous.status, 401);
    assert.match(anonymous.headers.get('www-authenticate'), /^Basic/);

    assert.equal((await fetch(`${base}/`, { headers: basic('yo', 'otra') })).status, 401);
    assert.equal((await fetch(`${base}/api/notes`, { headers: basic('yo', 'secreto') })).status, 200);
  } finally {
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

