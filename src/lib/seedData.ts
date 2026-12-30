import { ExpenseCategory, ExpenseItem, FinanceState, MonthlyConfig } from '../types/finance';

interface TemplateBill {
  seriesId: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  dueDay: number;
  startInstallment?: number; // e.g., C&A starts at 2 in Jan
  totalInstallments?: number; // e.g., C&A ends at 4 in Mar
}

/**
 * Dados exatos extraídos da planilha Financeiro_2027_c1655d89
 * (Caixa R$ 3.500,00 é gerenciada pelo simulador de parcelamento 1x-12x)
 */
const BASE_TEMPLATE_BILLS: TemplateBill[] = [
  {
    seriesId: 'meu-tudo',
    category: 'EMPRÉSTIMOS',
    description: 'Meu tudo',
    amount: 587.05,
    dueDay: 10,
  },
  {
    seriesId: 'nubank-leticia',
    category: 'CARTÕES',
    description: 'Nubank - Letícia',
    amount: 356.81,
    dueDay: 15,
  },
  {
    seriesId: 'nubank-wanderson',
    category: 'CARTÕES',
    description: 'Nubank - Wanderson',
    amount: 295.32,
    dueDay: 15,
  },
  {
    seriesId: 'picpay',
    category: 'CARTÕES',
    description: 'Picpay',
    amount: 1899.0,
    dueDay: 10,
  },
  {
    // Planilha original indicava 11/11/2027; ajustado para dia 11 mensal
    seriesId: 'neon',
    category: 'CARTÕES',
    description: 'Neon',
    amount: 398.0,
    dueDay: 11,
  },
  {
    seriesId: 'aluguel',
    category: 'CASA',
    description: 'Aluguel',
    amount: 700.0,
    dueDay: 25,
  },
  {
    seriesId: 'energia',
    category: 'CASA',
    description: 'Energia',
    amount: 130.0,
    dueDay: 26,
  },
  {
    seriesId: 'internet',
    category: 'CASA',
    description: 'Internet',
    amount: 71.0,
    dueDay: 27,
  },
  {
    // C&A 2/4 em Janeiro -> 3/4 Fevereiro -> 4/4 Março (encerrado em Abril)
    seriesId: 'cea',
    category: 'BOLETOS',
    description: 'C&A',
    amount: 96.0,
    dueDay: 26,
    startInstallment: 2,
    totalInstallments: 4,
  },
  {
    seriesId: 'fluvia',
    category: 'BOLETOS',
    description: 'Flúvia',
    amount: 100.0,
    dueDay: 25,
  },
  {
    seriesId: 'renner',
    category: 'BOLETOS',
    description: 'Renner',
    amount: 179.0,
    dueDay: 25,
  },
  {
    seriesId: 'faculdade-wyden',
    category: 'BOLETOS',
    description: 'Faculdade Wyden',
    amount: 79.0,
    dueDay: 10,
  },
  {
    seriesId: 'iphone',
    category: 'BOLETOS',
    description: 'Iphone',
    amount: 290.0,
    dueDay: 10,
  },
  {
    seriesId: 'thais-personal',
    category: 'BOLETOS',
    description: 'Thaís Personal',
    amount: 60.0,
    dueDay: 10,
  },
  {
    seriesId: '99food',
    category: 'BOLETOS',
    description: '99food',
    amount: 380.0,
    dueDay: 10,
  },
];

export function createSeedFinanceState(): FinanceState {
  const year = 2027;

  const months: MonthlyConfig[] = Array.from({ length: 12 }, (_, monthIndex) => ({
    monthIndex,
    year,
    salaryWanderson: 4156.0,
    salaryLeticia: 2087.05,
    extraIncome: 0,
    vaLeticia: 282.0,
    vaWanderson: 350.0,
    caixaPaid: false,
  }));

  const expenses: ExpenseItem[] = [];

  for (let monthIndex = 0; monthIndex < 12; monthIndex++) {
    for (const bill of BASE_TEMPLATE_BILLS) {
      if (bill.startInstallment && bill.totalInstallments) {
        const current = bill.startInstallment + monthIndex;
        if (current > bill.totalInstallments) {
          continue; // Parcelamento já encerrado
        }
        expenses.push({
          id: `${bill.seriesId}-m${String(monthIndex + 1).padStart(2, '0')}`,
          monthIndex,
          category: bill.category,
          description: bill.description,
          amount: bill.amount,
          dueDay: bill.dueDay,
          paid: false,
          seriesId: bill.seriesId,
          installmentCurrent: current,
          installmentTotal: bill.totalInstallments,
        });
      } else {
        expenses.push({
          id: `${bill.seriesId}-m${String(monthIndex + 1).padStart(2, '0')}`,
          monthIndex,
          category: bill.category,
          description: bill.description,
          amount: bill.amount,
          dueDay: bill.dueDay,
          paid: false,
          seriesId: bill.seriesId,
          installmentCurrent: 0,
          installmentTotal: 0,
        });
      }
    }
  }

  return {
    settings: {
      householdName: 'Wanderson & Letícia',
      year,
      caixaTotal: 3500.0,
      caixaInstallments: 6, // Começa claramente parcelado em 6x de R$ 583,33 (ajustável de 1x a 12x)
      caixaMonthlyRate: 0, // Sem juros inicialmente (ajustável na barra)
      caixaStartMonth: 0, // Janeiro 2027
      caixaDueDay: 26,
    },
    months,
    expenses,
    vaPurchases: [],
  };
}
