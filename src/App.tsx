import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { Cloud, X } from 'lucide-react';
import {
  ExpenseCategory,
  ExpenseItem,
  FinanceSettings,
  FinanceState,
  MonthlyConfig,
  NavSection,
  VaPayer,
  VaPurchase,
} from './types/finance';
import { getMonthSummary } from './lib/financeMath';
import { loadLocalState, saveLocalState } from './lib/localStore';
import { auth, googleProvider, testFirestoreConnection } from './lib/firebase';
import {
  createCloudVaPurchase,
  deleteCloudExpense,
  deleteCloudVaPurchase,
  ensureUserProfile,
  loadCloudFinanceState,
  saveCloudMonth,
  saveCloudSettings,
  toggleCloudExpensePaid,
  uploadFullStateToCloud,
  upsertCloudExpense,
} from './lib/firestoreStore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SidebarRail } from './components/SidebarRail';
import { OverviewView } from './components/OverviewView';
import { LedgerView } from './components/LedgerView';
import { CaixaCardsView } from './components/CaixaCardsView';
import { AlimentacaoVaView } from './components/AlimentacaoVaView';
import { AnnualView } from './components/AnnualView';
import { EntryModal, ExpenseFormSubmit } from './components/EntryModal';

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export default function App() {
  const [state, setState] = useState<FinanceState>(() => loadLocalState());
  const [selectedMonth, setSelectedMonth] = useState<number>(0); // Janeiro 2027
  const [activeSection, setActiveSection] = useState<NavSection>('resumo');
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | 'ALL'>('ALL');
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseItem | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('financas_2027_theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [user, setUser] = useState<User | null>(null);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('financas_2027_theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const settingsTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Persist local cache whenever state updates
  useEffect(() => {
    saveLocalState(state);
  }, [state]);

  // Startup Firestore connection check & auth listener
  useEffect(() => {
    testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setCloudSynced(false);
        return;
      }
      try {
        await ensureUserProfile(
          currentUser.uid,
          currentUser.displayName || 'Wanderson & Letícia',
          currentUser.email,
        );
        const cloud = await loadCloudFinanceState(currentUser.uid);
        if (cloud && cloud.months.length === 12) {
          setState(cloud);
          setCloudSynced(true);
        } else {
          setCloudSynced(false);
          setSyncModalOpen(true);
        }
      } catch (err) {
        console.error('Erro ao conectar Firestore:', err);
        showToast('Não foi possível sincronizar agora. Seus dados locais continuam salvos.');
      }
    });
    return () => unsub();
  }, [showToast]);

  const scheduleCloudSettingsSave = useCallback(
    (nextSettings: FinanceSettings) => {
      if (!user || !cloudSynced) return;
      if (settingsTimerRef.current) window.clearTimeout(settingsTimerRef.current);
      settingsTimerRef.current = window.setTimeout(() => {
        saveCloudSettings(user.uid, nextSettings).catch((err) => {
          console.error('Erro ao salvar configurações:', err);
        });
      }, 650);
    },
    [user, cloudSynced],
  );

  const summary = useMemo(
    () => getMonthSummary(state, selectedMonth),
    [state, selectedMonth],
  );

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Conta Google conectada.');
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      const signInErrors: Record<string, string> = {
        'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Libere pop-ups para este site e tente de novo.',
        'auth/cancelled-popup-request': 'Login interrompido: outra tentativa já estava aberta.',
        'auth/popup-closed-by-user': 'Login cancelado antes de concluir.',
        'auth/unauthorized-domain': 'Este endereço não está autorizado no Firebase Authentication.',
        'auth/operation-not-allowed': 'O login com Google não está ativado no Firebase Authentication.',
        'auth/network-request-failed': 'Falha de conexão com o Google. Verifique a internet e tente novamente.',
      };
      showToast(
        signInErrors[code] ??
          (code ? `Falha no login (${code}).` : 'Login cancelado ou bloqueado pelo navegador.'),
      );
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setCloudSynced(false);
      showToast('Sessão encerrada. Dados locais mantidos.');
    } catch {
      showToast('Erro ao sair da conta.');
    }
  };

  const handleUploadLocalToCloud = async () => {
    if (!user) return;
    setSyncBusy(true);
    try {
      await uploadFullStateToCloud(user.uid, state);
      setCloudSynced(true);
      setSyncModalOpen(false);
      showToast('Planilha 2027 sincronizada na nuvem!');
    } catch (err) {
      console.error('Erro ao enviar dados:', err);
      showToast('Falha ao enviar para a nuvem.');
    } finally {
      setSyncBusy(false);
    }
  };

  const handleNavigate = (section: NavSection, filter?: ExpenseCategory | 'ALL') => {
    setActiveSection(section);
    if (filter) setCategoryFilter(filter);
  };

  const handleUpdateSettings = (partial: Partial<FinanceSettings>) => {
    setState((prev) => {
      const nextSettings = { ...prev.settings, ...partial };
      scheduleCloudSettingsSave(nextSettings);
      return { ...prev, settings: nextSettings };
    });
  };

  const handleToggleCaixaPaid = (monthIndex: number) => {
    setState((prev) => {
      let updatedMonth: MonthlyConfig | null = null;
      const months = prev.months.map((m) => {
        if (m.monthIndex !== monthIndex) return m;
        updatedMonth = { ...m, caixaPaid: !m.caixaPaid };
        return updatedMonth;
      });
      if (user && cloudSynced && updatedMonth) {
        saveCloudMonth(user.uid, updatedMonth).catch(console.error);
      }
      return { ...prev, months };
    });
  };

  const handleUpdateMonthField = (
    monthIndex: number,
    field: keyof Pick<
      MonthlyConfig,
      'salaryWanderson' | 'salaryLeticia' | 'extraIncome' | 'vaLeticia' | 'vaWanderson'
    >,
    value: number,
  ) => {
    setState((prev) => {
      let updatedMonth: MonthlyConfig | null = null;
      const months = prev.months.map((m) => {
        if (m.monthIndex !== monthIndex) return m;
        updatedMonth = { ...m, [field]: Math.max(0, Math.round(value * 100) / 100) };
        return updatedMonth;
      });
      if (user && cloudSynced && updatedMonth) {
        saveCloudMonth(user.uid, updatedMonth).catch(console.error);
      }
      return { ...prev, months };
    });
  };

  const handleUpdateMonthVaDelta = (person: 'leticia' | 'wanderson', delta: number) => {
    const month = state.months.find((m) => m.monthIndex === selectedMonth);
    if (!month) return;
    const field = person === 'leticia' ? 'vaLeticia' : 'vaWanderson';
    const nextValue = Math.max(0, Math.round((month[field] + delta) * 100) / 100);
    handleUpdateMonthField(selectedMonth, field, nextValue);
  };

  const handleToggleExpensePaid = (expenseId: string) => {
    setState((prev) => {
      let nextPaid = false;
      const expenses = prev.expenses.map((e) => {
        if (e.id !== expenseId) return e;
        nextPaid = !e.paid;
        return { ...e, paid: nextPaid };
      });
      if (user && cloudSynced) {
        toggleCloudExpensePaid(user.uid, expenseId, nextPaid).catch(console.error);
      }
      return { ...prev, expenses };
    });
  };

  const handleDeleteExpense = (expenseId: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== expenseId),
    }));
    if (user && cloudSynced) {
      deleteCloudExpense(user.uid, expenseId).catch(console.error);
    }
    showToast('Lançamento removido.');
  };

  const handleSaveExpense = (data: ExpenseFormSubmit) => {
    if (data.id) {
      setState((prev) => {
        let updated: ExpenseItem | null = null;
        const expenses = prev.expenses.map((e) => {
          if (e.id !== data.id) return e;
          updated = {
            ...e,
            description: data.description,
            category: data.category,
            amount: data.amount,
            dueDay: data.dueDay,
            paid: data.paid,
            installmentCurrent: data.installmentCurrent,
            installmentTotal: data.installmentTotal,
          };
          return updated;
        });
        if (user && cloudSynced && updated) {
          upsertCloudExpense(user.uid, updated, false).catch(console.error);
        }
        return { ...prev, expenses };
      });
      showToast('Lançamento atualizado.');
      return;
    }

    const seriesId = makeId('serie');
    const toCreate: ExpenseItem[] = [];

    if (data.repeatMode === 'single') {
      toCreate.push({
        id: makeId('exp'),
        monthIndex: selectedMonth,
        category: data.category,
        description: data.description,
        amount: data.amount,
        dueDay: data.dueDay,
        paid: data.paid,
        seriesId: '',
        installmentCurrent: 0,
        installmentTotal: 0,
      });
    } else if (data.repeatMode === 'recurring') {
      for (let m = selectedMonth; m < 12; m++) {
        toCreate.push({
          id: `${seriesId}-m${String(m + 1).padStart(2, '0')}`,
          monthIndex: m,
          category: data.category,
          description: data.description,
          amount: data.amount,
          dueDay: data.dueDay,
          paid: m === selectedMonth ? data.paid : false,
          seriesId,
          installmentCurrent: 0,
          installmentTotal: 0,
        });
      }
    } else {
      const remainingInstallments = data.installmentTotal - data.installmentCurrent + 1;
      for (let offset = 0; offset < remainingInstallments; offset++) {
        const targetMonth = selectedMonth + offset;
        if (targetMonth > 11) break;
        toCreate.push({
          id: `${seriesId}-m${String(targetMonth + 1).padStart(2, '0')}`,
          monthIndex: targetMonth,
          category: data.category,
          description: data.description,
          amount: data.amount,
          dueDay: data.dueDay,
          paid: targetMonth === selectedMonth ? data.paid : false,
          seriesId,
          installmentCurrent: data.installmentCurrent + offset,
          installmentTotal: data.installmentTotal,
        });
      }
    }

    setState((prev) => ({
      ...prev,
      expenses: [...prev.expenses, ...toCreate],
    }));

    if (user && cloudSynced) {
      for (const item of toCreate) {
        upsertCloudExpense(user.uid, item, true).catch(console.error);
      }
    }

    showToast(
      toCreate.length > 1
        ? `${toCreate.length} lançamentos adicionados até o fim do prazo.`
        : 'Lançamento adicionado.',
    );
  };

  const handleAddVaPurchase = (data: {
    store: string;
    amount: number;
    payer: VaPayer;
    date: string;
    note: string;
  }) => {
    const purchase: VaPurchase = {
      id: makeId('va'),
      monthIndex: selectedMonth,
      store: data.store,
      amount: data.amount,
      payer: data.payer,
      date: data.date,
      note: data.note,
    };
    setState((prev) => ({
      ...prev,
      vaPurchases: [...prev.vaPurchases, purchase],
    }));
    if (user && cloudSynced) {
      createCloudVaPurchase(user.uid, purchase).catch(console.error);
    }
    showToast('Compra registrada no VA.');
  };

  const handleDeleteVaPurchase = (purchaseId: string) => {
    setState((prev) => ({
      ...prev,
      vaPurchases: prev.vaPurchases.filter((p) => p.id !== purchaseId),
    }));
    if (user && cloudSynced) {
      deleteCloudVaPurchase(user.uid, purchaseId).catch(console.error);
    }
    showToast('Compra removida.');
  };

  const openNewExpense = () => {
    setEditingExpense(null);
    setEntryModalOpen(true);
  };

  const openEditExpense = (expense: ExpenseItem) => {
    setEditingExpense(expense);
    setEntryModalOpen(true);
  };

  return (
    <ErrorBoundary>
      <div className="relative min-h-screen w-full flex overflow-x-hidden">
        {/* Ambient macOS Tahoe liquid glass silk wallpaper */}
        <img
          src="/src/assets/images/tahoe_glass_wallpaper_1798590739121.jpg"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="fixed inset-0 w-full h-full object-cover select-none pointer-events-none transition-opacity duration-300 dark:opacity-35"
        />
        <div
          aria-hidden="true"
          className="fixed inset-0 glass-canvas-scrim pointer-events-none"
        />

        {/* Slim left frosted glass navigation rail (mobile becomes bottom dock) */}
        <SidebarRail
          activeSection={activeSection}
          onSelect={(sec) => handleNavigate(sec)}
          user={user}
          cloudSynced={cloudSynced}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onOpenSyncModal={() => setSyncModalOpen(true)}
        />

        {/* Main Viewport */}
        <main className="relative z-10 flex-1 min-w-0 px-4 sm:px-7 lg:px-10 py-6 sm:py-8 pb-24 md:pb-10 overflow-y-auto">
          <div className="max-w-[1340px] mx-auto w-full">
            {activeSection === 'resumo' && (
              <OverviewView
                state={state}
                selectedMonth={selectedMonth}
                summary={summary}
                onSelectMonth={setSelectedMonth}
                onNavigate={handleNavigate}
                onOpenNewExpense={openNewExpense}
                onToggleExpensePaid={handleToggleExpensePaid}
                onToggleCaixaPaid={() => handleToggleCaixaPaid(selectedMonth)}
                onUpdateCaixaInstallments={(n) => handleUpdateSettings({ caixaInstallments: n })}
                onUpdateCaixaRate={(r) => handleUpdateSettings({ caixaMonthlyRate: r })}
                onUpdateMonthVa={handleUpdateMonthVaDelta}
                onEditExpense={openEditExpense}
              />
            )}

            {activeSection === 'lancamentos' && (
              <LedgerView
                state={state}
                selectedMonth={selectedMonth}
                summary={summary}
                categoryFilter={categoryFilter}
                onChangeCategoryFilter={setCategoryFilter}
                onSelectMonth={setSelectedMonth}
                onOpenNewExpense={openNewExpense}
                onEditExpense={openEditExpense}
                onDeleteExpense={handleDeleteExpense}
                onToggleExpensePaid={handleToggleExpensePaid}
                onToggleCaixaPaid={() => handleToggleCaixaPaid(selectedMonth)}
                onUpdateMonthField={handleUpdateMonthField}
                onNavigateToCaixa={() => setActiveSection('caixa')}
              />
            )}

            {activeSection === 'caixa' && (
              <CaixaCardsView
                state={state}
                selectedMonth={selectedMonth}
                onUpdateSettings={handleUpdateSettings}
                onToggleMonthCaixaPaid={handleToggleCaixaPaid}
              />
            )}

            {activeSection === 'alimentacao' && (
              <AlimentacaoVaView
                state={state}
                selectedMonth={selectedMonth}
                summary={summary}
                onSelectMonth={setSelectedMonth}
                onUpdateVaAmount={(person, value) =>
                  handleUpdateMonthField(
                    selectedMonth,
                    person === 'leticia' ? 'vaLeticia' : 'vaWanderson',
                    value,
                  )
                }
                onAddPurchase={handleAddVaPurchase}
                onDeletePurchase={handleDeleteVaPurchase}
              />
            )}

            {activeSection === 'anual' && (
              <AnnualView
                state={state}
                selectedMonth={selectedMonth}
                onOpenMonth={(monthIdx) => {
                  setSelectedMonth(monthIdx);
                  setActiveSection('lancamentos');
                }}
              />
            )}
          </div>
        </main>

        {/* Add / Edit Expense Modal */}
        <EntryModal
          open={entryModalOpen}
          monthIndex={selectedMonth}
          year={state.settings.year}
          editingExpense={editingExpense}
          onClose={() => setEntryModalOpen(false)}
          onSubmit={handleSaveExpense}
          onDelete={handleDeleteExpense}
        />

        {/* Cloud Sync Confirmation Modal (shown only when authenticated user clicks sync or has empty cloud DB) */}
        {syncModalOpen && user && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sync-modal-title"
          >
            <div className="w-full max-w-sm glass-card-light rounded-[28px] p-6 text-slate-900 dark:text-zinc-100 shadow-2xl">
              <div className="flex items-start justify-between gap-2 mb-4">
                <div className="w-10 h-10 rounded-xl bg-[#0A84FF]/12 dark:bg-[#0A84FF]/22 text-[#0A84FF] dark:text-[#64b5ff] flex items-center justify-center">
                  <Cloud className="w-5 h-5" />
                </div>
                <button
                  type="button"
                  onClick={() => setSyncModalOpen(false)}
                  aria-label="Fechar janela de sincronização"
                  className="w-8 h-8 rounded-full bg-slate-200/70 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/18 flex items-center justify-center text-slate-600 dark:text-zinc-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <h2 id="sync-modal-title" className="text-lg font-semibold">
                {cloudSynced ? 'Sincronização ativa' : 'Salvar planilha na nuvem?'}
              </h2>
              <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1.5 leading-relaxed">
                {cloudSynced
                  ? `Conectado como ${user.email}. Todas as suas alterações em 2027 são salvas automaticamente na sua conta.`
                  : `Você entrou como ${user.email}. Deseja enviar seus lançamentos atuais de 2027 para o banco de dados na nuvem?`}
              </p>
              <div className="flex items-center justify-end gap-2 mt-6">
                <button
                  type="button"
                  onClick={() => setSyncModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-200/70 dark:hover:bg-white/10 cursor-pointer"
                >
                  Fechar
                </button>
                <button
                  type="button"
                  disabled={syncBusy}
                  onClick={handleUploadLocalToCloud}
                  className="px-4 py-2 rounded-xl bg-[#0A84FF] hover:bg-[#0071E3] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                >
                  {syncBusy ? 'Enviando...' : cloudSynced ? 'Reenviar dados' : 'Enviar para nuvem'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Transient iOS-style floating feedback notification */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed top-5 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-slate-900/88 text-white text-xs font-medium backdrop-blur-xl shadow-xl border border-white/15 whitespace-nowrap"
          >
            {toast}
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
