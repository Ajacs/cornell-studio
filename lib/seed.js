import fs from 'node:fs';
import path from 'node:path';

/**
 * Copies the notes bundled with the app (seedDir) into the persistent notes
 * folder the first time each file is seen. A ledger in dataDir remembers
 * which files were already seeded, so a note you edit is never overwritten
 * and a note you delete does not come back on the next deploy.
 */
export function seedNotes({ seedDir, notesDir, dataDir }) {
  if (!seedDir || !fs.existsSync(seedDir)) return [];
  if (path.resolve(seedDir) === path.resolve(notesDir)) return [];

  fs.mkdirSync(notesDir, { recursive: true });
  fs.mkdirSync(dataDir, { recursive: true });

  const ledgerPath = path.join(dataDir, 'seeded.json');
  let seeded = [];
  try {
    seeded = JSON.parse(fs.readFileSync(ledgerPath, 'utf8'));
  } catch {
    seeded = [];
  }
  const known = new Set(Array.isArray(seeded) ? seeded : []);

  const copied = [];
  const files = fs
    .readdirSync(seedDir)
    .filter((f) => f.endsWith('.md') && !f.startsWith('.'))
    .sort();

  for (const filename of files) {
    if (known.has(filename)) continue;
    const target = path.join(notesDir, filename);
    if (!fs.existsSync(target)) {
      fs.copyFileSync(path.join(seedDir, filename), target);
      copied.push(filename);
    }
    known.add(filename);
  }

  fs.writeFileSync(ledgerPath, JSON.stringify([...known].sort(), null, 2) + '\n', 'utf8');
  return copied;
}

/**
 * Copies bundled STAR stories into dataDir/stories.json the first time each
 * story ID is seen. A ledger (seeded-stories.json) ensures stories you edit
 * are never overwritten and stories you delete never come back on deploy.
 */
export function seedStories({ seedStoriesFile, dataDir }) {
  if (!seedStoriesFile || !fs.existsSync(seedStoriesFile)) return [];

  fs.mkdirSync(dataDir, { recursive: true });

  let bundled = [];
  try {
    bundled = JSON.parse(fs.readFileSync(seedStoriesFile, 'utf8'));
  } catch {
    return [];
  }
  if (!Array.isArray(bundled) || bundled.length === 0) return [];

  const ledgerPath = path.join(dataDir, 'seeded-stories.json');
  let seen = [];
  try {
    seen = JSON.parse(fs.readFileSync(ledgerPath, 'utf8'));
  } catch {
    seen = [];
  }
  const known = new Set(Array.isArray(seen) ? seen : []);

  const storiesPath = path.join(dataDir, 'stories.json');
  let current = [];
  try {
    current = JSON.parse(fs.readFileSync(storiesPath, 'utf8'));
    if (!Array.isArray(current)) current = [];
  } catch {
    current = [];
  }
  const existingIds = new Set(current.map((s) => s.id));

  const added = [];
  for (const story of bundled) {
    if (!story?.id || known.has(story.id)) continue;
    if (!existingIds.has(story.id)) {
      current.push(story);
      existingIds.add(story.id);
      added.push(story.id);
    }
    known.add(story.id);
  }

  if (added.length > 0) {
    fs.writeFileSync(storiesPath, JSON.stringify(current, null, 2) + '\n', 'utf8');
  }
  fs.writeFileSync(ledgerPath, JSON.stringify([...known].sort(), null, 2) + '\n', 'utf8');
  return added;
}
