import {
  CaixaInstallmentEntry,
  CaixaScheduleSummary,
  ExpenseCategory,
  FinanceSettings,
  FinanceState,
  MONTH_NAMES,
  MonthSummary,
} from '../types/finance';

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatBRL(value: number, options?: { showSign?: boolean }): string {
  const safe = Math.abs(value) < 0.005 ? 0 : value;
  const formatted = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(safe));

  if (safe < 0) return `-${formatted}`;
  if (options?.showSign && safe > 0) return `+${formatted}`;
  return formatted;
}

export function formatBRLCompact(value: number): string {
  const abs = Math.abs(value);
  const sign = value < -0.005 ? '-' : '';
  if (abs >= 1000) {
    return `${sign}R$ ${(abs / 1000).toFixed(1).replace('.', ',')}k`;
  }
  return formatBRL(value);
}

export function formatDueDate(day: number, monthIndex: number, year: number): string {
  const dd = String(Math.max(1, Math.min(31, Math.round(day)))).padStart(2, '0');
  const mm = String(monthIndex + 1).padStart(2, '0');
  return `${dd}/${mm}/${year}`;
}

export function calculateCaixaSchedule(settings: FinanceSettings): CaixaScheduleSummary {
  const total = Math.max(0, roundCurrency(settings.caixaTotal));
  const n = Math.max(1, Math.min(24, Math.round(settings.caixaInstallments)));
  const monthlyRatePct = Math.max(0, settings.caixaMonthlyRate);
  const i = monthlyRatePct / 100;
  const startMonth = Math.max(0, Math.min(11, Math.round(settings.caixaStartMonth)));
  const baseYear = settings.year;

  const entries: CaixaInstallmentEntry[] = [];

  if (total === 0) {
    return {
      entries: [],
      monthlyAmount: 0,
      totalWithInterest: 0,
      totalInterest: 0,
      hasInterest: false,
      isWithin2027: true,
      overflowCount: 0,
    };
  }

  if (i === 0 || n === 1) {
    const basePart = Math.floor((total / n) * 100) / 100;
    let accumulated = 0;

    for (let idx = 0; idx < n; idx++) {
      const isLast = idx === n - 1;
      const amount = isLast ? roundCurrency(total - accumulated) : basePart;
      accumulated = roundCurrency(accumulated + amount);

      const rawMonth = startMonth + idx;
      const year = baseYear + Math.floor(rawMonth / 12);
      const displayMonthIndex = rawMonth % 12;

      entries.push({
        installmentNumber: idx + 1,
        monthIndex: rawMonth,
        year,
        displayMonthIndex,
        amount,
        principal: amount,
        interest: 0,
        dueDay: settings.caixaDueDay,
      });
    }

    const overflowCount = entries.filter((e) => e.year > baseYear).length;
    return {
      entries,
      monthlyAmount: entries[0]?.amount ?? 0,
      totalWithInterest: total,
      totalInterest: 0,
      hasInterest: false,
      isWithin2027: overflowCount === 0,
      overflowCount,
    };
  }

  // Tabela Price (parcelas fixas com juros compostos mensais)
  const factor = Math.pow(1 + i, n);
  const pmtRaw = (total * (i * factor)) / (factor - 1);
  const pmt = roundCurrency(pmtRaw);

  let remainingBalance = total;
  let totalWithInterest = 0;
  let totalInterest = 0;

  for (let idx = 0; idx < n; idx++) {
    const interest = roundCurrency(remainingBalance * i);
    const isLast = idx === n - 1;
    const principal = isLast ? roundCurrency(remainingBalance) : roundCurrency(pmt - interest);
    const amount = isLast ? roundCurrency(principal + interest) : pmt;
    remainingBalance = Math.max(0, roundCurrency(remainingBalance - principal));
    totalWithInterest = roundCurrency(totalWithInterest + amount);
    totalInterest = roundCurrency(totalInterest + interest);

    const rawMonth = startMonth + idx;
    const year = baseYear + Math.floor(rawMonth / 12);
    const displayMonthIndex = rawMonth % 12;

    entries.push({
      installmentNumber: idx + 1,
      monthIndex: rawMonth,
      year,
      displayMonthIndex,
      amount,
      principal,
      interest,
      dueDay: settings.caixaDueDay,
    });
  }

  const overflowCount = entries.filter((e) => e.year > baseYear).length;

  return {
    entries,
    monthlyAmount: pmt,
    totalWithInterest,
    totalInterest,
    hasInterest: totalInterest > 0.009,
    isWithin2027: overflowCount === 0,
    overflowCount,
  };
}

