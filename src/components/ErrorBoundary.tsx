import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Erro inesperado ao carregar o painel financeiro.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-slate-800 dark:bg-[#06070a] text-white">
          <div className="max-w-md w-full glass-card-light rounded-3xl p-8 text-slate-900 dark:text-zinc-100">
            <h2 className="text-xl font-semibold mb-2">Ops, algo saiu do esperado</h2>
            <p className="text-sm text-slate-600 dark:text-zinc-400 mb-6">
              Ocorreu um erro ao atualizar seus lançamentos. Seus dados locais permanecem salvos.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#0A84FF] text-white text-sm font-medium hover:bg-[#0071E3] transition-colors cursor-pointer"
            >
              Recarregar sistema
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
