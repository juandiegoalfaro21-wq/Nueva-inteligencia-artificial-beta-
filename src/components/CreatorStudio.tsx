import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Folder as FolderIcon,
  Loader2,
  ShieldCheck,
  Wand2,
} from 'lucide-react';
import type { Folder } from '../types';

interface CreatorStudioProps {
  folders: Folder[];
  isGenerating: boolean;
  generationStage: string;
  errorMessage: string;
  onGenerate: (prompt: string, folderId: string) => Promise<void>;
  onOpenLibrary: () => void;
  totalApps: number;
}

const STARTER_PROMPTS = [
  {
    label: 'Calculadora financiera',
    text: 'Crea una calculadora financiera avanzada de préstamos, interés compuesto y presupuesto mensual con tabla de amortización real, gráficas limpias en SVG y botón para reiniciar.',
  },
  {
    label: 'Juego arcade espacial',
    text: 'Crea un juego arcade 2D fluido en Canvas donde piloto una nave, esquivo asteroides, disparo láser, sumo puntos y vidas, con récord guardado y controles por teclado y táctiles.',
  },
  {
    label: 'Estudio de música',
    text: 'Crea un sintetizador y caja de ritmos interactiva usando Web Audio API real, con secuenciador de 16 pasos, control de BPM, volumen, selector de forma de onda y presets de ritmo.',
  },
  {
    label: 'Brújula y GPS',
    text: 'Crea una utilidad de geolocalización y brújula en tiempo real usando navigator.geolocation, que muestre latitud, longitud, precisión, distancia a puntos guardados y un radar interactivo en SVG.',
  },
  {
    label: 'Cámara con filtros',
    text: 'Crea una cámara fotográfica interactiva que use getUserMedia para mostrar vista en vivo, permita aplicar filtros de color en tiempo real, tomar fotos en Canvas y descargarlas en PNG.',
  },
  {
    label: 'Gestor de gastos',
    text: 'Crea una aplicación de finanzas personales para registrar ingresos y gastos por categoría, calcular balance mensual real, filtrar movimientos y visualizar porcentajes en un gráfico.',
  },
];

export function CreatorStudio({
  folders,
  isGenerating,
  generationStage,
  errorMessage,
  onGenerate,
  onOpenLibrary,
  totalApps,
}: CreatorStudioProps) {
  const [prompt, setPrompt] = useState('');
  const [folderId, setFolderId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isGenerating) return;
    await onGenerate(prompt.trim(), folderId);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-8 lg:py-12 flex flex-col gap-8">
      {/* Header prose */}
      <header className="flex flex-col gap-3">
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <span>Motor de IA dedicado</span>
          <span aria-hidden="true">·</span>
          <span>Sin suscripciones ni límites</span>
          <span aria-hidden="true">·</span>
          <span>Capacidad para 500+ aplicaciones</span>
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-5xl tracking-tight text-[var(--text-primary)] leading-[1.08] [text-wrap:balance]">
          Describe cualquier aplicación y PrismaForge la construye lista para usar.
        </h1>
        <p className="text-base text-[var(--text-secondary)] max-w-2xl leading-relaxed">
          Escribe una idea corta o una especificación detallada. La IA escribe el código real,
          verifica la sintaxis automáticamente y abre tu aplicación en un entorno seguro para probarla al instante.
        </p>
      </header>

      {/* Main Liquid Glass prompt composer */}
      <form onSubmit={handleSubmit} className="liquid-glass-strong rounded-3xl p-5 sm:p-6 flex flex-col gap-4">
        <label htmlFor="pf-prompt" className="text-sm font-semibold text-[var(--text-primary)]">
          ¿Qué aplicación quieres crear hoy?
        </label>

        <textarea
          id="pf-prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={isGenerating}
          rows={6}
          maxLength={12000}
          placeholder="Ejemplo: Crea una app de entrenamiento con temporizador HIIT configurable, historial real de sesiones, alertas sonoras con Web Audio y vista de calendario mensual..."
          className="w-full rounded-2xl p-4 text-sm sm:text-base leading-relaxed bg-white/55 dark:bg-slate-950/45 border border-slate-500/20 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] resize-y min-h-[160px] disabled:opacity-60"
        />

        {errorMessage && (
          <div className="rounded-xl p-3.5 bg-rose-500/15 border border-rose-500/30 text-sm text-rose-700 dark:text-rose-200">
            {errorMessage}
          </div>
        )}

        {isGenerating && (
          <div className="rounded-2xl p-4 bg-[var(--accent-soft)] border border-sky-500/25 flex items-center gap-3">
            <Loader2 className="w-5 h-5 animate-spin shrink-0 text-[var(--accent-text)]" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {generationStage || 'Construyendo tu aplicación...'}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Revisión automática de HTML5 y sintaxis JavaScript incluida antes de entregar.
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3 min-w-0 flex-wrap">
            {folders.length > 0 && (
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <FolderIcon className="w-4 h-4 shrink-0 text-[var(--text-muted)]" />
                <select
                  value={folderId}
                  onChange={(e) => setFolderId(e.target.value)}
                  disabled={isGenerating}
                  aria-label="Guardar en carpeta"
                  className="rounded-lg px-2.5 py-2 text-xs bg-white/55 dark:bg-slate-900/55 border border-slate-500/20 text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] cursor-pointer"
                >
                  <option value="">Sin carpeta</option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <span className="font-mono-data text-xs text-[var(--text-muted)]">
              {prompt.length} / 12000
            </span>
          </div>

          <button
            type="submit"
            disabled={isGenerating || prompt.trim().length < 4}
            className="btn-3d-primary inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generando aplicación...
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4" />
                Crear aplicación
              </>
            )}
          </button>
        </div>
      </form>

      {/* Starter prompt buttons (never add fake apps to library) */}
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-[var(--text-secondary)]">
          Ideas rápidas para probar el generador
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {STARTER_PROMPTS.map((item) => (
            <button
              key={item.label}
              type="button"
              disabled={isGenerating}
              onClick={() => setPrompt(item.text)}
              className="liquid-glass rounded-2xl p-3.5 text-left hover:translate-y-[-2px] cursor-pointer disabled:opacity-50 flex flex-col gap-1"
            >
              <span className="text-sm font-semibold text-[var(--text-primary)]">{item.label}</span>
              <span className="text-xs text-[var(--text-muted)] line-clamp-2">{item.text}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Quality assurance & library link row */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-500/15">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">Revisión automática</p>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Valida scripts y corrige fallos de sintaxis antes de abrir cada app.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-sky-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">Entorno aislado</p>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Ejecuta tus apps en un sandbox seguro sin exponer tu cuenta.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenLibrary}
          className="flex items-center justify-between gap-3 rounded-2xl p-3 liquid-glass hover:translate-y-[-1px] text-left cursor-pointer"
        >
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Tu biblioteca ({totalApps})
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Solo apps reales creadas por ti
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
        </button>
      </section>
    </div>
  );
}
