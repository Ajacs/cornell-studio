import fs from 'node:fs';
import path from 'node:path';
import {
  extractFlashcardsFromNote,
  makeId,
  parseCornellMarkdown,
  serializeCornellMarkdown,
  slugify,
} from './markdown-cornell.js';
import {
  addDays,
  computeNextState,
  defaultCardState,
  isCardDue,
  previewIntervals,
  todayDateString,
} from './sm2.js';

export const DEFAULT_SETTINGS = {
  targetDate: '', // legacy single Power Day date; rounds now use roundDates
  roundDates: {}, // { agentic|business|engineering|behavioral: 'YYYY-MM-DD' }, scheduled one by one
  dailyGoal: 20,
  newPerDay: 25, // new cards introduced per day, like Anki; the rest wait their turn
  codeTheme: 'sunset',
  codeLineNumbers: true,
  // One category per Power Day round (see public/js/rounds.js) plus General.
  categories: ['Agentic (Claude Code)', 'Business Case', 'General Engineering', 'Behavioral', 'General'],
};

export class LocalStorage {
  constructor({ notesDir, dataDir }) {
    this.notesDir = notesDir;
    this.dataDir = dataDir;
    this.srsPath = path.join(dataDir, 'srs.json');
    this.historyPath = path.join(dataDir, 'history.json');
    this.settingsPath = path.join(dataDir, 'settings.json');
    this.storiesPath = path.join(dataDir, 'stories.json');
    this.ensureDirs();
  }

  // ---- STAR stories (Behavioral round) ----

  listStories() {
    const stories = this.readJson(this.storiesPath, []);
    return Array.isArray(stories) ? stories : [];
  }

  saveStory(input = {}) {
    const stories = this.listStories();
    const text = (value) => String(value ?? '').slice(0, 20000);
    const existing = input.id ? stories.find((s) => s.id === input.id) : null;
    const story = {
      id: existing?.id || makeId('story'),
      title: text(input.title).trim() || 'Historia sin título',
      axis: ['result', 'judgement', 'influence', 'people'].includes(input.axis) ? input.axis : 'result',
      set: input.set === 'B' ? 'B' : 'A',
      brandon: Array.isArray(input.brandon) ? input.brandon.filter((b) => ['1', '2', '3'].includes(String(b))).map(String) : [],
      situation: text(input.situation),
      task: text(input.task),
      action: text(input.action),
      result: text(input.result),
      completed: input.completed === true,
      created: existing?.created || todayDateString(),
      updated: todayDateString(),
    };
    const next = existing ? stories.map((s) => (s.id === story.id ? story : s)) : [...stories, story];
    this.writeJson(this.storiesPath, next);
    return story;
  }

  deleteStory(id) {
    const stories = this.listStories();
    const next = stories.filter((s) => s.id !== id);
    if (next.length === stories.length) return false;
    this.writeJson(this.storiesPath, next);
    return true;
  }

  ensureDirs() {
    fs.mkdirSync(this.notesDir, { recursive: true });
    fs.mkdirSync(this.dataDir, { recursive: true });
  }

  readJson(filePath, fallback) {
    try {
      if (!fs.existsSync(filePath)) return structuredClone(fallback);
      const raw = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(raw);
    } catch {
      return structuredClone(fallback);
    }
  }

  writeJson(filePath, data) {
    this.ensureDirs();
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
  }

