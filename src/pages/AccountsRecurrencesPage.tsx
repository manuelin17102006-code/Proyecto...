import React, { useState } from 'react';
import {
  Archive,
  ArrowLeftRight,
  Landmark,
  Pencil,
  Play,
  Plus,
  Repeat,
  Trash2,
  Wallet,
} from 'lucide-react';
import { api } from '../api';
import type { Account, Category, ExchangeRate, RecurringRule, TransactionKind } from '../types';
import {
  ACCOUNT_TYPE_LABELS,
  formatDateShort,
  formatMoney,
  FREQUENCY_LABELS,
  todayLocalYmd,
} from '../utils/format';

interface AccountsRecurrencesPageProps {
  accounts: Account[];
  categories: Category[];
  recurrences: RecurringRule[];
  rates: ExchangeRate[];
  baseCurrency: string;
  hideAmounts: boolean;
  onRefresh: () => void;
  onQuickTransfer: (presetKind: TransactionKind, accountId?: number) => void;
}

export const AccountsRecurrencesPage: React.FC<AccountsRecurrencesPageProps> = ({
  accounts,
  categories,
  recurrences,
  rates,
  baseCurrency,
  hideAmounts,
  onRefresh,
  onQuickTransfer,
}) => {
  const [showArchived, setShowArchived] = useState(false);

  // Account modal state
  const [accModalOpen, setAccModalOpen] = useState(false);
  const [editingAcc, setEditingAcc] = useState<Account | null>(null);
  const [accName, setAccName] = useState('');
  const [accType, setAccType] = useState<Account['type']>('bank');
  const [accCurrency, setAccCurrency] = useState(baseCurrency);
  const [accBalance, setAccBalance] = useState('0');
  const [accColor, setAccColor] = useState('#0ea5e9');

  // Recurrence modal state
  const [recModalOpen, setRecModalOpen] = useState(false);
  const [editingRec, setEditingRec] = useState<RecurringRule | null>(null);
  const [recKind, setRecKind] = useState<'income' | 'expense'>('expense');
  const [recAccountId, setRecAccountId] = useState<number>(accounts[0]?.id ?? 0);
  const [recCategoryId, setRecCategoryId] = useState<number>(0);
  const [recDesc, setRecDesc] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recFreq, setRecFreq] = useState<RecurringRule['frequency']>('monthly');
  const [recStart, setRecStart] = useState(todayLocalYmd());
  const [recEnd, setRecEnd] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const activeAccounts = accounts.filter((a) => !a.is_archived);
  const visibleAccounts = showArchived ? accounts : activeAccounts;

  const openAccModal = (acc?: Account) => {
    setError('');
    if (acc) {
      setEditingAcc(acc);
      setAccName(acc.name);
      setAccType(acc.type);
      setAccCurrency(acc.currency);
      setAccBalance(String(acc.initial_balance));
      setAccColor(acc.color);
    } else {
      setEditingAcc(null);
      setAccName('');
      setAccType('bank');
      setAccCurrency(baseCurrency);
      setAccBalance('0');
      setAccColor('#0ea5e9');
    }
    setAccModalOpen(true);
  };

  const saveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (editingAcc) {
        await api(`/api/accounts/${editingAcc.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: accName,
            type: accType,
            initial_balance: Number(accBalance),
            color: accColor,
          }),
        });
      } else {
        await api('/api/accounts', {
          method: 'POST',
          body: JSON.stringify({
            name: accName,
            type: accType,
            currency: accCurrency,
            initial_balance: Number(accBalance),
            color: accColor,
          }),
        });
      }
      setAccModalOpen(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar cuenta');
    }
  };

  const toggleArchiveAccount = async (acc: Account) => {
    await api(`/api/accounts/${acc.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_archived: !acc.is_archived }),
    });
    onRefresh();
  };

  const deleteAccount = async (acc: Account) => {
    if (!window.confirm(`¿Eliminar la cuenta "${acc.name}"?`)) return;
    try {
      await api(`/api/accounts/${acc.id}`, { method: 'DELETE' });
      onRefresh();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'No se pudo eliminar');
    }
  };

  const openRecModal = (rec?: RecurringRule) => {
    setError('');
    if (rec) {
      setEditingRec(rec);
      setRecKind(rec.kind);
      setRecAccountId(rec.account_id);
      setRecCategoryId(rec.category_id ?? 0);
      setRecDesc(rec.description);
      setRecAmount(String(rec.amount));
      setRecFreq(rec.frequency);
      setRecStart(rec.next_run_date);
      setRecEnd(rec.end_date ?? '');
    } else {
      setEditingRec(null);
      setRecKind('expense');
      setRecAccountId(activeAccounts[0]?.id ?? 0);
      const cats = categories.filter((c) => !c.is_archived && c.kind === 'expense');
      setRecCategoryId(cats[0]?.id ?? 0);
      setRecDesc('');
      setRecAmount('');
      setRecFreq('monthly');
      setRecStart(todayLocalYmd());
      setRecEnd('');
    }
    setRecModalOpen(true);
  };

  const saveRecurrence = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (editingRec) {
        const res = await api<{ generatedNow: number }>(`/api/recurrences/${editingRec.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            account_id: recAccountId,
            category_id: recCategoryId || null,
            description: recDesc,
            amount: Number(recAmount),
            frequency: recFreq,
            next_run_date: recStart,
            end_date: recEnd || null,
          }),
        });
        if (res.generatedNow > 0) {
          setNotice(`Se aplicaron ${res.generatedNow} movimiento(s) automático(s) al día de hoy.`);
        }
      } else {
        const res = await api<{ generatedNow: number }>('/api/recurrences', {
          method: 'POST',
          body: JSON.stringify({
            kind: recKind,
            account_id: recAccountId,
            category_id: recCategoryId || null,
            description: recDesc,
            amount: Number(recAmount),
            frequency: recFreq,
            start_date: recStart,
            end_date: recEnd || null,
          }),
        });
        if (res.generatedNow > 0) {
          setNotice(`Regla guardada y aplicada automáticamente (${res.generatedNow} movimiento(s)).`);
        }
      }
      setRecModalOpen(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar recurrencia');
    }
  };

  const toggleRecActive = async (rec: RecurringRule) => {
    await api(`/api/recurrences/${rec.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: !rec.is_active }),
    });
    onRefresh();
  };

  const deleteRec = async (rec: RecurringRule) => {
    if (!window.confirm(`¿Eliminar la regla recurrente "${rec.description}"?`)) return;
    await api(`/api/recurrences/${rec.id}`, { method: 'DELETE' });
    onRefresh();
  };

  const runProcessNow = async () => {
    const res = await api<{ generated: number }>('/api/recurrences/process', { method: 'POST' });
    setNotice(
      res.generated > 0
        ? `Se registraron automáticamente ${res.generated} movimiento(s) vencido(s).`
        : 'Todas tus recurrencias están al día.'
    );
    onRefresh();
  };

  return (
    <div className="space-y-8">
      {/* Cuentas */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Cuentas y Billeteras
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Saldo real actualizado automáticamente con tus ingresos, gastos, abonos y transferencias
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowArchived((s) => !s)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {showArchived ? 'Ocultar archivadas' : 'Ver archivadas'}
            </button>
            <button
              type="button"
              onClick={() => onQuickTransfer('transfer')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" /> Transferir
            </button>
            <button
              type="button"
              onClick={() => openAccModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white px-3.5 py-2 text-xs font-semibold shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Nueva cuenta
            </button>
          </div>
        </div>

        {visibleAccounts.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-400">
            No tienes cuentas aún. Crea tu primera cuenta bancaria o billetera de efectivo.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleAccounts.map((acc) => (
              <div
                key={acc.id}
                className={`rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4 ${
                  acc.is_archived ? 'opacity-60' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0"
                      style={{ backgroundColor: acc.color }}
                    >
                      {acc.type === 'cash' ? (
                        <Wallet className="w-5 h-5" />
                      ) : (
                        <Landmark className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                        {acc.name}
                        {acc.is_archived && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700">
                            Archivada
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {ACCOUNT_TYPE_LABELS[acc.type]} • {acc.currency}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openAccModal(acc)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      title="Editar"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleArchiveAccount(acc)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      title={acc.is_archived ? 'Desarchivar' : 'Archivar'}
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteAccount(acc)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      title="Eliminar"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="text-xl font-bold text-slate-900 dark:text-white">
                    {formatMoney(acc.current_balance, acc.currency, hideAmounts, rates)}
                  </div>
                  {acc.currency !== baseCurrency && acc.balanceInBase !== undefined && (
                    <div className="text-xs text-slate-400 mt-0.5">
                      ≈ {formatMoney(acc.balanceInBase, baseCurrency, hideAmounts, rates)}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recurrencias automáticas */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Repeat className="w-5 h-5 text-sky-500" />
              Ingresos y Gastos Fijos Automáticos
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Al llegar su fecha programada, el sistema crea el movimiento y actualiza el saldo de la cuenta automáticamente
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void runProcessNow()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 text-emerald-500" /> Ejecutar pendientes ahora
            </button>
            <button
              type="button"
              onClick={() => openRecModal()}
              disabled={activeAccounts.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white px-3.5 py-2 text-xs font-semibold shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Nueva regla automática
            </button>
          </div>
        </div>

        {notice && (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
            {notice}
          </div>
        )}

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          {recurrences.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No tienes ingresos ni gastos recurrentes configurados todavía.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recurrences.map((r) => (
                <div
                  key={r.id}
                  className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                    !r.is_active ? 'opacity-55' : ''
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          r.kind === 'income'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        }`}
                      >
                        {r.kind === 'income' ? 'Ingreso' : 'Gasto'}
                      </span>
                      {r.description}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {r.account_name} • {FREQUENCY_LABELS[r.frequency]} • Próxima ejecución:{' '}
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {formatDateShort(r.next_run_date)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <span
                      className={`font-bold text-sm ${
                        r.kind === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatMoney(r.amount, r.currency ?? baseCurrency, hideAmounts, rates)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void toggleRecActive(r)}
                        className={`px-2.5 py-1 rounded-lg font-medium border cursor-pointer ${
                          r.is_active
                            ? 'border-emerald-300 text-emerald-700 dark:border-emerald-800 dark:text-emerald-300'
                            : 'border-slate-300 text-slate-500 dark:border-slate-700'
                        }`}
                      >
                        {r.is_active ? 'Activa' : 'Pausada'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openRecModal(r)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteRec(r)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Modal Cuenta */}
      {accModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              {editingAcc ? 'Editar cuenta' : 'Nueva cuenta o billetera'}
            </h3>
            <form onSubmit={saveAccount} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Nombre</label>
                <input
                  type="text"
                  value={accName}
                  onChange={(e) => setAccName(e.target.value)}
                  placeholder="Ej. Banco Santander, Efectivo, Cuenta USD"
                  required
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Tipo</label>
                  <select
                    value={accType}
                    onChange={(e) => setAccType(e.target.value as Account['type'])}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  >
                    <option value="bank">Banco / Débito</option>
                    <option value="cash">Efectivo</option>
                    <option value="digital">Billetera digital</option>
                    <option value="savings">Ahorro</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Moneda</label>
                  <select
                    value={accCurrency}
                    onChange={(e) => setAccCurrency(e.target.value)}
                    disabled={Boolean(editingAcc)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm disabled:opacity-60"
                  >
                    {rates.map((r) => (
                      <option key={r.currency} value={r.currency}>
                        {r.currency} — {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Saldo inicial</label>
                  <input
                    type="number"
                    step="0.01"
                    value={accBalance}
                    onChange={(e) => setAccBalance(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Color</label>
                  <input
                    type="color"
                    value={accColor}
                    onChange={(e) => setAccColor(e.target.value)}
                    className="w-full h-9 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-1"
                  />
                </div>
              </div>
              {error && <p className="text-rose-500">{error}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAccModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-600 text-white font-semibold cursor-pointer"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Recurrencia */}
      {recModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              {editingRec ? 'Editar regla automática' : 'Nueva regla recurrente'}
            </h3>
            <form onSubmit={saveRecurrence} className="space-y-3 text-xs">
              {!editingRec && (
                <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                  {(['expense', 'income'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        setRecKind(k);
                        const cats = categories.filter((c) => !c.is_archived && c.kind === k);
                        setRecCategoryId(cats[0]?.id ?? 0);
                      }}
                      className={`py-1.5 rounded-lg font-semibold cursor-pointer ${
                        recKind === k
                          ? 'bg-white dark:bg-slate-900 text-sky-600 shadow-xs'
                          : 'text-slate-500'
                      }`}
                    >
                      {k === 'income' ? 'Ingreso fijo' : 'Gasto fijo'}
                    </button>
                  ))}
                </div>
              )}
              <div>
                <label className="block font-medium mb-1">Descripción</label>
                <input
                  type="text"
                  value={recDesc}
                  onChange={(e) => setRecDesc(e.target.value)}
                  placeholder="Ej. Sueldo quincenal, Renta, Internet"
                  required
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Cuenta</label>
                  <select
                    value={recAccountId}
                    onChange={(e) => setRecAccountId(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  >
                    {activeAccounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.currency})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Categoría</label>
                  <select
                    value={recCategoryId}
                    onChange={(e) => setRecCategoryId(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  >
                    <option value={0}>Sin categoría</option>
                    {categories
                      .filter((c) => !c.is_archived && c.kind === recKind)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Monto</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={recAmount}
                    onChange={(e) => setRecAmount(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Frecuencia</label>
                  <select
                    value={recFreq}
                    onChange={(e) => setRecFreq(e.target.value as RecurringRule['frequency'])}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  >
                    <option value="weekly">Semanal</option>
                    <option value="biweekly">Quincenal (cada 14 días)</option>
                    <option value="monthly">Mensual</option>
                    <option value="yearly">Anual</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">
                    {editingRec ? 'Próxima fecha' : 'Fecha de inicio'}
                  </label>
                  <input
                    type="date"
                    value={recStart}
                    onChange={(e) => setRecStart(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Fecha fin (opcional)</label>
                  <input
                    type="date"
                    value={recEnd}
                    onChange={(e) => setRecEnd(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              {error && <p className="text-rose-500">{error}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRecModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-600 text-white font-semibold cursor-pointer"
                >
                  Guardar regla
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
