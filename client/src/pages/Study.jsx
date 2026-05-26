import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function normalize(s) {
  return (s || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export default function Study() {
  const { id, mode } = useParams();
  const [deck, setDeck] = useState(null);
  const [dueCards, setDueCards] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const d = await api(`/decks/${id}`);
        setDeck(d);
        if (mode === 'sr') {
          setDueCards(await api(`/decks/${id}/due`));
        }
      } catch (err) {
        setError(err.message);
      }
    })();
  }, [id, mode]);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!deck) return <p className="text-slate-500">Loading…</p>;

  const cards = mode === 'sr' ? dueCards : deck.cards;
  if (mode === 'sr' && dueCards === null) return <p className="text-slate-500">Loading…</p>;

  const header = (
    <header className="flex items-center justify-between">
      <div>
        <h1 className="text-xl font-bold">{deck.title}</h1>
        <p className="text-sm text-slate-500 capitalize">{mode === 'sr' ? 'Spaced repetition' : `${mode} mode`}</p>
      </div>
      <Link to={`/decks/${id}`} className="text-sm text-slate-500 hover:underline">← Back to deck</Link>
    </header>
  );

  if (!cards || cards.length === 0) {
    return (
      <div className="space-y-6">
        {header}
        <div className="card-surface p-6 text-center text-slate-600">
          {mode === 'sr' ? 'Nothing due right now. Come back later.' : 'This deck has no cards yet.'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}
      {mode === 'flip' && <FlipMode cards={deck.cards} />}
      {mode === 'quiz' && <QuizMode cards={deck.cards} />}
      {mode === 'type' && <TypedMode cards={deck.cards} />}
      {mode === 'sr' && <SRMode cards={dueCards} onReviewed={async () => setDueCards(await api(`/decks/${id}/due`))} />}
    </div>
  );
}

function FlipMode({ cards }) {
  const [order, setOrder] = useState(() => cards.map((_, i) => i));
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = cards[order[i]];

  function next() {
    setFlipped(false);
    setI((p) => (p + 1) % order.length);
  }
  function prev() {
    setFlipped(false);
    setI((p) => (p - 1 + order.length) % order.length);
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">Card {i + 1} of {order.length}</p>
      <div className="flip-card h-72 cursor-pointer" onClick={() => setFlipped((f) => !f)}>
        <div className={`flip-inner h-full w-full ${flipped ? 'flipped' : ''}`}>
          <div className="flip-face card-surface flex items-center justify-center p-6 text-center text-xl">
            {card.front}
          </div>
          <div className="flip-face flip-back card-surface bg-indigo-50 flex items-center justify-center p-6 text-center text-xl">
            {card.back}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between">
        <button className="btn-secondary" onClick={prev}>← Prev</button>
        <button className="btn-secondary" onClick={() => setFlipped((f) => !f)}>{flipped ? 'Show front' : 'Show back'}</button>
        <button className="btn-secondary" onClick={() => setOrder(shuffle(order))}>Shuffle</button>
        <button className="btn-primary" onClick={next}>Next →</button>
      </div>
    </div>
  );
}

function QuizMode({ cards }) {
  const [order, setOrder] = useState(() => shuffle(cards.map((_, i) => i)));
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState({ right: 0, total: 0 });

  const card = cards[order[i]];
  const choices = useMemo(() => {
    const distractors = shuffle(cards.filter((c) => c.id !== card.id))
      .slice(0, 3)
      .map((c) => c.back);
    return shuffle([card.back, ...distractors]);
  }, [card.id, cards]);

  if (cards.length < 4) {
    return <p className="text-slate-500 card-surface p-6">Quiz mode needs at least 4 cards.</p>;
  }

  function pick(choice) {
    if (picked) return;
    setPicked(choice);
    setScore((s) => ({ right: s.right + (choice === card.back ? 1 : 0), total: s.total + 1 }));
  }
  function next() {
    setPicked(null);
    setI((p) => (p + 1) % order.length);
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">Card {i + 1} of {order.length} · Score {score.right}/{score.total}</p>
      <div className="card-surface p-6">
        <p className="text-lg font-medium mb-4">{card.front}</p>
        <div className="grid sm:grid-cols-2 gap-2">
          {choices.map((c) => {
            const isCorrect = c === card.back;
            const wasPicked = picked === c;
            const cls = picked
              ? isCorrect
                ? 'bg-green-100 border-green-400 text-green-900'
                : wasPicked
                ? 'bg-red-100 border-red-400 text-red-900'
                : 'bg-white border-slate-200 text-slate-500'
              : 'bg-white border-slate-300 hover:bg-slate-50';
            return (
              <button key={c} disabled={!!picked} onClick={() => pick(c)} className={`text-left rounded-lg border px-3 py-2 ${cls}`}>
                {c}
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex justify-end">
        <button className="btn-primary" disabled={!picked} onClick={next}>Next →</button>
      </div>
    </div>
  );
}

function TypedMode({ cards }) {
  const [order, setOrder] = useState(() => shuffle(cards.map((_, i) => i)));
  const [i, setI] = useState(0);
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const card = cards[order[i]];

  function check(e) {
    e.preventDefault();
    if (result) return;
    const ok = normalize(input) === normalize(card.back);
    setResult(ok ? 'right' : 'wrong');
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), total: s.total + 1 }));
  }
  function next() {
    setInput('');
    setResult(null);
    setI((p) => (p + 1) % order.length);
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">Card {i + 1} of {order.length} · Score {score.right}/{score.total}</p>
      <form onSubmit={check} className="card-surface p-6 space-y-3">
        <p className="text-lg font-medium">{card.front}</p>
        <input
          autoFocus
          className="input"
          placeholder="Type your answer"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={!!result}
        />
        {result === 'right' && <p className="text-green-700">Correct!</p>}
        {result === 'wrong' && <p className="text-red-700">Answer: <span className="font-semibold">{card.back}</span></p>}
        <div className="flex justify-end gap-2">
          {!result && <button className="btn-primary" type="submit">Check</button>}
          {result && <button className="btn-primary" type="button" onClick={next}>Next →</button>}
        </div>
      </form>
    </div>
  );
}

function SRMode({ cards, onReviewed }) {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);

  if (cards.length === 0) {
    return <p className="card-surface p-6 text-slate-600">No cards due right now.</p>;
  }
  const card = cards[i];
  if (!card) {
    return (
      <div className="card-surface p-6 text-slate-700 space-y-2">
        <p>Done for now — all due cards reviewed.</p>
        <button className="btn-secondary" onClick={onReviewed}>Refresh queue</button>
      </div>
    );
  }

  async function rate(quality) {
    await api(`/cards/${card.id}/review`, { method: 'POST', body: { quality } });
    setShown(false);
    setI((p) => p + 1);
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">{cards.length - i} due</p>
      <div className="card-surface p-6 min-h-[12rem] flex items-center justify-center text-center text-lg">
        {shown ? card.back : card.front}
      </div>
      {shown ? (
        <div className="grid grid-cols-4 gap-2">
          <button className="btn bg-red-600 text-white hover:bg-red-700" onClick={() => rate(0)}>Again</button>
          <button className="btn bg-amber-500 text-white hover:bg-amber-600" onClick={() => rate(3)}>Hard</button>
          <button className="btn bg-emerald-600 text-white hover:bg-emerald-700" onClick={() => rate(4)}>Good</button>
          <button className="btn bg-sky-600 text-white hover:bg-sky-700" onClick={() => rate(5)}>Easy</button>
        </div>
      ) : (
        <button className="btn-primary w-full" onClick={() => setShown(true)}>Show answer</button>
      )}
    </div>
  );
}
