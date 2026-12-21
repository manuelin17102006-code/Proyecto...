import React from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMonthTitle, monthBounds, shiftMonth } from '../utils/format';

export type PeriodMode = 'month' | 'q1' | 'q2' | 'custom';

export interface PeriodState {
  mode: PeriodMode;
  ym: string;
  startDate: string;
  endDate: string;
}

export function computeRangeForPeriod(mode: PeriodMode, ym: string, customStart?: string, customEnd?: string): PeriodState {
  const { startDate, endDate } = monthBounds(ym);
  if (mode === 'month') {
    return { mode, ym, startDate, endDate };
  }
  if (mode === 'q1') {
    return { mode, ym, startDate: `${ym}-01`, endDate: `${ym}-15` };
  }
  if (mode === 'q2') {
    return { mode, ym, startDate: `${ym}-16`, endDate };
  }
  return {
    mode: 'custom',
    ym,
    startDate: customStart ?? startDate,
    endDate: customEnd ?? endDate,
  };
}

interface PeriodSelectorProps {
  period: PeriodState;
  onChange: (next: PeriodState) => void;
}

export const PeriodSelector: React.FC<PeriodSelectorProps> = ({ period, onChange }) => {
  const setMode = (mode: PeriodMode) => {
    onChange(computeRangeForPeriod(mode, period.ym, period.startDate, period.endDate));
  };

  const stepMonth = (delta: number) => {
    const nextYm = shiftMonth(period.ym, delta);
    onChange(computeRangeForPeriod(period.mode === 'custom' ? 'month' : period.mode, nextYm));
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800/80 p-1 text-xs font-medium">
        {(
          [
            ['month', 'Mes'],
            ['q1', '1ª Quincena'],
            ['q2', '2ª Quincena'],
            ['custom', 'Rango'],
          ] as Array<[PeriodMode, string]>
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
              period.mode === m
                ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {period.mode !== 'custom' ? (
        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => stepMonth(-1)}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="Mes anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2 min-w-[120px] text-center flex items-center justify-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-sky-500" />
            {formatMonthTitle(period.ym)}
          </span>
          <button
            type="button"
            onClick={() => stepMonth(1)}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="Mes siguiente"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 text-xs">
          <input
            type="date"
            value={period.startDate}
            onChange={(e) =>
              onChange({ ...period, startDate: e.target.value })
            }
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
          />
          <span className="text-slate-400">—</span>
          <input
            type="date"
            value={period.endDate}
            onChange={(e) =>
              onChange({ ...period, endDate: e.target.value })
            }
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
          />
        </div>
      )}
    </div>
  );
};
