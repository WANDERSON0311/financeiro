import {
  ArrowDownRight,
  ArrowUpRight,
  CreditCard,
  Home,
  Plus,
  Receipt,
  ShoppingBasket,
  SlidersHorizontal,
  Wallet,
} from 'lucide-react';
import {
  ExpenseCategory,
  ExpenseItem,
  FinanceState,
  MONTH_NAMES,
  MONTH_SHORT,
  MonthSummary,
  NavSection,
} from '../types/finance';
import {
  calculateCaixaSchedule,
  formatBRL,
  formatDueDate,
} from '../lib/financeMath';
import { IosToggle } from './IosToggle';

interface OverviewViewProps {
  state: FinanceState;
  selectedMonth: number;
  summary: MonthSummary;
  onSelectMonth: (monthIndex: number) => void;
  onNavigate: (section: NavSection, categoryFilter?: ExpenseCategory | 'ALL') => void;
  onOpenNewExpense: () => void;
  onToggleExpensePaid: (expenseId: string) => void;
  onToggleCaixaPaid: () => void;
  onUpdateCaixaInstallments: (installments: number) => void;
  onUpdateCaixaRate: (rate: number) => void;
  onUpdateMonthVa: (person: 'leticia' | 'wanderson', delta: number) => void;
  onEditExpense: (expense: ExpenseItem) => void;
}

