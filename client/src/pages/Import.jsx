import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';

export default function Import() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [termDelimiter, setTermDelimiter] = useState('tab');
  const [cardDelimiter, setCardDelimiter] = useState('newline');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { deck } = await api('/decks/import', {
        method: 'POST',
        body: { title, text, termDelimiter, cardDelimiter },
      });
      navigate(`/decks/${deck.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <header>
        <h1 className="text-2xl font-bold">Import from Quizlet</h1>
        <p className="text-sm text-slate-600 mt-1">
          On Quizlet: open your set → ⋯ menu → <strong>Export</strong>. Pick delimiters and paste the result below.{' '}
          <Link to="/" className="text-indigo-600 hover:underline">Cancel</Link>
        </p>
      </header>

      <form onSubmit={onSubmit} className="card-surface p-4 space-y-3">
        <input className="input" placeholder="Deck title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm">
            Between term & definition
            <select className="input mt-1" value={termDelimiter} onChange={(e) => setTermDelimiter(e.target.value)}>
              <option value="tab">Tab</option>
              <option value="comma">Comma</option>
              <option value="dash">Dash ( - )</option>
            </select>
          </label>
          <label className="text-sm">
            Between cards
            <select className="input mt-1" value={cardDelimiter} onChange={(e) => setCardDelimiter(e.target.value)}>
              <option value="newline">New line</option>
              <option value="blankline">Blank line</option>
              <option value="semicolon">Semicolon</option>
            </select>
          </label>
        </div>
        <textarea
          className="input font-mono text-sm"
          rows={14}
          placeholder={`term\tdefinition\nterm2\tdefinition2`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          required
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end">
          <button className="btn-primary" disabled={busy}>{busy ? 'Importing…' : 'Import'}</button>
        </div>
      </form>
    </div>
  );
}