export function getMonthSummary(state: FinanceState, monthIndex: number): MonthSummary {
  const monthCfg = state.months.find((m) => m.monthIndex === monthIndex) ?? {
    monthIndex,
    year: state.settings.year,
    salaryWanderson: 0,
    salaryLeticia: 0,
    extraIncome: 0,
    vaLeticia: 0,
    vaWanderson: 0,
    caixaPaid: false,
  };

  const monthExpenses = state.expenses.filter((e) => e.monthIndex === monthIndex);
  const schedule = calculateCaixaSchedule(state.settings);
  const caixaEntry =
    schedule.entries.find(
      (entry) => entry.year === state.settings.year && entry.displayMonthIndex === monthIndex,
    ) ?? null;

  const byCategory: Record<ExpenseCategory, number> = {
    EMPRÉSTIMOS: 0,
    CARTÕES: 0,
    CASA: 0,
    BOLETOS: 0,
    OUTROS: 0,
  };

  let expensesWithoutCaixa = 0;
  let totalPaid = 0;
  let totalPending = 0;
  let paidCount = 0;

  for (const exp of monthExpenses) {
    expensesWithoutCaixa = roundCurrency(expensesWithoutCaixa + exp.amount);
    byCategory[exp.category] = roundCurrency(byCategory[exp.category] + exp.amount);
    if (exp.paid) {
      totalPaid = roundCurrency(totalPaid + exp.amount);
      paidCount += 1;
    } else {
      totalPending = roundCurrency(totalPending + exp.amount);
    }
  }

  const caixaAmount = caixaEntry ? caixaEntry.amount : 0;
  const caixaPaid = caixaEntry ? monthCfg.caixaPaid : false;

  if (caixaEntry) {
    byCategory.CARTÕES = roundCurrency(byCategory.CARTÕES + caixaAmount);
    if (caixaPaid) {
      totalPaid = roundCurrency(totalPaid + caixaAmount);
      paidCount += 1;
    } else {
      totalPending = roundCurrency(totalPending + caixaAmount);
    }
  }

  const totalIncome = roundCurrency(
    monthCfg.salaryWanderson + monthCfg.salaryLeticia + monthCfg.extraIncome,
  );
  const totalExpenses = roundCurrency(expensesWithoutCaixa + caixaAmount);
  const balance = roundCurrency(totalIncome - totalExpenses);

  const isCaixaStartMonth = monthIndex === state.settings.caixaStartMonth;
  const totalIfCaixaFull = isCaixaStartMonth
    ? roundCurrency(expensesWithoutCaixa + state.settings.caixaTotal)
    : totalExpenses;
  const balanceIfCaixaFull = roundCurrency(totalIncome - totalIfCaixaFull);

  const monthPurchases = state.vaPurchases.filter((p) => p.monthIndex === monthIndex);
  let vaSpentLeticia = 0;
  let vaSpentWanderson = 0;
  let vaSpentCash = 0;

  for (const purchase of monthPurchases) {
    if (purchase.payer === 'LETÍCIA VA') {
      vaSpentLeticia = roundCurrency(vaSpentLeticia + purchase.amount);
    } else if (purchase.payer === 'WANDERSON VA') {
      vaSpentWanderson = roundCurrency(vaSpentWanderson + purchase.amount);
    } else {
      vaSpentCash = roundCurrency(vaSpentCash + purchase.amount);
    }
  }

  const vaTotal = roundCurrency(monthCfg.vaLeticia + monthCfg.vaWanderson);
  const vaRemainingLeticia = roundCurrency(monthCfg.vaLeticia - vaSpentLeticia);
  const vaRemainingWanderson = roundCurrency(monthCfg.vaWanderson - vaSpentWanderson);
  const vaRemainingTotal = roundCurrency(vaTotal - vaSpentLeticia - vaSpentWanderson);

  return {
    monthIndex,
    year: state.settings.year,
    totalIncome,
    expensesWithoutCaixa,
    caixaEntry,
    caixaAmount,
    caixaPaid,
    totalExpenses,
    balance,
    balanceIfCaixaFull,
    totalIfCaixaFull,
    totalPaid,
    totalPending,
    paidCount,
    totalBillCount: monthExpenses.length + (caixaEntry ? 1 : 0),
    byCategory,
    vaTotal,
    vaLeticia: monthCfg.vaLeticia,
    vaWanderson: monthCfg.vaWanderson,
    vaSpentLeticia,
    vaSpentWanderson,
    vaSpentCash,
    vaRemainingLeticia,
    vaRemainingWanderson,
    vaRemainingTotal,
  };
}

