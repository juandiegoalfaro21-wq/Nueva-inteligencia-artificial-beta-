import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorText: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, errorText: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorText: error.message || 'Error inesperado en la interfaz.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('PrismaForge UI Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Ocurrió un problema inesperado al cargar PrismaForge.';
      try {
        const parsed = JSON.parse(this.state.errorText) as { error?: string };
        if (parsed?.error) friendly = parsed.error;
      } catch {
        if (this.state.errorText) friendly = this.state.errorText;
      }

      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-slate-950 text-slate-100">
          <div className="max-w-md w-full liquid-glass-strong rounded-3xl p-8 text-center">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-500/20 border border-rose-400/30 flex items-center justify-center mb-5 text-rose-300">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-display font-semibold mb-2">No se pudo mostrar esta vista</h1>
            <p className="text-sm text-slate-300 mb-6 break-words">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-3d-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Recargar PrismaForge
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
