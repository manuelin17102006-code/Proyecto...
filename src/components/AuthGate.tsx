import React, { useState } from 'react';
import { Delete, Lock, ShieldCheck, Sparkles, Wallet } from 'lucide-react';
import { api } from '../api';
import type { AuthStatus } from '../types';

interface AuthGateProps {
  status: AuthStatus;
  onAuthenticated: () => void;
}

const CURRENCY_CHOICES = [
  { code: 'HNL', label: 'HNL — Lempira hondureño (L)' },
  { code: 'MXN', label: 'MXN — Peso mexicano ($)' },
  { code: 'USD', label: 'USD — Dólar estadounidense (US$)' },
  { code: 'EUR', label: 'EUR — Euro (€)' },
  { code: 'COP', label: 'COP — Peso colombiano (COL$)' },
  { code: 'ARS', label: 'ARS — Peso argentino (AR$)' },
  { code: 'PEN', label: 'PEN — Sol peruano (S/)' },
  { code: 'CLP', label: 'CLP — Peso chileno (CLP$)' },
];

export const AuthGate: React.FC<AuthGateProps> = ({ status, onAuthenticated }) => {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [baseCurrency, setBaseCurrency] = useState(status.baseCurrency || 'MXN');
  const [loadDemo, setLoadDemo] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (pin.length < 4) {
      setError('Ingresa tu PIN de 4 a 6 dígitos');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ pin }),
      });
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PIN incorrecto');
      setPin('');
    } finally {
      setLoading(false);
    }
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(pin)) {
      setError('El PIN debe tener entre 4 y 6 dígitos numéricos');
      return;
    }
    if (pin !== confirmPin) {
      setError('Los PINs no coinciden');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api('/api/auth/setup', {
        method: 'POST',
        body: JSON.stringify({ pin, baseCurrency, loadDemo }),
      });
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar configuración');
    } finally {
      setLoading(false);
    }
  };

  const pressDigit = (d: string) => {
    setError('');
    if (pin.length < 6) setPin((prev) => prev + d);
  };

  if (!status.onboardingCompleted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 via-sky-50 to-emerald-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4">
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 shadow-xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-5">
            <div className="h-11 w-11 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-md">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                Bienvenido a Finanzas Claras
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Base de datos SQLite local y privada en tu equipo
              </p>
            </div>
          </div>

          <form onSubmit={handleSetup} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Moneda principal para totales
              </label>
              <select
                value={baseCurrency}
                onChange={(e) => setBaseCurrency(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {CURRENCY_CHOICES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Podrás agregar cuentas y deudas en múltiples monedas y editar los tipos de cambio cuando quieras.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Crea un PIN local (4–6 dígitos)
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-center tracking-[0.4em] font-semibold focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Confirmar PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-center tracking-[0.4em] font-semibold focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>
            </div>

            <label className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={loadDemo}
                onChange={(e) => setLoadDemo(e.target.checked)}
                className="mt-1 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
              <div className="text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  Cargar datos de ejemplo iniciales
                </span>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                  Incluye cuentas (banco, efectivo, ahorro, USD), 3 deudas de muestra, metas y presupuestos para probar de inmediato. Puedes borrarlos luego.
                </p>
              </div>
            </label>

            {error && (
              <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold py-2.5 text-sm shadow-sm transition disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              {loading ? 'Guardando...' : 'Comenzar a organizar mis finanzas'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 via-sky-50 to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 shadow-xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex flex-col items-center text-center mb-5">
          <div className="h-12 w-12 rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-md mb-3">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">Finanzas Claras</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Ingresa tu PIN local para desbloquear
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            autoFocus
            value={pin}
            onChange={(e) => {
              setError('');
              setPin(e.target.value.replace(/\D/g, ''));
            }}
            placeholder="••••"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3 text-center text-xl tracking-[0.5em] font-bold focus:outline-none focus:ring-2 focus:ring-sky-500"
          />

          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => pressDigit(digit)}
                className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-semibold text-base text-slate-800 dark:text-slate-100 transition cursor-pointer"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPin('')}
              className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 transition cursor-pointer"
            >
              Limpiar
            </button>
            <button
              type="button"
              onClick={() => pressDigit('0')}
              className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-semibold text-base text-slate-800 dark:text-slate-100 transition cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => setPin((p) => p.slice(0, -1))}
              className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 transition cursor-pointer"
              aria-label="Borrar"
            >
              <Delete className="w-4 h-4" />
            </button>
          </div>

          {error && (
            <p className="text-xs text-center text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || pin.length < 4}
            className="w-full rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold py-2.5 text-sm shadow-sm transition disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Verificando...' : 'Desbloquear'}
          </button>
        </form>
      </div>
    </div>
  );
};
