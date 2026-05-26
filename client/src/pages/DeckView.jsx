import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';

export default function DeckView() {
  const { id } = useParams();
  const [deck, setDeck] = useState(null);
  const [error, setError] = useState('');
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editFront, setEditFront] = useState('');
  const [editBack, setEditBack] = useState('');

  async function load() {
    try {
      setDeck(await api(`/decks/${id}`));
    } catch (err) {
      setError(err.message);
    }
  }
  useEffect(() => {
    load();
  }, [id]);

  async function addCard(e) {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;
    await api(`/decks/${id}/cards`, { method: 'POST', body: { front, back } });
    setFront('');
    setBack('');
    await load();
  }

  async function saveEdit(cardId) {
    await api(`/cards/${cardId}`, { method: 'PUT', body: { front: editFront, back: editBack } });
    setEditingId(null);
    await load();
  }

  async function deleteCard(cardId) {
    if (!confirm('Delete this card?')) return;
    await api(`/cards/${cardId}`, { method: 'DELETE' });
    await load();
  }

  if (error) return <p className="text-red-600">{error}</p>;
  if (!deck) return <p className="text-slate-500">Loading…</p>;

  const hasCards = deck.cards.length > 0;

  return (
    <div className="space-y-6">
      <header className="flex items-baseline justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{deck.title}</h1>
          {deck.description && <p className="text-slate-600">{deck.description}</p>}
        </div>
        <Link to="/" className="text-sm text-slate-500 hover:underline">← All decks</Link>
      </header>

      <section className="card-surface p-4">
        <h2 className="font-semibold mb-2">Study</h2>
        <div className="flex flex-wrap gap-2">
          <Link to={`/decks/${id}/study/flip`} className={`btn-primary ${!hasCards && 'pointer-events-none opacity-50'}`}>Flip cards</Link>
          <Link to={`/decks/${id}/study/quiz`} className={`btn-secondary ${!hasCards && 'pointer-events-none opacity-50'}`}>Quiz (multiple choice)</Link>
          <Link to={`/decks/${id}/study/type`} className={`btn-secondary ${!hasCards && 'pointer-events-none opacity-50'}`}>Type the answer</Link>
          <Link to={`/decks/${id}/study/sr`} className={`btn-secondary ${!hasCards && 'pointer-events-none opacity-50'}`}>Spaced repetition</Link>
        </div>
        {!hasCards && <p className="text-sm text-slate-500 mt-2">Add some cards to start studying.</p>}
      </section>

      <section className="card-surface p-4">
        <h2 className="font-semibold mb-2">Add a card</h2>
        <form onSubmit={addCard} className="grid sm:grid-cols-[1fr_1fr_auto] gap-2">
          <input className="input" placeholder="Front (question)" value={front} onChange={(e) => setFront(e.target.value)} />
          <input className="input" placeholder="Back (answer)" value={back} onChange={(e) => setBack(e.target.value)} />
          <button className="btn-primary" type="submit">Add</button>
        </form>
      </section>

      <section>
        <h2 className="font-semibold mb-2">Cards ({deck.cards.length})</h2>
        <ul className="space-y-2">
          {deck.cards.map((c) => (
            <li key={c.id} className="card-surface p-3">
              {editingId === c.id ? (
                <div className="grid sm:grid-cols-[1fr_1fr_auto_auto] gap-2 items-start">
                  <input className="input" value={editFront} onChange={(e) => setEditFront(e.target.value)} />
                  <input className="input" value={editBack} onChange={(e) => setEditBack(e.target.value)} />
                  <button className="btn-primary py-1 text-sm" onClick={() => saveEdit(c.id)}>Save</button>
                  <button className="btn-secondary py-1 text-sm" onClick={() => setEditingId(null)}>Cancel</button>
                </div>
              ) : (
                <div className="grid sm:grid-cols-[1fr_1fr_auto] gap-3 items-center">
                  <div className="text-sm">{c.front}</div>
                  <div className="text-sm text-slate-600">{c.back}</div>
                  <div className="flex gap-2 justify-end">
                    <button
                      className="text-xs text-indigo-600 hover:underline"
                      onClick={() => {
                        setEditingId(c.id);
                        setEditFront(c.front);
                        setEditBack(c.back);
                      }}
                    >
                      Edit
                    </button>
                    <button className="text-xs text-red-600 hover:underline" onClick={() => deleteCard(c.id)}>Delete</button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