  getSettings() {
    const saved = this.readJson(this.settingsPath, {});
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      categories:
        Array.isArray(saved.categories) && saved.categories.length > 0
          ? saved.categories
          : [...DEFAULT_SETTINGS.categories],
    };
  }

  saveSettings(patch) {
    const current = this.getSettings();
    const next = {
      ...current,
      ...patch,
    };
    if (Array.isArray(next.categories)) {
      const cleaned = [...new Set(next.categories.map((c) => String(c).trim()).filter(Boolean))];
      next.categories = cleaned.length > 0 ? cleaned : [...DEFAULT_SETTINGS.categories];
    }
    if (next.dailyGoal !== undefined) {
      next.dailyGoal = Math.max(1, Math.min(500, Number(next.dailyGoal) || 20));
    }
    if (next.newPerDay !== undefined) {
      const n = Number(next.newPerDay);
      next.newPerDay = Number.isFinite(n) ? Math.max(0, Math.min(500, Math.round(n))) : DEFAULT_SETTINGS.newPerDay;
    }
    this.writeJson(this.settingsPath, next);
    return next;
  }

  getSrsMap() {
    return this.readJson(this.srsPath, {});
  }

  saveSrsMap(srs) {
    this.writeJson(this.srsPath, srs);
  }

  getHistory() {
    return this.readJson(this.historyPath, { daily: {} });
  }

  saveHistory(history) {
    this.writeJson(this.historyPath, history);
  }

  listNoteFiles() {
    this.ensureDirs();
    return fs
      .readdirSync(this.notesDir)
      .filter((f) => f.endsWith('.md') && !f.startsWith('.'))
      .sort();
  }

  listNotes() {
    const files = this.listNoteFiles();
    const notes = [];
    for (const filename of files) {
      const fullPath = path.join(this.notesDir, filename);
      const raw = fs.readFileSync(fullPath, 'utf8');
      const note = parseCornellMarkdown(raw, filename);
      const cards = extractFlashcardsFromNote(note);
      notes.push({
        ...note,
        filePath: fullPath,
        cardCount: cards.length,
        autoCardCount: cards.filter((c) => c.sourceType === 'cornell').length,
        manualCardCount: cards.filter((c) => c.sourceType === 'manual').length,
      });
    }
    return notes.sort((a, b) => (b.updated || '').localeCompare(a.updated || '') || a.title.localeCompare(b.title));
  }

  getNote(id) {
    const notes = this.listNotes();
    const found = notes.find((n) => n.id === id);
    if (!found) return null;
    const rawMarkdown = fs.readFileSync(found.filePath, 'utf8');
    return { ...found, rawMarkdown };
  }

  createNote(input = {}) {
    this.ensureDirs();
    const today = todayDateString();
    const title = (input.title || 'Nueva Nota Cornell').trim();
    const baseSlug = slugify(title);
    let slug = baseSlug;
    let counter = 2;
    while (fs.existsSync(path.join(this.notesDir, `${slug}.md`))) {
      slug = `${baseSlug}-${counter++}`;
    }

    const filename = `${slug}.md`;
    const note = {
      id: slug,
      filename,
      title,
      category: input.category || 'General',
      tags: Array.isArray(input.tags) ? input.tags : [],
      created: today,
      updated: today,
      rows:
        Array.isArray(input.rows) && input.rows.length > 0
          ? input.rows.map((r) => ({
              id: r.id || makeId('row'),
              cue: r.cue || '',
              notes: r.notes || '',
              isCard: r.isCard !== false,
            }))
          : [{ id: makeId('row'), cue: '', notes: '', isCard: true }],
      summary: input.summary || '',
      extraCards: Array.isArray(input.extraCards)
        ? input.extraCards.map((c) => ({
            id: c.id || makeId('fc'),
            front: c.front || '',
            back: c.back || '',
          }))
        : [],
    };

    const markdown = serializeCornellMarkdown(note);
    const fullPath = path.join(this.notesDir, filename);
    fs.writeFileSync(fullPath, markdown, 'utf8');

    return this.getNote(note.id);
  }

  updateNote(id, payload) {
    const existing = this.getNote(id);
    if (!existing) return null;

    const today = todayDateString();
    let markdown;

    if (typeof payload.rawMarkdown === 'string') {
      markdown = payload.rawMarkdown.replace(/\r\n/g, '\n');
      if (!markdown.endsWith('\n')) markdown += '\n';
    } else {
      const updatedNote = {
        id: existing.id,
        filename: existing.filename,
        title: (payload.title ?? existing.title).trim() || 'Sin título',
        category: payload.category ?? existing.category,
        tags: Array.isArray(payload.tags) ? payload.tags : existing.tags,
        created: existing.created || today,
        updated: today,
        rows: Array.isArray(payload.rows)
          ? payload.rows.map((r) => ({
              id: r.id || makeId('row'),
              cue: r.cue ?? '',
              notes: r.notes ?? '',
              isCard: r.isCard !== false,
            }))
          : existing.rows,
        summary: payload.summary ?? existing.summary,
        extraCards: Array.isArray(payload.extraCards)
          ? payload.extraCards.map((c) => ({
              id: c.id || makeId('fc'),
              front: c.front ?? '',
              back: c.back ?? '',
            }))
          : existing.extraCards,
      };
      markdown = serializeCornellMarkdown(updatedNote);
    }

    fs.writeFileSync(existing.filePath, markdown, 'utf8');
    const reparsed = parseCornellMarkdown(markdown, existing.filename);
    return this.getNote(reparsed.id) || this.getNote(id);
  }

  deleteNote(id) {
    const existing = this.getNote(id);
    if (!existing) return false;
    if (fs.existsSync(existing.filePath)) {
      fs.unlinkSync(existing.filePath);
    }
    // Clean up orphaned SRS entries for this note
    const srs = this.getSrsMap();
    const prefix = `${existing.id}::`;
    let changed = false;
    for (const key of Object.keys(srs)) {
      if (key.startsWith(prefix)) {
        delete srs[key];
        changed = true;
      }
    }
    if (changed) this.saveSrsMap(srs);
    return true;
  }

  // New cards allowed today: the daily quota minus the ones already introduced.
  newCardsLeftToday(now = new Date()) {
    const settings = this.getSettings();
    const seen = this.getHistory().daily?.[todayDateString(now)]?.newSeen || 0;
    return Math.max(0, settings.newPerDay - seen);
  }

  listFlashcards({ category, noteId, dueOnly = false, status } = {}, now = new Date()) {
    const notes = this.listNotes();
    const srs = this.getSrsMap();
    const cards = [];

    const included = notes.filter(
      (note) => !((category && category !== 'all' && note.category !== category) || (noteId && note.id !== noteId))
    );
    const extractedByNote = included.map((note) => extractFlashcardsFromNote(note));

    // Pick today's new cards round-robin across notes so a session mixes topics.
    // Notes whose study module isn't done yet (lockedNotes) don't introduce new cards.
    const quota = this.newCardsLeftToday(now);
    const locked = new Set(this.getSettings().lockedNotes || []);
    const newToday = new Set();
    const newQueues = extractedByNote.map((list, i) =>
      locked.has(included[i].id) ? [] : list.filter((c) => !srs[c.cardId])
    );
    for (let i = 0; newToday.size < quota && newQueues.some((q) => i < q.length); i++) {
      for (const queue of newQueues) {
        if (i < queue.length && newToday.size < quota) newToday.add(queue[i].cardId);
      }
    }

    for (const extracted of extractedByNote) {
      for (const card of extracted) {
        const state = { ...defaultCardState(), ...(srs[card.cardId] || {}) };
        const due = srs[card.cardId] ? isCardDue(state, now) : newToday.has(card.cardId);
        if (dueOnly && !due) continue;
        if (status && status !== 'all' && state.status !== status) continue;

        cards.push({
          ...card,
          srs: state,
          isDue: due,
          nextIntervals: previewIntervals(state, now),
        });
      }
    }

    // Order: due learning/review first (oldest due first), then new cards, then future cards
    return cards.sort((a, b) => {
      if (a.isDue !== b.isDue) return a.isDue ? -1 : 1;
      const aNew = a.srs.status === 'new' ? 1 : 0;
      const bNew = b.srs.status === 'new' ? 1 : 0;
      if (aNew !== bNew) return aNew - bNew;
      const aDate = a.srs.dueDate || '9999-99-99';
      const bDate = b.srs.dueDate || '9999-99-99';
      return aDate.localeCompare(bDate);
    });
  }

  reviewCard(cardId, rating, now = new Date()) {
    const srs = this.getSrsMap();
    const wasNew = !srs[cardId];
    const prev = srs[cardId] || defaultCardState();
    const next = computeNextState(prev, Number(rating), now);
    srs[cardId] = next;
    this.saveSrsMap(srs);

    // Record review history
    const today = todayDateString(now);
    const history = this.getHistory();
    if (!history.daily) history.daily = {};
    if (!history.daily[today]) {
      history.daily[today] = { total: 0, passed: 0, again: 0 };
    }
    history.daily[today].total += 1;
    if (wasNew) history.daily[today].newSeen = (history.daily[today].newSeen || 0) + 1;
    if (Number(rating) === 1) {
      history.daily[today].again += 1;
    } else {
      history.daily[today].passed += 1;
    }
    this.saveHistory(history);

    return {
      cardId,
      srs: next,
      isDue: isCardDue(next, now),
      nextIntervals: previewIntervals(next, now),
    };
  }

  resetCard(cardId) {
    const srs = this.getSrsMap();
    delete srs[cardId];
    this.saveSrsMap(srs);
    return { cardId, srs: defaultCardState() };
  }

  getDashboardStats(now = new Date()) {
    const notes = this.listNotes();
    const cards = this.listFlashcards({}, now);
    const history = this.getHistory();
    const settings = this.getSettings();
    const today = todayDateString(now);

    const statusCounts = { new: 0, learning: 0, review: 0, mastered: 0 };
    let dueCount = 0;
    let autoCount = 0;
    let manualCount = 0;

    for (const c of cards) {
      statusCounts[c.srs.status] = (statusCounts[c.srs.status] || 0) + 1;
      if (c.isDue) dueCount += 1;
      if (c.sourceType === 'cornell') autoCount += 1;
      else manualCount += 1;
    }

    // Per-category stats
    const catMap = new Map();
    for (const cat of settings.categories) {
      catMap.set(cat, { category: cat, notes: 0, totalCards: 0, dueCards: 0, masteredCards: 0, learningCards: 0 });
    }
    for (const note of notes) {
      if (!catMap.has(note.category)) {
        catMap.set(note.category, { category: note.category, notes: 0, totalCards: 0, dueCards: 0, masteredCards: 0, learningCards: 0 });
      }
      catMap.get(note.category).notes += 1;
    }
    for (const c of cards) {
      if (!catMap.has(c.category)) {
        catMap.set(c.category, { category: c.category, notes: 0, totalCards: 0, dueCards: 0, masteredCards: 0, learningCards: 0 });
      }
      const entry = catMap.get(c.category);
      entry.totalCards += 1;
      if (c.isDue) entry.dueCards += 1;
      if (c.srs.status === 'mastered') entry.masteredCards += 1;
      if (c.srs.status === 'learning' || c.srs.status === 'review') entry.learningCards += 1;
    }

    const categories = [...catMap.values()].map((c) => ({
      ...c,
      masteryPercent: c.totalCards > 0 ? Math.round(((c.masteredCards + c.learningCards * 0.4) / c.totalCards) * 100) : 0,
    }));

    // 14-day history & streak
    const daily = history.daily || {};
    const last14Days = [];
    for (let i = 13; i >= 0; i--) {
      const dateStr = addDays(today, -i);
      const rec = daily[dateStr] || { total: 0, passed: 0, again: 0 };
      last14Days.push({ date: dateStr, ...rec });
    }

    let streak = 0;
    let cursor = today;
    if ((daily[cursor]?.total || 0) === 0) {
      // Allow yesterday to still keep an active streak going before today's session
      cursor = addDays(today, -1);
    }
    while ((daily[cursor]?.total || 0) > 0) {
      streak += 1;
      cursor = addDays(cursor, -1);
    }

    let totalReviewsAllTime = 0;
    let totalPassedAllTime = 0;
    for (const rec of Object.values(daily)) {
      totalReviewsAllTime += rec.total || 0;
      totalPassedAllTime += rec.passed || 0;
    }
    const retentionRate =
      totalReviewsAllTime > 0 ? Math.round((totalPassedAllTime / totalReviewsAllTime) * 100) : null;

    const reviewsToday = daily[today]?.total || 0;

    return {
      notesDir: this.notesDir,
      totalNotes: notes.length,
      totalCards: cards.length,
      autoCards: autoCount,
      manualCards: manualCount,
      dueToday: dueCount,
      statusCounts,
      reviewsToday,
      dailyGoal: settings.dailyGoal,
      streak,
      retentionRate,
      totalReviewsAllTime,
      last14Days,
      categories,
      targetDate: settings.targetDate,
    };
  }
}
