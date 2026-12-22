/**
 * Parser and serializer for Cornell-format Markdown files.
 *
 * File format is clean, readable standard Markdown that works in VS Code,
 * Obsidian, GitHub, etc., while preserving structured Cornell rows, per-row
 * flashcard toggles, summaries, and extra manual Q/A flashcards.
 */

import crypto from 'node:crypto';

export function slugify(text) {
  return String(text || 'untitled')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'untitled';
}

export function makeId(prefix = 'id') {
  return `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
}

function parseYamlArray(raw) {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('[') || !trimmed.endsWith(']')) {
    return trimmed ? trimmed.split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean) : [];
  }
  const inner = trimmed.slice(1, -1).trim();
  if (!inner) return [];
  return inner
    .split(',')
    .map((s) => s.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean);
}

function escapeYamlString(val) {
  const str = String(val ?? '');
  if (/[:#\[\]{},&*?|>!'"%@`]|^\s|\s$/.test(str) || str === '') {
    return JSON.stringify(str);
  }
  return str;
}

export function parseFrontmatter(content) {
  const normalized = content.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { meta: {}, body: normalized };
  }
  const endIdx = normalized.indexOf('\n---\n', 4);
  const endAltIdx = endIdx === -1 && normalized.endsWith('\n---') ? normalized.length - 4 : endIdx;
  if (endAltIdx === -1) {
    return { meta: {}, body: normalized };
  }
  const yamlBlock = normalized.slice(4, endAltIdx);
  const body = normalized.slice(endAltIdx + 5).replace(/^\n+/, '');
  const meta = {};

  for (const line of yamlBlock.split('\n')) {
    const match = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (!match) continue;
    const [, key, rawVal] = match;
    if (key === 'tags') {
      meta.tags = parseYamlArray(rawVal);
    } else {
      const cleaned = rawVal.trim().replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
      meta[key] = cleaned;
    }
  }
  return { meta, body };
}

function extractSections(body) {
  // Split top-level ## sections while ignoring ## inside fenced code blocks
  const lines = body.split('\n');
  const sections = [];
  let current = { heading: null, lines: [] };
  let inCode = false;

  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      inCode = !inCode;
    }
    if (!inCode && /^##\s+/.test(line)) {
      if (current.heading !== null || current.lines.length > 0) {
        sections.push(current);
      }
      current = { heading: line.replace(/^##\s+/, '').trim(), lines: [] };
    } else {
      current.lines.push(line);
    }
  }
  if (current.heading !== null || current.lines.length > 0) {
    sections.push(current);
  }
  return sections;
}

function parseCornellRows(text) {
  const rows = [];
  const markerRe = /^<!--\s*cornell-row\s+([^>]*?)-->\s*$/gm;
  const matches = [...text.matchAll(markerRe)];

  if (matches.length === 0) {
    const trimmed = text.trim();
    if (!trimmed) return [];
    // Fallback for hand-written markdown without markers
    return [{
      id: makeId('row'),
      cue: '',
      notes: trimmed,
      isCard: false,
    }];
  }

  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];
    const attrs = match[1];
    const start = match.index + match[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : text.length;
    const block = text.slice(start, end).trim();

    const idMatch = attrs.match(/id="([^"]+)"/);
    const cardMatch = attrs.match(/card="(true|false)"/);

    const cueNotes = splitSubsections(block, ['Cue', 'Notes']);
    rows.push({
      id: idMatch ? idMatch[1] : makeId('row'),
      cue: (cueNotes.Cue ?? '').trim(),
      notes: (cueNotes.Notes ?? '').trim(),
      isCard: cardMatch ? cardMatch[1] === 'true' : true,
    });
  }
  return rows;
}

function parseExtraCards(text) {
  const cards = [];
  const markerRe = /^<!--\s*flashcard\s+([^>]*?)-->\s*$/gm;
  const matches = [...text.matchAll(markerRe)];

  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];
    const attrs = match[1];
    const start = match.index + match[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : text.length;
    const block = text.slice(start, end).trim();

    const idMatch = attrs.match(/id="([^"]+)"/);
    const qa = splitSubsections(block, ['Q', 'A']);
    cards.push({
      id: idMatch ? idMatch[1] : makeId('fc'),
      front: (qa.Q ?? '').trim(),
      back: (qa.A ?? '').trim(),
    });
  }
  return cards;
}

function splitSubsections(block, allowedNames) {
  const lines = block.split('\n');
  const result = {};
  let current = null;
  let inCode = false;

  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      inCode = !inCode;
    }
    if (!inCode) {
      const m = line.match(/^###\s+(.+?)\s*$/);
      if (m && allowedNames.includes(m[1])) {
        current = m[1];
        result[current] = [];
        continue;
      }
    }
    if (current) {
      result[current].push(line);
    }
  }

  for (const key of Object.keys(result)) {
    result[key] = result[key].join('\n').trim();
  }
  return result;
}

