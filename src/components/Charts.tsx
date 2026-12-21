import React, { useState } from 'react';
import { formatCompactMoney, formatMoney } from '../utils/format';

interface MonthlyTrendPoint {
  ym: string;
  label: string;
  incomeBase: number;
  expenseBase: number;
  debtPaymentBase: number;
  goalContributionBase: number;
}

export const CashFlowBarChart: React.FC<{
  data: MonthlyTrendPoint[];
  currency: string;
  hideAmounts: boolean;
}> = ({ data, currency, hideAmounts }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data.length) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-slate-400">
        Sin datos suficientes para graficar
      </div>
    );
  }

  const maxVal = Math.max(
    100,
    ...data.flatMap((d) => [d.incomeBase, d.expenseBase, d.debtPaymentBase, d.goalContributionBase])
  );

  const chartH = 190;
  const chartW = 560;
  const padL = 52;
  const padB = 28;
  const padT = 14;
  const plotH = chartH - padB - padT;
  const plotW = chartW - padL - 12;
  const groupW = plotW / data.length;
  const barW = Math.min(14, (groupW - 14) / 4);

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center gap-3 text-xs mb-3">
        <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Ingresos
        </span>
        <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
          <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> Gastos
        </span>
        <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" /> Pagos de deuda
        </span>
        <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
          <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" /> Metas ahorro
        </span>
      </div>

      <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-52 overflow-visible">
        {ticks.map((t) => {
          const y = padT + plotH * (1 - t);
          return (
            <g key={t}>
              <line
                x1={padL}
                x2={chartW - 8}
                y1={y}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeDasharray={t === 0 ? undefined : '3 3'}
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-400 text-[10px]"
              >
                {formatCompactMoney(maxVal * t, '', hideAmounts).trim()}
              </text>
            </g>
          );
        })}

        {data.map((d, idx) => {
          const gx = padL + idx * groupW + (groupW - barW * 4 - 6) / 2;
          const bars = [
            { val: d.incomeBase, color: '#10b981' },
            { val: d.expenseBase, color: '#f43f5e' },
            { val: d.debtPaymentBase, color: '#f59e0b' },
            { val: d.goalContributionBase, color: '#0ea5e9' },
          ];
          return (
            <g
              key={d.ym}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={padL + idx * groupW}
                y={padT}
                width={groupW}
                height={plotH}
                fill={hoverIdx === idx ? 'rgba(14,165,233,0.06)' : 'transparent'}
                rx={6}
              />
              {bars.map((b, bi) => {
                const h = Math.max(b.val > 0 ? 3 : 0, (b.val / maxVal) * plotH);
                const x = gx + bi * (barW + 2);
                const y = padT + plotH - h;
                return (
                  <rect
                    key={bi}
                    x={x}
                    y={y}
                    width={barW}
                    height={h}
                    rx={3}
                    fill={b.color}
                    opacity={hoverIdx === null || hoverIdx === idx ? 0.95 : 0.55}
                  />
                );
              })}
              <text
                x={padL + idx * groupW + groupW / 2}
                y={chartH - 6}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[10px] font-medium"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>

      {hoverIdx !== null && data[hoverIdx] && (
        <div className="mt-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-slate-800 dark:text-white">
            {data[hoverIdx].label}
          </span>
          <div className="flex flex-wrap gap-3">
            <span className="text-emerald-600 dark:text-emerald-400">
              Ingresos: {formatMoney(data[hoverIdx].incomeBase, currency, hideAmounts)}
            </span>
            <span className="text-rose-600 dark:text-rose-400">
              Gastos: {formatMoney(data[hoverIdx].expenseBase, currency, hideAmounts)}
            </span>
            <span className="text-amber-600 dark:text-amber-400">
              Deudas: {formatMoney(data[hoverIdx].debtPaymentBase, currency, hideAmounts)}
            </span>
            <span className="text-sky-600 dark:text-sky-400">
              Metas: {formatMoney(data[hoverIdx].goalContributionBase, currency, hideAmounts)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export const ExpenseDonutChart: React.FC<{
  items: Array<{ name: string; color: string; totalBase: number; pct: number }>;
  currency: string;
  hideAmounts: boolean;
}> = ({ items, currency, hideAmounts }) => {
  const total = items.reduce((s, i) => s + i.totalBase, 0);
  if (items.length === 0 || total <= 0) {
    return (
      <div className="h-52 flex items-center justify-center text-sm text-slate-400">
        No hay gastos registrados en este periodo
      </div>
    );
  }

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="relative w-40 h-40 shrink-0">
        <svg viewBox="0 0 144 144" className="w-full h-full -rotate-90">
          {items.slice(0, 8).map((item, idx) => {
            const len = (item.totalBase / total) * circumference;
            const dashOffset = -offset;
            offset += len;
            return (
              <circle
                key={idx}
                cx={72}
                cy={72}
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth={20}
                strokeDasharray={`${len} ${circumference - len}`}
                strokeDashoffset={dashOffset}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
          <span className="text-[10px] uppercase tracking-wider text-slate-400">Gastos</span>
          <span className="text-xs font-bold text-slate-800 dark:text-white leading-tight">
            {formatCompactMoney(total, currency, hideAmounts)}
          </span>
        </div>
      </div>

      <div className="w-full space-y-2 max-h-48 overflow-y-auto pr-1">
        {items.map((item, idx) => (
          <div key={idx} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 truncate text-slate-700 dark:text-slate-200 font-medium">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate">{item.name}</span>
              </span>
              <span className="shrink-0 font-semibold text-slate-800 dark:text-slate-100 ml-2">
                {formatMoney(item.totalBase, currency, hideAmounts)} ({item.pct}%)
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{ width: `${Math.min(100, item.pct)}%`, backgroundColor: item.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const DebtPayoffCurveChart: React.FC<{
  timeline: Array<{ monthIndex: number; monthLabel: string; totalRemainingBase: number }>;
  currency: string;
  hideAmounts: boolean;
}> = ({ timeline, currency, hideAmounts }) => {
  if (timeline.length < 2) return null;

  const W = 560;
  const H = 180;
  const padL = 56;
  const padR = 16;
  const padT = 14;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxRem = Math.max(1, timeline[0].totalRemainingBase);
  const maxIdx = timeline[timeline.length - 1].monthIndex || 1;

  const pts = timeline.map((step) => {
    const x = padL + (step.monthIndex / maxIdx) * plotW;
    const y = padT + (1 - step.totalRemainingBase / maxRem) * plotH;
    return { x, y, step };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-48">
      <defs>
        <linearGradient id="debtGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {[0, 0.5, 1].map((t) => {
        const y = padT + plotH * (1 - t);
        return (
          <g key={t}>
            <line
              x1={padL}
              x2={W - padR}
              y1={y}
              y2={y}
              className="stroke-slate-200 dark:stroke-slate-800"
              strokeDasharray={t === 0 ? undefined : '3 3'}
            />
            <text x={padL - 6} y={y + 3} textAnchor="end" className="fill-slate-400 text-[10px]">
              {formatCompactMoney(maxRem * t, '', hideAmounts).trim()}
            </text>
          </g>
        );
      })}

      <path d={areaPath} fill="url(#debtGrad)" />
      <path d={linePath} fill="none" stroke="#0ea5e9" strokeWidth={2.5} strokeLinejoin="round" />

      <text x={padL} y={H - 6} textAnchor="start" className="fill-slate-400 text-[10px]">
        {timeline[0].monthLabel}
      </text>
      <text x={W - padR} y={H - 6} textAnchor="end" className="fill-emerald-600 dark:fill-emerald-400 text-[10px] font-semibold">
        {timeline[timeline.length - 1].monthLabel} ({formatCompactMoney(0, currency, hideAmounts)})
      </text>
    </svg>
  );
};
