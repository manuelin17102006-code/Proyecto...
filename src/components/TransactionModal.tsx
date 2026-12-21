import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../api';
import type {
  Account,
  Category,
  Debt,
  ExchangeRate,
  SavingsGoal,
  TransactionItem,
  TransactionKind,
} from '../types';
import { todayLocalYmd } from '../utils/format';

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  accounts: Account[];
  categories: Category[];
  debts: Debt[];
  goals: SavingsGoal[];
  rates: ExchangeRate[];
  baseCurrency: string;
  initialTx?: TransactionItem | null;
  presetKind?: TransactionKind;
  presetDebtId?: number | null;
  presetGoalId?: number | null;
  presetAccountId?: number | null;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  onClose,
  onSaved,
  accounts,
  categories,
  debts,
  goals,
  rates,
  baseCurrency,
  initialTx,
  presetKind,
  presetDebtId,
  presetGoalId,
  presetAccountId,
}) => {
  const [kind, setKind] = useState<TransactionKind>('expense');
  const [date, setDate] = useState(todayLocalYmd());
  const [accountId, setAccountId] = useState<number>(0);
  const [toAccountId, setToAccountId] = useState<number>(0);
  const [categoryId, setCategoryId] = useState<number>(0);
  const [debtId, setDebtId] = useState<number>(0);
  const [goalId, setGoalId] = useState<number>(0);
  const [amount, setAmount] = useState('');
  const [toAmount, setToAmount] = useState('');
  const [installmentsCovered, setInstallmentsCovered] = useState('1');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const activeAccounts = accounts.filter((a) => !a.is_archived);
  const activeDebts = debts.filter((d) => d.status === 'active' || d.id === initialTx?.debt_id);
  const activeGoals = goals.filter((g) => g.status === 'active' || g.id === initialTx?.goal_id);

  useEffect(() => {
    if (!open) return;
    setError('');

    if (initialTx) {
      setKind(initialTx.kind);
      setDate(initialTx.date);
      setAccountId(initialTx.account_id ?? activeAccounts[0]?.id ?? 0);
      setToAccountId(initialTx.to_account_id ?? 0);
      setCategoryId(initialTx.category_id ?? 0);
      setDebtId(initialTx.debt_id ?? 0);
      setGoalId(initialTx.goal_id ?? 0);
      setAmount(String(initialTx.amount));
      setToAmount(initialTx.to_amount !== null ? String(initialTx.to_amount) : String(initialTx.amount));
      setInstallmentsCovered(String(initialTx.installments_covered || 1));
      setDescription(initialTx.description);
      setNotes(initialTx.notes ?? '');
      return;
    }

    const nextKind = presetKind ?? 'expense';
    setKind(nextKind);
    setDate(todayLocalYmd());
    const firstAcc = presetAccountId ?? activeAccounts[0]?.id ?? 0;
    const secondAcc = activeAccounts.find((a) => a.id !== firstAcc)?.id ?? 0;
    setAccountId(firstAcc);
    setToAccountId(secondAcc);

    const matchingCats = categories.filter(
      (c) => !c.is_archived && c.kind === (nextKind === 'income' ? 'income' : 'expense')
    );
    setCategoryId(matchingCats[0]?.id ?? 0);

    const targetDebt = presetDebtId ?? activeDebts[0]?.id ?? 0;
    setDebtId(targetDebt);
    const chosenDebt = activeDebts.find((d) => d.id === targetDebt);

    const targetGoal = presetGoalId ?? activeGoals[0]?.id ?? 0;
    setGoalId(targetGoal);
    const chosenGoal = activeGoals.find((g) => g.id === targetGoal);
    if (nextKind === 'goal_contribution') {
      setToAccountId(chosenGoal?.linked_account_id ?? 0);
    }

    if (nextKind === 'debt_payment' && chosenDebt && chosenDebt.monthly_payment > 0) {
      setAmount(String(chosenDebt.monthly_payment));
      setToAmount(String(chosenDebt.monthly_payment));
      setDescription(`Abono a ${chosenDebt.name}`);
      setInstallmentsCovered(chosenDebt.total_installments ? '1' : '0');
    } else if (nextKind === 'goal_contribution' && chosenGoal) {
      setAmount('');
      setToAmount('');
      setDescription(`Aporte a ${chosenGoal.name}`);
      setInstallmentsCovered('0');
    } else {
      setAmount('');
      setToAmount('');
      setDescription('');
      setInstallmentsCovered('0');
    }
    setNotes('');
  }, [open, initialTx, presetKind, presetDebtId, presetGoalId, presetAccountId]);

  if (!open) return null;

  const srcAccount = accounts.find((a) => a.id === accountId);
  const dstAccount = accounts.find((a) => a.id === toAccountId);
  const selectedDebt = debts.find((d) => d.id === debtId);
  const selectedGoal = goals.find((g) => g.id === goalId);

  const srcCurrency = srcAccount?.currency ?? baseCurrency;
  const targetCurrency =
    kind === 'transfer'
      ? dstAccount?.currency ?? srcCurrency
      : kind === 'debt_payment'
        ? selectedDebt?.currency ?? srcCurrency
        : kind === 'goal_contribution'
          ? selectedGoal?.currency ?? srcCurrency
          : srcCurrency;

  const isCrossCurrency =
    (kind === 'transfer' || kind === 'debt_payment' || kind === 'goal_contribution') &&
    srcCurrency !== targetCurrency;

  const suggestTargetAmount = (rawAmt: string) => {
    setAmount(rawAmt);
    const num = Number(rawAmt);
    if (!Number.isFinite(num) || num <= 0) {
      setToAmount('');
      return;
    }
    if (!isCrossCurrency) {
      setToAmount(rawAmt);
      return;
    }
    const rFrom =
      srcCurrency === baseCurrency ? 1 : rates.find((r) => r.currency === srcCurrency)?.rate_to_base ?? 1;
    const rTo =
      targetCurrency === baseCurrency
        ? 1
        : rates.find((r) => r.currency === targetCurrency)?.rate_to_base ?? 1;
    const converted = (num * rFrom) / (rTo > 0 ? rTo : 1);
    setToAmount(converted.toFixed(2));
  };

  const filteredCategories = categories.filter(
    (c) => !c.is_archived && c.kind === (kind === 'income' ? 'income' : 'expense')
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const numAmt = Number(amount);
    if (!Number.isFinite(numAmt) || numAmt <= 0) {
      setError('Ingresa un monto mayor a 0');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        kind,
        date,
        account_id: accountId || null,
        to_account_id:
          kind === 'transfer' || kind === 'goal_contribution' ? toAccountId || null : null,
        category_id: kind === 'income' || kind === 'expense' ? categoryId || null : null,
        debt_id: kind === 'debt_payment' ? debtId || null : null,
        goal_id: kind === 'goal_contribution' ? goalId || null : null,
        amount: numAmt,
        to_amount: isCrossCurrency ? Number(toAmount) : numAmt,
        installments_covered:
          kind === 'debt_payment' ? Math.max(0, Math.floor(Number(installmentsCovered) || 0)) : 0,
        description:
          description.trim() ||
          (kind === 'transfer'
            ? 'Transferencia entre cuentas'
            : kind === 'debt_payment'
              ? `Abono a ${selectedDebt?.name ?? 'deuda'}`
              : kind === 'goal_contribution'
                ? `Aporte a ${selectedGoal?.name ?? 'meta'}`
                : 'Movimiento'),
        notes: notes.trim(),
      };

      if (initialTx) {
        await api(`/api/transactions/${initialTx.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await api('/api/transactions', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar movimiento');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {initialTx ? 'Editar movimiento' : 'Registrar movimiento'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {!initialTx || initialTx.kind !== 'debt_adjustment' ? (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-medium">
              {(
                [
                  ['expense', 'Gasto'],
                  ['income', 'Ingreso'],
                  ['debt_payment', 'Abono Deuda'],
                  ['goal_contribution', 'Meta Ahorro'],
                  ['transfer', 'Transferencia'],
                ] as Array<[TransactionKind, string]>
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setKind(k);
                    if (k === 'income' || k === 'expense') {
                      const cats = categories.filter((c) => !c.is_archived && c.kind === k);
                      setCategoryId(cats[0]?.id ?? 0);
                    } else if (k === 'goal_contribution') {
                      const g = activeGoals.find((x) => x.id === goalId) ?? activeGoals[0];
                      if (g) {
                        setGoalId(g.id);
                        setToAccountId(g.linked_account_id ?? 0);
                      }
                    }
                  }}
                  className={`py-1.5 px-2 rounded-lg transition text-center cursor-pointer ${
                    kind === k
                      ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Fecha
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {kind === 'income'
                  ? 'Cuenta destino'
                  : kind === 'transfer' || kind === 'goal_contribution'
                    ? 'Cuenta origen'
                    : 'Cuenta'}
              </label>
              <select
                value={accountId}
                onChange={(e) => setAccountId(Number(e.target.value))}
                required
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              >
                {activeAccounts.length === 0 && <option value={0}>Crea una cuenta primero</option>}
                {activeAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.currency})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {kind === 'transfer' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Cuenta destino
              </label>
              <select
                value={toAccountId}
                onChange={(e) => setToAccountId(Number(e.target.value))}
                required
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              >
                <option value={0}>Selecciona cuenta destino</option>
                {activeAccounts
                  .filter((a) => a.id !== accountId)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.currency})
                    </option>
                  ))}
              </select>
            </div>
          )}

          {(kind === 'income' || kind === 'expense') && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Categoría
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              >
                <option value={0}>Sin categoría</option>
                {filteredCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {kind === 'debt_payment' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Deuda a abonar
                </label>
                <select
                  value={debtId}
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    setDebtId(id);
                    const d = activeDebts.find((x) => x.id === id);
                    if (d && !initialTx) {
                      setDescription(`Abono a ${d.name}`);
                      setInstallmentsCovered(d.total_installments ? '1' : '0');
                    }
                  }}
                  required
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                >
                  <option value={0}>Selecciona deuda</option>
                  {activeDebts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} (Restan {d.remaining_amount} {d.currency})
                    </option>
                  ))}
                </select>
              </div>
              {selectedDebt?.total_installments !== null && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Cuotas cubiertas
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={selectedDebt?.total_installments ?? 100}
                    value={installmentsCovered}
                    onChange={(e) => setInstallmentsCovered(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
              )}
            </div>
          )}

          {kind === 'goal_contribution' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Meta de ahorro
                </label>
                <select
                  value={goalId}
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    setGoalId(id);
                    const g = activeGoals.find((x) => x.id === id);
                    if (g) {
                      setToAccountId(g.linked_account_id ?? 0);
                      if (!initialTx) setDescription(`Aporte a ${g.name}`);
                    }
                  }}
                  required
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                >
                  <option value={0}>Selecciona una meta</option>
                  {activeGoals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.currency})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Mover a cuenta ahorro (opcional)
                </label>
                <select
                  value={toAccountId}
                  onChange={(e) => setToAccountId(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                >
                  <option value={0}>Solo descontar de cuenta origen</option>
                  {activeAccounts
                    .filter((a) => a.id !== accountId)
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.currency})
                      </option>
                    ))}
                </select>
              </div>
            </div>
          )}

          <div className={`grid gap-3 ${isCrossCurrency ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {isCrossCurrency ? `Monto enviado (${srcCurrency})` : `Monto (${srcCurrency})`}
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => suggestTargetAmount(e.target.value)}
                placeholder="0.00"
                required
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-semibold"
              />
            </div>

            {isCrossCurrency && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Monto exacto aplicado ({targetCurrency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={toAmount}
                  onChange={(e) => setToAmount(e.target.value)}
                  placeholder="0.00"
                  required
                  className="w-full rounded-xl border border-sky-300 dark:border-sky-700 bg-sky-50/50 dark:bg-sky-950/30 px-3 py-2 text-sm font-semibold"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Descripción
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej. Supermercado semanal, Nómina, Abono tarjeta..."
              required
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Notas (opcional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detalle adicional o referencia"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>

          {error && (
            <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || activeAccounts.length === 0}
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Guardando...' : initialTx ? 'Guardar cambios' : 'Registrar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
