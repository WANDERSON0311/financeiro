import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ExpenseItem,
  FinanceSettings,
  FinanceState,
  MonthlyConfig,
  VaPurchase,
  getMonthDocId,
} from '../types/finance';
import { db, handleFirestoreError, OperationType } from './firebase';

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

export async function ensureUserProfile(
  uid: string,
  displayName: string,
  email: string | null,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        ownerId: uid,
        displayName: (displayName || 'Família').slice(0, 100),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (email) {
        payload.email = email.slice(0, 160);
      }
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadCloudFinanceState(uid: string): Promise<FinanceState | null> {
  const settingsPath = `users/${uid}/finance_settings/plan`;
  try {
    const settingsSnap = await getDoc(doc(db, 'users', uid, 'finance_settings', 'plan'));
    if (!settingsSnap.exists()) {
      return null;
    }
    const sd = settingsSnap.data();
    const settings: FinanceSettings = {
      householdName: String(sd.householdName || 'Wanderson & Letícia'),
      year: Number(sd.year || 2027),
      caixaTotal: Number(sd.caixaTotal ?? 3500),
      caixaInstallments: Number(sd.caixaInstallments ?? 6),
      caixaMonthlyRate: Number(sd.caixaMonthlyRate ?? 0),
      caixaStartMonth: Number(sd.caixaStartMonth ?? 0),
      caixaDueDay: Number(sd.caixaDueDay ?? 26),
    };

    const monthsSnap = await getDocs(
      query(
        collection(db, 'users', uid, 'months'),
        where('ownerId', '==', uid),
        limit(24),
      ),
    );
    const months: MonthlyConfig[] = monthsSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          monthIndex: Number(data.monthIndex),
          year: Number(data.year),
          salaryWanderson: Number(data.salaryWanderson ?? 0),
          salaryLeticia: Number(data.salaryLeticia ?? 0),
          extraIncome: Number(data.extraIncome ?? 0),
          vaLeticia: Number(data.vaLeticia ?? 0),
          vaWanderson: Number(data.vaWanderson ?? 0),
          caixaPaid: Boolean(data.caixaPaid),
        };
      })
      .sort((a, b) => a.monthIndex - b.monthIndex);

    const expensesSnap = await getDocs(
      query(
        collection(db, 'users', uid, 'expenses'),
        where('ownerId', '==', uid),
        limit(500),
      ),
    );
    const expenses: ExpenseItem[] = expensesSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        monthIndex: Number(data.monthIndex),
        category: data.category,
        description: String(data.description ?? ''),
        amount: Number(data.amount ?? 0),
        dueDay: Number(data.dueDay ?? 10),
        paid: Boolean(data.paid),
        seriesId: String(data.seriesId ?? ''),
        installmentCurrent: Number(data.installmentCurrent ?? 0),
        installmentTotal: Number(data.installmentTotal ?? 0),
      };
    });

    const purchasesSnap = await getDocs(
      query(
        collection(db, 'users', uid, 'va_purchases'),
        where('ownerId', '==', uid),
        limit(400),
      ),
    );
    const vaPurchases: VaPurchase[] = purchasesSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        monthIndex: Number(data.monthIndex),
        store: String(data.store ?? ''),
        amount: Number(data.amount ?? 0),
        payer: data.payer,
        date: String(data.date ?? '2027-01-01'),
        note: String(data.note ?? ''),
      };
    });

    return { settings, months, expenses, vaPurchases };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, settingsPath);
  }
}

