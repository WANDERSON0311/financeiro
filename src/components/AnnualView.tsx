import { FinanceState, MONTH_NAMES, MONTH_SHORT } from '../types/finance';
import {
  formatBRL,
  formatBRLCompact,
  getAnnualOverview,
} from '../lib/financeMath';

interface AnnualViewProps {
  state: FinanceState;
  selectedMonth: number;
  onOpenMonth: (monthIndex: number) => void;
}

export function AnnualView({ state, selectedMonth, onOpenMonth }: AnnualViewProps) {
  const annual = getAnnualOverview(state);
  const chartHeight = 200;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-white tracking-tight">
          Visão Anual {state.settings.year}
        </h1>
        <p className="text-sm text-white/80 dark:text-zinc-400 mt-1">
          Acompanhe a evolução de receitas, despesas e o efeito do parcelamento da Caixa ao longo dos 12 meses.
        </p>
      </div>

      {/* Annual KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="glass-card-light dark-tint-blue rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Receita anual</p>
          <p className="text-xl font-semibold text-slate-900 dark:text-white tabular-nums mt-1">
            {formatBRL(annual.totalIncome)}
          </p>
        </div>
        <div className="glass-card-light dark-tint-violet rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Despesas anuais</p>
          <p className="text-xl font-semibold text-slate-900 dark:text-white tabular-nums mt-1">
            {formatBRL(annual.totalExpenses)}
          </p>
        </div>
        <div
          className={`glass-card-light ${
            annual.totalBalance >= 0 ? 'dark-tint-emerald' : 'dark-tint-rose'
          } rounded-2xl p-5`}
        >
          <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Saldo acumulado</p>
          <p
            className={`text-xl font-semibold tabular-nums mt-1 ${
              annual.totalBalance >= 0
                ? 'text-emerald-700 dark:text-[#4ade80]'
                : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            {formatBRL(annual.totalBalance, { showSign: true })}
          </p>
        </div>
        <div className="glass-card-light dark-tint-amber rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Meses no azul</p>
          <p className="text-xl font-semibold text-slate-900 dark:text-white tabular-nums mt-1">
            {annual.positiveMonths} de 12
          </p>
        </div>
      </div>

      {/* Grouped Bar Chart with OLED dark mode luminous colors inspired by user reference */}
      <div className="glass-card-light rounded-[26px] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Receitas vs Despesas por mês
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Clique em qualquer mês na tabela abaixo para editar valores ou marcar contas pagas.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-zinc-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#0A84FF] dark:bg-[#38bdf8]" />
              Receita
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-700 dark:bg-[#30D158]" />
              Despesas
            </span>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <div className="min-w-[680px]">
            <div
              className="grid grid-cols-12 gap-2 items-end pt-2 border-b border-slate-200/80 dark:border-white/10"
              style={{ height: `${chartHeight + 16}px` }}
            >
              {annual.summaries.map((s) => {
                const incH = Math.max(4, Math.round((s.totalIncome / annual.maxBarValue) * (chartHeight - 16)));
                const expH = Math.max(4, Math.round((s.totalExpenses / annual.maxBarValue) * (chartHeight - 16)));
                const isSelected = s.monthIndex === selectedMonth;
                return (
                  <button
                    key={s.monthIndex}
                    type="button"
                    onClick={() => onOpenMonth(s.monthIndex)}
                    title={`${MONTH_NAMES[s.monthIndex]}: Receita ${formatBRL(s.totalIncome)} · Despesas ${formatBRL(s.totalExpenses)}`}
                    className={`flex items-end justify-center gap-1 h-full rounded-t-xl px-1 pt-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#0A84FF]/10 dark:bg-white/8'
                        : 'hover:bg-slate-100 dark:hover:bg-white/6'
                    }`}
                  >
                    <div
                      className="w-3 sm:w-3.5 rounded-t-md bg-[#0A84FF] dark:bg-[#38bdf8] transition-all duration-300"
                      style={{ height: `${incH}px` }}
                    />
                    <div
                      className={`w-3 sm:w-3.5 rounded-t-md transition-all duration-300 ${
                        s.balance < 0
                          ? 'bg-[#FF3B30] dark:bg-[#FF453A]'
                          : 'bg-slate-700 dark:bg-[#30D158]'
                      }`}
                      style={{ height: `${expH}px` }}
                    />
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-12 gap-2 pt-2">
              {annual.summaries.map((s) => (
                <button
                  key={s.monthIndex}
                  type="button"
                  onClick={() => onOpenMonth(s.monthIndex)}
                  className={`text-center text-[11px] font-semibold cursor-pointer rounded py-0.5 transition-colors ${
                    s.monthIndex === selectedMonth
                      ? 'text-[#0A84FF] dark:text-[#64b5ff] bg-[#0A84FF]/8 dark:bg-[#0A84FF]/18'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {MONTH_SHORT[s.monthIndex]}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums mt-4 pt-3 border-t border-slate-200/60 dark:border-white/10">
              <span>Escala máxima: {formatBRLCompact(annual.maxBarValue)}</span>
              <span>Barras em vermelho indicam mês com saldo negativo</span>
            </div>
          </div>
        </div>
      </div>

      {/* 12-Month Matrix Table */}
      <div className="glass-card-light rounded-[26px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-slate-200/70 dark:border-white/10 text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                <th className="py-3.5 px-5">Mês</th>
                <th className="py-3.5 px-4 text-right">Receita</th>
                <th className="py-3.5 px-4 text-right">Caixa</th>
                <th className="py-3.5 px-4 text-right">Outras contas</th>
                <th className="py-3.5 px-4 text-right">Total despesas</th>
                <th className="py-3.5 px-4 text-right">Saldo</th>
                <th className="py-3.5 px-5 text-right">VA do mês</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-white/8 text-sm">
              {annual.summaries.map((s) => {
                const isSelected = s.monthIndex === selectedMonth;
                return (
                  <tr
                    key={s.monthIndex}
                    onClick={() => onOpenMonth(s.monthIndex)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#0A84FF]/8 dark:bg-[#0A84FF]/16'
                        : 'hover:bg-slate-100/80 dark:hover:bg-white/6'
                    }`}
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-900 dark:text-white">
                      {MONTH_NAMES[s.monthIndex]} {state.settings.year}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-700 dark:text-zinc-300 tabular-nums">
                      {formatBRL(s.totalIncome)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-700 dark:text-zinc-300 tabular-nums">
                      {s.caixaEntry ? (
                        <span>
                          {formatBRL(s.caixaAmount)}{' '}
                          <span className="text-[11px] text-[#0A84FF] dark:text-[#64b5ff]">
                            ({s.caixaEntry.installmentNumber}/{state.settings.caixaInstallments})
                          </span>
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-zinc-500">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-700 dark:text-zinc-300 tabular-nums">
                      {formatBRL(s.expensesWithoutCaixa)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-900 dark:text-white tabular-nums">
                      {formatBRL(s.totalExpenses)}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-semibold tabular-nums ${
                        s.balance >= 0
                          ? 'text-emerald-700 dark:text-[#4ade80]'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {formatBRL(s.balance, { showSign: true })}
                    </td>
                    <td className="py-3.5 px-5 text-right text-slate-600 dark:text-zinc-400 tabular-nums">
                      {formatBRL(s.vaTotal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
