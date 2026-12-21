export type TransactionKind =
  | 'income'
  | 'expense'
  | 'transfer'
  | 'debt_payment'
  | 'debt_adjustment'
  | 'goal_contribution';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface AuthStatus {
  onboardingCompleted: boolean;
  hasPin: boolean;
  authenticated: boolean;
  baseCurrency: string;
  theme: ThemeMode;
  hideAmounts: boolean;
}

export interface ExchangeRate {
  currency: string;
  name: string;
  symbol: string;
  rate_to_base: number;
  updated_at: string;
}

export interface Account {
  id: number;
  name: string;
  type: 'bank' | 'cash' | 'digital' | 'savings';
  currency: string;
  initial_balance: number;
  current_balance: number;
  balanceInBase?: number;
  color: string;
  icon: string;
  is_archived: boolean;
}

export interface Category {
  id: number;
  name: string;
  kind: 'income' | 'expense';
  color: string;
  icon: string;
  is_archived: boolean;
}

export interface Debt {
  id: number;
  name: string;
  creditor: string;
  debt_type: 'simple' | 'installments' | 'loan' | 'credit_card';
  currency: string;
  original_amount: number;
  remaining_amount: number;
  remainingInBase: number;
  originalInBase: number;
  monthlyPaymentInBase: number;
  paidAmount: number;
  interest_rate: number;
  total_installments: number | null;
  paid_installments: number;
  monthly_payment: number;
  due_day: number | null;
  next_due_date: string | null;
  target_date: string | null;
  priority: number;
  notes: string;
  status: 'active' | 'paid_off';
  paid_off_at: string | null;
  progressPct: number;
  daysUntilDue: number | null;
  dueStatus: 'paid_off' | 'none' | 'overdue' | 'soon' | 'upcoming';
}

export interface SavingsGoal {
  id: number;
  name: string;
  currency: string;
  target_amount: number;
  current_amount: number;
  currentInBase: number;
  targetInBase: number;
  remainingAmount: number;
  linked_account_id: number | null;
  linked_account_name?: string | null;
  linked_account_currency?: string | null;
  target_date: string | null;
  color: string;
  notes: string;
  status: 'active' | 'completed';
  completed_at: string | null;
  progressPct: number;
}

export interface RecurringRule {
  id: number;
  kind: 'income' | 'expense';
  account_id: number;
  account_name?: string;
  currency?: string;
  category_id: number | null;
  category_name?: string | null;
  category_color?: string | null;
  description: string;
  amount: number;
  frequency: 'weekly' | 'biweekly' | 'monthly' | 'yearly';
  start_date: string;
  next_run_date: string;
  end_date: string | null;
  is_active: boolean;
  last_run_at: string | null;
}

export interface TransactionItem {
  id: number;
  kind: TransactionKind;
  date: string;
  account_id: number | null;
  to_account_id: number | null;
  category_id: number | null;
  debt_id: number | null;
  goal_id: number | null;
  recurring_rule_id: number | null;
  amount: number;
  currency: string;
  to_amount: number | null;
  to_currency: string | null;
  amountInBase?: number;
  installments_covered: number;
  description: string;
  notes: string;
  account_name?: string | null;
  to_account_name?: string | null;
  category_name?: string | null;
  category_color?: string | null;
  debt_name?: string | null;
  goal_name?: string | null;
}

export interface BudgetRow {
  categoryId: number;
  categoryName: string;
  categoryColor: string;
  categoryIcon: string;
  budgetId: number | null;
  budgetMonthScope: string | null;
  limitAmount: number | null;
  currency: string;
  spentBase: number;
  pct: number | null;
  status: 'untracked' | 'ok' | 'warning' | 'exceeded';
}

export interface DashboardData {
  generatedRecurrences: number;
  baseCurrency: string;
  period: { startDate: string; endDate: string; budgetMonth: string };
  kpis: {
    totalAssetsBase: number;
    totalDebtsBase: number;
    netWorthBase: number;
    incomeBase: number;
    expenseBase: number;
    debtPaymentsBase: number;
    goalContributionsBase: number;
    netCashFlowBase: number;
    freeSurplusBase: number;
  };
  expenseByCategory: Array<{
    categoryId: number | null;
    name: string;
    color: string;
    totalBase: number;
    pct: number;
  }>;
  monthlyTrend: Array<{
    ym: string;
    label: string;
    incomeBase: number;
    expenseBase: number;
    debtPaymentBase: number;
    goalContributionBase: number;
  }>;
  budgets: BudgetRow[];
  budgetAlerts: BudgetRow[];
  accounts: Account[];
  activeDebts: Debt[];
  upcomingDebts: Debt[];
  activeGoals: SavingsGoal[];
  upcomingRecurrences: RecurringRule[];
  recentTransactions: TransactionItem[];
}

export interface DebtSimulationResponse {
  simulation: {
    strategy: 'snowball' | 'avalanche';
    baseCurrency: string;
    extraMonthlyBudgetBase: number;
    totalStartingDebtBase: number;
    totalMonths: number;
    payoffDateLabel: string;
    totalInterestPaidBase: number;
    baselineMonths: number;
    baselineInterestBase: number;
    monthsSaved: number;
    interestSavedBase: number;
    payoffOrder: Array<{
      id: number;
      name: string;
      currency: string;
      startingBalanceBase: number;
      interestRate: number;
      payoffMonthIndex: number;
      payoffMonthLabel: string;
      totalInterestPaidBase: number;
    }>;
    timeline: Array<{
      monthIndex: number;
      monthLabel: string;
      totalRemainingBase: number;
      totalPaidThisMonthBase: number;
      interestAccruedThisMonthBase: number;
      paidOffDebtNames: string[];
    }>;
    truncated: boolean;
  };
  comparison: {
    strategy: 'snowball' | 'avalanche';
    totalMonths: number;
    totalInterestPaidBase: number;
    payoffDateLabel: string;
  };
}