export async function uploadFullStateToCloud(uid: string, state: FinanceState): Promise<void> {
  const path = `users/${uid}/finance_settings/plan`;
  try {
    const batch = writeBatch(db);
    const ts = serverTimestamp();

    batch.set(doc(db, 'users', uid, 'finance_settings', 'plan'), {
      ownerId: uid,
      householdName: state.settings.householdName.slice(0, 80),
      year: state.settings.year,
      caixaTotal: Math.max(0, state.settings.caixaTotal),
      caixaInstallments: Math.max(1, Math.min(24, state.settings.caixaInstallments)),
      caixaMonthlyRate: Math.max(0, Math.min(30, state.settings.caixaMonthlyRate)),
      caixaStartMonth: Math.max(0, Math.min(11, state.settings.caixaStartMonth)),
      caixaDueDay: Math.max(1, Math.min(31, state.settings.caixaDueDay)),
      createdAt: ts,
      updatedAt: ts,
    });

    for (const m of state.months) {
      const monthId = getMonthDocId(m.year, m.monthIndex);
      batch.set(doc(db, 'users', uid, 'months', monthId), {
        ownerId: uid,
        monthIndex: m.monthIndex,
        year: m.year,
        salaryWanderson: Math.max(0, m.salaryWanderson),
        salaryLeticia: Math.max(0, m.salaryLeticia),
        extraIncome: Math.max(0, m.extraIncome),
        vaLeticia: Math.max(0, m.vaLeticia),
        vaWanderson: Math.max(0, m.vaWanderson),
        caixaPaid: Boolean(m.caixaPaid),
        createdAt: ts,
        updatedAt: ts,
      });
    }

    for (const exp of state.expenses) {
      const safeId = sanitizeId(exp.id);
      batch.set(doc(db, 'users', uid, 'expenses', safeId), {
        ownerId: uid,
        monthIndex: exp.monthIndex,
        category: exp.category,
        description: exp.description.slice(0, 120),
        amount: Math.max(0, exp.amount),
        dueDay: Math.max(1, Math.min(31, exp.dueDay)),
        paid: Boolean(exp.paid),
        seriesId: exp.seriesId.slice(0, 64),
        installmentCurrent: exp.installmentCurrent,
        installmentTotal: exp.installmentTotal,
        createdAt: ts,
        updatedAt: ts,
      });
    }

    for (const p of state.vaPurchases) {
      const safeId = sanitizeId(p.id);
      batch.set(doc(db, 'users', uid, 'va_purchases', safeId), {
        ownerId: uid,
        monthIndex: p.monthIndex,
        store: p.store.slice(0, 100),
        amount: Math.max(0, p.amount),
        payer: p.payer,
        date: p.date,
        note: p.note.slice(0, 160),
        createdAt: ts,
        updatedAt: ts,
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCloudSettings(uid: string, settings: FinanceSettings): Promise<void> {
  const path = `users/${uid}/finance_settings/plan`;
  try {
    const ref = doc(db, 'users', uid, 'finance_settings', 'plan');
    await updateDoc(ref, {
      householdName: settings.householdName.slice(0, 80),
      year: settings.year,
      caixaTotal: Math.max(0, settings.caixaTotal),
      caixaInstallments: Math.max(1, Math.min(24, settings.caixaInstallments)),
      caixaMonthlyRate: Math.max(0, Math.min(30, settings.caixaMonthlyRate)),
      caixaStartMonth: Math.max(0, Math.min(11, settings.caixaStartMonth)),
      caixaDueDay: Math.max(1, Math.min(31, settings.caixaDueDay)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveCloudMonth(uid: string, month: MonthlyConfig): Promise<void> {
  const monthId = getMonthDocId(month.year, month.monthIndex);
  const path = `users/${uid}/months/${monthId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'months', monthId), {
      salaryWanderson: Math.max(0, month.salaryWanderson),
      salaryLeticia: Math.max(0, month.salaryLeticia),
      extraIncome: Math.max(0, month.extraIncome),
      vaLeticia: Math.max(0, month.vaLeticia),
      vaWanderson: Math.max(0, month.vaWanderson),
      caixaPaid: Boolean(month.caixaPaid),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function upsertCloudExpense(
  uid: string,
  exp: ExpenseItem,
  isNew: boolean,
): Promise<void> {
  const safeId = sanitizeId(exp.id);
  const path = `users/${uid}/expenses/${safeId}`;
  try {
    const ref = doc(db, 'users', uid, 'expenses', safeId);
    if (isNew) {
      await setDoc(ref, {
        ownerId: uid,
        monthIndex: exp.monthIndex,
        category: exp.category,
        description: exp.description.slice(0, 120),
        amount: Math.max(0, exp.amount),
        dueDay: Math.max(1, Math.min(31, exp.dueDay)),
        paid: Boolean(exp.paid),
        seriesId: exp.seriesId.slice(0, 64),
        installmentCurrent: exp.installmentCurrent,
        installmentTotal: exp.installmentTotal,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        monthIndex: exp.monthIndex,
        category: exp.category,
        description: exp.description.slice(0, 120),
        amount: Math.max(0, exp.amount),
        dueDay: Math.max(1, Math.min(31, exp.dueDay)),
        paid: Boolean(exp.paid),
        seriesId: exp.seriesId.slice(0, 64),
        installmentCurrent: exp.installmentCurrent,
        installmentTotal: exp.installmentTotal,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function toggleCloudExpensePaid(
  uid: string,
  expenseId: string,
  paid: boolean,
): Promise<void> {
  const safeId = sanitizeId(expenseId);
  const path = `users/${uid}/expenses/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'expenses', safeId), {
      paid: Boolean(paid),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudExpense(uid: string, expenseId: string): Promise<void> {
  const safeId = sanitizeId(expenseId);
  const path = `users/${uid}/expenses/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'expenses', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createCloudVaPurchase(uid: string, purchase: VaPurchase): Promise<void> {
  const safeId = sanitizeId(purchase.id);
  const path = `users/${uid}/va_purchases/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'va_purchases', safeId), {
      ownerId: uid,
      monthIndex: purchase.monthIndex,
      store: purchase.store.slice(0, 100),
      amount: Math.max(0, purchase.amount),
      payer: purchase.payer,
      date: purchase.date,
      note: purchase.note.slice(0, 160),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCloudVaPurchase(uid: string, purchaseId: string): Promise<void> {
  const safeId = sanitizeId(purchaseId);
  const path = `users/${uid}/va_purchases/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'va_purchases', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