export function getAnnualOverview(state: FinanceState) {
  const summaries = Array.from({ length: 12 }, (_, idx) => getMonthSummary(state, idx));
  const totalIncome = roundCurrency(summaries.reduce((acc, s) => acc + s.totalIncome, 0));
  const totalExpenses = roundCurrency(summaries.reduce((acc, s) => acc + s.totalExpenses, 0));
  const totalBalance = roundCurrency(totalIncome - totalExpenses);
  const totalVa = roundCurrency(summaries.reduce((acc, s) => acc + s.vaTotal, 0));
  const positiveMonths = summaries.filter((s) => s.balance >= 0).length;
  const maxBarValue = Math.max(
    ...summaries.map((s) => Math.max(s.totalIncome, s.totalExpenses)),
    1000,
  );

  return {
    summaries,
    totalIncome,
    totalExpenses,
    totalBalance,
    totalVa,
    positiveMonths,
    maxBarValue,
  };
}

export function exportMonthCsv(state: FinanceState, monthIndex: number): string {
  const summary = getMonthSummary(state, monthIndex);
  const monthCfg = state.months.find((m) => m.monthIndex === monthIndex);
  const monthName = MONTH_NAMES[monthIndex].toUpperCase();
  const year = state.settings.year;
  const expenses = state.expenses
    .filter((e) => e.monthIndex === monthIndex)
    .sort((a, b) => a.category.localeCompare(b.category) || a.dueDay - b.dueDay);

  const lines: string[] = [
    `PAGAMENTO MENSAL - ${monthName} ${year};;;;RECEITA ${monthName};`,
    `CATEGORIA;DESCRIÇÃO;VENCIMENTO;VALOR;STATUS;DESCRIÇÃO;VALOR`,
  ];

  const rows: Array<{
    cat: string;
    desc: string;
    due: string;
    val: string;
    status: string;
  }> = expenses.map((e) => ({
    cat: e.category,
    desc:
      e.installmentTotal > 0
        ? `${e.description} ${e.installmentCurrent}/${e.installmentTotal}`
        : e.description,
    due: formatDueDate(e.dueDay, monthIndex, year),
    val: formatBRL(e.amount),
    status: e.paid ? 'Pago' : 'Pendente',
  }));

  if (summary.caixaEntry) {
    rows.push({
      cat: 'CARTÕES',
      desc:
        state.settings.caixaInstallments > 1
          ? `Caixa (${summary.caixaEntry.installmentNumber}/${state.settings.caixaInstallments})`
          : 'Caixa (À vista)',
      due: formatDueDate(summary.caixaEntry.dueDay, monthIndex, year),
      val: formatBRL(summary.caixaAmount),
      status: summary.caixaPaid ? 'Pago' : 'Pendente',
    });
  }

  const sideRows: Array<[string, string]> = [
    ['Salário Wanderson', formatBRL(monthCfg?.salaryWanderson ?? 0)],
    ['Salário Letícia', formatBRL(monthCfg?.salaryLeticia ?? 0)],
    ['Renda Extra', formatBRL(monthCfg?.extraIncome ?? 0)],
    ['TOTAL RECEITA', formatBRL(summary.totalIncome)],
    ['TOTAL DESPESAS', formatBRL(summary.totalExpenses)],
    ['RESTANTE', formatBRL(summary.balance)],
    ['VA Letícia', formatBRL(summary.vaLeticia)],
    ['VA Wanderson', formatBRL(summary.vaWanderson)],
    ['TOTAL VA ALIMENTAÇÃO', formatBRL(summary.vaTotal)],
  ];

  const totalLines = Math.max(rows.length, sideRows.length);
  for (let i = 0; i < totalLines; i++) {
    const left = rows[i];
    const right = sideRows[i];
    lines.push(
      [
        left?.cat ?? '',
        left?.desc ?? '',
        left?.due ?? '',
        left?.val ?? '',
        left?.status ?? '',
        right?.[0] ?? '',
        right?.[1] ?? '',
      ]
        .map((cell) => `"${cell.replace(/"/g, '""')}"`)
        .join(';'),
    );
  }

  return `\uFEFF${lines.join('\r\n')}`;
}
