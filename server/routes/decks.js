import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

function ownDeck(userId, deckId) {
  return db.prepare('SELECT * FROM decks WHERE id = ? AND user_id = ?').get(deckId, userId);
}

router.get('/', (req, res) => {
  const rows = db
    .prepare(
      `SELECT d.*, (SELECT COUNT(*) FROM cards c WHERE c.deck_id = d.id) AS card_count
       FROM decks d WHERE d.user_id = ? ORDER BY d.updated_at DESC`
    )
    .all(req.user.id);
  res.json(rows);
});

router.post('/', (req, res) => {
  const { title, description } = req.body || {};
  if (!title || !title.trim()) return res.status(400).json({ error: 'Title required' });
  const info = db
    .prepare('INSERT INTO decks (user_id, title, description) VALUES (?, ?, ?)')
    .run(req.user.id, title.trim(), description || '');
  const deck = db.prepare('SELECT * FROM decks WHERE id = ?').get(info.lastInsertRowid);
  res.json(deck);
});

router.get('/:id', (req, res) => {
  const deck = ownDeck(req.user.id, req.params.id);
  if (!deck) return res.status(404).json({ error: 'Not found' });
  const cards = db
    .prepare('SELECT * FROM cards WHERE deck_id = ? ORDER BY position ASC, id ASC')
    .all(deck.id);
  res.json({ ...deck, cards });
});

router.put('/:id', (req, res) => {
  const deck = ownDeck(req.user.id, req.params.id);
  if (!deck) return res.status(404).json({ error: 'Not found' });
  const { title, description } = req.body || {};
  db.prepare(
    "UPDATE decks SET title = COALESCE(?, title), description = COALESCE(?, description), updated_at = datetime('now') WHERE id = ?"
  ).run(title ?? null, description ?? null, deck.id);
  res.json(db.prepare('SELECT * FROM decks WHERE id = ?').get(deck.id));
});

router.delete('/:id', (req, res) => {
  const deck = ownDeck(req.user.id, req.params.id);
  if (!deck) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM decks WHERE id = ?').run(deck.id);
  res.json({ ok: true });
});

router.get('/:id/due', (req, res) => {
  const deck = ownDeck(req.user.id, req.params.id);
  if (!deck) return res.status(404).json({ error: 'Not found' });
  const rows = db
    .prepare(
      "SELECT * FROM cards WHERE deck_id = ? AND next_review <= datetime('now') ORDER BY next_review ASC"
    )
    .all(deck.id);
  res.json(rows);
});

router.post('/:id/cards', (req, res) => {
  const deck = ownDeck(req.user.id, req.params.id);
  if (!deck) return res.status(404).json({ error: 'Not found' });
  const { front, back } = req.body || {};
  if (!front || !back) return res.status(400).json({ error: 'Front and back required' });
  const maxPos = db.prepare('SELECT COALESCE(MAX(position), -1) AS m FROM cards WHERE deck_id = ?').get(deck.id).m;
  const info = db
    .prepare('INSERT INTO cards (deck_id, front, back, position) VALUES (?, ?, ?, ?)')
    .run(deck.id, front, back, maxPos + 1);
  db.prepare("UPDATE decks SET updated_at = datetime('now') WHERE id = ?").run(deck.id);
  res.json(db.prepare('SELECT * FROM cards WHERE id = ?').get(info.lastInsertRowid));
});

export default router;
