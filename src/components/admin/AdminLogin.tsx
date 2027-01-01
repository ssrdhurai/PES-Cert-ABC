import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react';
import { pesDataService } from '../../services/pesDataService';
import { AuthSession } from '../../types/simulator';

interface AdminLoginProps {
  onSuccess: (session: AuthSession) => void;
  onNavigateHome: () => void;
}

export function AdminLogin({ onSuccess, onNavigateHome }: AdminLoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await pesDataService.loginAdmin(username, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onSuccess(res.session);
  };

  return (
    <div className="min-h-screen bg-[#F5F1E6] flex flex-col">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#D32F2F] via-[#B45309] to-[#0288D1]" />

      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md space-y-5">
          <div className="text-center space-y-2">
            <img
              src="/assets/logo.png"
              alt="10T Unit Emblem"
              className="h-20 w-auto object-contain mx-auto"
              style={{ filter: 'drop-shadow(0 6px 12px rgba(15, 23, 42, 0.14))' }}
            />
            <h1 className="text-2xl font-extrabold text-slate-900">
              <span className="text-[#D32F2F]">P</span>
              <span className="text-[#D32F2F]">E</span>
              <span className="text-[#D32F2F]">S</span> Staff &amp; Admin Portal
            </h1>
            <p className="text-xs text-slate-600">
              Sign in as Super Admin, PI Staff, or ANO to manage questions &amp; cadet reports
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-5">
            <form onSubmit={(e) => void handleSubmit(e)} autoComplete="off" className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-username"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
                >
                  Username
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-username"
                    name="pes_admin_user"
                    type="text"
                    required
                    autoComplete="off"
                    readOnly
                    onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter username"
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1A237E] focus:bg-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-password"
                    name="pes_admin_pass"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    readOnly
                    onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full pl-9 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1A237E] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold bg-[#1A237E] text-white hover:bg-indigo-950 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                {loading ? 'Signing in...' : 'Sign In to Admin Portal'}
              </button>
            </form>
          </div>

          <div className="text-center">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#1A237E] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Cadet Simulator
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
