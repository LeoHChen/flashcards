import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

function ownCard(userId, cardId) {
  return db
    .prepare(
      `SELECT c.* FROM cards c JOIN decks d ON d.id = c.deck_id
       WHERE c.id = ? AND d.user_id = ?`
    )
    .get(cardId, userId);
}

router.put('/:id', (req, res) => {
  const card = ownCard(req.user.id, req.params.id);
  if (!card) return res.status(404).json({ error: 'Not found' });
  const { front, back } = req.body || {};
  db.prepare('UPDATE cards SET front = COALESCE(?, front), back = COALESCE(?, back) WHERE id = ?').run(
    front ?? null,
    back ?? null,
    card.id
  );
  db.prepare("UPDATE decks SET updated_at = datetime('now') WHERE id = ?").run(card.deck_id);
  res.json(db.prepare('SELECT * FROM cards WHERE id = ?').get(card.id));
});

router.delete('/:id', (req, res) => {
  const card = ownCard(req.user.id, req.params.id);
  if (!card) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM cards WHERE id = ?').run(card.id);
  db.prepare("UPDATE decks SET updated_at = datetime('now') WHERE id = ?").run(card.deck_id);
  res.json({ ok: true });
});

// Spaced repetition (SM-2 style). quality: 0 (again), 3 (hard), 4 (good), 5 (easy)
router.post('/:id/review', (req, res) => {
  const card = ownCard(req.user.id, req.params.id);
  if (!card) return res.status(404).json({ error: 'Not found' });
  const q = Number(req.body?.quality);
  if (![0, 3, 4, 5].includes(q)) return res.status(400).json({ error: 'quality must be 0, 3, 4, or 5' });

  let { ease, interval_days, repetitions } = card;

  if (q < 3) {
    repetitions = 0;
    interval_days = 1;
  } else {
    repetitions += 1;
    if (repetitions === 1) interval_days = 1;
    else if (repetitions === 2) interval_days = 3;
    else interval_days = Math.round(interval_days * ease);
    ease = Math.max(1.3, ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  }

  const nextReviewDays = interval_days;
  db.prepare(
    `UPDATE cards SET ease = ?, interval_days = ?, repetitions = ?,
     last_reviewed = datetime('now'),
     next_review = datetime('now', '+' || ? || ' days') WHERE id = ?`
  ).run(ease, interval_days, repetitions, nextReviewDays, card.id);

  res.json(db.prepare('SELECT * FROM cards WHERE id = ?').get(card.id));
});

export default router;
