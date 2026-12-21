import type { ExchangeRate } from '../types';

export function formatMoney(
  amount: number,
  currency: string,
  hideAmounts = false,
  rates?: ExchangeRate[]
): string {
  if (hideAmounts) return '••••••';
  const symbol = rates?.find((r) => r.currency === currency)?.symbol;
  try {
    const formatted = new Intl.NumberFormat('es-MX', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
    return symbol ? `${symbol}${formatted} ${currency}` : `${formatted} ${currency}`;
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

export function formatCompactMoney(amount: number, currency: string, hideAmounts = false): string {
  if (hideAmounts) return '••••';
  if (Math.abs(amount) >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1)}M ${currency}`;
  }
  if (Math.abs(amount) >= 1_000) {
    return `${(amount / 1_000).toFixed(1)}k ${currency}`;
  }
  return `${amount.toFixed(0)} ${currency}`;
}

export function todayLocalYmd(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function monthBounds(ym: string): { startDate: string; endDate: string } {
  const [y, m] = ym.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  return {
    startDate: `${ym}-01`,
    endDate: `${ym}-${String(lastDay).padStart(2, '0')}`,
  };
}

export function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthTitle(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  const label = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(d);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatDateShort(ymd: string): string {
  if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return ymd;
  const [y, m, d] = ymd.split('-').map(Number);
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(y, m - 1, d));
}

export const KIND_LABELS: Record<string, string> = {
  income: 'Ingreso',
  expense: 'Gasto',
  transfer: 'Transferencia',
  debt_payment: 'Abono deuda',
  debt_adjustment: 'Ajuste deuda',
  goal_contribution: 'Aporte meta',
};

export const FREQUENCY_LABELS: Record<string, string> = {
  weekly: 'Semanal',
  biweekly: 'Quincenal',
  monthly: 'Mensual',
  yearly: 'Anual',
};

export const DEBT_TYPE_LABELS: Record<string, string> = {
  simple: 'Deuda simple',
  installments: 'Cuotas / MSI',
  loan: 'Préstamo',
  credit_card: 'Tarjeta de crédito',
};

export const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  bank: 'Banco / Débito',
  cash: 'Efectivo',
  digital: 'Billetera digital',
  savings: 'Ahorro',
};