export function parseCornellMarkdown(content, fallbackFilename = 'untitled.md') {
  const { meta, body } = parseFrontmatter(content || '');
  const baseSlug = fallbackFilename.replace(/\.md$/i, '');
  const sections = extractSections(body);

  let rows = [];
  let summary = '';
  let extraCards = [];
  const unmatchedParts = [];

  for (const sec of sections) {
    const text = sec.lines.join('\n').trim();
    const headingLower = (sec.heading || '').toLowerCase();
    if (headingLower === 'cornell notes' || headingLower === 'notas cornell') {
      rows = rows.concat(parseCornellRows(text));
    } else if (headingLower === 'summary' || headingLower === 'resumen') {
      summary = text;
    } else if (headingLower === 'extra flashcards' || headingLower === 'flashcards extra') {
      extraCards = extraCards.concat(parseExtraCards(text));
    } else if (text) {
      unmatchedParts.push(sec.heading ? `## ${sec.heading}\n\n${text}` : text);
    }
  }

  // If this was a regular non-Cornell markdown file dropped into notes/, preserve its full text
  if (rows.length === 0 && unmatchedParts.length > 0) {
    rows.push({
      id: makeId('row'),
      cue: '',
      notes: unmatchedParts.join('\n\n'),
      isCard: false,
    });
  }

  if (rows.length === 0) {
    rows.push({
      id: makeId('row'),
      cue: '',
      notes: '',
      isCard: true,
    });
  }

  const today = new Date().toISOString().slice(0, 10);
  const titleFromBody = body.match(/^#\s+(.+)$/m)?.[1]?.trim();

  return {
    id: meta.id || baseSlug,
    filename: fallbackFilename,
    title: meta.title || titleFromBody || baseSlug.replace(/-/g, ' '),
    category: meta.category || 'General',
    tags: Array.isArray(meta.tags) ? meta.tags : [],
    created: meta.created || today,
    updated: meta.updated || today,
    rows,
    summary,
    extraCards,
  };
}

export function serializeCornellMarkdown(note) {
  const today = new Date().toISOString().slice(0, 10);
  const tags = Array.isArray(note.tags)
    ? note.tags.map((t) => String(t).trim()).filter(Boolean)
    : [];

  const frontmatter = [
    '---',
    `id: ${escapeYamlString(note.id || slugify(note.title))}`,
    `title: ${escapeYamlString(note.title || 'Sin título')}`,
    `category: ${escapeYamlString(note.category || 'General')}`,
    `tags: [${tags.map(escapeYamlString).join(', ')}]`,
    `created: ${note.created || today}`,
    `updated: ${note.updated || today}`,
    '---',
  ].join('\n');

  const rows = Array.isArray(note.rows) ? note.rows : [];
  const rowBlocks = rows.map((row) => {
    const id = row.id || makeId('row');
    const isCard = row.isCard !== false;
    return [
      `<!-- cornell-row id="${id}" card="${isCard}" -->`,
      '### Cue',
      (row.cue || '').trim(),
      '',
      '### Notes',
      (row.notes || '').trim(),
    ].join('\n');
  });

  const parts = [
    frontmatter,
    '',
    '## Cornell Notes',
    '',
    rowBlocks.join('\n\n'),
    '',
    '## Summary',
    '',
    (note.summary || '').trim(),
  ];

  const extraCards = Array.isArray(note.extraCards)
    ? note.extraCards.filter((c) => (c.front || '').trim() || (c.back || '').trim())
    : [];

  if (extraCards.length > 0) {
    const cardBlocks = extraCards.map((c) => {
      const id = c.id || makeId('fc');
      return [
        `<!-- flashcard id="${id}" -->`,
        '### Q',
        (c.front || '').trim(),
        '',
        '### A',
        (c.back || '').trim(),
      ].join('\n');
    });
    parts.push('', '## Extra Flashcards', '', cardBlocks.join('\n\n'));
  }

  return parts.join('\n').trimEnd() + '\n';
}

/**
 * Extract all active flashcards from a parsed note:
 * 1) Automatic cards from Cornell rows where isCard !== false and both cue & notes are non-empty.
 * 2) Manual extra cards where both front & back are non-empty.
 */
export function extractFlashcardsFromNote(note) {
  const cards = [];

  for (const row of note.rows || []) {
    if (row.isCard !== false && row.cue?.trim() && row.notes?.trim()) {
      cards.push({
        cardId: `${note.id}::${row.id}`,
        sourceId: row.id,
        sourceType: 'cornell',
        noteId: note.id,
        noteTitle: note.title,
        category: note.category,
        tags: note.tags || [],
        front: row.cue.trim(),
        back: row.notes.trim(),
      });
    }
  }

  for (const fc of note.extraCards || []) {
    if (fc.front?.trim() && fc.back?.trim()) {
      cards.push({
        cardId: `${note.id}::${fc.id}`,
        sourceId: fc.id,
        sourceType: 'manual',
        noteId: note.id,
        noteTitle: note.title,
        category: note.category,
        tags: note.tags || [],
        front: fc.front.trim(),
        back: fc.back.trim(),
      });
    }
  }

  return cards;
}
