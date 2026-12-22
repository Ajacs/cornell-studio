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
