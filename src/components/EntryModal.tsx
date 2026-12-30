import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  ExpenseItem,
  MONTH_NAMES,
} from '../types/finance';

export interface ExpenseFormSubmit {
  id?: string;
  description: string;
  category: ExpenseCategory;
  amount: number;
  dueDay: number;
  paid: boolean;
  repeatMode: 'single' | 'recurring' | 'installments';
  installmentCurrent: number;
  installmentTotal: number;
}

interface EntryModalProps {
  open: boolean;
  monthIndex: number;
  year: number;
  editingExpense: ExpenseItem | null;
  onClose: () => void;
  onSubmit: (data: ExpenseFormSubmit) => void;
  onDelete?: (expenseId: string) => void;
}

export function EntryModal({
  open,
  monthIndex,
  year,
  editingExpense,
  onClose,
  onSubmit,
  onDelete,
}: EntryModalProps) {
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('BOLETOS');
  const [amount, setAmount] = useState('');
  const [dueDay, setDueDay] = useState('10');
  const [paid, setPaid] = useState(false);
  const [repeatMode, setRepeatMode] = useState<'single' | 'recurring' | 'installments'>('single');
  const [installmentCurrent, setInstallmentCurrent] = useState('1');
  const [installmentTotal, setInstallmentTotal] = useState('3');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingExpense) {
      setDescription(editingExpense.description);
      setCategory(editingExpense.category);
      setAmount(String(editingExpense.amount));
      setDueDay(String(editingExpense.dueDay));
      setPaid(editingExpense.paid);
      setRepeatMode(editingExpense.installmentTotal > 0 ? 'installments' : 'single');
      setInstallmentCurrent(String(editingExpense.installmentCurrent || 1));
      setInstallmentTotal(String(editingExpense.installmentTotal || 1));
    } else {
      setDescription('');
      setCategory('BOLETOS');
      setAmount('');
      setDueDay('10');
      setPaid(false);
      setRepeatMode('recurring');
      setInstallmentCurrent('1');
      setInstallmentTotal('3');
    }
  }, [open, editingExpense]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = description.trim();
    const numericAmount = Number(amount.replace(',', '.'));
    const numericDay = Number(dueDay);

    if (!trimmed) {
      setError('Informe a descrição da conta.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount < 0) {
      setError('Informe um valor válido.');
      return;
    }
    if (!Number.isFinite(numericDay) || numericDay < 1 || numericDay > 31) {
      setError('Informe um dia de vencimento entre 1 e 31.');
      return;
    }

    const instCur = Math.max(1, Number(installmentCurrent) || 1);
    const instTot = Math.max(instCur, Number(installmentTotal) || instCur);

    onSubmit({
      id: editingExpense?.id,
      description: trimmed,
      category,
      amount: Math.round(numericAmount * 100) / 100,
      dueDay: Math.round(numericDay),
      paid,
      repeatMode,
      installmentCurrent: repeatMode === 'installments' ? instCur : 0,
      installmentTotal: repeatMode === 'installments' ? instTot : 0,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-modal-title"
    >
      <div className="w-full max-w-md glass-card-light rounded-[28px] p-6 text-slate-900 dark:text-zinc-100 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 id="entry-modal-title" className="text-lg font-semibold leading-tight">
              {editingExpense ? 'Editar lançamento' : 'Novo lançamento'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              {MONTH_NAMES[monthIndex]} {year}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="w-9 h-9 rounded-full bg-slate-200/70 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/18 flex items-center justify-center text-slate-600 dark:text-zinc-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="exp-desc" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
              Descrição
            </label>
            <input
              id="exp-desc"
              type="text"
              maxLength={120}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex.: Farmácia, Nubank, Internet..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-white/8 border border-slate-200 dark:border-white/14 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/40"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="exp-cat" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Categoria
              </label>
              <select
                id="exp-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/14 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/40"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="exp-due" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Dia do vencimento
              </label>
              <input
                id="exp-due"
                type="number"
                min={1}
                max={31}
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-white/8 border border-slate-200 dark:border-white/14 text-slate-900 dark:text-white text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/40"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="exp-amount" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
              Valor (R$)
            </label>
            <input
              id="exp-amount"
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0,00"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-white/8 border border-slate-200 dark:border-white/14 text-slate-900 dark:text-white text-sm tabular-nums font-semibold focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/40"
            />
          </div>

          {!editingExpense && (
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Repetir nos próximos meses
              </span>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-200/70 dark:bg-white/10 rounded-xl">
                {[
                  { id: 'single', label: 'Só este mês' },
                  { id: 'recurring', label: 'Fixo até Dez' },
                  { id: 'installments', label: 'Parcelado' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRepeatMode(opt.id as 'single' | 'recurring' | 'installments')}
                    className={`py-2 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      repeatMode === opt.id
                        ? 'bg-white dark:bg-[#0A84FF] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {repeatMode === 'installments' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="inst-cur" className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                  Parcela atual
                </label>
                <input
                  id="inst-cur"
                  type="number"
                  min={1}
                  max={60}
                  value={installmentCurrent}
                  onChange={(e) => setInstallmentCurrent(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-white/8 border border-slate-200 dark:border-white/14 text-slate-900 dark:text-white text-sm tabular-nums"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="inst-tot" className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                  Total de parcelas
                </label>
                <input
                  id="inst-tot"
                  type="number"
                  min={1}
                  max={60}
                  value={installmentTotal}
                  onChange={(e) => setInstallmentTotal(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-white/8 border border-slate-200 dark:border-white/14 text-slate-900 dark:text-white text-sm tabular-nums"
                />
              </div>
            </div>
          )}

          <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-zinc-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={paid}
              onChange={(e) => setPaid(e.target.checked)}
              className="w-4 h-4 rounded accent-[#34C759]"
            />
            <span>Marcar como pago neste mês</span>
          </label>

          {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}

          <div className="flex items-center justify-between gap-3 pt-2">
            {editingExpense && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingExpense.id);
                  onClose();
                }}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
              >
                Excluir conta
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#0A84FF] hover:bg-[#0071E3] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
              >
                {editingExpense ? 'Salvar alterações' : 'Adicionar'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
