import React from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  CreditCard,
  Landmark,
  PiggyBank,
  Plus,
  Repeat,
  TrendingUp,
} from 'lucide-react';
import { CashFlowBarChart, ExpenseDonutChart } from '../components/Charts';
import { PeriodSelector, type PeriodState } from '../components/PeriodSelector';
import type { DashboardData, ExchangeRate, TransactionKind } from '../types';
import { formatDateShort, formatMoney, FREQUENCY_LABELS, KIND_LABELS } from '../utils/format';

interface DashboardPageProps {
  data: DashboardData | null;
  loading: boolean;
  period: PeriodState;
  onPeriodChange: (next: PeriodState) => void;
  hideAmounts: boolean;
  rates: ExchangeRate[];
  onQuickAction: (presetKind: TransactionKind, debtId?: number, goalId?: number) => void;
  onNavigate: (tab: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  data,
  loading,
  period,
  onPeriodChange,
  hideAmounts,
  rates,
  onQuickAction,
  onNavigate,
}) => {
  if (loading && !data) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-10 w-64 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          <div className="h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          <div className="h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { kpis, baseCurrency } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Resumen Financiero
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Totales unificados en {baseCurrency} (tipos de cambio manuales)
            {data.generatedRecurrences > 0 && (
              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-medium">
                +{data.generatedRecurrences} movimiento(s) recurrente(s) aplicados hoy
              </span>
            )}
          </p>
        </div>

        <PeriodSelector period={period} onChange={onPeriodChange} />
      </div>

      {/* Patrimonio & Saldos globales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-gradient-to-br from-sky-600 to-indigo-700 text-white p-5 shadow-md">
          <div className="flex items-center justify-between text-sky-100 text-xs font-medium">
            <span>Patrimonio Neto (Cuentas − Deudas)</span>
            <TrendingUp className="w-4 h-4" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight">
            {formatMoney(kpis.netWorthBase, baseCurrency, hideAmounts, rates)}
          </div>
          <div className="mt-2 text-xs text-sky-100/90 flex items-center justify-between">
            <span>{data.accounts.length} cuentas activas</span>
            <span>{data.activeDebts.length} deudas por liquidar</span>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Disponible Total en Cuentas</span>
            <Landmark className="w-4 h-4 text-sky-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {formatMoney(kpis.totalAssetsBase, baseCurrency, hideAmounts, rates)}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('accounts')}
            className="mt-2 text-xs text-sky-600 dark:text-sky-400 hover:underline font-medium cursor-pointer"
          >
            Ver saldos por cuenta →
          </button>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Deuda Total Pendiente</span>
            <CreditCard className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400">
            {formatMoney(kpis.totalDebtsBase, baseCurrency, hideAmounts, rates)}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('debts')}
            className="mt-2 text-xs text-amber-600 dark:text-amber-400 hover:underline font-medium cursor-pointer"
          >
            Abrir planificador de liquidación →
          </button>
        </div>
      </div>

      {/* Flujo del periodo: Ingresos, Gastos cotidianos, Pagos de deuda y Metas separados */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Ingresos del periodo</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-1.5 text-lg font-bold text-emerald-600 dark:text-emerald-400">
            {formatMoney(kpis.incomeBase, baseCurrency, hideAmounts, rates)}
          </div>
          <button
            type="button"
            onClick={() => onQuickAction('income')}
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
          >
            <Plus className="w-3 h-3" /> Registrar ingreso
          </button>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Gastos cotidianos</span>
            <ArrowDownRight className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-1.5 text-lg font-bold text-rose-600 dark:text-rose-400">
            {formatMoney(kpis.expenseBase, baseCurrency, hideAmounts, rates)}
          </div>
          <button
            type="button"
            onClick={() => onQuickAction('expense')}
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
          >
            <Plus className="w-3 h-3" /> Registrar gasto
          </button>
        </div>

        <div className="rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/60 p-4">
          <div className="flex items-center justify-between text-xs text-amber-800 dark:text-amber-300 font-medium">
            <span>Pagos de deuda</span>
            <CreditCard className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-1.5 text-lg font-bold text-amber-700 dark:text-amber-400">
            {formatMoney(kpis.debtPaymentsBase, baseCurrency, hideAmounts, rates)}
          </div>
          <button
            type="button"
            onClick={() => onQuickAction('debt_payment')}
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
          >
            <Plus className="w-3 h-3" /> Abonar a deuda
          </button>
        </div>

        <div className="rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/60 p-4">
          <div className="flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300 font-medium">
            <span>Aportes a metas</span>
            <PiggyBank className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-1.5 text-lg font-bold text-emerald-700 dark:text-emerald-400">
            {formatMoney(kpis.goalContributionsBase, baseCurrency, hideAmounts, rates)}
          </div>
          <button
            type="button"
            onClick={() => onQuickAction('goal_contribution')}
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
          >
            <Plus className="w-3 h-3" /> Aportar a meta
          </button>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Flujo neto libre
          </div>
          <div
            className={`mt-1.5 text-lg font-bold ${
              kpis.freeSurplusBase >= 0
                ? 'text-slate-900 dark:text-white'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatMoney(kpis.freeSurplusBase, baseCurrency, hideAmounts, rates)}
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            Ingresos − gastos − deudas − metas
          </p>
        </div>
      </div>

      {/* Gráficos interactivos */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
            Flujo Mensual (últimos 6 meses)
          </h2>
          <CashFlowBarChart
            data={data.monthlyTrend}
            currency={baseCurrency}
            hideAmounts={hideAmounts}
          />
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
            Gastos por Categoría (periodo actual)
          </h2>
          <ExpenseDonutChart
            items={data.expenseByCategory}
            currency={baseCurrency}
            hideAmounts={hideAmounts}
          />
        </div>
      </div>

      {/* Alertas de deudas próximas, presupuestos y recurrencias */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Deudas prioritarias / vencimientos */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-amber-500" />
              Deudas por finalizar
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('debts')}
              className="text-xs text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Ver todas
            </button>
          </div>

          {data.activeDebts.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              ¡No tienes deudas activas pendientes!
            </p>
          ) : (
            <div className="space-y-3">
              {data.activeDebts.slice(0, 4).map((d) => (
                <div
                  key={d.id}
                  className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {d.name}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      {d.daysUntilDue !== null && d.daysUntilDue <= 7 && (
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                            d.daysUntilDue < 0
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {d.daysUntilDue < 0
                            ? `Vencida ${Math.abs(d.daysUntilDue)}d`
                            : d.daysUntilDue === 0
                              ? 'Vence hoy'
                              : `En ${d.daysUntilDue}d`}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onQuickAction('debt_payment', d.id)}
                        className="text-[11px] font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                      >
                        Abonar
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Restan {formatMoney(d.remaining_amount, d.currency, hideAmounts, rates)}</span>
                    <span>{d.progressPct}% liquidado</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-500"
                      style={{ width: `${d.progressPct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Alertas de presupuesto */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-500" />
              Presupuestos del mes
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('budgets')}
              className="text-xs text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Configurar
            </button>
          </div>

          {data.budgets.filter((b) => b.limitAmount !== null).length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              Aún no configuras límites de presupuesto.
            </p>
          ) : (
            <div className="space-y-3">
              {data.budgets
                .filter((b) => b.limitAmount !== null)
                .sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0))
                .slice(0, 4)
                .map((b) => (
                  <div key={b.categoryId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                        {b.categoryName}
                      </span>
                      <span
                        className={`font-semibold shrink-0 ml-2 ${
                          b.status === 'exceeded'
                            ? 'text-rose-600 dark:text-rose-400'
                            : b.status === 'warning'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {b.pct}% ({formatMoney(b.spentBase, baseCurrency, hideAmounts)})
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          b.status === 'exceeded'
                            ? 'bg-rose-500'
                            : b.status === 'warning'
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, b.pct ?? 0)}%` }}
                      />
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* Metas & Próximas recurrencias */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <PiggyBank className="w-4 h-4 text-emerald-500" />
                Metas de ahorro
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('budgets')}
                className="text-xs text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Ver metas
              </button>
            </div>
            {data.activeGoals.length === 0 ? (
              <p className="text-xs text-slate-400">Sin metas activas.</p>
            ) : (
              <div className="space-y-2.5">
                {data.activeGoals.slice(0, 2).map((g) => (
                  <div key={g.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {g.name}
                      </span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        {g.progressPct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${g.progressPct}%`, backgroundColor: g.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Repeat className="w-4 h-4 text-sky-500" />
                Próximos fijos automáticos
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('accounts')}
                className="text-xs text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Gestionar
              </button>
            </div>
            {data.upcomingRecurrences.length === 0 ? (
              <p className="text-xs text-slate-400">Sin reglas recurrentes activas.</p>
            ) : (
              <div className="space-y-1.5">
                {data.upcomingRecurrences.slice(0, 3).map((r) => (
                  <div key={r.id} className="flex items-center justify-between text-xs">
                    <span className="truncate text-slate-700 dark:text-slate-300">
                      {r.description}{' '}
                      <span className="text-slate-400">({FREQUENCY_LABELS[r.frequency]})</span>
                    </span>
                    <span className="shrink-0 ml-2 font-medium text-slate-500 dark:text-slate-400">
                      {formatDateShort(r.next_run_date)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Últimos movimientos */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Últimos movimientos del periodo
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="text-xs text-sky-600 dark:text-sky-400 hover:underline font-medium cursor-pointer"
          >
            Ver todos los movimientos →
          </button>
        </div>

        {data.recentTransactions.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            No hay movimientos en este rango de fechas.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.recentTransactions.map((tx) => (
              <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {tx.description}
                  </div>
                  <div className="text-slate-400 flex flex-wrap items-center gap-1.5 mt-0.5">
                    <span>{formatDateShort(tx.date)}</span>
                    <span>•</span>
                    <span>{KIND_LABELS[tx.kind]}</span>
                    {tx.account_name && (
                      <>
                        <span>•</span>
                        <span>{tx.account_name}</span>
                      </>
                    )}
                    {tx.category_name && (
                      <>
                        <span>•</span>
                        <span>{tx.category_name}</span>
                      </>
                    )}
                  </div>
                </div>
                <div
                  className={`shrink-0 font-bold ${
                    tx.kind === 'income'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : tx.kind === 'expense'
                        ? 'text-rose-600 dark:text-rose-400'
                        : tx.kind === 'debt_payment'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-sky-600 dark:text-sky-400'
                  }`}
                >
                  {tx.kind === 'income' ? '+' : tx.kind === 'expense' ? '-' : ''}
                  {formatMoney(tx.amount, tx.currency, hideAmounts, rates)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
