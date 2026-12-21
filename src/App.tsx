import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  CreditCard,
  Eye,
  EyeOff,
  Landmark,
  LayoutDashboard,
  Lock,
  Moon,
  PiggyBank,
  Plus,
  Settings,
  Sun,
  Wallet,
} from 'lucide-react';
import { api, ApiError } from './api';
import { AuthGate } from './components/AuthGate';
import { computeRangeForPeriod, type PeriodState } from './components/PeriodSelector';
import { TransactionModal } from './components/TransactionModal';
import { AccountsRecurrencesPage } from './pages/AccountsRecurrencesPage';
import { BudgetsGoalsPage } from './pages/BudgetsGoalsPage';
import { DashboardPage } from './pages/DashboardPage';
import { DebtsPage } from './pages/DebtsPage';
import { SettingsDataPage } from './pages/SettingsDataPage';
import { TransactionsPage } from './pages/TransactionsPage';
import type {
  Account,
  AuthStatus,
  Category,
  DashboardData,
  Debt,
  ExchangeRate,
  RecurringRule,
  SavingsGoal,
  ThemeMode,
  TransactionItem,
  TransactionKind,
} from './types';
import { todayLocalYmd } from './utils/format';

type TabKey = 'dashboard' | 'transactions' | 'debts' | 'accounts' | 'budgets' | 'settings';

