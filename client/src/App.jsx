import { Navigate, Route, Routes, Link, useNavigate } from 'react-router-dom';
import { useAuth } from './lib/auth.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import DeckView from './pages/DeckView.jsx';
import Study from './pages/Study.jsx';
import Import from './pages/Import.jsx';
import Generate from './pages/Generate.jsx';

function Nav() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="text-xl font-bold text-indigo-600">Flashcards</Link>
        {user ? (
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-600">{user.name || user.email}</span>
            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="btn-secondary text-sm py-1"
            >
              Log out
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link to="/login" className="btn-secondary text-sm py-1">Log in</Link>
            <Link to="/register" className="btn-primary text-sm py-1">Sign up</Link>
          </div>
        )}
      </div>
    </header>
  );
}

function Protected({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <div className="min-h-screen">
      <Nav />
      <main className="max-w-5xl mx-auto px-4 py-8">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<Protected><Dashboard /></Protected>} />
          <Route path="/decks/new/import" element={<Protected><Import /></Protected>} />
          <Route path="/decks/new/generate" element={<Protected><Generate /></Protected>} />
          <Route path="/decks/:id" element={<Protected><DeckView /></Protected>} />
          <Route path="/decks/:id/study/:mode" element={<Protected><Study /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
