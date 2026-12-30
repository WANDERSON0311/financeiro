import { FormEvent, useState } from 'react';
import { Plus, ShoppingBasket, Trash2 } from 'lucide-react';
import {
  FinanceState,
  MONTH_NAMES,
  MONTH_SHORT,
  MonthSummary,
  VaPayer,
} from '../types/finance';
import { formatBRL } from '../lib/financeMath';

interface AlimentacaoVaViewProps {
  state: FinanceState;
  selectedMonth: number;
  summary: MonthSummary;
  onSelectMonth: (monthIndex: number) => void;
  onUpdateVaAmount: (person: 'leticia' | 'wanderson', value: number) => void;
  onAddPurchase: (data: {
    store: string;
    amount: number;
    payer: VaPayer;
    date: string;
    note: string;
  }) => void;
  onDeletePurchase: (purchaseId: string) => void;
}

export function AlimentacaoVaView({
  state,
  selectedMonth,
  summary,
  onSelectMonth,
  onUpdateVaAmount,
  onAddPurchase,
  onDeletePurchase,
}: AlimentacaoVaViewProps) {
  const [store, setStore] = useState('');
  const [amount, setAmount] = useState('');
  const [payer, setPayer] = useState<VaPayer>('LETÍCIA VA');
  const [date, setDate] = useState(
    `${state.settings.year}-${String(selectedMonth + 1).padStart(2, '0')}-05`,
  );
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const monthPurchases = state.vaPurchases
    .filter((p) => p.monthIndex === selectedMonth)
    .sort((a, b) => b.date.localeCompare(a.date));

  const leticiaPct =
    summary.vaLeticia > 0
      ? Math.min(100, Math.round((summary.vaSpentLeticia / summary.vaLeticia) * 100))
      : 0;
  const wandersonPct =
    summary.vaWanderson > 0
      ? Math.min(100, Math.round((summary.vaSpentWanderson / summary.vaWanderson) * 100))
      : 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount.replace(',', '.'));
    if (!store.trim()) {
      setError('Informe o mercado ou estabelecimento.');
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('Informe um valor válido maior que zero.');
      return;
    }
    setError('');
    onAddPurchase({
      store: store.trim(),
      amount: Math.round(numeric * 100) / 100,
      payer,
      date: date || `${state.settings.year}-${String(selectedMonth + 1).padStart(2, '0')}-01`,
      note: note.trim(),
    });
    setStore('');
    setAmount('');
    setNote('');
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-white tracking-tight">
          Alimentação e Vale-Alimentação
        </h1>
        <p className="text-sm text-white/80 dark:text-zinc-400 mt-1">
          Controle separado das compras mensais de {MONTH_NAMES[selectedMonth]} {state.settings.year} sem misturar com o saldo dos salários.
        </p>
      </div>

      {/* Month strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto glass-scroll pb-1">
        {MONTH_SHORT.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => onSelectMonth(idx)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              idx === selectedMonth
                ? 'bg-white dark:bg-[#0A84FF] text-slate-900 dark:text-white shadow-xs'
                : 'text-white/85 dark:text-zinc-400 hover:text-white hover:bg-white/15 dark:hover:bg-white/10'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 3 VA Summary Glass Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        {/* Total Combined VA */}
        <div className="glass-card-blue rounded-[26px] p-6 text-white flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-white/80">Total VA do mês</span>
            <ShoppingBasket className="w-5 h-5 text-white/90" />
          </div>
          <div>
            <div className="text-3xl font-semibold tabular-nums tracking-tight">
              {formatBRL(summary.vaRemainingTotal)}
            </div>
            <p className="text-xs text-white/80 mt-1 tabular-nums">
              Restante de {formatBRL(summary.vaTotal)} disponível
            </p>
          </div>
          <div className="pt-3 border-t border-white/20 text-xs text-white/85 tabular-nums flex justify-between">
            <span>Gasto no VA</span>
            <span className="font-semibold">
              {formatBRL(summary.vaSpentLeticia + summary.vaSpentWanderson)}
            </span>
          </div>
        </div>

        {/* Letícia VA */}
        <div className="glass-card-light dark-tint-emerald rounded-[26px] p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">VA Letícia</h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">Valor mensal do cartão</p>
            </div>
            <input
              type="number"
              min={0}
              step={10}
              aria-label="Valor mensal do VA Letícia"
              value={summary.vaLeticia}
              onChange={(e) => onUpdateVaAmount('leticia', Math.max(0, Number(e.target.value) || 0))}
              className="w-28 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/8 border border-slate-200 dark:border-white/14 text-right text-sm font-semibold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/40"
            />
          </div>

          <div className="space-y-2">
            <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#34C759] dark:bg-[#30D158] transition-all duration-300"
                style={{ width: `${leticiaPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="text-slate-500 dark:text-zinc-400">Gasto {formatBRL(summary.vaSpentLeticia)}</span>
              <span
                className={`font-semibold ${
                  summary.vaRemainingLeticia >= 0
                    ? 'text-emerald-700 dark:text-[#4ade80]'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                Sobra {formatBRL(summary.vaRemainingLeticia)}
              </span>
            </div>
          </div>
        </div>

        {/* Wanderson VA */}
        <div className="glass-card-light dark-tint-blue rounded-[26px] p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">VA Wanderson</h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">Valor mensal do cartão</p>
            </div>
            <input
              type="number"
              min={0}
              step={10}
              aria-label="Valor mensal do VA Wanderson"
              value={summary.vaWanderson}
              onChange={(e) => onUpdateVaAmount('wanderson', Math.max(0, Number(e.target.value) || 0))}
              className="w-28 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/8 border border-slate-200 dark:border-white/14 text-right text-sm font-semibold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/40"
            />
          </div>

          <div className="space-y-2">
            <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0A84FF] transition-all duration-300"
                style={{ width: `${wandersonPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="text-slate-500 dark:text-zinc-400">Gasto {formatBRL(summary.vaSpentWanderson)}</span>
              <span
                className={`font-semibold ${
                  summary.vaRemainingWanderson >= 0
                    ? 'text-emerald-700 dark:text-[#4ade80]'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                Sobra {formatBRL(summary.vaRemainingWanderson)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Add Purchase + Purchases List */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-5 glass-card-light rounded-[26px] p-6 flex flex-col gap-4"
        >
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Registrar compra
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Lance cada ida ao mercado para acompanhar quanto resta nos cartões de alimentação.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="va-store" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
              Mercado / Estabelecimento
            </label>
            <input
              id="va-store"
              type="text"
              maxLength={100}
              value={store}
              onChange={(e) => setStore(e.target.value)}
              placeholder="Ex.: Atacadão, Assaí, Padaria..."
              className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-white/8 border border-slate-200 dark:border-white/14 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/40"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="va-amount" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Valor (R$)
              </label>
              <input
                id="va-amount"
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
                className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-white/8 border border-slate-200 dark:border-white/14 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/40"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="va-date" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Data
              </label>
              <input
                id="va-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="px-3 py-2.5 rounded-xl bg-white dark:bg-white/8 border border-slate-200 dark:border-white/14 text-slate-900 dark:text-white text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/40"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="va-payer" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
              Cartão utilizado
            </label>
            <select
              id="va-payer"
              value={payer}
              onChange={(e) => setPayer(e.target.value as VaPayer)}
              className="px-3 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/14 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/40"
            >
              <option value="LETÍCIA VA">VA Letícia</option>
              <option value="WANDERSON VA">VA Wanderson</option>
              <option value="DINHEIRO">Dinheiro / Extra</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="va-note" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
              Observação (opcional)
            </label>
            <input
              id="va-note"
              type="text"
              maxLength={160}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex.: Compra do mês, hortifrúti..."
              className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-white/8 border border-slate-200 dark:border-white/14 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/40"
            />
          </div>

          {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-xl bg-[#0A84FF] hover:bg-[#0071E3] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Adicionar compra
          </button>
        </form>

        <div className="xl:col-span-7 glass-card-light rounded-[26px] overflow-hidden">
          <div className="p-5 border-b border-slate-200/70 dark:border-white/10 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Histórico de compras · {MONTH_NAMES[selectedMonth]}
            </h3>
            <span className="text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
              {monthPurchases.length} registro(s)
            </span>
          </div>

          {monthPurchases.length === 0 ? (
            <div className="py-14 px-6 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-zinc-200">
                Nenhuma compra registrada em {MONTH_NAMES[selectedMonth]}
              </p>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                Você tem {formatBRL(summary.vaTotal)} somados entre o VA da Letícia ({formatBRL(summary.vaLeticia)}) e do Wanderson ({formatBRL(summary.vaWanderson)}).
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200/60 dark:divide-white/8">
              {monthPurchases.map((p) => (
                <li
                  key={p.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-100/70 dark:hover:bg-white/6"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {p.store}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                      {p.payer} · {p.date.split('-').reverse().join('/')}
                      {p.note ? ` · ${p.note}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                      {formatBRL(p.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeletePurchase(p.id)}
                      aria-label={`Remover compra ${p.store}`}
                      className="w-8 h-8 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
