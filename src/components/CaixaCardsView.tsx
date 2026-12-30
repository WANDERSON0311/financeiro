import { CreditCard } from 'lucide-react';
import {
  FinanceSettings,
  FinanceState,
  MONTH_NAMES,
  MONTH_SHORT,
} from '../types/finance';
import {
  calculateCaixaSchedule,
  formatBRL,
  formatDueDate,
  getMonthSummary,
} from '../lib/financeMath';
import { IosToggle } from './IosToggle';

interface CaixaCardsViewProps {
  state: FinanceState;
  selectedMonth: number;
  onUpdateSettings: (partial: Partial<FinanceSettings>) => void;
  onToggleMonthCaixaPaid: (monthIndex: number) => void;
}

export function CaixaCardsView({
  state,
  selectedMonth,
  onUpdateSettings,
  onToggleMonthCaixaPaid,
}: CaixaCardsViewProps) {
  const schedule = calculateCaixaSchedule(state.settings);
  const janOriginal = getMonthSummary(
    {
      ...state,
      settings: { ...state.settings, caixaInstallments: 1, caixaMonthlyRate: 0 },
    },
    state.settings.caixaStartMonth,
  );
  const startMonthSummary = getMonthSummary(state, state.settings.caixaStartMonth);

  const cardItems = state.expenses
    .filter((e) => e.monthIndex === selectedMonth && e.category === 'CARTÕES')
    .sort((a, b) => b.amount - a.amount);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-white tracking-tight">
          Caixa e Cartões
        </h1>
        <p className="text-sm text-white/80 dark:text-zinc-400 mt-1">
          Configure o parcelamento de {formatBRL(state.settings.caixaTotal)} da Caixa e acompanhe o impacto em cada mês de 2027.
        </p>
      </div>

      {/* Main Split: Configurator + Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 glass-card-light dark-tint-blue rounded-[26px] p-6 flex flex-col gap-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Configurar parcelamento da Caixa
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                Altere parcelas, juros mensais ou mês inicial — toda a planilha de 2027 recalcula na hora.
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#0A84FF]/12 dark:bg-[#0A84FF]/22 text-[#0A84FF] dark:text-[#64b5ff] flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="caixa-total" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Valor total (R$)
              </label>
              <input
                id="caixa-total"
                type="number"
                min={0}
                step={50}
                value={state.settings.caixaTotal}
                onChange={(e) =>
                  onUpdateSettings({ caixaTotal: Math.max(0, Number(e.target.value) || 0) })
                }
                className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-white/8 border border-slate-200 dark:border-white/14 text-slate-900 dark:text-white text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/40"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="caixa-start" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                1ª parcela em
              </label>
              <select
                id="caixa-start"
                value={state.settings.caixaStartMonth}
                onChange={(e) =>
                  onUpdateSettings({ caixaStartMonth: Number(e.target.value) })
                }
                className="px-3 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/14 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/40"
              >
                {MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx}>
                    {name} {state.settings.year}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="caixa-due" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Dia de vencimento
              </label>
              <input
                id="caixa-due"
                type="number"
                min={1}
                max={31}
                value={state.settings.caixaDueDay}
                onChange={(e) =>
                  onUpdateSettings({
                    caixaDueDay: Math.max(1, Math.min(31, Number(e.target.value) || 26)),
                  })
                }
                className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-white/8 border border-slate-200 dark:border-white/14 text-slate-900 dark:text-white text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/40"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-zinc-300">
                <label htmlFor="caixa-n-range">Parcelas</label>
                <span className="text-[#0A84FF] dark:text-[#64b5ff] tabular-nums">
                  {state.settings.caixaInstallments}x
                </span>
              </div>
              <input
                id="caixa-n-range"
                type="range"
                min={1}
                max={12}
                step={1}
                value={state.settings.caixaInstallments}
                onChange={(e) => onUpdateSettings({ caixaInstallments: Number(e.target.value) })}
                className="ios-slider-light w-full"
                style={{
                  background: `linear-gradient(to right, #0A84FF ${
                    ((state.settings.caixaInstallments - 1) / 11) * 100
                  }%, rgba(148,163,184,0.32) ${((state.settings.caixaInstallments - 1) / 11) * 100}%)`,
                }}
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[1, 3, 4, 6, 8, 10, 12].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => onUpdateSettings({ caixaInstallments: n })}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      state.settings.caixaInstallments === n
                        ? 'bg-[#0A84FF] text-white'
                        : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-white/18'
                    }`}
                  >
                    {n}x
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-zinc-300">
                <label htmlFor="caixa-rate-range">Taxa de juros mensal (%)</label>
                <span className="text-amber-700 dark:text-amber-400 tabular-nums">
                  {state.settings.caixaMonthlyRate === 0
                    ? 'Sem juros'
                    : `${state.settings.caixaMonthlyRate.toFixed(1)}% a.m.`}
                </span>
              </div>
              <input
                id="caixa-rate-range"
                type="range"
                min={0}
                max={15}
                step={0.5}
                value={state.settings.caixaMonthlyRate}
                onChange={(e) => onUpdateSettings({ caixaMonthlyRate: Number(e.target.value) })}
                className="ios-slider-light w-full"
                style={{
                  background: `linear-gradient(to right, #FF9F0A ${
                    (state.settings.caixaMonthlyRate / 15) * 100
                  }%, rgba(148,163,184,0.32) ${(state.settings.caixaMonthlyRate / 15) * 100}%)`,
                }}
              />
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Se a Caixa parcelar a fatura com juros, ajuste a taxa aqui para ver o valor real de cada parcela.
              </p>
            </div>
          </div>
        </div>

        {/* Blue Focal Comparison Card */}
        <div className="lg:col-span-5 glass-card-blue rounded-[26px] p-6 text-white flex flex-col justify-between gap-5">
          <div>
            <p className="text-xs font-medium text-white/80">
              Comparativo · {MONTH_NAMES[state.settings.caixaStartMonth]} {state.settings.year}
            </p>
            <div className="text-4xl font-semibold tabular-nums mt-2 tracking-tight">
              {formatBRL(schedule.monthlyAmount)}
              <span className="text-base font-normal text-white/80"> /mês</span>
            </div>
            <p className="text-xs text-white/85 mt-1 tabular-nums">
              {state.settings.caixaInstallments}x · Total pago {formatBRL(schedule.totalWithInterest)}
              {schedule.totalInterest > 0
                ? ` (${formatBRL(schedule.totalInterest)} de juros)`
                : ' (sem juros)'}
            </p>
          </div>

          <div className="space-y-3 pt-4 border-t border-white/20 text-sm tabular-nums">
            <div className="flex items-center justify-between gap-2">
              <span className="text-white/80">Sem parcelar (planilha 1x)</span>
              <span className="font-semibold text-rose-200">
                {formatBRL(janOriginal.balance, { showSign: true })}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-white/80">
                Com parcelamento ({state.settings.caixaInstallments}x)
              </span>
              <span
                className={`font-semibold ${
                  startMonthSummary.balance >= 0 ? 'text-emerald-200' : 'text-amber-200'
                }`}
              >
                {formatBRL(startMonthSummary.balance, { showSign: true })}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-white/80">Alívio no 1º mês</span>
              <span className="font-semibold text-white">
                +{formatBRL(janOriginal.totalExpenses - startMonthSummary.totalExpenses)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Cronograma de Parcelas + Outros Cartões */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 glass-card-light rounded-[26px] overflow-hidden">
          <div className="p-5 border-b border-slate-200/70 dark:border-white/10">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Cronograma das parcelas da Caixa
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Cada parcela entra automaticamente no mês correspondente da planilha.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[560px]">
              <thead>
                <tr className="border-b border-slate-200/70 dark:border-white/10 text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                  <th className="py-3 px-5">Parcela</th>
                  <th className="py-3 px-4">Mês</th>
                  <th className="py-3 px-4">Vencimento</th>
                  <th className="py-3 px-4 text-right">Principal</th>
                  <th className="py-3 px-4 text-right">Juros</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-5 text-center">Paga</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-white/8 text-sm">
                {schedule.entries.map((entry) => {
                  const is2027 = entry.year === state.settings.year;
                  const paid = is2027
                    ? Boolean(state.months[entry.displayMonthIndex]?.caixaPaid)
                    : false;
                  return (
                    <tr key={entry.installmentNumber} className="hover:bg-slate-100/70 dark:hover:bg-white/6">
                      <td className="py-3 px-5 font-semibold text-slate-900 dark:text-white tabular-nums">
                        {entry.installmentNumber}/{state.settings.caixaInstallments}
                      </td>
                      <td className="py-3 px-4 text-slate-700 dark:text-zinc-200">
                        {MONTH_SHORT[entry.displayMonthIndex]} {entry.year}
                        {!is2027 && (
                          <span className="ml-1.5 text-[11px] text-amber-700 dark:text-amber-400 font-medium">
                            (próx. ano)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                        {formatDueDate(entry.dueDay, entry.displayMonthIndex, entry.year)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-600 dark:text-zinc-300 tabular-nums">
                        {formatBRL(entry.principal)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-500 dark:text-zinc-400 tabular-nums">
                        {formatBRL(entry.interest)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-slate-900 dark:text-white tabular-nums">
                        {formatBRL(entry.amount)}
                      </td>
                      <td className="py-3 px-5 text-center">
                        {is2027 ? (
                          <IosToggle
                            checked={paid}
                            onChange={() => onToggleMonthCaixaPaid(entry.displayMonthIndex)}
                            label={`Marcar parcela ${entry.installmentNumber} da Caixa como paga`}
                            size="sm"
                          />
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-zinc-500">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-4 glass-card-frost dark-tint-violet rounded-[26px] p-5 text-white flex flex-col gap-4">
          <div>
            <h3 className="text-base font-semibold">
              Outros cartões · {MONTH_NAMES[selectedMonth]}
            </h3>
            <p className="text-xs text-white/75 dark:text-zinc-400 mt-0.5">
              Demais faturas registradas para o mês atual.
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            {cardItems.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-white/14 dark:bg-white/6 border border-white/18 dark:border-white/10 px-4 py-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{item.description}</p>
                  <p className="text-[11px] text-white/75 dark:text-zinc-400 tabular-nums">
                    Vence dia {String(item.dueDay).padStart(2, '0')} · {item.paid ? 'Pago' : 'Pendente'}
                  </p>
                </div>
                <span className="text-sm font-semibold tabular-nums shrink-0">
                  {formatBRL(item.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
