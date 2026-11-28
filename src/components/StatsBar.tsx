import { useState } from 'react';
import { CheckCircle2, RotateCcw, Target, TrendingUp } from 'lucide-react';
import { SessionStats } from '../types/simulator';

interface StatsBarProps {
  stats: SessionStats;
  onReset: () => void;
}

export function StatsBar({ stats, onReset }: StatsBarProps) {
  const [justReset, setJustReset] = useState(false);

  const handleReset = () => {
    onReset();
    setJustReset(true);
    window.setTimeout(() => setJustReset(false), 1800);
  };

  const accuracyColor =
    stats.attempted === 0
      ? 'text-slate-700 bg-slate-100 border-slate-200'
      : stats.accuracy >= 75
      ? 'text-green-700 bg-green-50 border-green-200'
      : stats.accuracy >= 50
      ? 'text-amber-700 bg-amber-50 border-amber-200'
      : 'text-red-700 bg-red-50 border-red-200';

  return (
    <section
      aria-label="Live Session Telemetry"
      className="w-full bg-white border border-[#E5DFD3] rounded-xl shadow-sm px-4 py-3 flex flex-wrap items-center justify-between gap-3"
    >
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-700">
          <Target className="w-4 h-4 text-slate-500" />
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Attempted
          </span>
          <span className="font-mono-nums text-base font-bold text-slate-900">
            {stats.attempted}
          </span>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-50 border border-green-200 text-green-800">
          <CheckCircle2 className="w-4 h-4 text-green-600" />
          <span className="text-xs font-medium uppercase tracking-wider text-green-700">
            Correct
          </span>
          <span className="font-mono-nums text-base font-bold text-green-800">
            {stats.correct}
          </span>
        </div>

        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border ${accuracyColor}`}
        >
          <TrendingUp className="w-4 h-4" />
          <span className="text-xs font-medium uppercase tracking-wider opacity-85">
            Accuracy
          </span>
          <span className="font-mono-nums text-base font-bold">
            {stats.accuracy.toFixed(stats.attempted === 0 ? 0 : 1)}%
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 ml-auto">
        {justReset && (
          <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
            Session reset
          </span>
        )}
        <button
          type="button"
          onClick={handleReset}
          className="group inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:border-red-400 hover:text-red-600 hover:bg-red-50/40 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4 transition-transform duration-300 group-hover:-rotate-90" />
          Reset Session
        </button>
      </div>
    </section>
  );
}
