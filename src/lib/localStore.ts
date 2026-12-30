import { FinanceState } from '../types/finance';
import { createSeedFinanceState } from './seedData';

const STORAGE_KEY = 'financas_2027_wl_state_v1';

export function loadLocalState(): FinanceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedFinanceState();
    const parsed = JSON.parse(raw) as FinanceState;
    if (!parsed?.settings || !Array.isArray(parsed?.months) || parsed.months.length !== 12) {
      return createSeedFinanceState();
    }
    return {
      settings: parsed.settings,
      months: parsed.months,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      vaPurchases: Array.isArray(parsed.vaPurchases) ? parsed.vaPurchases : [],
    };
  } catch {
    return createSeedFinanceState();
  }
}

export function saveLocalState(state: FinanceState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
