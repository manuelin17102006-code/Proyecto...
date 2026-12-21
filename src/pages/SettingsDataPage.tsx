import React, { useEffect, useState } from 'react';
import Papa from 'papaparse';
import {
  CheckCircle2,
  Coins,
  Database,
  Download,
  FileSpreadsheet,
  KeyRound,
  Plus,
  Smartphone,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import { api } from '../api';
import type { Account, Category, ExchangeRate } from '../types';

interface CsvPreviewItem {
  index: number;
  valid: boolean;
  isDuplicate: boolean;
  selected: boolean;
  date: string;
  description: string;
  kind: 'income' | 'expense';
  amount: number;
  category_id: number | null;
  import_hash: string | null;
  error: string | null;
}

interface SettingsDataPageProps {
  baseCurrency: string;
  rates: ExchangeRate[];
  accounts: Account[];
  categories: Category[];
  lanUrls: string[];
  onRefresh: () => void;
}

export const SettingsDataPage: React.FC<SettingsDataPageProps> = ({
  baseCurrency,
  rates,
  accounts,
  categories,
  lanUrls,
  onRefresh,
}) => {
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Currency rates
  const [newCurrCode, setNewCurrCode] = useState('');
  const [newCurrName, setNewCurrName] = useState('');
  const [newCurrSymbol, setNewCurrSymbol] = useState('');
  const [newCurrRate, setNewCurrRate] = useState('');

  // Categories
  const [newCatName, setNewCatName] = useState('');
  const [newCatKind, setNewCatKind] = useState<'expense' | 'income'>('expense');
  const [newCatColor, setNewCatColor] = useState('#0ea5e9');

  // PIN change
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');

  // CSV Import Wizard
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<Array<Record<string, string>>>([]);
  const [dateCol, setDateCol] = useState('');
  const [descCol, setDescCol] = useState('');
  const [amountCol, setAmountCol] = useState('');
  const [typeCol, setTypeCol] = useState('');
  const [importAccountId, setImportAccountId] = useState<number>(accounts[0]?.id ?? 0);
  const [defaultKind, setDefaultKind] = useState<'auto' | 'income' | 'expense'>('auto');
  const [invertSign, setInvertSign] = useState(false);
  const [defaultCatId, setDefaultCatId] = useState<number>(0);
  const [previewItems, setPreviewItems] = useState<CsvPreviewItem[] | null>(null);

  const activeAccounts = accounts.filter((a) => !a.is_archived);

  const notify = (msg: string) => {
    setErrorMsg('');
    setStatusMsg(msg);
  };

  const fail = (err: unknown) => {
    setStatusMsg('');
    setErrorMsg(err instanceof Error ? err.message : 'Ocurrió un error');
  };

  const changeBaseCurrency = async (nextBase: string) => {
    try {
      await api('/api/settings', {
        method: 'PATCH',
        body: JSON.stringify({ baseCurrency: nextBase }),
      });
      notify(`Moneda principal actualizada a ${nextBase}.`);
      onRefresh();
    } catch (err) {
      fail(err);
    }
  };

  const saveRate = async (code: string, name: string, symbol: string, rate: number) => {
    try {
      await api('/api/settings/rates', {
        method: 'PUT',
        body: JSON.stringify({ currency: code, name, symbol, rate_to_base: rate }),
      });
      notify(`Tipo de cambio para ${code} actualizado.`);
      onRefresh();
    } catch (err) {
      fail(err);
    }
  };

  const addCurrency = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveRate(newCurrCode, newCurrName || newCurrCode, newCurrSymbol || newCurrCode, Number(newCurrRate));
    setNewCurrCode('');
    setNewCurrName('');
    setNewCurrSymbol('');
    setNewCurrRate('');
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/api/categories', {
        method: 'POST',
        body: JSON.stringify({ name: newCatName, kind: newCatKind, color: newCatColor }),
      });
      setNewCatName('');
      notify('Categoría creada.');
      onRefresh();
    } catch (err) {
      fail(err);
    }
  };

  const removeCategory = async (id: number) => {
    try {
      await api(`/api/categories/${id}`, { method: 'DELETE' });
      onRefresh();
    } catch (err) {
      fail(err);
    }
  };

  const handlePinChange = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/api/auth/change-pin', {
        method: 'POST',
        body: JSON.stringify({ currentPin, newPin }),
      });
      setCurrentPin('');
      setNewPin('');
      notify('PIN local actualizado correctamente.');
    } catch (err) {
      fail(err);
    }
  };

  const handleCsvFile = (file: File) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const fields = results.meta.fields ?? [];
        setCsvHeaders(fields);
        setCsvRows(results.data);
        setPreviewItems(null);

        const lower = (s: string) => s.toLowerCase();
        setDateCol(fields.find((f) => /fecha|date|dia/.test(lower(f))) ?? fields[0] ?? '');
        setDescCol(fields.find((f) => /desc|concepto|detalle|memo|referencia/.test(lower(f))) ?? fields[1] ?? fields[0] ?? '');
        setAmountCol(fields.find((f) => /monto|importe|amount|valor|cargo|total/.test(lower(f))) ?? fields[fields.length - 1] ?? '');
        setTypeCol(fields.find((f) => /tipo|type|naturaleza/.test(lower(f))) ?? '');
        if (!importAccountId && activeAccounts[0]) {
          setImportAccountId(activeAccounts[0].id);
        }
      },
    });
  };

  const buildCsvPreview = async () => {
    try {
      const res = await api<{ items: CsvPreviewItem[] }>('/api/import/csv/preview', {
        method: 'POST',
        body: JSON.stringify({
          rows: csvRows,
          mapping: { dateCol, descCol, amountCol, typeCol: typeCol || undefined },
          accountId: importAccountId,
          defaultKind,
          invertSign,
          defaultCategoryId: defaultCatId || null,
        }),
      });
      setPreviewItems(res.items);
    } catch (err) {
      fail(err);
    }
  };

  const commitCsvImport = async () => {
    if (!previewItems) return;
    const toImport = previewItems.filter((i) => i.selected && i.valid);
    if (toImport.length === 0) return;
    try {
      const res = await api<{ imported: number; skipped: number }>('/api/import/csv/commit', {
        method: 'POST',
        body: JSON.stringify({
          accountId: importAccountId,
          items: toImport,
        }),
      });
      setPreviewItems(null);
      setCsvRows([]);
      setCsvHeaders([]);
      notify(`Importación completada: ${res.imported} movimientos agregados (${res.skipped} duplicados omitidos).`);
      onRefresh();
    } catch (err) {
      fail(err);
    }
  };

  const handleRestoreBackup = async (file: File) => {
    if (!window.confirm('Restaurar un respaldo reemplazará todos los datos actuales. ¿Continuar?')) {
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      await api('/api/import/backup.json', {
        method: 'POST',
        body: JSON.stringify(parsed),
      });
      notify('Respaldo JSON restaurado correctamente.');
      onRefresh();
    } catch (err) {
      fail(err);
    }
  };

  const handleResetAllData = async () => {
    if (
      !window.confirm(
        '¿Seguro que deseas vaciar todas tus cuentas, movimientos, deudas, metas, presupuestos y recurrencias? (Tu PIN, categorías y monedas se mantendrán).'
      )
    ) {
      return;
    }
    try {
      await api('/api/import/reset', { method: 'POST' });
      notify('Se vaciaron todos los datos financieros. Ya puedes ingresar tus propios registros desde cero.');
      onRefresh();
    } catch (err) {
      fail(err);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          Importar, Respaldos y Ajustes
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Multimoneda offline, categorías, importación de extractos CSV, copias de seguridad SQLite/JSON y seguridad
        </p>
      </div>

      {statusMsg && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* Importador guiado CSV */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-sky-500" />
              Importación Guiada de Extracto Bancario (CSV)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Carga tu archivo CSV, asigna columnas, detecta duplicados automáticamente y confirma antes de guardar
            </p>
          </div>
          <label className="inline-flex items-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white px-3.5 py-2 text-xs font-semibold cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Seleccionar archivo CSV
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleCsvFile(f);
              }}
            />
          </label>
        </div>

        {csvHeaders.length > 0 && (
          <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-medium mb-1">Cuenta destino</label>
                <select
                  value={importAccountId}
                  onChange={(e) => setImportAccountId(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
                >
                  {activeAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.currency})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Columna Fecha</label>
                <select
                  value={dateCol}
                  onChange={(e) => setDateCol(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
                >
                  {csvHeaders.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Columna Descripción</label>
                <select
                  value={descCol}
                  onChange={(e) => setDescCol(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
                >
                  {csvHeaders.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Columna Monto</label>
                <select
                  value={amountCol}
                  onChange={(e) => setAmountCol(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
                >
                  {csvHeaders.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block font-medium mb-1">Columna Tipo (opcional)</label>
                <select
                  value={typeCol}
                  onChange={(e) => setTypeCol(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
                >
                  <option value="">Usar signo del monto</option>
                  {csvHeaders.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Regla de tipo</label>
                <select
                  value={defaultKind}
                  onChange={(e) => setDefaultKind(e.target.value as 'auto' | 'income' | 'expense')}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
                >
                  <option value="auto">Detectar automático (+ ingreso / − gasto)</option>
                  <option value="expense">Tratar todos como gastos</option>
                  <option value="income">Tratar todos como ingresos</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Categoría por defecto</label>
                <select
                  value={defaultCatId}
                  onChange={(e) => setDefaultCatId(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
                >
                  <option value={0}>Sin categoría</option>
                  {categories
                    .filter((c) => !c.is_archived)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={invertSign}
                    onChange={(e) => setInvertSign(e.target.checked)}
                  />
                  Invertir signos
                </label>
                <button
                  type="button"
                  onClick={() => void buildCsvPreview()}
                  className="rounded-xl bg-slate-900 dark:bg-sky-600 text-white px-4 py-2 font-semibold cursor-pointer"
                >
                  Previsualizar ({csvRows.length})
                </button>
              </div>
            </div>

            {previewItems && (
              <div className="space-y-3">
                <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800 sticky top-0">
                      <tr>
                        <th className="px-3 py-2">Importar</th>
                        <th className="px-3 py-2">Fecha</th>
                        <th className="px-3 py-2">Descripción</th>
                        <th className="px-3 py-2">Tipo</th>
                        <th className="px-3 py-2 text-right">Monto</th>
                        <th className="px-3 py-2">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {previewItems.map((item) => (
                        <tr key={item.index} className={!item.valid ? 'opacity-50' : ''}>
                          <td className="px-3 py-2">
                            <input
                              type="checkbox"
                              disabled={!item.valid}
                              checked={item.selected}
                              onChange={(e) =>
                                setPreviewItems((prev) =>
                                  prev
                                    ? prev.map((x) =>
                                        x.index === item.index ? { ...x, selected: e.target.checked } : x
                                      )
                                    : null
                                )
                              }
                            />
                          </td>
                          <td className="px-3 py-2">{item.date}</td>
                          <td className="px-3 py-2">{item.description}</td>
                          <td className="px-3 py-2">
                            {item.kind === 'income' ? 'Ingreso' : 'Gasto'}
                          </td>
                          <td className="px-3 py-2 text-right font-semibold">{item.amount.toFixed(2)}</td>
                          <td className="px-3 py-2">
                            {item.error ? (
                              <span className="text-rose-500">{item.error}</span>
                            ) : item.isDuplicate ? (
                              <span className="text-amber-600">Posible duplicado</span>
                            ) : (
                              <span className="text-emerald-600">Listo</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewItems(null)}
                    className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => void commitCsvImport()}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                  >
                    Importar {previewItems.filter((i) => i.selected && i.valid).length} seleccionados
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Exportaciones y Respaldos */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Database className="w-4 h-4 text-emerald-500" />
          Exportación de Reportes y Copias de Seguridad
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <a
            href="/api/export/transactions.csv"
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-2.5 font-semibold"
          >
            <Download className="w-4 h-4 text-sky-500" /> Movimientos (.csv)
          </a>
          <a
            href="/api/export/debts.csv"
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-2.5 font-semibold"
          >
            <Download className="w-4 h-4 text-amber-500" /> Deudas (.csv)
          </a>
          <a
            href="/api/export/backup.json"
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-2.5 font-semibold"
          >
            <Download className="w-4 h-4 text-emerald-500" /> Respaldo (.json)
          </a>
          <a
            href="/api/export/backup.db"
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-2.5 font-semibold"
          >
            <Download className="w-4 h-4 text-indigo-500" /> Base SQLite (.db)
          </a>
          <label className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white hover:opacity-90 px-3 py-2.5 font-semibold cursor-pointer">
            <Upload className="w-4 h-4" /> Restaurar (.json)
            <input
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleRestoreBackup(f);
              }}
            />
          </label>
        </div>
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <span className="text-slate-500 dark:text-slate-400">
            ¿Quieres limpiar todo y empezar en blanco desde cero?
          </span>
          <button
            type="button"
            onClick={() => void handleResetAllData()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-300 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 px-3 py-2 font-semibold cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Vaciar todos los datos
          </button>
        </div>
      </section>

      {/* Monedas y Tipos de Cambio Manuales */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-500" />
              Monedas y Tipos de Cambio Manuales (100% offline)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Define cuántas unidades de tu moneda principal ({baseCurrency}) equivale 1 unidad de cada divisa
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium">Moneda base:</span>
            <select
              value={baseCurrency}
              onChange={(e) => void changeBaseCurrency(e.target.value)}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 font-semibold"
            >
              {rates.map((r) => (
                <option key={r.currency} value={r.currency}>
                  {r.currency} ({r.name})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {rates.map((r) => (
            <RateCard
              key={r.currency}
              rate={r}
              isBase={r.currency === baseCurrency}
              baseCurrency={baseCurrency}
              onSave={(val) => void saveRate(r.currency, r.name, r.symbol, val)}
            />
          ))}
        </div>

        <form onSubmit={addCurrency} className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 text-xs">
          <input
            type="text"
            maxLength={5}
            value={newCurrCode}
            onChange={(e) => setNewCurrCode(e.target.value.toUpperCase())}
            placeholder="Código (ej. BRL)"
            required
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
          />
          <input
            type="text"
            value={newCurrName}
            onChange={(e) => setNewCurrName(e.target.value)}
            placeholder="Nombre"
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
          />
          <input
            type="text"
            value={newCurrSymbol}
            onChange={(e) => setNewCurrSymbol(e.target.value)}
            placeholder="Símbolo (R$)"
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
          />
          <input
            type="number"
            step="0.0001"
            min="0.0001"
            value={newCurrRate}
            onChange={(e) => setNewCurrRate(e.target.value)}
            placeholder={`Valor en ${baseCurrency}`}
            required
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
          />
          <button
            type="submit"
            className="rounded-xl bg-sky-600 text-white font-semibold px-3 py-2 cursor-pointer"
          >
            Agregar moneda
          </button>
        </form>
      </section>

      {/* Categorías + PIN + Red Wi-Fi */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Tag className="w-4 h-4 text-sky-500" /> Categorías de Ingresos y Gastos
          </h2>
          <form onSubmit={addCategory} className="flex flex-wrap gap-2 text-xs">
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Nueva categoría..."
              required
              className="flex-1 min-w-[140px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
            />
            <select
              value={newCatKind}
              onChange={(e) => setNewCatKind(e.target.value as 'expense' | 'income')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2"
            >
              <option value="expense">Gasto</option>
              <option value="income">Ingreso</option>
            </select>
            <input
              type="color"
              value={newCatColor}
              onChange={(e) => setNewCatColor(e.target.value)}
              className="w-10 h-9 rounded-xl border border-slate-300 dark:border-slate-700 p-1"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-sky-600 text-white px-3 py-2 font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Añadir
            </button>
          </form>

          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {categories
              .filter((c) => !c.is_archived)
              .map((c) => (
                <div key={c.id} className="py-2 flex items-center justify-between">
                  <span className="flex items-center gap-2 font-medium">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                    {c.name}
                    <span className="text-[10px] text-slate-400">
                      ({c.kind === 'income' ? 'Ingreso' : 'Gasto'})
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void removeCategory(c.id)}
                    className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
          </div>
        </section>

        <div className="space-y-4">
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-500" /> Cambiar PIN Local
            </h2>
            <form onSubmit={handlePinChange} className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ''))}
                placeholder="PIN actual"
                required
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
              />
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Nuevo PIN (4-6)"
                required
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
              />
              <button
                type="submit"
                className="rounded-xl bg-slate-900 dark:bg-sky-600 text-white font-semibold px-3 py-2 cursor-pointer"
              >
                Actualizar PIN
              </button>
            </form>
          </section>

          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-emerald-500" /> Abrir desde tu Celular (Wi-Fi Local)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Mientras la app esté ejecutándose en tu PC y tu celular esté conectado al mismo Wi-Fi, abre una de estas direcciones:
            </p>
            {lanUrls.length === 0 ? (
              <p className="text-xs text-slate-400">No se detectaron IPs LAN activas.</p>
            ) : (
              <div className="space-y-1">
                {lanUrls.map((url) => (
                  <div
                    key={url}
                    className="rounded-lg bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-mono text-sky-600 dark:text-sky-400"
                  >
                    {url}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

const RateCard: React.FC<{
  rate: ExchangeRate;
  isBase: boolean;
  baseCurrency: string;
  onSave: (nextRate: number) => void;
}> = ({ rate, isBase, baseCurrency, onSave }) => {
  const [val, setVal] = useState(String(rate.rate_to_base));

  useEffect(() => {
    setVal(String(rate.rate_to_base));
  }, [rate.rate_to_base]);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-bold text-slate-800 dark:text-white">
          {rate.currency} ({rate.symbol})
        </span>
        {isBase && (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 font-semibold">
            Base
          </span>
        )}
      </div>
      <div className="text-[11px] text-slate-400 truncate">{rate.name}</div>
      {isBase ? (
        <div className="text-xs font-medium text-slate-500">1 {rate.currency} = 1 {baseCurrency}</div>
      ) : (
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            step="0.0001"
            min="0.0001"
            value={val}
            onChange={(e) => setVal(e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-semibold"
          />
          <button
            type="button"
            onClick={() => onSave(Number(val))}
            className="px-2.5 py-1 rounded-lg bg-sky-600 text-white text-[11px] font-semibold cursor-pointer"
          >
            Guardar
          </button>
        </div>
      )}
    </div>
  );
};
