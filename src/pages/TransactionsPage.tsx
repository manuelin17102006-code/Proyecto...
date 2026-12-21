import React, { useEffect, useState } from 'react';
import { Copy, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../api';
import { PeriodSelector, type PeriodState } from '../components/PeriodSelector';
import type {
  Account,
  Category,
  ExchangeRate,
  TransactionItem,
  TransactionKind,
} from '../types';
import { formatDateShort, formatMoney, KIND_LABELS } from '../utils/format';

interface TransactionsPageProps {
  period: PeriodState;
  onPeriodChange: (next: PeriodState) => void;
  accounts: Account[];
  categories: Category[];
  rates: ExchangeRate[];
  baseCurrency: string;
  hideAmounts: boolean;
  refreshToken: number;
  onOpenModal: (tx?: TransactionItem | null, presetKind?: TransactionKind) => void;
  onMutated: () => void;
}

export const TransactionsPage: React.FC<TransactionsPageProps> = ({
  period,
  onPeriodChange,
  accounts,
  categories,
  rates,
  baseCurrency,
  hideAmounts,
  refreshToken,
  onOpenModal,
  onMutated,
}) => {
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [summary, setSummary] = useState({
    incomeBase: 0,
    expenseBase: 0,
    debtPaymentBase: 0,
    goalContributionBase: 0,
    netFlowBase: 0,
  });
  const [kindFilter, setKindFilter] = useState('all');
  const [accountFilter, setAccountFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadTransactions = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        startDate: period.startDate,
        endDate: period.endDate,
        kind: kindFilter,
        ...(accountFilter ? { accountId: accountFilter } : {}),
        ...(categoryFilter ? { categoryId: categoryFilter } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      const res = await api<{
        transactions: TransactionItem[];
        summary: typeof summary;
      }>(`/api/transactions?${qs.toString()}`);
      setTransactions(res.transactions);
      setSummary(res.summary);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTransactions();
  }, [period.startDate, period.endDate, kindFilter, accountFilter, categoryFilter, refreshToken]);

  const handleDuplicate = async (tx: TransactionItem) => {
    if (tx.kind === 'debt_adjustment') return;
    await api('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        kind: tx.kind,
        date: period.endDate < tx.date ? period.endDate : new Date().toISOString().slice(0, 10),
        account_id: tx.account_id,
        to_account_id: tx.to_account_id,
        category_id: tx.category_id,
        debt_id: tx.debt_id,
        goal_id: tx.goal_id,
        amount: tx.amount,
        to_amount: tx.to_amount,
        installments_covered: tx.installments_covered,
        description: tx.description,
        notes: tx.notes,
      }),
    });
    onMutated();
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('¿Eliminar este movimiento? Se revertirá automáticamente su efecto en cuentas/deudas/metas.')) {
      return;
    }
    await api(`/api/transactions/${id}`, { method: 'DELETE' });
    onMutated();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Historial de Movimientos
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ingresos, gastos, transferencias, abonos a deuda y aportes a metas
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PeriodSelector period={period} onChange={onPeriodChange} />
          <button
            type="button"
            onClick={() => onOpenModal(null, 'expense')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white px-3.5 py-2 text-xs font-semibold shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Nuevo movimiento
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void loadTransactions()}
            placeholder="Buscar descripción o nota (Enter)..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 py-2 text-xs"
          />
        </div>

        <select
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value)}
          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
        >
          <option value="all">Todos los tipos</option>
          <option value="income">Ingresos</option>
          <option value="expense">Gastos</option>
          <option value="debt_payment">Pagos de deuda</option>
          <option value="goal_contribution">Aportes a metas</option>
          <option value="transfer">Transferencias</option>
        </select>

        <select
          value={accountFilter}
          onChange={(e) => setAccountFilter(e.target.value)}
          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
        >
          <option value="">Todas las cuentas</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} ({a.currency})
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
        >
          <option value="">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Resumen filtrado */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3">
          <div className="text-slate-400">Ingresos</div>
          <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
            {formatMoney(summary.incomeBase, baseCurrency, hideAmounts, rates)}
          </div>
        </div>
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3">
          <div className="text-slate-400">Gastos cotidianos</div>
          <div className="text-sm font-bold text-rose-600 dark:text-rose-400 mt-0.5">
            {formatMoney(summary.expenseBase, baseCurrency, hideAmounts, rates)}
          </div>
        </div>
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3">
          <div className="text-slate-400">Pagos de deuda</div>
          <div className="text-sm font-bold text-amber-600 dark:text-amber-400 mt-0.5">
            {formatMoney(summary.debtPaymentBase, baseCurrency, hideAmounts, rates)}
          </div>
        </div>
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3">
          <div className="text-slate-400">Aportes a metas</div>
          <div className="text-sm font-bold text-sky-600 dark:text-sky-400 mt-0.5">
            {formatMoney(summary.goalContributionBase, baseCurrency, hideAmounts, rates)}
          </div>
        </div>
      </div>

      {/* Tabla / Cards responsivas */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Cargando movimientos...</div>
        ) : transactions.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No se encontraron movimientos con estos filtros.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Descripción</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">Cuenta / Detalle</th>
                  <th className="px-4 py-3 text-right">Monto</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                      {formatDateShort(tx.date)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {tx.description}
                      </div>
                      {tx.notes && (
                        <div className="text-[11px] text-slate-400 truncate max-w-xs">{tx.notes}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          tx.kind === 'income'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : tx.kind === 'expense'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : tx.kind === 'debt_payment'
                                ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                                : 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300'
                        }`}
                      >
                        {KIND_LABELS[tx.kind]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      <div>
                        {tx.account_name ?? 'Ajuste'}
                        {tx.to_account_name ? ` → ${tx.to_account_name}` : ''}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {tx.category_name ?? tx.debt_name ?? tx.goal_name ?? ''}
                      </div>
                    </td>
                    <td
                      className={`px-4 py-3 text-right whitespace-nowrap font-bold ${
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
                      {tx.to_currency && tx.to_currency !== tx.currency && tx.to_amount !== null && (
                        <div className="text-[10px] font-normal text-slate-400">
                          ≈ {formatMoney(tx.to_amount, tx.to_currency, hideAmounts, rates)}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {tx.kind !== 'debt_adjustment' && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleDuplicate(tx)}
                              title="Duplicar movimiento"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenModal(tx)}
                              title="Editar"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDelete(tx.id)}
                          title="Eliminar"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
