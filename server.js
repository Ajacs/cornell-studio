import crypto from 'node:crypto';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seedNotes, seedStories } from './lib/seed.js';
import { LocalStorage } from './lib/storage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 5 * 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!data.trim()) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

// Compares hashes so the check takes the same time whatever the input length.
function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function isAuthorized(req, auth) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Basic ')) return false;
  const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
  const sep = decoded.indexOf(':');
  if (sep === -1) return false;
  const userOk = safeEqual(decoded.slice(0, sep), auth.user);
  const passOk = safeEqual(decoded.slice(sep + 1), auth.password);
  return userOk && passOk;
}

export function createAppServer({
  notesDir = process.env.NOTES_DIR || path.join(__dirname, 'notes'),
  dataDir = process.env.DATA_DIR || path.join(__dirname, 'data'),
  publicDir = path.join(__dirname, 'public'),
  // Set APP_PASSWORD when the app is reachable from the internet: every route
  // except /api/health then asks for HTTP Basic credentials.
  auth = process.env.APP_PASSWORD
    ? { user: process.env.APP_USER || 'yo', password: process.env.APP_PASSWORD }
    : null,
} = {}) {
  const storage = new LocalStorage({ notesDir, dataDir });

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const pathname = decodeURIComponent(url.pathname);
      const method = req.method || 'GET';

      if (auth && pathname !== '/api/health' && !isAuthorized(req, auth)) {
        res.writeHead(401, {
          'WWW-Authenticate': 'Basic realm="Cornell Studio", charset="UTF-8"',
          'Content-Type': 'text/plain; charset=utf-8',
        });
        return res.end('Autenticación requerida');
      }

      // --- API Routes ---
      if (pathname.startsWith('/api/')) {
        if (pathname === '/api/health' && method === 'GET') {
          // Public when auth is on, so it must not reveal server paths.
          return sendJson(res, 200, auth ? { ok: true } : { ok: true, notesDir });
        }

        if (pathname === '/api/dashboard' && method === 'GET') {
          return sendJson(res, 200, storage.getDashboardStats());
        }

        if (pathname === '/api/settings' && method === 'GET') {
          return sendJson(res, 200, storage.getSettings());
        }

        if (pathname === '/api/settings' && method === 'PUT') {
          const body = await readBody(req);
          return sendJson(res, 200, storage.saveSettings(body));
        }

        if (pathname === '/api/notes' && method === 'GET') {
          return sendJson(res, 200, { notes: storage.listNotes(), notesDir });
        }

        if (pathname === '/api/notes' && method === 'POST') {
          const body = await readBody(req);
          const created = storage.createNote(body);
          return sendJson(res, 201, created);
        }

        const noteMatch = pathname.match(/^\/api\/notes\/([^/]+)$/);
        if (noteMatch) {
          const noteId = noteMatch[1];
          if (method === 'GET') {
            const note = storage.getNote(noteId);
            if (!note) return sendJson(res, 404, { error: 'Nota no encontrada' });
            return sendJson(res, 200, note);
          }
          if (method === 'PUT') {
            const body = await readBody(req);
            const updated = storage.updateNote(noteId, body);
            if (!updated) return sendJson(res, 404, { error: 'Nota no encontrada' });
            return sendJson(res, 200, updated);
          }
          if (method === 'DELETE') {
            const ok = storage.deleteNote(noteId);
            if (!ok) return sendJson(res, 404, { error: 'Nota no encontrada' });
            return sendJson(res, 200, { deleted: true });
          }
        }

        if (pathname === '/api/flashcards' && method === 'GET') {
          const category = url.searchParams.get('category') || 'all';
          const noteId = url.searchParams.get('noteId') || '';
          const dueOnly = url.searchParams.get('dueOnly') === 'true';
          const status = url.searchParams.get('status') || 'all';
          const cards = storage.listFlashcards({ category, noteId, dueOnly, status });
          return sendJson(res, 200, { cards });
        }

        if (pathname === '/api/flashcards/review' && method === 'POST') {
          const body = await readBody(req);
          if (!body.cardId || ![1, 2, 3, 4].includes(Number(body.rating))) {
            return sendJson(res, 400, { error: 'Se requiere cardId y rating (1-4)' });
          }
          const result = storage.reviewCard(body.cardId, Number(body.rating));
          return sendJson(res, 200, result);
        }

        if (pathname === '/api/flashcards/reset' && method === 'POST') {
          const body = await readBody(req);
          if (!body.cardId) {
            return sendJson(res, 400, { error: 'Se requiere cardId' });
          }
          return sendJson(res, 200, storage.resetCard(body.cardId));
        }

        if (pathname === '/api/stories' && method === 'GET') {
          return sendJson(res, 200, { stories: storage.listStories() });
        }

        if (pathname === '/api/stories' && method === 'POST') {
          const body = await readBody(req);
          return sendJson(res, 200, storage.saveStory(body));
        }

        const storyMatch = pathname.match(/^\/api\/stories\/([^/]+)$/);
        if (storyMatch && method === 'DELETE') {
          if (!storage.deleteStory(storyMatch[1])) return sendJson(res, 404, { error: 'Historia no encontrada' });
          return sendJson(res, 200, { deleted: true });
        }

        return sendJson(res, 404, { error: 'Ruta API no encontrada' });
      }

      // --- Static Assets ---
      let filePath = pathname === '/' ? '/index.html' : pathname;
      const resolved = path.resolve(publicDir, '.' + filePath);
      if (!resolved.startsWith(path.resolve(publicDir))) {
        res.writeHead(403);
        return res.end('Forbidden');
      }

      if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
        const ext = path.extname(resolved).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        const data = fs.readFileSync(resolved);
        res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-cache' });
        return res.end(data);
      }

      // SPA fallback
      const indexHtml = fs.readFileSync(path.join(publicDir, 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(indexHtml);
    } catch (err) {
      console.error('Server error:', err);
      sendJson(res, 500, { error: err.message || 'Error interno del servidor' });
    }
  });

  return { server, storage };
}

// Start server when run directly
const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const PORT = Number(process.env.PORT || 3456);
  const HOST = process.env.HOST || '127.0.0.1';

  const seeded = seedNotes({
    seedDir: process.env.SEED_NOTES_DIR,
    notesDir: process.env.NOTES_DIR || path.join(__dirname, 'notes'),
    dataDir: process.env.DATA_DIR || path.join(__dirname, 'data'),
  });
  if (seeded.length > 0) {
    console.log(`  Notas iniciales copiadas: ${seeded.join(', ')}`);
  }
  const seededStories = seedStories({
    seedStoriesFile: process.env.SEED_STORIES_FILE || path.join(__dirname, 'seed', 'stories.json'),
    dataDir: process.env.DATA_DIR || path.join(__dirname, 'data'),
  });
  if (seededStories.length > 0) {
    console.log(`  Historias STAR iniciales copiadas: ${seededStories.join(', ')}`);
  }
  if (!process.env.APP_PASSWORD && !['127.0.0.1', 'localhost', '::1'].includes(HOST)) {
    console.warn('  ⚠ El servidor escucha fuera de localhost sin APP_PASSWORD: cualquiera podría editar tus notas.');
  }

  const { server } = createAppServer();
  server.listen(PORT, HOST, () => {
    console.log(`\n  Cornell Power Day Studio corriendo en:`);
    console.log(`  ➜  http://${HOST}:${PORT}\n`);
    console.log(`  Tus notas Markdown se guardan localmente en:`);
    console.log(`  ➜  ${process.env.NOTES_DIR || path.join(__dirname, 'notes')}\n`);
  });
}
