import { useEffect, useState } from 'react';
import { Award, BookOpen, Layers, Loader2, X } from 'lucide-react';
import { pesDataService } from '../services/pesDataService';
import { CadetProgressData } from '../types/simulator';

interface CadetProgressModalProps {
  onClose: () => void;
}

function accuracyBadgeClass(attempted: number, accuracy: number): string {
  if (attempted === 0) return 'bg-slate-100 text-slate-600 border-slate-200';
  if (accuracy >= 75) return 'bg-green-100 text-green-800 border-green-300';
  if (accuracy >= 50) return 'bg-amber-100 text-amber-800 border-amber-300';
  return 'bg-red-100 text-red-800 border-red-300';
}

export function CadetProgressModal({ onClose }: CadetProgressModalProps) {
  const [data, setData] = useState<CadetProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    pesDataService
      .getCadetProgress()
      .then((res) => {
        if (mounted) setData(res);
      })
      .catch((err) => {
        if (mounted) setError(err instanceof Error ? err.message : 'Failed to load progress.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cadet-progress-title"
    >
      <div className="w-full max-w-3xl bg-white border border-[#E5DFD3] rounded-2xl shadow-xl overflow-hidden my-auto">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#1A237E]" />
            <div>
              <h2 id="cadet-progress-title" className="text-base font-bold text-slate-900">
                My Progress Report
              </h2>
              {data && (
                <p className="text-xs text-slate-500">
                  {data.cadet.name} ({data.cadet.regtNo}) • {data.cadet.instituteName} • {data.cadet.unit}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close progress modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-[75vh] overflow-y-auto space-y-6">
          {loading ? (
            <div className="py-12 flex flex-col items-center gap-2 text-slate-500">
              <Loader2 className="w-7 h-7 animate-spin text-[#1A237E]" />
              <span className="text-sm">Loading your saved progress...</span>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          ) : (
            data && (
              <>
                {/* Overall Summary */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
                    <div className="text-[11px] font-bold uppercase text-slate-500">
                      Total Attempted
                    </div>
                    <div className="mt-1 text-2xl font-extrabold font-mono-nums text-slate-900">
                      {data.overall.attempted}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-green-50 border border-green-200 text-center">
                    <div className="text-[11px] font-bold uppercase text-green-700">
                      Total Correct
                    </div>
                    <div className="mt-1 text-2xl font-extrabold font-mono-nums text-green-800">
                      {data.overall.correct}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-white border border-slate-200 text-center">
                    <div className="text-[11px] font-bold uppercase text-slate-500">
                      Overall Accuracy
                    </div>
                    <div className="mt-1">
                      <span
                        className={`inline-block px-3 py-0.5 rounded-lg text-lg font-extrabold font-mono-nums border ${accuracyBadgeClass(
                          data.overall.attempted,
                          data.overall.accuracy
                        )}`}
                      >
                        {data.overall.accuracy.toFixed(data.overall.attempted === 0 ? 0 : 1)}%
                      </span>
                    </div>
                  </div>
                </div>

                {data.overall.attempted === 0 ? (
                  <div className="p-8 text-center rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-500">
                    No questions attempted yet. Close this window and answer flashcards to build your progress report!
                  </div>
                ) : (
                  <>
                    {/* Subject-wise Breakdown */}
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                        <BookOpen className="w-4 h-4 text-[#1A237E]" />
                        Subject-wise Performance
                      </div>
                      <div className="border border-slate-200 rounded-xl overflow-hidden">
                        <table className="w-full text-left text-xs sm:text-sm">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                            <tr>
                              <th className="px-3.5 py-2.5 font-semibold">Category</th>
                              <th className="px-3.5 py-2.5 font-semibold">Subject</th>
                              <th className="px-3.5 py-2.5 font-semibold text-right">Attempted</th>
                              <th className="px-3.5 py-2.5 font-semibold text-right">Correct</th>
                              <th className="px-3.5 py-2.5 font-semibold text-right">Accuracy</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {data.subjects.map((s) => (
                              <tr key={`${s.category}-${s.subject}`}>
                                <td className="px-3.5 py-2.5 font-bold text-slate-700">{s.category}</td>
                                <td className="px-3.5 py-2.5 font-medium text-slate-900">{s.subject}</td>
                                <td className="px-3.5 py-2.5 text-right font-mono-nums">{s.attempted}</td>
                                <td className="px-3.5 py-2.5 text-right font-mono-nums text-green-700 font-semibold">
                                  {s.correct}
                                </td>
                                <td className="px-3.5 py-2.5 text-right">
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded-md text-xs font-bold font-mono-nums border ${accuracyBadgeClass(
                                      s.attempted,
                                      s.accuracy
                                    )}`}
                                  >
                                    {s.accuracy.toFixed(1)}%
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Chapter-wise Breakdown */}
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                        <Layers className="w-4 h-4 text-[#0288D1]" />
                        Chapter-wise Performance
                      </div>
                      <div className="border border-slate-200 rounded-xl overflow-hidden">
                        <table className="w-full text-left text-xs sm:text-sm">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                            <tr>
                              <th className="px-3.5 py-2.5 font-semibold">Subject</th>
                              <th className="px-3.5 py-2.5 font-semibold">Chapter</th>
                              <th className="px-3.5 py-2.5 font-semibold text-right">Attempted</th>
                              <th className="px-3.5 py-2.5 font-semibold text-right">Correct</th>
                              <th className="px-3.5 py-2.5 font-semibold text-right">Accuracy</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {data.chapters.map((c) => (
                              <tr key={`${c.category}-${c.subject}-${c.chapter}`}>
                                <td className="px-3.5 py-2.5 text-slate-600">{c.subject}</td>
                                <td className="px-3.5 py-2.5 font-medium text-slate-900">{c.chapter}</td>
                                <td className="px-3.5 py-2.5 text-right font-mono-nums">{c.attempted}</td>
                                <td className="px-3.5 py-2.5 text-right font-mono-nums text-green-700 font-semibold">
                                  {c.correct}
                                </td>
                                <td className="px-3.5 py-2.5 text-right">
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded-md text-xs font-bold font-mono-nums border ${accuracyBadgeClass(
                                      c.attempted,
                                      c.accuracy
                                    )}`}
                                  >
                                    {c.accuracy.toFixed(1)}%
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}
              </>
            )
          )}
        </div>
      </div>
    </div>
  );
}
