export type ExpenseCategory =
  | 'EMPRÉSTIMOS'
  | 'CARTÕES'
  | 'CASA'
  | 'BOLETOS'
  | 'OUTROS';

export type VaPayer = 'LETÍCIA VA' | 'WANDERSON VA' | 'DINHEIRO';

export type NavSection =
  | 'resumo'
  | 'lancamentos'
  | 'caixa'
  | 'alimentacao'
  | 'anual';

export interface FinanceSettings {
  householdName: string;
  year: number;
  caixaTotal: number;
  caixaInstallments: number;
  caixaMonthlyRate: number; // % ao mês (0 = sem juros)
  caixaStartMonth: number; // 0 = Janeiro .. 11 = Dezembro
  caixaDueDay: number;
}

export interface MonthlyConfig {
  monthIndex: number; // 0..11
  year: number;
  salaryWanderson: number;
  salaryLeticia: number;
  extraIncome: number;
  vaLeticia: number;
  vaWanderson: number;
  caixaPaid: boolean;
}

export interface ExpenseItem {
  id: string;
  monthIndex: number; // 0..11
  category: ExpenseCategory;
  description: string;
  amount: number;
  dueDay: number;
  paid: boolean;
  seriesId: string;
  installmentCurrent: number; // 0 = fixa/avulsa, >= 1 = parcelada
  installmentTotal: number; // 0 = fixa/avulsa, >= 1 = parcelada
}

export interface VaPurchase {
  id: string;
  monthIndex: number; // 0..11
  store: string;
  amount: number;
  payer: VaPayer;
  date: string; // YYYY-MM-DD
  note: string;
}

export interface FinanceState {
  settings: FinanceSettings;
  months: MonthlyConfig[];
  expenses: ExpenseItem[];
  vaPurchases: VaPurchase[];
}

export interface CaixaInstallmentEntry {
  installmentNumber: number;
  monthIndex: number; // may exceed 11 if rolling into 2028
  year: number;
  displayMonthIndex: number; // 0..11
  amount: number;
  principal: number;
  interest: number;
  dueDay: number;
}

export interface CaixaScheduleSummary {
  entries: CaixaInstallmentEntry[];
  monthlyAmount: number;
  totalWithInterest: number;
  totalInterest: number;
  hasInterest: boolean;
  isWithin2027: boolean;
  overflowCount: number;
}

export interface MonthSummary {
  monthIndex: number;
  year: number;
  totalIncome: number;
  expensesWithoutCaixa: number;
  caixaEntry: CaixaInstallmentEntry | null;
  caixaAmount: number;
  caixaPaid: boolean;
  totalExpenses: number;
  balance: number;
  balanceIfCaixaFull: number;
  totalIfCaixaFull: number;
  totalPaid: number;
  totalPending: number;
  paidCount: number;
  totalBillCount: number;
  byCategory: Record<ExpenseCategory, number>;
  vaTotal: number;
  vaLeticia: number;
  vaWanderson: number;
  vaSpentLeticia: number;
  vaSpentWanderson: number;
  vaSpentCash: number;
  vaRemainingLeticia: number;
  vaRemainingWanderson: number;
  vaRemainingTotal: number;
}

export const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

export const MONTH_SHORT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
] as const;

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'EMPRÉSTIMOS',
  'CARTÕES',
  'CASA',
  'BOLETOS',
  'OUTROS',
];

export const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  EMPRÉSTIMOS: 'Empréstimos',
  CARTÕES: 'Cartões',
  CASA: 'Casa',
  BOLETOS: 'Boletos',
  OUTROS: 'Outros',
};

export function getMonthDocId(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}
