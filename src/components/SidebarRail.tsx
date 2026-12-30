import {
  CalendarRange,
  Cloud,
  CloudOff,
  CreditCard,
  Home,
  ListChecks,
  LogOut,
  Moon,
  ShoppingBasket,
  Sun,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { NavSection } from '../types/finance';

interface SidebarRailProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  user: User | null;
  cloudSynced: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenSyncModal: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: typeof Home;
}> = [
  { id: 'resumo', label: 'Resumo', shortLabel: 'Início', icon: Home },
  { id: 'lancamentos', label: 'Planilha Mensal', shortLabel: 'Planilha', icon: ListChecks },
  { id: 'caixa', label: 'Caixa e Cartões', shortLabel: 'Caixa', icon: CreditCard },
  { id: 'alimentacao', label: 'Alimentação VA', shortLabel: 'VA', icon: ShoppingBasket },
  { id: 'anual', label: 'Visão Anual 2027', shortLabel: '2027', icon: CalendarRange },
];

export function SidebarRail({
  activeSection,
  onSelect,
  user,
  cloudSynced,
  theme,
  onToggleTheme,
  onSignIn,
  onSignOut,
  onOpenSyncModal,
}: SidebarRailProps) {
  const isDark = theme === 'dark';

  return (
    <>
      {/* Desktop frosted vertical rail */}
      <aside
        aria-label="Navegação principal"
        className="hidden md:flex flex-col items-center justify-between w-[76px] shrink-0 glass-rail py-6 z-20"
      >
        <div className="flex flex-col items-center gap-3 w-full">
          <div
            className="w-11 h-11 rounded-2xl bg-white/92 dark:bg-[#0A84FF]/22 dark:border dark:border-[#0A84FF]/40 text-[#0A84FF] dark:text-[#64b5ff] font-display font-bold text-base flex items-center justify-center shadow-[0_8px_20px_-8px_rgba(15,23,42,0.35)] mb-4 select-none"
            title="Finanças 2027 — Wanderson & Letícia"
          >
            27
          </div>

          <nav className="flex flex-col items-center gap-2.5 w-full px-2.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelect(item.id)}
                  title={item.label}
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                  className={`relative w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    active
                      ? 'bg-white dark:bg-[#0A84FF] text-[#0A84FF] dark:text-white shadow-[0_10px_22px_-8px_rgba(15,23,42,0.35)] dark:shadow-[0_10px_24px_-8px_rgba(10,132,255,0.65)] scale-[1.03]'
                      : 'text-white/80 dark:text-zinc-400 hover:text-white hover:bg-white/15 dark:hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.9} />
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-3">
          {/* Theme toggle button */}
          <button
            type="button"
            onClick={onToggleTheme}
            title={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}
            aria-label={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}
            className="w-10 h-10 rounded-full bg-white/18 hover:bg-white/28 dark:bg-white/10 dark:hover:bg-white/18 text-white dark:text-amber-300 border border-white/20 dark:border-white/12 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <>
              <button
                type="button"
                onClick={onOpenSyncModal}
                title={cloudSynced ? 'Sincronizado na nuvem' : 'Enviar dados para a nuvem'}
                aria-label="Status da sincronização na nuvem"
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  cloudSynced
                    ? 'bg-[#34C759]/25 text-white border border-[#34C759]/60'
                    : 'bg-[#FF9F0A]/25 text-white border border-[#FF9F0A]/60'
                }`}
              >
                <Cloud className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onSignOut}
                title={`Sair (${user.email || 'Conta Google'})`}
                aria-label="Sair da conta Google"
                className="w-10 h-10 rounded-full bg-white/18 hover:bg-white/30 dark:bg-white/10 dark:hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
              <div
                title={user.displayName || user.email || 'Conta conectada'}
                className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0A84FF] to-[#5AC8FA] text-white font-semibold text-xs flex items-center justify-center border-2 border-white/60 dark:border-white/25 shadow-md select-none"
              >
                {(user.displayName || user.email || 'WL').slice(0, 2).toUpperCase()}
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onSignIn}
                title="Conectar Google para salvar na nuvem"
                aria-label="Conectar Google para sincronizar dados na nuvem"
                className="w-10 h-10 rounded-full bg-white/16 hover:bg-white/28 dark:bg-white/10 dark:hover:bg-white/18 text-white/90 dark:text-zinc-300 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <CloudOff className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onSignIn}
                title="Wanderson & Letícia — clique para conectar na nuvem"
                aria-label="Entrar com Google"
                className="w-10 h-10 rounded-full bg-gradient-to-br from-white/90 to-sky-100 dark:from-zinc-800 dark:to-zinc-900 text-slate-800 dark:text-white font-display font-bold text-[11px] flex items-center justify-center border-2 border-white/70 dark:border-white/20 shadow-md cursor-pointer"
              >
                W&amp;L
              </button>
            </>
          )}
        </div>
      </aside>

      {/* Mobile bottom floating frosted dock (high contrast in both light & dark modes) */}
      <nav
        aria-label="Navegação móvel"
        className="md:hidden fixed bottom-2.5 inset-x-3 z-40 rounded-2xl bg-slate-900/82 dark:bg-[#0d0f14]/92 backdrop-blur-2xl border border-white/20 dark:border-white/12 px-1.5 py-1.5 flex items-center justify-between shadow-[0_14px_34px_-10px_rgba(0,0,0,0.65)]"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white dark:bg-[#0A84FF] text-[#0A84FF] dark:text-white shadow-sm'
                  : 'text-white/85 dark:text-zinc-400 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" strokeWidth={active ? 2.25 : 1.85} />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}
          className="px-2.5 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-white/85 dark:text-amber-300 shrink-0 cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          <span>{isDark ? 'Claro' : 'Dark'}</span>
        </button>
      </nav>
    </>
  );
}