export function App() {
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [period, setPeriod] = useState<PeriodState>(() =>
    computeRangeForPeriod('month', todayLocalYmd().slice(0, 7))
  );

  const [theme, setTheme] = useState<ThemeMode>('system');
  const [hideAmounts, setHideAmounts] = useState(false);
  const [baseCurrency, setBaseCurrency] = useState('MXN');
  const [rates, setRates] = useState<ExchangeRate[]>([]);
  const [lanUrls, setLanUrls] = useState<string[]>([]);

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [recurrences, setRecurrences] = useState<RecurringRule[]>([]);
  const [loadingDash, setLoadingDash] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);

  // Transaction modal state
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionItem | null>(null);
  const [presetKind, setPresetKind] = useState<TransactionKind>('expense');
  const [presetDebtId, setPresetDebtId] = useState<number | null>(null);
  const [presetGoalId, setPresetGoalId] = useState<number | null>(null);
  const [presetAccountId, setPresetAccountId] = useState<number | null>(null);

  const checkAuth = async () => {
    const status = await api<AuthStatus>('/api/auth/status');
    setAuthStatus(status);
    setTheme(status.theme);
    setHideAmounts(status.hideAmounts);
    setBaseCurrency(status.baseCurrency);
  };

  useEffect(() => {
    void checkAuth();
  }, []);

  // Apply Tailwind dark mode class
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const isDark = theme === 'dark' || (theme === 'system' && media.matches);
      document.documentElement.classList.toggle('dark', isDark);
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);

  const loadAllData = async (currentPeriod = period) => {
    if (!authStatus?.authenticated) return;
    setLoadingDash(true);
    try {
      const [settingsRes, accRes, catRes, debtRes, goalRes, recRes, dashRes] = await Promise.all([
        api<{
          baseCurrency: string;
          theme: ThemeMode;
          hideAmounts: boolean;
          rates: ExchangeRate[];
          lanUrls: string[];
        }>('/api/settings'),
        api<{ accounts: Account[] }>('/api/accounts?includeArchived=true'),
        api<{ categories: Category[] }>('/api/categories?includeArchived=true'),
        api<{ debts: Debt[] }>('/api/debts'),
        api<{ goals: SavingsGoal[] }>('/api/goals'),
        api<{ recurrences: RecurringRule[] }>('/api/recurrences'),
        api<DashboardData>(
          `/api/dashboard?startDate=${currentPeriod.startDate}&endDate=${currentPeriod.endDate}`
        ),
      ]);

      setBaseCurrency(settingsRes.baseCurrency);
      setTheme(settingsRes.theme);
      setHideAmounts(settingsRes.hideAmounts);
      setRates(settingsRes.rates);
      setLanUrls(settingsRes.lanUrls);
      setAccounts(accRes.accounts);
      setCategories(catRes.categories);
      setDebts(debtRes.debts);
      setGoals(goalRes.goals);
      setRecurrences(recRes.recurrences);
      setDashboard(dashRes);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        void checkAuth();
      }
    } finally {
      setLoadingDash(false);
    }
  };

  useEffect(() => {
    if (authStatus?.authenticated) {
      void loadAllData(period);
    }
  }, [authStatus?.authenticated, period.startDate, period.endDate, refreshToken]);

  const triggerRefresh = () => setRefreshToken((n) => n + 1);

  const toggleHideAmounts = async () => {
    const next = !hideAmounts;
    setHideAmounts(next);
    await api('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify({ hideAmounts: next }),
    });
  };

  const cycleTheme = async () => {
    const next: ThemeMode = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light';
    setTheme(next);
    await api('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify({ theme: next }),
    });
  };

  const handleLock = async () => {
    await api('/api/auth/logout', { method: 'POST' });
    await checkAuth();
  };

  const openTxModal = (
    tx: TransactionItem | null = null,
    kindPreset: TransactionKind = 'expense',
    debtId: number | null = null,
    goalId: number | null = null,
    accountId: number | null = null
  ) => {
    setEditingTx(tx);
    setPresetKind(kindPreset);
    setPresetDebtId(debtId);
    setPresetGoalId(goalId);
    setPresetAccountId(accountId);
    setTxModalOpen(true);
  };

  if (!authStatus) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        Cargando Finanzas Claras...
      </div>
    );
  }

  if (!authStatus.onboardingCompleted || !authStatus.authenticated) {
    return <AuthGate status={authStatus} onAuthenticated={() => void checkAuth()} />;
  }

  const navItems: Array<{ key: TabKey; label: string; shortLabel: string; icon: React.ReactNode }> = [
    { key: 'dashboard', label: 'Resumen', shortLabel: 'Inicio', icon: <LayoutDashboard className="w-4 h-4" /> },
    { key: 'transactions', label: 'Movimientos', shortLabel: 'Movim.', icon: <ArrowLeftRight className="w-4 h-4" /> },
    { key: 'debts', label: 'Deudas y Simulador', shortLabel: 'Deudas', icon: <CreditCard className="w-4 h-4" /> },
    { key: 'accounts', label: 'Cuentas y Fijos', shortLabel: 'Cuentas', icon: <Landmark className="w-4 h-4" /> },
    { key: 'budgets', label: 'Presupuestos y Metas', shortLabel: 'Metas', icon: <PiggyBank className="w-4 h-4" /> },
    { key: 'settings', label: 'Importar y Ajustes', shortLabel: 'Ajustes', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 justify-between sticky top-0 h-screen">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2 pt-1">
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-sm">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm text-slate-900 dark:text-white leading-tight">
                Finanzas Claras
              </div>
              <div className="text-[11px] text-slate-400">SQLite Local • {baseCurrency}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openTxModal(null, 'expense')}
            className="w-full rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold py-2.5 px-3 text-xs shadow-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Nuevo movimiento
          </button>

          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  activeTab === item.key
                    ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="space-y-2 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => void toggleHideAmounts()}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {hideAmounts ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {hideAmounts ? 'Mostrar montos' : 'Ocultar montos'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void cycleTheme()}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              Tema: {theme === 'light' ? 'Claro' : theme === 'dark' ? 'Oscuro' : 'Sistema'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void handleLock()}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-600 dark:text-slate-300 hover:text-rose-600 cursor-pointer"
          >
            <Lock className="w-4 h-4" /> Bloquear con PIN
          </button>
        </div>
      </aside>

      {/* Topbar Mobile */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center">
            <Wallet className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm">Finanzas Claras</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void toggleHideAmounts()}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Ocultar/Mostrar montos"
          >
            {hideAmounts ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => void cycleTheme()}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Cambiar tema"
          >
            {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => void handleLock()}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Bloquear"
          >
            <Lock className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => openTxModal(null, 'expense')}
            className="inline-flex items-center gap-1 rounded-lg bg-sky-600 text-white px-2.5 py-1.5 text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Nuevo
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
        {activeTab === 'dashboard' && (
          <DashboardPage
            data={dashboard}
            loading={loadingDash}
            period={period}
            onPeriodChange={setPeriod}
            hideAmounts={hideAmounts}
            rates={rates}
            onQuickAction={(k, dId, gId) => openTxModal(null, k, dId ?? null, gId ?? null)}
            onNavigate={(tab) => setActiveTab(tab as TabKey)}
          />
        )}

        {activeTab === 'transactions' && (
          <TransactionsPage
            period={period}
            onPeriodChange={setPeriod}
            accounts={accounts}
            categories={categories}
            rates={rates}
            baseCurrency={baseCurrency}
            hideAmounts={hideAmounts}
            refreshToken={refreshToken}
            onOpenModal={(tx, k) => openTxModal(tx ?? null, k ?? 'expense')}
            onMutated={triggerRefresh}
          />
        )}

        {activeTab === 'debts' && (
          <DebtsPage
            debts={debts}
            rates={rates}
            baseCurrency={baseCurrency}
            hideAmounts={hideAmounts}
            onRefresh={triggerRefresh}
            onOpenPayModal={(k, debtId) => openTxModal(null, k, debtId)}
          />
        )}

        {activeTab === 'accounts' && (
          <AccountsRecurrencesPage
            accounts={accounts}
            categories={categories}
            recurrences={recurrences}
            rates={rates}
            baseCurrency={baseCurrency}
            hideAmounts={hideAmounts}
            onRefresh={triggerRefresh}
            onQuickTransfer={(k, accId) => openTxModal(null, k, null, null, accId ?? null)}
          />
        )}

        {activeTab === 'budgets' && (
          <BudgetsGoalsPage
            accounts={accounts}
            goals={goals}
            rates={rates}
            baseCurrency={baseCurrency}
            hideAmounts={hideAmounts}
            refreshToken={refreshToken}
            onRefresh={triggerRefresh}
            onContributeGoal={(k, goalId) => openTxModal(null, k, null, goalId)}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsDataPage
            baseCurrency={baseCurrency}
            rates={rates}
            accounts={accounts}
            categories={categories}
            lanUrls={lanUrls}
            onRefresh={triggerRefresh}
          />
        )}
      </main>

      {/* Bottom Nav Mobile */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-t border-slate-200 dark:border-slate-800 grid grid-cols-6 py-1.5 px-1">
        {navItems.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setActiveTab(item.key)}
            className={`flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-medium ${
              activeTab === item.key
                ? 'text-sky-600 dark:text-sky-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {item.icon}
            <span className="mt-0.5 truncate max-w-full">{item.shortLabel}</span>
          </button>
        ))}
      </nav>

      {/* Unified Transaction Modal */}
      <TransactionModal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        onSaved={triggerRefresh}
        accounts={accounts}
        categories={categories}
        debts={debts}
        goals={goals}
        rates={rates}
        baseCurrency={baseCurrency}
        initialTx={editingTx}
        presetKind={presetKind}
        presetDebtId={presetDebtId}
        presetGoalId={presetGoalId}
        presetAccountId={presetAccountId}
      />
    </div>
  );
}

export default App;
