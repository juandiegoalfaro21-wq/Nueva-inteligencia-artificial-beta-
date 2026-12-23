import {
  CheckCircle2,
  Lock,
  Moon,
  ShieldCheck,
  Snowflake,
  Sun,
  X,
} from 'lucide-react';
import { ACCENT_PRESETS } from '../types';
import type { AccentTheme, ColorMode } from '../types';

interface AppearanceModalProps {
  theme: ColorMode;
  accent: AccentTheme;
  christmasMode: boolean;
  onChangeTheme: (theme: ColorMode) => void;
  onChangeAccent: (accent: AccentTheme) => void;
  onToggleChristmas: (enabled: boolean) => void;
  onClose: () => void;
}

export function AppearanceModal({
  theme,
  accent,
  christmasMode,
  onChangeTheme,
  onChangeAccent,
  onToggleChristmas,
  onClose,
}: AppearanceModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md">
      <div className="liquid-glass-strong rounded-3xl w-full max-w-md p-6 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-xl text-[var(--text-primary)]">
            Apariencia y temas
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel de apariencia"
            className="p-2 rounded-xl text-[var(--text-muted)] hover:bg-slate-500/15 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Light / Dark mode */}
        <div className="flex flex-col gap-2.5">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">Tema visual</span>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              className={`flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-sm font-semibold cursor-pointer transition-all ${
                theme === 'light'
                  ? 'btn-3d-primary'
                  : 'btn-3d-glass'
              }`}
            >
              <Sun className="w-4 h-4" />
              Claro
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              className={`flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-sm font-semibold cursor-pointer transition-all ${
                theme === 'dark'
                  ? 'btn-3d-primary'
                  : 'btn-3d-glass'
              }`}
            >
              <Moon className="w-4 h-4" />
              Oscuro
            </button>
          </div>
        </div>

        {/* Accent color presets */}
        <div className="flex flex-col gap-2.5">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">Color principal</span>
          <div className="grid grid-cols-5 gap-2">
            {ACCENT_PRESETS.map((preset) => {
              const selected = accent === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangeAccent(preset.id)}
                  className={`flex flex-col items-center gap-1.5 p-2 rounded-2xl cursor-pointer transition-transform ${
                    selected ? 'bg-[var(--accent-soft)] scale-105' : 'hover:bg-slate-500/10'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full shadow-md ${
                      selected ? 'ring-2 ring-white/90 ring-offset-2 ring-offset-slate-900/40' : ''
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  />
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional realistic Christmas mode */}
        <div className="pt-3 border-t border-slate-500/15 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">
              <Snowflake className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">Modo Navideño</p>
              <p className="text-xs text-[var(--text-muted)]">
                Aldea invernal, nieve, pinos y luces sin afectar tus funciones.
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={christmasMode}
            onClick={() => onToggleChristmas(!christmasMode)}
            className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer shrink-0 ${
              christmasMode ? 'bg-emerald-500' : 'bg-slate-500/35'
            }`}
          >
            <span
              className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                christmasMode ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn-3d-primary w-full py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
        >
          Listo
        </button>
      </div>
    </div>
  );
}

interface SecurityModalProps {
  totalApps: number;
  onClose: () => void;
}

export function SecurityModal({ totalApps, onClose }: SecurityModalProps) {
  const protections = [
    {
      title: 'Credenciales de IA en servidor',
      detail: 'El motor de generación se ejecuta únicamente desde el servidor, nunca en el navegador.',
    },
    {
      title: 'Vista previa en entorno aislado',
      detail: 'Cada aplicación se prueba en un iframe independiente sin acceso a tu cuenta ni sesión.',
    },
    {
      title: 'Biblioteca privada por usuario',
      detail: 'Tus aplicaciones, carpetas y mensajes solo pueden ser consultados por tu cuenta verificada.',
    },
    {
      title: 'Revisión automática antes de entregar',
      detail: 'Cada aplicación pasa una comprobación de estructura HTML5 y sintaxis JavaScript.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md">
      <div className="liquid-glass-strong rounded-3xl w-full max-w-md p-6 flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-xl text-[var(--text-primary)]">
                Estado: Protegido
              </h2>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                {totalApps} {totalApps === 1 ? 'aplicación resguardada' : 'aplicaciones resguardadas'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel de seguridad"
            className="p-2 rounded-xl text-[var(--text-muted)] hover:bg-slate-500/15 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {protections.map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3 p-3 rounded-2xl liquid-glass-subtle"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
                  {item.detail}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] px-1">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>Puedes exportar una copia de respaldo completa en formato JSON cuando lo desees.</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn-3d-primary w-full py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
        >
          Cerrar
        </button>
      </div>
    </div>
  );
}
