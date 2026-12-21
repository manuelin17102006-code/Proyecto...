import React, { useEffect, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  CreditCard,
  Flame,
  Pencil,
  Plus,
  SlidersHorizontal,
  Snowflake,
  Trash2,
} from 'lucide-react';
import { api } from '../api';
import { DebtPayoffCurveChart } from '../components/Charts';
import type { Debt, DebtSimulationResponse, ExchangeRate, TransactionKind } from '../types';
import { DEBT_TYPE_LABELS, formatDateShort, formatMoney } from '../utils/format';

interface DebtsPageProps {
  debts: Debt[];
  rates: ExchangeRate[];
  baseCurrency: string;
  hideAmounts: boolean;
  onRefresh: () => void;
  onOpenPayModal: (presetKind: TransactionKind, debtId: number) => void;
}

export const DebtsPage: React.FC<DebtsPageProps> = ({
  debts,
  rates,
  baseCurrency,
  hideAmounts,
  onRefresh,
  onOpenPayModal,
}) => {
  const [strategy, setStrategy] = useState<'avalanche' | 'snowball'>('avalanche');
  const [extraMonthly, setExtraMonthly] = useState<string>('1000');
  const [simResult, setSimResult] = useState<DebtSimulationResponse | null>(null);

  // Debt create/edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [name, setName] = useState('');
  const [creditor, setCreditor] = useState('');
  const [debtType, setDebtType] = useState<Debt['debt_type']>('simple');
  const [currency, setCurrency] = useState(baseCurrency);
  const [originalAmount, setOriginalAmount] = useState('');
  const [remainingAmount, setRemainingAmount] = useState('');
  const [interestRate, setInterestRate] = useState('0');
  const [totalInstallments, setTotalInstallments] = useState('');
  const [paidInstallments, setPaidInstallments] = useState('0');
  const [monthlyPayment, setMonthlyPayment] = useState('');
  const [nextDueDate, setNextDueDate] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  // Balance adjustment modal
  const [adjustDebt, setAdjustDebt] = useState<Debt | null>(null);
  const [adjustDelta, setAdjustDelta] = useState('');
  const [adjustDesc, setAdjustDesc] = useState('');

  const activeDebts = debts.filter((d) => d.status === 'active');
  const paidOffDebts = debts.filter((d) => d.status === 'paid_off');

  const totalPendingBase = activeDebts.reduce((s, d) => s + d.remainingInBase, 0);
  const totalMonthlyBase = activeDebts.reduce((s, d) => s + d.monthlyPaymentInBase, 0);

  const runSimulation = async (strat = strategy, extra = extraMonthly) => {
    const res = await api<DebtSimulationResponse>('/api/debts/simulate', {
      method: 'POST',
      body: JSON.stringify({
        strategy: strat,
        extraMonthly: Math.max(0, Number(extra) || 0),
      }),
    });
    setSimResult(res);
  };

  useEffect(() => {
    void runSimulation(strategy, extraMonthly);
  }, [debts, strategy, extraMonthly]);

  const openModal = (d?: Debt) => {
    setError('');
    if (d) {
      setEditingDebt(d);
      setName(d.name);
      setCreditor(d.creditor);
      setDebtType(d.debt_type);
      setCurrency(d.currency);
      setOriginalAmount(String(d.original_amount));
      setRemainingAmount(String(d.remaining_amount));
      setInterestRate(String(d.interest_rate));
      setTotalInstallments(d.total_installments ? String(d.total_installments) : '');
      setPaidInstallments(String(d.paid_installments));
      setMonthlyPayment(d.monthly_payment ? String(d.monthly_payment) : '');
      setNextDueDate(d.next_due_date ?? '');
      setTargetDate(d.target_date ?? '');
      setNotes(d.notes ?? '');
    } else {
      setEditingDebt(null);
      setName('');
      setCreditor('');
      setDebtType('simple');
      setCurrency(baseCurrency);
      setOriginalAmount('');
      setRemainingAmount('');
      setInterestRate('0');
      setTotalInstallments('');
      setPaidInstallments('0');
      setMonthlyPayment('');
      setNextDueDate('');
      setTargetDate('');
      setNotes('');
    }
    setModalOpen(true);
  };

  const saveDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        name,
        creditor,
        debt_type: debtType,
        currency,
        original_amount: Number(originalAmount),
        remaining_amount: remainingAmount !== '' ? Number(remainingAmount) : Number(originalAmount),
        interest_rate: Number(interestRate || 0),
        total_installments: totalInstallments ? Number(totalInstallments) : null,
        paid_installments: Number(paidInstallments || 0),
        monthly_payment: Number(monthlyPayment || 0),
        due_day: nextDueDate ? Number(nextDueDate.split('-')[2]) : null,
        next_due_date: nextDueDate || null,
        target_date: targetDate || null,
        notes,
      };
      if (editingDebt) {
        await api(`/api/debts/${editingDebt.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await api('/api/debts', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar deuda');
    }
  };

  const submitAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustDebt) return;
    const delta = Number(adjustDelta);
    if (!Number.isFinite(delta) || delta === 0) return;
    await api(`/api/debts/${adjustDebt.id}/adjust`, {
      method: 'POST',
      body: JSON.stringify({
        delta_amount: delta,
        description: adjustDesc.trim() || 'Ajuste manual de interés/comisión',
      }),
    });
    setAdjustDebt(null);
    setAdjustDelta('');
    setAdjustDesc('');
    onRefresh();
  };

  const deleteDebt = async (d: Debt) => {
    if (!window.confirm(`¿Eliminar la deuda "${d.name}"?`)) return;
    try {
      await api(`/api/debts/${d.id}`, { method: 'DELETE' });
      onRefresh();
    } catch {
      if (
        window.confirm(
          `"${d.name}" tiene abonos registrados en el historial. ¿Deseas eliminarla igualmente conservando los movimientos desvinculados?`
        )
      ) {
        await api(`/api/debts/${d.id}?force=true`, { method: 'DELETE' });
        onRefresh();
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Deudas y Plan de Liquidación
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Controla deudas simples, compras en cuotas/MSI, tarjetas y simula cuándo quedarás en cero
          </p>
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 text-xs font-semibold shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Nueva deuda
        </button>
      </div>

      {/* KPIs de Deuda */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total pendiente por liquidar</div>
          <div className="mt-1 text-xl font-bold text-amber-600 dark:text-amber-400">
            {formatMoney(totalPendingBase, baseCurrency, hideAmounts, rates)}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Compromiso mensual estimado</div>
          <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
            {formatMoney(totalMonthlyBase, baseCurrency, hideAmounts, rates)}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Estado de deudas</div>
          <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
            {activeDebts.length} activas{' '}
            <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
              • {paidOffDebts.length} liquidadas
            </span>
          </div>
        </div>
      </div>

      {/* Lista de deudas activas */}
      {activeDebts.length === 0 ? (
        <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 p-8 text-center">
          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
          <div className="font-bold text-emerald-800 dark:text-emerald-300">
            ¡No tienes deudas activas pendientes!
          </div>
          <p className="text-xs text-emerald-700/80 dark:text-emerald-400 mt-1">
            Agrega una deuda o préstamo cuando necesites dar seguimiento hasta liquidarlo.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {activeDebts.map((d) => (
            <div
              key={d.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-base text-slate-900 dark:text-white">
                      {d.name}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                      {DEBT_TYPE_LABELS[d.debt_type]}
                    </span>
                    {d.interest_rate > 0 && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-semibold">
                        {d.interest_rate}% anual
                      </span>
                    )}
                    {d.dueStatus === 'overdue' && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 font-semibold">
                        Vencida ({Math.abs(d.daysUntilDue ?? 0)}d)
                      </span>
                    )}
                    {d.dueStatus === 'soon' && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-semibold">
                        Vence en {d.daysUntilDue}d
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {d.creditor ? `${d.creditor} • ` : ''}
                    {d.total_installments
                      ? `Cuotas: ${d.paid_installments}/${d.total_installments}`
                      : 'Abierta / abonos libres'}
                    {d.next_due_date ? ` • Próx. pago: ${formatDateShort(d.next_due_date)}` : ''}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openModal(d)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    title="Editar deuda"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteDebt(d)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    title="Eliminar"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between text-xs mb-1.5">
                  <span className="font-bold text-lg text-amber-600 dark:text-amber-400">
                    {formatMoney(d.remaining_amount, d.currency, hideAmounts, rates)}
                    <span className="text-xs font-normal text-slate-400 ml-1.5">
                      de {formatMoney(d.original_amount, d.currency, hideAmounts, rates)}
                    </span>
                  </span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {d.progressPct}% pagado
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-500"
                    style={{ width: `${d.progressPct}%` }}
                  />
                </div>
                {d.currency !== baseCurrency && (
                  <div className="text-[11px] text-slate-400 mt-1">
                    Equivalente: {formatMoney(d.remainingInBase, baseCurrency, hideAmounts, rates)}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {d.monthly_payment > 0
                    ? `Pago mensual ref.: ${formatMoney(d.monthly_payment, d.currency, hideAmounts, rates)}`
                    : 'Sin cuota fija'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAdjustDebt(d);
                      setAdjustDelta('');
                      setAdjustDesc('');
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3 h-3" /> Ajustar saldo
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPayModal('debt_payment', d.id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    <CreditCard className="w-3.5 h-3.5" /> Abonar
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Simulador de liquidación */}
      {activeDebts.length > 0 && simResult && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Calculator className="w-5 h-5 text-sky-500" />
                Simulador de Liquidación (Bola de Nieve vs Avalancha)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Calcula cuándo terminarás tus deudas usando tus tasas de interés y simulando un aporte extra mensual en {baseCurrency}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setStrategy('avalanche')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer ${
                    strategy === 'avalanche'
                      ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" /> Avalancha (mayor interés)
                </button>
                <button
                  type="button"
                  onClick={() => setStrategy('snowball')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer ${
                    strategy === 'snowball'
                      ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  <Snowflake className="w-3.5 h-3.5" /> Bola de Nieve (menor saldo)
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <label className="font-medium text-slate-600 dark:text-slate-300">
                  Extra mensual ({baseCurrency}):
                </label>
                <input
                  type="number"
                  min={0}
                  step="100"
                  value={extraMonthly}
                  onChange={(e) => setExtraMonthly(e.target.value)}
                  className="w-28 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm font-semibold"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900 p-4">
              <div className="text-sky-700 dark:text-sky-300">Libre de deudas en</div>
              <div className="text-xl font-bold text-sky-900 dark:text-white mt-1">
                {simResult.simulation.totalMonths} meses
              </div>
              <div className="text-[11px] text-sky-600 dark:text-sky-400">
                Meta estimada: {simResult.simulation.payoffDateLabel}
              </div>
            </div>

            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 p-4">
              <div className="text-emerald-700 dark:text-emerald-300">Meses ahorrados con tu extra</div>
              <div className="text-xl font-bold text-emerald-900 dark:text-white mt-1">
                {simResult.simulation.monthsSaved} meses
              </div>
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
                Sin extra: {simResult.simulation.baselineMonths} meses
              </div>
            </div>

            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 p-4">
              <div className="text-amber-700 dark:text-amber-300">Interés proyectado total</div>
              <div className="text-xl font-bold text-amber-900 dark:text-white mt-1">
                {formatMoney(simResult.simulation.totalInterestPaidBase, baseCurrency, hideAmounts, rates)}
              </div>
              <div className="text-[11px] text-amber-600 dark:text-amber-400">
                Ahorro vs sin extra: {formatMoney(simResult.simulation.interestSavedBase, baseCurrency, hideAmounts, rates)}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4">
              <div className="text-slate-500 dark:text-slate-400">
                Comparativa ({simResult.comparison.strategy === 'avalanche' ? 'Avalancha' : 'Bola de Nieve'})
              </div>
              <div className="text-base font-bold text-slate-900 dark:text-white mt-1">
                {simResult.comparison.totalMonths} meses
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Interés: {formatMoney(simResult.comparison.totalInterestPaidBase, baseCurrency, hideAmounts, rates)}
              </div>
            </div>
          </div>

          <DebtPayoffCurveChart
            timeline={simResult.simulation.timeline}
            currency={baseCurrency}
            hideAmounts={hideAmounts}
          />

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 uppercase text-[11px]">
                <tr>
                  <th className="px-3 py-2">Orden sugerido</th>
                  <th className="px-3 py-2">Saldo inicial ({baseCurrency})</th>
                  <th className="px-3 py-2">Tasa anual</th>
                  <th className="px-3 py-2">Mes de liquidación</th>
                  <th className="px-3 py-2 text-right">Interés estimado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {simResult.simulation.payoffOrder.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="px-3 py-2.5 font-semibold text-slate-800 dark:text-slate-100">
                      {idx + 1}. {item.name}
                    </td>
                    <td className="px-3 py-2.5">
                      {formatMoney(item.startingBalanceBase, baseCurrency, hideAmounts, rates)}
                    </td>
                    <td className="px-3 py-2.5">{item.interestRate}%</td>
                    <td className="px-3 py-2.5 font-medium text-sky-600 dark:text-sky-400">
                      Mes {item.payoffMonthIndex} ({item.payoffMonthLabel})
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {formatMoney(item.totalInterestPaidBase, baseCurrency, hideAmounts, rates)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Deudas liquidadas */}
      {paidOffDebts.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h3 className="text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Deudas liquidadas ({paidOffDebts.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {paidOffDebts.map((d) => (
              <div
                key={d.id}
                className="rounded-xl border border-emerald-200/70 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-3 flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-100">{d.name}</div>
                  <div className="text-slate-500 dark:text-slate-400">
                    Liquidada • Original: {formatMoney(d.original_amount, d.currency, hideAmounts, rates)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void deleteDebt(d)}
                  className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal Crear/Editar Deuda */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xl max-h-[92vh] overflow-y-auto">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              {editingDebt ? 'Editar deuda' : 'Nueva deuda o préstamo'}
            </h3>
            <form onSubmit={saveDebt} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Nombre de la deuda</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Tarjeta Banco, Laptop MSI"
                    required
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Acreedor / Persona (opcional)</label>
                  <input
                    type="text"
                    value={creditor}
                    onChange={(e) => setCreditor(e.target.value)}
                    placeholder="Ej. BBVA, Familiar, Tienda"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Tipo</label>
                  <select
                    value={debtType}
                    onChange={(e) => setDebtType(e.target.value as Debt['debt_type'])}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  >
                    <option value="simple">Deuda simple (abonos libres)</option>
                    <option value="installments">Cuotas / MSI</option>
                    <option value="loan">Préstamo</option>
                    <option value="credit_card">Tarjeta de crédito</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Moneda</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    disabled={Boolean(editingDebt)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm disabled:opacity-60"
                  >
                    {rates.map((r) => (
                      <option key={r.currency} value={r.currency}>
                        {r.currency}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Monto total original</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={originalAmount}
                    onChange={(e) => setOriginalAmount(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Saldo pendiente actual</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={remainingAmount}
                    onChange={(e) => setRemainingAmount(e.target.value)}
                    placeholder="Igual al original si es nueva"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium mb-1">Tasa interés anual (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={interestRate}
                    onChange={(e) => setInterestRate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Total cuotas (opc.)</label>
                  <input
                    type="number"
                    min="1"
                    value={totalInstallments}
                    onChange={(e) => setTotalInstallments(e.target.value)}
                    placeholder="Ej. 12"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Cuotas ya pagadas</label>
                  <input
                    type="number"
                    min="0"
                    value={paidInstallments}
                    onChange={(e) => setPaidInstallments(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium mb-1">Pago mensual / mínimo</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={monthlyPayment}
                    onChange={(e) => setMonthlyPayment(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Próximo vencimiento</label>
                  <input
                    type="date"
                    value={nextDueDate}
                    onChange={(e) => setNextDueDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Fecha meta liquidar</label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium mb-1">Notas</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>

              {error && <p className="text-rose-500">{error}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-600 text-white font-semibold cursor-pointer"
                >
                  Guardar deuda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Ajuste Manual de Saldo */}
      {adjustDebt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
              Ajustar saldo de {adjustDebt.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Usa un monto positivo para sumar intereses/comisiones del banco, o negativo para descuentos/condonaciones (sin afectar cuentas).
            </p>
            <form onSubmit={submitAdjustment} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Diferencia ({adjustDebt.currency})</label>
                <input
                  type="number"
                  step="0.01"
                  value={adjustDelta}
                  onChange={(e) => setAdjustDelta(e.target.value)}
                  placeholder="Ej. 350 o -200"
                  required
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Motivo</label>
                <input
                  type="text"
                  value={adjustDesc}
                  onChange={(e) => setAdjustDesc(e.target.value)}
                  placeholder="Ej. Intereses del periodo / ajuste estado de cuenta"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustDebt(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-600 text-white font-semibold cursor-pointer"
                >
                  Aplicar ajuste
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
