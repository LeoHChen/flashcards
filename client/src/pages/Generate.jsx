import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getToken } from '../lib/api.js';

export default function Generate() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [difficulty, setDifficulty] = useState('intermediate');
  const [count, setCount] = useState(20);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const form = new FormData();
      form.set('title', title);
      form.set('text', text);
      form.set('difficulty', difficulty);
      form.set('count', String(count));
      if (file) form.set('file', file);

      const res = await fetch('/api/decks/generate', {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}` },
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Generation failed');
      navigate(`/decks/${data.deck.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <header>
        <h1 className="text-2xl font-bold">Generate from study material</h1>
        <p className="text-sm text-slate-600 mt-1">
          Paste text or upload a .txt / .pdf / .docx file. Claude will turn it into flashcards at your chosen difficulty.{' '}
          <Link to="/" className="text-indigo-600 hover:underline">Cancel</Link>
        </p>
      </header>

      <form onSubmit={onSubmit} className="card-surface p-4 space-y-3">
        <input className="input" placeholder="Deck title" value={title} onChange={(e) => setTitle(e.target.value)} required />

        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm">
            Difficulty
            <select className="input mt-1" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              <option value="beginner">Beginner — vocab & recall</option>
              <option value="intermediate">Intermediate — concepts</option>
              <option value="advanced">Advanced — application & synthesis</option>
            </select>
          </label>
          <label className="text-sm">
            Number of cards
            <input
              className="input mt-1"
              type="number"
              min={5}
              max={50}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            />
          </label>
        </div>

        <label className="text-sm block">
          Upload a file (optional)
          <input
            className="block mt-1 text-sm"
            type="file"
            accept=".txt,.md,.pdf,.docx"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </label>

        <textarea
          className="input font-mono text-sm"
          rows={10}
          placeholder="…or paste study material here"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />

        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end">
          <button className="btn-primary" disabled={busy}>{busy ? 'Generating…' : 'Generate cards'}</button>
        </div>
      </form>
    </div>
  );
}
