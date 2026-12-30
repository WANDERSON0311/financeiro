import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedFinanceState } from './seedData';
import {
  calculateCaixaSchedule,
  exportMonthCsv,
  formatDueDate,
  getAnnualOverview,
  getMonthSummary,
} from './financeMath';

test('Janeiro 2027 bate exatamente com a planilha CSV quando Caixa está em 1x', () => {
  const state = createSeedFinanceState();
  state.settings.caixaInstallments = 1;
  state.settings.caixaMonthlyRate = 0;

  const jan = getMonthSummary(state, 0);
  assert.equal(jan.totalIncome, 6243.05);
  assert.equal(jan.expensesWithoutCaixa, 5621.18);
  assert.equal(jan.caixaAmount, 3500);
  assert.equal(jan.totalExpenses, 9121.18);
  assert.equal(jan.balance, -2878.13);
  assert.equal(jan.totalIfCaixaFull, 9121.18);
  assert.equal(jan.balanceIfCaixaFull, -2878.13);
});

test('Parcelamento da Caixa 6x sem juros soma exatamente R$ 3.500,00 e melhora o saldo de Janeiro', () => {
  const state = createSeedFinanceState();
  const schedule = calculateCaixaSchedule(state.settings);

  assert.equal(schedule.entries.length, 6);
  const sum = schedule.entries.reduce((acc, e) => Math.round((acc + e.amount) * 100) / 100, 0);
  assert.equal(sum, 3500);
  assert.equal(schedule.entries[0].amount, 583.33);
  assert.equal(schedule.entries[5].amount, 583.35);

  const jan = getMonthSummary(state, 0);
  assert.equal(jan.totalExpenses, 6204.51);
  assert.equal(jan.balance, 38.54);
  assert.equal(jan.balanceIfCaixaFull, -2878.13);

  const jul = getMonthSummary(state, 6);
  assert.equal(jul.caixaAmount, 0);
});

test('Parcelamento da Caixa com juros mensais aplica Tabela Price corretamente', () => {
  const state = createSeedFinanceState();
  state.settings.caixaInstallments = 6;
  state.settings.caixaMonthlyRate = 2.5;

  const schedule = calculateCaixaSchedule(state.settings);
  assert.equal(schedule.hasInterest, true);
  assert.ok(schedule.monthlyAmount > 630 && schedule.monthlyAmount < 640);
  assert.ok(schedule.totalInterest > 300);

  const principalSum =
    Math.round(schedule.entries.reduce((acc, e) => acc + e.principal, 0) * 100) / 100;
  assert.equal(principalSum, 3500);
});

test('Parcela C&A 2/4 propaga para Fev (3/4), Mar (4/4) e encerra em Abr', () => {
  const state = createSeedFinanceState();

  const janCea = state.expenses.find((e) => e.monthIndex === 0 && e.seriesId === 'cea');
  const fevCea = state.expenses.find((e) => e.monthIndex === 1 && e.seriesId === 'cea');
  const marCea = state.expenses.find((e) => e.monthIndex === 2 && e.seriesId === 'cea');
  const abrCea = state.expenses.find((e) => e.monthIndex === 3 && e.seriesId === 'cea');

  assert.equal(janCea?.installmentCurrent, 2);
  assert.equal(fevCea?.installmentCurrent, 3);
  assert.equal(marCea?.installmentCurrent, 4);
  assert.equal(abrCea, undefined);
});

test('Vale Alimentação (Letícia R$ 282 + Wanderson R$ 350) soma R$ 632 e desconta compras corretamente', () => {
  const state = createSeedFinanceState();
  state.vaPurchases.push(
    {
      id: 'p1',
      monthIndex: 0,
      store: 'Atacadão',
      amount: 182.0,
      payer: 'LETÍCIA VA',
      date: '2027-01-05',
      note: 'Feira mensal',
    },
    {
      id: 'p2',
      monthIndex: 0,
      store: 'Assaí',
      amount: 150.0,
      payer: 'WANDERSON VA',
      date: '2027-01-08',
      note: 'Carnes e limpeza',
    },
  );

  const jan = getMonthSummary(state, 0);
  assert.equal(jan.vaTotal, 632);
  assert.equal(jan.vaSpentLeticia, 182);
  assert.equal(jan.vaRemainingLeticia, 100);
  assert.equal(jan.vaSpentWanderson, 150);
  assert.equal(jan.vaRemainingWanderson, 200);
  assert.equal(jan.vaRemainingTotal, 300);
});

test('Visão anual projeta 12 meses e exportação CSV inclui valores e datas formatadas', () => {
  const state = createSeedFinanceState();
  const annual = getAnnualOverview(state);
  assert.equal(annual.summaries.length, 12);
  assert.equal(annual.totalIncome, 74916.6);
  assert.equal(formatDueDate(10, 0, 2027), '10/01/2027');

  const csv = exportMonthCsv(state, 0);
  assert.ok(csv.includes('JANEIRO 2027'));
  assert.ok(csv.includes('Meu tudo'));
  assert.ok(csv.includes('Caixa (1/6)'));
  assert.ok(csv.includes('TOTAL VA ALIMENTAÇÃO'));
});
