import { Router } from 'express';
import multer from 'multer';
import mammoth from 'mammoth';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';
import { generateCards } from '../lib/anthropic.js';

const router = Router();
router.use(requireAuth);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

const MAX_CHARS = 50000;

async function extractText(file) {
  if (!file) return '';
  const name = (file.originalname || '').toLowerCase();
  if (name.endsWith('.pdf')) {
    const data = await pdfParse(file.buffer);
    return data.text || '';
  }
  if (name.endsWith('.docx')) {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    return result.value || '';
  }
  return file.buffer.toString('utf-8');
}

router.post('/generate', upload.single('file'), async (req, res, next) => {
  try {
    const { title, difficulty = 'intermediate', count = 20, text = '' } = req.body || {};
    if (!title || !title.trim()) return res.status(400).json({ error: 'Title required' });

    const uploaded = await extractText(req.file);
    const combined = `${text || ''}\n\n${uploaded || ''}`.trim();
    if (!combined) return res.status(400).json({ error: 'Provide text or upload a file.' });

    const truncated = combined.length > MAX_CHARS;
    const material = truncated ? combined.slice(0, MAX_CHARS) : combined;

    const { cards } = await generateCards({ material, difficulty, count });
    if (cards.length === 0) return res.status(502).json({ error: 'Model returned no usable cards.' });

    const insertDeck = db.prepare('INSERT INTO decks (user_id, title, description) VALUES (?, ?, ?)');
    const insertCard = db.prepare(
      'INSERT INTO cards (deck_id, front, back, position) VALUES (?, ?, ?, ?)'
    );
    const txn = db.transaction(() => {
      const info = insertDeck.run(
        req.user.id,
        title.trim(),
        `Generated (${difficulty}) from ${cards.length} cards`
      );
      const deckId = info.lastInsertRowid;
      cards.forEach((c, i) => insertCard.run(deckId, c.front, c.back, i));
      return deckId;
    });
    const deckId = txn();
    const deck = db.prepare('SELECT * FROM decks WHERE id = ?').get(deckId);
    res.json({ deck, cardCount: cards.length, truncated });
  } catch (err) {
    if (err.status === 500 && err.message.includes('ANTHROPIC_API_KEY')) {
      return res.status(503).json({ error: err.message });
    }
    next(err);
  }
});

router.post('/import', (req, res) => {
  const { title, text, termDelimiter = 'tab', cardDelimiter = 'newline' } = req.body || {};
  if (!title || !title.trim()) return res.status(400).json({ error: 'Title required' });
  if (!text || !text.trim()) return res.status(400).json({ error: 'Paste some text to import.' });

  const td = { tab: '\t', comma: ',', dash: ' - ' }[termDelimiter] || '\t';
  const cd = { newline: /\r?\n/, semicolon: /;\s*/, blankline: /\r?\n\s*\r?\n/ }[cardDelimiter] || /\r?\n/;

  const rows = text
    .split(cd)
    .map((r) => r.trim())
    .filter(Boolean);
  const cards = [];
  for (const row of rows) {
    const idx = row.indexOf(td);
    if (idx === -1) continue;
    const front = row.slice(0, idx).trim();
    const back = row.slice(idx + td.length).trim();
    if (front && back) cards.push({ front, back });
  }
  if (cards.length === 0) {
    return res.status(400).json({ error: 'Could not parse any cards. Check your delimiter settings.' });
  }

  const insertDeck = db.prepare('INSERT INTO decks (user_id, title, description) VALUES (?, ?, ?)');
  const insertCard = db.prepare(
    'INSERT INTO cards (deck_id, front, back, position) VALUES (?, ?, ?, ?)'
  );
  const txn = db.transaction(() => {
    const info = insertDeck.run(req.user.id, title.trim(), `Imported (${cards.length} cards)`);
    const deckId = info.lastInsertRowid;
    cards.forEach((c, i) => insertCard.run(deckId, c.front, c.back, i));
    return deckId;
  });
  const deckId = txn();
  const deck = db.prepare('SELECT * FROM decks WHERE id = ?').get(deckId);
  res.json({ deck, cardCount: cards.length });
});

export default router;
