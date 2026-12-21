import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  PiggyBank,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { api } from '../api';
import type { Account, BudgetRow, ExchangeRate, SavingsGoal, TransactionKind } from '../types';
import { formatDateShort, formatMoney, formatMonthTitle, shiftMonth, todayLocalYmd } from '../utils/format';

interface BudgetsGoalsPageProps {
  accounts: Account[];
  goals: SavingsGoal[];
  rates: ExchangeRate[];
  baseCurrency: string;
  hideAmounts: boolean;
  refreshToken: number;
  onRefresh: () => void;
  onContributeGoal: (presetKind: TransactionKind, goalId: number) => void;
}

export const BudgetsGoalsPage: React.FC<BudgetsGoalsPageProps> = ({
  accounts,
  goals,
  rates,
  baseCurrency,
  hideAmounts,
  refreshToken,
  onRefresh,
  onContributeGoal,
}) => {
  const [month, setMonth] = useState(todayLocalYmd().slice(0, 7));
  const [budgets, setBudgets] = useState<BudgetRow[]>([]);
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [limitInput, setLimitInput] = useState('');
  const [scopeDefault, setScopeDefault] = useState(true);

  // Goal modal state
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [gName, setGName] = useState('');
  const [gCurrency, setGCurrency] = useState(baseCurrency);
  const [gTarget, setGTarget] = useState('');
  const [gCurrent, setGCurrent] = useState('0');
  const [gLinkedAcc, setGLinkedAcc] = useState<number>(0);
  const [gTargetDate, setGTargetDate] = useState('');
  const [gColor, setGColor] = useState('#10b981');
  const [gNotes, setGNotes] = useState('');
  const [error, setError] = useState('');

  const activeAccounts = accounts.filter((a) => !a.is_archived);

  const loadBudgets = async () => {
    const res = await api<{ budgets: BudgetRow[] }>(`/api/budgets?month=${month}`);
    setBudgets(res.budgets);
  };

  useEffect(() => {
    void loadBudgets();
  }, [month, refreshToken]);

  const saveBudgetLimit = async (catId: number) => {
    const num = Number(limitInput);
    if (!Number.isFinite(num) || num <= 0) return;
    await api('/api/budgets', {
      method: 'PUT',
      body: JSON.stringify({
        category_id: catId,
        month: scopeDefault ? 'default' : month,
        limit_amount: num,
      }),
    });
    setEditingCatId(null);
    void loadBudgets();
    onRefresh();
  };

  const removeBudget = async (budgetId: number) => {
    await api(`/api/budgets/${budgetId}`, { method: 'DELETE' });
    void loadBudgets();
    onRefresh();
  };

  const openGoalModal = (g?: SavingsGoal) => {
    setError('');
    if (g) {
      setEditingGoal(g);
      setGName(g.name);
      setGCurrency(g.currency);
      setGTarget(String(g.target_amount));
      setGCurrent(String(g.current_amount));
      setGLinkedAcc(g.linked_account_id ?? 0);
      setGTargetDate(g.target_date ?? '');
      setGColor(g.color);
      setGNotes(g.notes ?? '');
    } else {
      setEditingGoal(null);
      setGName('');
      setGCurrency(baseCurrency);
      setGTarget('');
      setGCurrent('0');
      setGLinkedAcc(activeAccounts.find((a) => a.type === 'savings')?.id ?? 0);
      setGTargetDate('');
      setGColor('#10b981');
      setGNotes('');
    }
    setGoalModalOpen(true);
  };

  const saveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        name: gName,
        currency: gCurrency,
        target_amount: Number(gTarget),
        current_amount: Number(gCurrent || 0),
        linked_account_id: gLinkedAcc || null,
        target_date: gTargetDate || null,
        color: gColor,
        notes: gNotes,
      };
      if (editingGoal) {
        await api(`/api/goals/${editingGoal.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await api('/api/goals', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setGoalModalOpen(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar meta');
    }
  };

  const deleteGoal = async (g: SavingsGoal) => {
    if (!window.confirm(`¿Eliminar la meta "${g.name}"?`)) return;
    await api(`/api/goals/${g.id}`, { method: 'DELETE' });
    onRefresh();
  };

  return (
    <div className="space-y-8">
      {/* Metas de ahorro */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <PiggyBank className="w-6 h-6 text-emerald-500" />
              Metas de Ahorro
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Aparta dinero desde tus cuentas hacia tus objetivos sin distorsionar tus gastos cotidianos
            </p>
          </div>
          <button
            type="button"
            onClick={() => openGoalModal()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-semibold shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Nueva meta
          </button>
        </div>

        {goals.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-400">
            Crea tu primera meta (ej. Fondo de emergencia, Viaje, Enganche).
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {goals.map((g) => (
              <div
                key={g.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: g.color }}
                      />
                      {g.name}
                      {g.status === 'completed' && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-semibold">
                          ¡Completada!
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {g.linked_account_name
                        ? `Cuenta vinculada: ${g.linked_account_name}`
                        : 'Apartado sin cuenta vinculada'}
                      {g.target_date ? ` • Meta: ${formatDateShort(g.target_date)}` : ''}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openGoalModal(g)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteGoal(g)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex items-baseline justify-between text-xs mb-1.5">
                    <span className="font-bold text-lg text-emerald-600 dark:text-emerald-400">
                      {formatMoney(g.current_amount, g.currency, hideAmounts, rates)}
                      <span className="text-xs font-normal text-slate-400 ml-1.5">
                        de {formatMoney(g.target_amount, g.currency, hideAmounts, rates)}
                      </span>
                    </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {g.progressPct}%
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${g.progressPct}%`, backgroundColor: g.color }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    Faltan {formatMoney(g.remainingAmount, g.currency, hideAmounts, rates)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onContributeGoal('goal_contribution', g.id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Aportar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Presupuestos por categoría */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-sky-500" />
              Presupuestos Mensuales por Categoría
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Límites opcionales en {baseCurrency} con alertas visuales al 80% y al exceder
            </p>
          </div>

          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setMonth((m) => shiftMonth(m, -1))}
              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 min-w-[120px] text-center">{formatMonthTitle(month)}</span>
            <button
              type="button"
              onClick={() => setMonth((m) => shiftMonth(m, 1))}
              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {budgets.map((b) => {
            const isEditing = editingCatId === b.categoryId;
            return (
              <div key={b.categoryId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: b.categoryColor }}
                      />
                      {b.categoryName}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      Gastado: <strong className="text-slate-800 dark:text-white">{formatMoney(b.spentBase, baseCurrency, hideAmounts, rates)}</strong>
                      {b.limitAmount !== null && (
                        <> / {formatMoney(b.limitAmount, baseCurrency, hideAmounts, rates)} ({b.pct}%)</>
                      )}
                    </span>
                  </div>
                  {b.limitAmount !== null && (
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
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0 text-xs">
                  {isEditing ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="number"
                        min="1"
                        step="50"
                        value={limitInput}
                        onChange={(e) => setLimitInput(e.target.value)}
                        placeholder="Límite"
                        className="w-28 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5"
                      />
                      <label className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <input
                          type="checkbox"
                          checked={scopeDefault}
                          onChange={(e) => setScopeDefault(e.target.checked)}
                        />
                        Todos los meses
                      </label>
                      <button
                        type="button"
                        onClick={() => void saveBudgetLimit(b.categoryId)}
                        className="p-1.5 rounded-lg bg-sky-600 text-white cursor-pointer"
                        title="Guardar"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCatId(null)}
                        className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(b.categoryId);
                          setLimitInput(b.limitAmount ? String(b.limitAmount) : '');
                          setScopeDefault(b.budgetMonthScope !== month);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium cursor-pointer"
                      >
                        {b.limitAmount !== null ? 'Editar límite' : 'Definir límite'}
                      </button>
                      {b.budgetId !== null && (
                        <button
                          type="button"
                          onClick={() => void removeBudget(b.budgetId!)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                          title="Quitar límite"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Modal Meta */}
      {goalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              {editingGoal ? 'Editar meta de ahorro' : 'Nueva meta de ahorro'}
            </h3>
            <form onSubmit={saveGoal} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Nombre de la meta</label>
                <input
                  type="text"
                  value={gName}
                  onChange={(e) => setGName(e.target.value)}
                  placeholder="Ej. Fondo de emergencia, Vacaciones"
                  required
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Moneda</label>
                  <select
                    value={gCurrency}
                    onChange={(e) => setGCurrency(e.target.value)}
                    disabled={Boolean(editingGoal)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm disabled:opacity-60"
                  >
                    {rates.map((r) => (
                      <option key={r.currency} value={r.currency}>
                        {r.currency}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Cuenta ahorro vinculada (opc.)</label>
                  <select
                    value={gLinkedAcc}
                    onChange={(e) => setGLinkedAcc(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  >
                    <option value={0}>Ninguna (solo apartar)</option>
                    {activeAccounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.currency})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Monto objetivo</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={gTarget}
                    onChange={(e) => setGTarget(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Ahorro actual</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={gCurrent}
                    onChange={(e) => setGCurrent(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Fecha objetivo (opc.)</label>
                  <input
                    type="date"
                    value={gTargetDate}
                    onChange={(e) => setGTargetDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Color</label>
                  <input
                    type="color"
                    value={gColor}
                    onChange={(e) => setGColor(e.target.value)}
                    className="w-full h-9 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-1"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Notas</label>
                <input
                  type="text"
                  value={gNotes}
                  onChange={(e) => setGNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              {error && <p className="text-rose-500">{error}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setGoalModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer"
                >
                  Guardar meta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
