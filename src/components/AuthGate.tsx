import { CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { LOGO_URL } from './Sidebar';

interface AuthGateProps {
  loading: boolean;
  error: string;
  onSignIn: () => Promise<void>;
}

export function AuthGate({ loading, error, onSignIn }: AuthGateProps) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Brand showcase */}
        <section className="liquid-glass-strong rounded-3xl p-8 flex flex-col justify-between gap-8">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl overflow-hidden ring-1 ring-white/30 shadow-xl shrink-0">
              <img
                src={LOGO_URL}
                alt="Logo de PrismaForge"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="font-display font-bold text-2xl tracking-tight text-[var(--text-primary)]">
              PrismaForge
            </span>
          </div>

          <div className="flex flex-col gap-3">
            <h1 className="font-display font-bold text-3xl sm:text-4xl tracking-tight leading-[1.1] text-[var(--text-primary)] [text-wrap:balance]">
              Crea, prueba y mejora aplicaciones reales a partir de texto.
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
              Guarda hasta 500+ aplicaciones en tu biblioteca personal, organízalas en carpetas,
              pruébalas en pantalla completa y repáralas con IA en un solo clic.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 text-xs sm:text-sm text-[var(--text-secondary)]">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>100% gratis, sin créditos ni planes ocultos</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Sin aplicaciones falsas ni de relleno</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-sky-500 shrink-0" />
              <span>Protegido con entorno de ejecución aislado</span>
            </div>
          </div>
        </section>

        {/* Sign-in card */}
        <section className="liquid-glass-strong rounded-3xl p-8 flex flex-col justify-center gap-6">
          <div className="flex flex-col gap-2">
            <h2 className="font-display font-bold text-2xl text-[var(--text-primary)]">
              Accede a tu estudio
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Inicia sesión con tu cuenta de Google para sincronizar y proteger tu biblioteca de aplicaciones.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={() => void onSignIn()}
            className="btn-3d-primary w-full py-3.5 px-5 rounded-2xl text-sm font-semibold flex items-center justify-center gap-2.5 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Conectando...
              </>
            ) : (
              'Continuar con Google'
            )}
          </button>

          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            Solo tú puedes abrir, editar, exportar o eliminar las aplicaciones guardadas en tu espacio privado.
          </p>
        </section>
      </div>
    </div>
  );
}
