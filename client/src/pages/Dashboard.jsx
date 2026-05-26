import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';

export default function Dashboard() {
  const [decks, setDecks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  async function load() {
    setLoading(true);
    try {
      setDecks(await api('/decks'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createDeck(e) {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    try {
      await api('/decks', { method: 'POST', body: { title, description } });
      setTitle('');
      setDescription('');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  async function deleteDeck(id) {
    if (!confirm('Delete this deck and all its cards?')) return;
    await api(`/decks/${id}`, { method: 'DELETE' });
    await load();
  }

  return (
    <div className="space-y-8">
      <section className="card-surface p-6">
        <h2 className="text-lg font-semibold mb-3">New deck</h2>
        <form onSubmit={createDeck} className="grid sm:grid-cols-[1fr_2fr_auto] gap-2 items-start">
          <input className="input" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <input className="input" placeholder="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
          <button type="submit" className="btn-primary" disabled={creating}>Create</button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <Link to="/decks/new/import" className="text-indigo-600 hover:underline">Import from Quizlet →</Link>
          <span className="text-slate-300">|</span>
          <Link to="/decks/new/generate" className="text-indigo-600 hover:underline">Generate from study material →</Link>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Your decks</h2>
        {error && <p className="text-red-600">{error}</p>}
        {loading ? (
          <p className="text-slate-500">Loading…</p>
        ) : decks.length === 0 ? (
          <p className="text-slate-500">No decks yet. Create one above to get started.</p>
        ) : (
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {decks.map((d) => (
              <li key={d.id} className="card-surface p-4 flex flex-col">
                <Link to={`/decks/${d.id}`} className="text-lg font-semibold text-indigo-700 hover:underline">{d.title}</Link>
                {d.description && <p className="text-sm text-slate-600 mt-1">{d.description}</p>}
                <p className="text-xs text-slate-500 mt-2">{d.card_count} card{d.card_count === 1 ? '' : 's'}</p>
                <div className="mt-auto pt-3 flex items-center gap-2">
                  <Link to={`/decks/${d.id}`} className="btn-secondary text-sm py-1">Open</Link>
                  <button onClick={() => deleteDeck(d.id)} className="text-xs text-red-600 hover:underline ml-auto">Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