export function OverviewView({
  state,
  selectedMonth,
  summary,
  onSelectMonth,
  onNavigate,
  onOpenNewExpense,
  onToggleExpensePaid,
  onToggleCaixaPaid,
  onUpdateCaixaInstallments,
  onUpdateCaixaRate,
  onUpdateMonthVa,
  onEditExpense,
}: OverviewViewProps) {
  const schedule = calculateCaixaSchedule(state.settings);
  const monthExpenses = state.expenses.filter((e) => e.monthIndex === selectedMonth);
  const isPositive = summary.balance >= -0.005;
  const incomeCoveragePct =
    summary.totalIncome > 0
      ? Math.min(100, Math.round((summary.totalExpenses / summary.totalIncome) * 100))
      : 0;

  // Priority bills for the right glass quick-switch grid (exact counterpart to the Light panel in reference)
  const priorityExpenses = [...monthExpenses]
    .sort((a, b) => a.dueDay - b.dueDay || b.amount - a.amount)
    .slice(0, 4);

  const caixaEndMonthIdx = Math.min(
    11,
    state.settings.caixaStartMonth + state.settings.caixaInstallments - 1,
  );

  const filterChips: Array<{
    label: string;
    targetSection: NavSection;
    category?: ExpenseCategory | 'ALL';
  }> = [
    { label: 'Todos', targetSection: 'lancamentos', category: 'ALL' },
    { label: 'Empréstimos', targetSection: 'lancamentos', category: 'EMPRÉSTIMOS' },
    { label: 'Cartões', targetSection: 'lancamentos', category: 'CARTÕES' },
    { label: 'Casa', targetSection: 'lancamentos', category: 'CASA' },
    { label: 'Boletos', targetSection: 'lancamentos', category: 'BOLETOS' },
    { label: 'Alimentação VA', targetSection: 'alimentacao' },
  ];

  const paidPct =
    summary.totalBillCount > 0
      ? Math.round((summary.paidCount / summary.totalBillCount) * 100)
      : 0;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 xl:gap-8 items-start">
      {/* LEFT MAIN WORKSPACE (matching reference screenshot greeting + filter row + 2x3 bento cards) */}
      <div className="xl:col-span-7 flex flex-col gap-6 min-w-0">
        {/* Quiet top context metrics line */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[13px] text-white/92">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap">
              <ArrowUpRight className="w-3.5 h-3.5 text-[#7ef29d]" />
              Receita {formatBRL(summary.totalIncome)}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap">
              <ArrowDownRight className="w-3.5 h-3.5 text-rose-200" />
              Despesas {formatBRL(summary.totalExpenses)}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap">
              VA {formatBRL(summary.vaTotal)}
            </span>
          </div>
          <span className="text-white/85 font-medium tabular-nums whitespace-nowrap">
            {summary.paidCount}/{summary.totalBillCount} pagas · {MONTH_NAMES[selectedMonth]} {state.settings.year}
          </span>
        </div>

        {/* Greeting headline */}
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[clamp(1.9rem,3.4vw,2.85rem)] font-semibold leading-[1.12] tracking-tight text-white [text-wrap:balance]">
            Olá, {state.settings.householdName}.
            <br />
            <span className="text-white/88 font-medium">
              {isPositive
                ? `Mês no azul com ${formatBRL(summary.balance)}.`
                : `Ajuste ${MONTH_NAMES[selectedMonth]}: faltam ${formatBRL(Math.abs(summary.balance))}.`}
            </span>
          </h1>
        </div>

        {/* Month Selector Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto glass-scroll pb-1 -mx-1 px-1">
          {MONTH_SHORT.map((label, idx) => {
            const active = idx === selectedMonth;
            return (
              <button
                key={label}
                type="button"
                onClick={() => onSelectMonth(idx)}
                aria-pressed={active}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  active
                    ? 'bg-white dark:bg-[#0A84FF] text-slate-900 dark:text-white shadow-sm'
                    : 'text-white/85 dark:text-zinc-400 hover:text-white hover:bg-white/15 dark:hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Interactive Category Row with circular '+' button (exact reference motif) */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onOpenNewExpense}
            aria-label="Novo lançamento"
            title="Adicionar novo lançamento"
            className="w-10 h-10 rounded-full bg-white dark:bg-[#0A84FF] text-slate-900 dark:text-white shadow-[0_6px_18px_-6px_rgba(15,23,42,0.35)] hover:scale-105 transition-transform flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Plus className="w-5 h-5" strokeWidth={2.5} />
          </button>

          {filterChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => onNavigate(chip.targetSection, chip.category)}
              className="px-4 py-2 rounded-full glass-pill-control text-white/92 dark:text-zinc-200 hover:bg-white/28 dark:hover:bg-white/14 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* 2x3 Frosted Bento Glass Widget Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
          {/* Card 1: Saldo do Mês (subtle amber/rose/emerald corner tint in dark mode) */}
          <div
            className={`glass-card-light ${
              !isPositive
                ? 'dark-tint-rose'
                : incomeCoveragePct >= 92
                  ? 'dark-tint-amber'
                  : 'dark-tint-emerald'
            } rounded-[24px] p-5 flex flex-col justify-between gap-4 min-h-[198px]`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="w-9 h-9 rounded-xl bg-slate-900/6 dark:bg-white/10 flex items-center justify-center text-slate-700 dark:text-zinc-200">
                <Wallet className="w-4.5 h-4.5" />
              </div>
              <span
                className={`text-xs font-semibold tabular-nums ${
                  isPositive
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {incomeCoveragePct}% da renda
              </span>
            </div>

            <div className="space-y-2.5">
              <div className="h-3 w-full rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    !isPositive
                      ? 'bg-gradient-to-r from-[#FF9F0A] to-[#FF453A]'
                      : incomeCoveragePct >= 92
                        ? 'bg-gradient-to-r from-[#0A84FF] to-[#FF9F0A]'
                        : 'bg-gradient-to-r from-[#0A84FF] to-[#30D158]'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(8, incomeCoveragePct))}%` }}
                />
              </div>
              <div className="text-[22px] font-semibold tracking-tight text-slate-900 dark:text-white tabular-nums leading-none">
                {formatBRL(summary.balance, { showSign: true })}
              </div>
            </div>

            <div className="flex items-end justify-between gap-2 pt-1">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-zinc-100 leading-tight">
                  Saldo livre
                </p>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                  Pago {formatBRL(summary.totalPaid)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('lancamentos', 'ALL')}
                className="text-xs font-semibold text-[#0A84FF] dark:text-[#64b5ff] hover:text-[#0066D6] dark:hover:text-[#8ecaff] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ver planilha
              </button>
            </div>
          </div>

          {/* Card 2: Alimentação VA (subtle emerald glow in dark mode) */}
          <div className="glass-card-light dark-tint-emerald rounded-[24px] p-5 flex flex-col justify-between gap-4 min-h-[198px]">
            <div className="flex items-center justify-between gap-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/12 dark:bg-[#30D158]/20 flex items-center justify-center text-emerald-700 dark:text-[#4ade80]">
                <ShoppingBasket className="w-4.5 h-4.5" />
              </div>
              <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                Compras mensais
              </span>
            </div>

            <div className="bg-slate-100/80 dark:bg-white/8 rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2 border border-transparent dark:border-white/8">
              <button
                type="button"
                onClick={() => onUpdateMonthVa('wanderson', -20)}
                aria-label="Diminuir VA Wanderson em R$ 20"
                className="w-7 h-7 rounded-full bg-white dark:bg-white/14 text-slate-700 dark:text-white shadow-xs hover:bg-slate-50 dark:hover:bg-white/22 flex items-center justify-center text-base font-medium cursor-pointer shrink-0"
              >
                −
              </button>
              <div className="text-center min-w-0">
                <div className="text-[19px] font-semibold text-slate-900 dark:text-white tabular-nums leading-tight">
                  {formatBRL(summary.vaRemainingTotal)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">disponível</div>
              </div>
              <button
                type="button"
                onClick={() => onUpdateMonthVa('wanderson', 20)}
                aria-label="Aumentar VA Wanderson em R$ 20"
                className="w-7 h-7 rounded-full bg-white dark:bg-white/14 text-slate-700 dark:text-white shadow-xs hover:bg-slate-50 dark:hover:bg-white/22 flex items-center justify-center text-base font-medium cursor-pointer shrink-0"
              >
                +
              </button>
            </div>

            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-zinc-100 leading-tight">
                  Alimentação (VA)
                </p>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                  L {formatBRL(summary.vaLeticia)} · W {formatBRL(summary.vaWanderson)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('alimentacao')}
                className="text-xs font-semibold text-emerald-700 dark:text-[#4ade80] hover:text-emerald-800 dark:hover:text-[#6ee7a0] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Abrir
              </button>
            </div>
          </div>

          {/* Card 3: CAIXA PARCELAMENTO (vivid iOS Blue focal tile) */}
          <div className="glass-card-blue rounded-[24px] p-5 flex flex-col justify-between gap-4 min-h-[198px] text-white">
            <div className="flex items-start justify-between gap-2">
              <div className="w-9 h-9 rounded-xl bg-white/18 flex items-center justify-center text-white">
                <CreditCard className="w-4.5 h-4.5" />
              </div>
              <span className="text-xs font-semibold text-white/90 tabular-nums">
                {summary.caixaEntry
                  ? `${summary.caixaEntry.installmentNumber}/${state.settings.caixaInstallments}`
                  : `${state.settings.caixaInstallments}x`}
              </span>
            </div>

            <div>
              <p className="text-xs text-white/80 font-medium">
                Total {formatBRL(state.settings.caixaTotal)}
                {schedule.hasInterest
                  ? ` · ${state.settings.caixaMonthlyRate.toFixed(1)}% a.m.`
                  : ' · sem juros'}
              </p>
              <div className="text-[24px] font-semibold tracking-tight text-white tabular-nums mt-1 leading-tight">
                {summary.caixaEntry ? formatBRL(summary.caixaAmount) : 'Quitado'}
              </div>
              <p className="text-[11px] text-white/80 mt-1 tabular-nums">
                {summary.caixaEntry
                  ? `Vence ${formatDueDate(summary.caixaEntry.dueDay, selectedMonth, state.settings.year)}`
                  : `Plano encerrado em ${MONTH_SHORT[caixaEndMonthIdx]}`}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('caixa')}
                className="text-xs font-semibold text-white underline underline-offset-4 decoration-white/50 hover:decoration-white whitespace-nowrap cursor-pointer"
              >
                Ver parcelas
              </button>
              {summary.caixaEntry && (
                <IosToggle
                  checked={summary.caixaPaid}
                  onChange={onToggleCaixaPaid}
                  label="Marcar parcela da Caixa como paga"
                  size="sm"
                  tone="dark"
                />
              )}
            </div>
          </div>

          {/* Card 4: Cartões (subtle violet tint in dark mode) */}
          <button
            type="button"
            onClick={() => onNavigate('lancamentos', 'CARTÕES')}
            className="glass-card-light-interactive dark-tint-violet rounded-[24px] p-5 flex flex-col justify-between gap-4 text-left min-h-[176px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                Picpay · Neon · Nubank
              </span>
              <CreditCard className="w-4 h-4 text-[#0A84FF] dark:text-[#a5b4fc] shrink-0" />
            </div>
            <div>
              <div className="text-[22px] font-semibold text-slate-900 dark:text-white tabular-nums leading-tight">
                {formatBRL(summary.byCategory.CARTÕES)}
              </div>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 tabular-nums">
                Inclui parcela da Caixa ({formatBRL(summary.caixaAmount)})
              </p>
            </div>
            <div className="flex items-center justify-between w-full">
              <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                Cartões
              </span>
              <span className="text-xs font-medium text-[#0A84FF] dark:text-[#a5b4fc]">
                Filtrar →
              </span>
            </div>
          </button>

          {/* Card 5: Casa */}
          <button
            type="button"
            onClick={() => onNavigate('lancamentos', 'CASA')}
            className="glass-card-light-interactive dark-tint-emerald rounded-[24px] overflow-hidden flex flex-col justify-between text-left min-h-[176px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <div
              className={`px-5 py-2.5 text-xs font-semibold text-white flex items-center justify-between ${
                paidPct === 100
                  ? 'bg-[#34C759] dark:bg-[#22c55e]/28 dark:text-[#86efac] dark:border-b dark:border-[#30D158]/25'
                  : 'bg-[#2fa85e] dark:bg-[#30D158]/20 dark:text-[#86efac] dark:border-b dark:border-[#30D158]/20'
              }`}
            >
              <span>Despesas da Casa</span>
              <Home className="w-3.5 h-3.5" />
            </div>
            <div className="p-5 pt-4 flex flex-col justify-between flex-1 gap-3">
              <div>
                <div className="text-[22px] font-semibold text-slate-900 dark:text-white tabular-nums leading-tight">
                  {formatBRL(summary.byCategory.CASA)}
                </div>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                  Aluguel · Energia · Internet
                </p>
              </div>
              <div className="flex items-center justify-between w-full">
                <span className="text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                  {paidPct}% do mês pago
                </span>
                <span className="text-xs font-semibold text-emerald-700 dark:text-[#4ade80]">
                  Ver →
                </span>
              </div>
            </div>
          </button>

          {/* Card 6: Boletos & Empréstimos (subtle warm amber tint in dark mode) */}
          <button
            type="button"
            onClick={() => onNavigate('lancamentos', 'BOLETOS')}
            className="glass-card-light-interactive dark-tint-amber rounded-[24px] p-5 flex flex-col justify-between gap-4 text-left min-h-[176px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                Fixos e parcelas
              </span>
              <Receipt className="w-4 h-4 text-amber-600 dark:text-[#fbbf24] shrink-0" />
            </div>
            <div>
              <div className="text-[22px] font-semibold text-slate-900 dark:text-white tabular-nums leading-tight">
                {formatBRL(summary.byCategory.BOLETOS + summary.byCategory.EMPRÉSTIMOS)}
              </div>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 tabular-nums">
                Boletos {formatBRL(summary.byCategory.BOLETOS)} · Emp.{' '}
                {formatBRL(summary.byCategory.EMPRÉSTIMOS)}
              </p>
            </div>
            <div className="flex items-center justify-between w-full">
              <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                Boletos &amp; Emp.
              </span>
              <span className="text-xs font-medium text-amber-700 dark:text-[#fbbf24]">
                Ver →
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* RIGHT FROSTED INSPECTOR PANEL (matching the 'Light' glass panel in reference screenshot) */}
      <aside className="xl:col-span-5 flex flex-col gap-5 min-w-0">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-white tracking-tight flex items-center gap-2.5">
            <SlidersHorizontal className="w-5 h-5 text-white/85" />
            Simulador Caixa
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('caixa')}
            className="text-xs font-semibold text-white/85 hover:text-white cursor-pointer"
          >
            Detalhes completos →
          </button>
        </div>

        {/* Caixa interactive slider card */}
        <div className="glass-card-frost dark-tint-blue rounded-[26px] p-5 flex flex-col gap-5 text-white">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-white">
                Parcelamento de {formatBRL(state.settings.caixaTotal)}
              </p>
              <p className="text-xs text-white/78 mt-0.5 tabular-nums">
                {state.settings.caixaInstallments === 1
                  ? 'À vista em Janeiro (valor integral da planilha)'
                  : `${state.settings.caixaInstallments}x a partir de ${MONTH_SHORT[state.settings.caixaStartMonth]} ${state.settings.year}`}
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-xl font-semibold tabular-nums leading-tight">
                {formatBRL(schedule.monthlyAmount)}
              </div>
              <div className="text-[11px] text-white/75">/mês</div>
            </div>
          </div>

          {/* Installments slider */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs text-white/85">
              <label htmlFor="caixa-installments-slider" className="font-medium">
                Número de parcelas
              </label>
              <span className="font-semibold tabular-nums">
                {state.settings.caixaInstallments}x
              </span>
            </div>
            <input
              id="caixa-installments-slider"
              type="range"
              min={1}
              max={12}
              step={1}
              value={state.settings.caixaInstallments}
              onChange={(e) => onUpdateCaixaInstallments(Number(e.target.value))}
              className="ios-slider w-full"
              style={{
                background: `linear-gradient(to right, #0A84FF 0%, #5AC8FA ${
                  ((state.settings.caixaInstallments - 1) / 11) * 100
                }%, rgba(255,255,255,0.22) ${
                  ((state.settings.caixaInstallments - 1) / 11) * 100
                }%)`,
              }}
            />
            <div className="flex items-center justify-between text-[11px] text-white/70 tabular-nums px-0.5">
              <span>1x (cheio)</span>
              <span>4x</span>
              <span>6x</span>
              <span>9x</span>
              <span>12x</span>
            </div>
          </div>

          {/* Monthly interest slider */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs text-white/85">
              <label htmlFor="caixa-rate-slider" className="font-medium">
                Juros ao mês (Tabela Price)
              </label>
              <span className="font-semibold tabular-nums">
                {state.settings.caixaMonthlyRate === 0
                  ? '0% sem juros'
                  : `${state.settings.caixaMonthlyRate.toFixed(1)}% a.m.`}
              </span>
            </div>
            <input
              id="caixa-rate-slider"
              type="range"
              min={0}
              max={15}
              step={0.5}
              value={state.settings.caixaMonthlyRate}
              onChange={(e) => onUpdateCaixaRate(Number(e.target.value))}
              className="ios-slider-light w-full"
              style={{
                background: `linear-gradient(to right, #FF9F0A 0%, #ffd07b ${
                  (state.settings.caixaMonthlyRate / 15) * 100
                }%, rgba(255,255,255,0.24) ${(state.settings.caixaMonthlyRate / 15) * 100}%)`,
              }}
            />
          </div>

          {/* Clear comparison with original spreadsheet full value */}
          <div className="pt-3 border-t border-white/18 flex flex-wrap items-center justify-between gap-2 text-xs text-white/85 tabular-nums">
            <span>
              Total c/ juros: <strong className="text-white">{formatBRL(schedule.totalWithInterest)}</strong>
            </span>
            {selectedMonth === state.settings.caixaStartMonth && (
              <span>
                Sem parcelar (1x):{' '}
                <strong className="text-rose-200">{formatBRL(summary.balanceIfCaixaFull)}</strong>
              </span>
            )}
          </div>
          {!schedule.isWithin2027 && (
            <p className="text-[11px] text-amber-100 leading-snug">
              Atenção: {schedule.overflowCount} parcela(s) avançam para 2028 e não aparecem nos totais de 2027.
            </p>
          )}
        </div>

        {/* 2x2 Quick Toggle Bills Grid (matching Left/Right Spotlight frosted cards in reference) */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white/95">
              Contas prioritárias de {MONTH_NAMES[selectedMonth]}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('lancamentos', 'ALL')}
              className="text-xs text-white/80 hover:text-white cursor-pointer"
            >
              Ver todas ({monthExpenses.length})
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {priorityExpenses.map((exp) => (
              <div
                key={exp.id}
                className="glass-card-frost rounded-[22px] p-4 flex flex-col justify-between gap-4 text-white hover:bg-white/22 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onEditExpense(exp)}
                    className="min-w-0 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-md"
                  >
                    <p className="text-sm font-semibold truncate">{exp.description}</p>
                    <p className="text-[11px] text-white/78 mt-0.5 tabular-nums">
                      {exp.paid ? 'Pago' : 'Pendente'} · vence {String(exp.dueDay).padStart(2, '0')}/
                      {String(selectedMonth + 1).padStart(2, '0')}
                    </p>
                  </button>
                  <IosToggle
                    checked={exp.paid}
                    onChange={() => onToggleExpensePaid(exp.id)}
                    label={`Marcar ${exp.description} como pago`}
                    size="sm"
                    tone="dark"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onEditExpense(exp)}
                  className="text-left text-lg font-semibold tabular-nums leading-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-md"
                >
                  {formatBRL(exp.amount)}
                </button>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
