import { useState } from 'react';
import {
  BadgeCheck,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  LogIn,
  User,
  UserPlus,
} from 'lucide-react';
import { pesDataService } from '../services/pesDataService';
import { CadetAuthSession } from '../types/simulator';
import { Header } from './Header';

interface CadetLoginProps {
  onSuccess: (session: CadetAuthSession) => void;
  onNavigateAdmin: () => void;
}

export function CadetLogin({ onSuccess, onNavigateAdmin }: CadetLoginProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [regtNo, setRegtNo] = useState('');
  const [name, setName] = useState('');
  const [instituteName, setInstituteName] = useState('');
  const [unit, setUnit] = useState('10 Telangana Bn NCC');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const session = await pesDataService.loginCadet({ regtNo, pin });
        onSuccess(session);
      } else {
        const session = await pesDataService.registerCadet({
          regtNo,
          name,
          instituteName,
          unit,
          pin,
        });
        onSuccess(session);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F1E6] text-slate-900 flex flex-col">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#D32F2F] via-[#B45309] to-[#0288D1]" />

      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 space-y-6">
        <Header />

        <div className="w-full max-w-md bg-white border border-[#E5DFD3] rounded-2xl shadow-md overflow-hidden">
          {/* Login / Register Switcher */}
          <div className="grid grid-cols-2 bg-slate-50 border-b border-[#E5DFD3]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-3 text-sm font-bold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'border-[#1A237E] text-[#1A237E] bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <LogIn className="w-4 h-4" />
              Cadet Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`py-3 text-sm font-bold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'border-[#D32F2F] text-[#D32F2F] bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              New Cadet Register
            </button>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} autoComplete="off" className="p-6 space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}

            {mode === 'register' && (
              <>
                <div className="space-y-1.5">
                  <label
                    htmlFor="cadet-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Cadet Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="cadet-name"
                      name="pes_cadet_name"
                      type="text"
                      required
                      autoComplete="off"
                      readOnly
                      onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter Cadet Name"
                      className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1A237E] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="cadet-institute"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Institute Name
                  </label>
                  <div className="relative">
                    <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="cadet-institute"
                      name="pes_cadet_institute"
                      type="text"
                      required
                      autoComplete="off"
                      readOnly
                      onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
                      value={instituteName}
                      onChange={(e) => setInstituteName(e.target.value)}
                      placeholder="Enter Institute Name"
                      className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1A237E] focus:bg-white"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="cadet-regt"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Regimental No. / Cadet ID
              </label>
              <div className="relative">
                <BadgeCheck className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="cadet-regt"
                  name="pes_cadet_regt"
                  type="text"
                  required
                  autoComplete="off"
                  readOnly
                  onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
                  value={regtNo}
                  onChange={(e) => setRegtNo(e.target.value.toUpperCase())}
                  placeholder="Enter Regimental No. / Cadet ID"
                  className="w-full pl-9 pr-3 py-2.5 text-sm font-mono-nums uppercase bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1A237E] focus:bg-white"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="cadet-unit"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
                >
                  Institution / Unit
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="cadet-unit"
                    name="pes_cadet_unit"
                    type="text"
                    autoComplete="off"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="10 Telangana Bn NCC"
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1A237E] focus:bg-white"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="cadet-pin"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                4-Digit PIN / Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="cadet-pin"
                  name="pes_cadet_pin"
                  type={showPin ? 'text' : 'password'}
                  required
                  minLength={4}
                  autoComplete="new-password"
                  readOnly
                  onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="XXXXXXXX"
                  className="w-full pl-9 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1A237E] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((v) => !v)}
                  aria-label={showPin ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold bg-[#1A237E] text-white hover:bg-indigo-950 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading
                ? 'Connecting...'
                : mode === 'login'
                ? 'Start Practicing'
                : 'Register & Start Practicing'}
            </button>
          </form>
        </div>

        <footer className="text-xs text-slate-500 flex items-center gap-4">
          <span>10 Telangana Bn NCC, Warangal Gp</span>
          <span>•</span>
          <button
            type="button"
            onClick={onNavigateAdmin}
            className="inline-flex items-center gap-1 text-slate-600 hover:text-[#1A237E] font-semibold cursor-pointer"
          >
            <Lock className="w-3 h-3" />
            Admin / Staff Login
          </button>
        </footer>
      </div>
    </div>
  );
}
