import { useMemo, useState } from 'react';
import {
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  ExpenseItem,
  FinanceState,
  MONTH_NAMES,
  MONTH_SHORT,
  MonthSummary,
  MonthlyConfig,
} from '../types/finance';
import {
  exportMonthCsv,
  formatBRL,
  formatDueDate,
} from '../lib/financeMath';
import { IosToggle } from './IosToggle';

interface LedgerViewProps {
  state: FinanceState;
  selectedMonth: number;
  summary: MonthSummary;
  categoryFilter: ExpenseCategory | 'ALL';
  onChangeCategoryFilter: (filter: ExpenseCategory | 'ALL') => void;
  onSelectMonth: (monthIndex: number) => void;
  onOpenNewExpense: () => void;
  onEditExpense: (expense: ExpenseItem) => void;
  onDeleteExpense: (expenseId: string) => void;
  onToggleExpensePaid: (expenseId: string) => void;
  onToggleCaixaPaid: () => void;
  onUpdateMonthField: (
    monthIndex: number,
    field: keyof Pick<
      MonthlyConfig,
      'salaryWanderson' | 'salaryLeticia' | 'extraIncome' | 'vaLeticia' | 'vaWanderson'
    >,
    value: number,
  ) => void;
  onNavigateToCaixa: () => void;
}

