import { useState } from 'react';
import { Lock } from 'lucide-react';
import  { colors, serif } from './theme';
import { useStore } from './store';

export default function AdminLogin() {
  const { loginAdmin, navigate } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
        await loginAdmin(email, password);
    } catch (err) {
        setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
        setSubmitting(false);
    }
  };
  return (
    <div className="min-h-screen flex items-center justify-center px-6" style={{ backgroundColor: colors.ivory, color: colors.softBlack }}>
      <div className="w-full max-w-md rounded-xl border p-8 shadow-sm" style={{ backgroundColor: colors.white, borderColor: colors.beige }}>
        <div className="text-center mb-6">
          <div className="w-11 h-11 rounded-full mx-auto mb-3 flex items-center justify-center" style={{ backgroundColor: colors.beigeLight }}>
            <Lock size={18} style={{ color: colors.roseGold }} />
          </div>
          <p className="text-xs uppercase tracking-[0.3em]" style={{ color: colors.roseGold }}>Momentous Glow</p>
          <h1 className="text-2xl font-light mt-1" style={{ fontFamily: serif }}>Admin Portal</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs uppercase tracking-wider block mb-1.5" style={{ color: colors.roseGold }}>Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@momentousglow.co.ke"
              className="w-full border rounded px-4 py-2.5 text-sm focus:outline-none"
              style={{ borderColor: colors.beige, color: colors.charcoal }}
            />
          </div>

          <div>
            <label className="text-xs uppercase tracking-wider block mb-1.5" style={{ color: colors.roseGold }}>Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border rounded px-4 py-2.5 text-sm focus:outline-none"
              style={{ borderColor: colors.beige, color: colors.charcoal }}
            />
          </div>

          {error && <p className="text-xs font-medium" style={{ color: '#A85B5B' }}>{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded text-xs uppercase tracking-widest font-medium hover:opacity-90 transition-opacity"
            style={{ backgroundColor: colors.softBlack, color: colors.ivory }}
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <button
          onClick={() => navigate('/')}
          className="w-full text-center mt-5 text-xs hover:underline"
          style={{ color: colors.roseGold }}
        >
          ← Back to Storefront
        </button>
      </div>
    </div>
  );
}