export function LedgerView({
  state,
  selectedMonth,
  summary,
  categoryFilter,
  onChangeCategoryFilter,
  onSelectMonth,
  onOpenNewExpense,
  onEditExpense,
  onDeleteExpense,
  onToggleExpensePaid,
  onToggleCaixaPaid,
  onUpdateMonthField,
  onNavigateToCaixa,
}: LedgerViewProps) {
  const [search, setSearch] = useState('');
  const [editingIncomeField, setEditingIncomeField] = useState<string | null>(null);
  const [draftIncomeValue, setDraftIncomeValue] = useState('');

  const monthConfig = state.months.find((m) => m.monthIndex === selectedMonth);

  const filteredExpenses = useMemo(() => {
    const query = search.trim().toLowerCase();
    return state.expenses
      .filter((e) => e.monthIndex === selectedMonth)
      .filter((e) => (categoryFilter === 'ALL' ? true : e.category === categoryFilter))
      .filter((e) =>
        query
          ? e.description.toLowerCase().includes(query) ||
            CATEGORY_LABELS[e.category].toLowerCase().includes(query)
          : true,
      )
      .sort((a, b) => a.dueDay - b.dueDay || a.category.localeCompare(b.category));
  }, [state.expenses, selectedMonth, categoryFilter, search]);

  const showCaixaRow =
    Boolean(summary.caixaEntry) &&
    (categoryFilter === 'ALL' || categoryFilter === 'CARTÕES') &&
    (!search.trim() || 'caixa'.includes(search.trim().toLowerCase()));

  const handleExportCsv = () => {
    const csv = exportMonthCsv(state, selectedMonth);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `financeiro-${MONTH_NAMES[selectedMonth].toLowerCase()}-${state.settings.year}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const startIncomeEdit = (field: string, currentVal: number) => {
    setEditingIncomeField(field);
    setDraftIncomeValue(String(currentVal));
  };

  const commitIncomeEdit = (
    field: keyof Pick<
      MonthlyConfig,
      'salaryWanderson' | 'salaryLeticia' | 'extraIncome' | 'vaLeticia' | 'vaWanderson'
    >,
  ) => {
    const numeric = Number(draftIncomeValue.replace(',', '.'));
    if (Number.isFinite(numeric) && numeric >= 0) {
      onUpdateMonthField(selectedMonth, field, Math.round(numeric * 100) / 100);
    }
    setEditingIncomeField(null);
  };

  const incomeFields: Array<{
    key: keyof Pick<
      MonthlyConfig,
      'salaryWanderson' | 'salaryLeticia' | 'extraIncome' | 'vaLeticia' | 'vaWanderson'
    >;
    label: string;
    hint: string;
    value: number;
  }> = [
    {
      key: 'salaryWanderson',
      label: 'Salário Wanderson',
      hint: 'Receita fixa',
      value: monthConfig?.salaryWanderson ?? 0,
    },
    {
      key: 'salaryLeticia',
      label: 'Salário Letícia',
      hint: 'Receita fixa',
      value: monthConfig?.salaryLeticia ?? 0,
    },
    {
      key: 'extraIncome',
      label: 'Renda Extra',
      hint: 'Opcional',
      value: monthConfig?.extraIncome ?? 0,
    },
    {
      key: 'vaLeticia',
      label: 'VA Letícia',
      hint: 'Alimentação',
      value: monthConfig?.vaLeticia ?? 0,
    },
    {
      key: 'vaWanderson',
      label: 'VA Wanderson',
      hint: 'Alimentação',
      value: monthConfig?.vaWanderson ?? 0,
    },
  ];

  const isPositive = summary.balance >= -0.005;

  return (
    <div className="flex flex-col gap-6">
      {/* Header row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-white tracking-tight">
            Planilha de {MONTH_NAMES[selectedMonth]} {state.settings.year}
          </h1>
          <p className="text-sm text-white/80 mt-1 tabular-nums">
            Receita {formatBRL(summary.totalIncome)} · Despesas {formatBRL(summary.totalExpenses)} ·{' '}
            <span className={isPositive ? 'text-emerald-200 font-semibold' : 'text-rose-200 font-semibold'}>
              Saldo {formatBRL(summary.balance, { showSign: true })}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-4 py-2.5 rounded-xl glass-pill-control text-white text-xs font-semibold hover:bg-white/25 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={onOpenNewExpense}
            className="px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-50 text-xs font-semibold shadow-sm transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
            Novo lançamento
          </button>
        </div>
      </div>

      {/* Month switcher */}
      <div className="flex items-center gap-1.5 overflow-x-auto glass-scroll pb-1">
        {MONTH_SHORT.map((label, idx) => {
          const active = idx === selectedMonth;
          return (
            <button
              key={label}
              type="button"
              onClick={() => onSelectMonth(idx)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white dark:bg-[#0A84FF] text-slate-900 dark:text-white shadow-xs'
                  : 'text-white/85 dark:text-zinc-400 hover:text-white hover:bg-white/15 dark:hover:bg-white/10'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Editable Income & VA Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {incomeFields.map((item) => {
          const isEditing = editingIncomeField === item.key;
          return (
            <div
              key={item.key}
              className="glass-card-light rounded-2xl p-4 flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 truncate">
                  {item.label}
                </span>
                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => startIncomeEdit(item.key, item.value)}
                    aria-label={`Editar ${item.label}`}
                    className="text-slate-400 dark:text-zinc-500 hover:text-[#0A84FF] dark:hover:text-[#64b5ff] cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                )}
              </div>

              {isEditing ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    inputMode="decimal"
                    autoFocus
                    aria-label={`Novo valor para ${item.label}`}
                    value={draftIncomeValue}
                    onChange={(e) => setDraftIncomeValue(e.target.value)}
                    onBlur={() => commitIncomeEdit(item.key)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitIncomeEdit(item.key);
                      if (e.key === 'Escape') setEditingIncomeField(null);
                    }}
                    className="w-full px-2 py-1 rounded-lg border border-[#0A84FF] bg-white dark:bg-zinc-900 text-slate-900 dark:text-white text-sm font-semibold tabular-nums focus:outline-none"
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => startIncomeEdit(item.key, item.value)}
                  className="text-left text-base font-semibold text-slate-900 dark:text-white tabular-nums hover:text-[#0A84FF] dark:hover:text-[#64b5ff] transition-colors cursor-pointer"
                >
                  {formatBRL(item.value)}
                </button>
              )}
              <span className="text-[10px] text-slate-400 dark:text-zinc-500">{item.hint}</span>
            </div>
          );
        })}
      </div>

      {/* Filter Toolbar + Frosted Spreadsheet Card */}
      <div className="glass-card-light rounded-[26px] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200/75 dark:border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            <button
              type="button"
              onClick={() => onChangeCategoryFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === 'ALL'
                  ? 'bg-slate-900 dark:bg-[#0A84FF] text-white'
                  : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-200/70 dark:hover:bg-white/10 hover:dark:text-white'
              }`}
            >
              Todos
            </button>
            {EXPENSE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onChangeCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-slate-900 dark:bg-[#0A84FF] text-white'
                    : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-200/70 dark:hover:bg-white/10 hover:dark:text-white'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-64 shrink-0">
            <Search className="w-4 h-4 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar conta..."
              aria-label="Buscar conta na planilha"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100/90 dark:bg-white/8 border border-slate-200/70 dark:border-white/12 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/40"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[660px]">
            <thead>
              <tr className="border-b border-slate-200/70 dark:border-white/10 text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                <th className="py-3 px-5">Descrição</th>
                <th className="py-3 px-4">Categoria</th>
                <th className="py-3 px-4">Vencimento</th>
                <th className="py-3 px-4 text-right">Valor</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-white/8 text-sm">
              {showCaixaRow && summary.caixaEntry && (
                <tr className="bg-[#0A84FF]/6 dark:bg-[#0A84FF]/14 hover:bg-[#0A84FF]/10 dark:hover:bg-[#0A84FF]/20 transition-colors">
                  <td className="py-3.5 px-5 font-semibold text-slate-900 dark:text-white">
                    Caixa
                    <span className="ml-2 text-xs font-medium text-[#0A84FF] dark:text-[#64b5ff]">
                      {state.settings.caixaInstallments > 1
                        ? `Parcela ${summary.caixaEntry.installmentNumber}/${state.settings.caixaInstallments}`
                        : 'À vista'}
                      {' · '}Total {formatBRL(state.settings.caixaTotal)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-zinc-300">Cartões</td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-zinc-300 tabular-nums">
                    {formatDueDate(summary.caixaEntry.dueDay, selectedMonth, state.settings.year)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-semibold text-slate-900 dark:text-white tabular-nums">
                    {formatBRL(summary.caixaAmount)}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-center gap-2">
                      <IosToggle
                        checked={summary.caixaPaid}
                        onChange={onToggleCaixaPaid}
                        label="Marcar Caixa como paga"
                        size="sm"
                      />
                      <span className="text-xs font-medium text-slate-600 dark:text-zinc-300 w-14 text-left">
                        {summary.caixaPaid ? 'Pago' : 'Pendente'}
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={onNavigateToCaixa}
                      className="text-xs font-semibold text-[#0A84FF] dark:text-[#64b5ff] hover:text-[#0066D6] dark:hover:text-[#93cbff] whitespace-nowrap cursor-pointer"
                    >
                      Ajustar parcelas
                    </button>
                  </td>
                </tr>
              )}

              {filteredExpenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-100/70 dark:hover:bg-white/6 transition-colors">
                  <td className="py-3.5 px-5">
                    <div className="flex items-baseline gap-2">
                      <span
                        className={`font-medium ${
                          exp.paid
                            ? 'text-slate-400 dark:text-zinc-500 line-through'
                            : 'text-slate-900 dark:text-zinc-100'
                        }`}
                      >
                        {exp.description}
                      </span>
                      {exp.installmentTotal > 0 && (
                        <span className="text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                          {exp.installmentCurrent}/{exp.installmentTotal}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-zinc-400">
                    {CATEGORY_LABELS[exp.category]}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-zinc-400 tabular-nums">
                    {formatDueDate(exp.dueDay, selectedMonth, state.settings.year)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-semibold text-slate-900 dark:text-white tabular-nums">
                    {formatBRL(exp.amount)}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-center gap-2">
                      <IosToggle
                        checked={exp.paid}
                        onChange={() => onToggleExpensePaid(exp.id)}
                        label={`Marcar ${exp.description} como pago`}
                        size="sm"
                      />
                      <span className="text-xs font-medium text-slate-600 dark:text-zinc-300 w-14 text-left">
                        {exp.paid ? 'Pago' : 'Pendente'}
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 px-5">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEditExpense(exp)}
                        aria-label={`Editar ${exp.description}`}
                        className="w-8 h-8 rounded-lg hover:bg-slate-200/80 dark:hover:bg-white/12 text-slate-600 dark:text-zinc-300 flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(exp.id)}
                        aria-label={`Excluir ${exp.description}`}
                        className="w-8 h-8 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredExpenses.length === 0 && !showCaixaRow && (
                <tr>
                  <td colSpan={6} className="py-10 px-5 text-center text-sm text-slate-500 dark:text-zinc-400">
                    Nenhum lançamento encontrado para este filtro.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-300/70 dark:border-white/12 bg-slate-100/70 dark:bg-white/6 text-sm font-semibold text-slate-900 dark:text-white">
                <td className="py-3.5 px-5" colSpan={3}>
                  Total do mês ({summary.paidCount}/{summary.totalBillCount} contas pagas)
                </td>
                <td className="py-3.5 px-4 text-right tabular-nums">
                  {formatBRL(summary.totalExpenses)}
                </td>
                <td className="py-3.5 px-4 text-center text-xs tabular-nums text-slate-600 dark:text-zinc-400">
                  Falta {formatBRL(summary.totalPending)}
                </td>
                <td className="py-3.5 px-5 text-right tabular-nums">
                  <span
                    className={
                      isPositive
                        ? 'text-emerald-700 dark:text-[#4ade80]'
                        : 'text-rose-700 dark:text-rose-400'
                    }
                  >
                    {formatBRL(summary.balance, { showSign: true })}
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
