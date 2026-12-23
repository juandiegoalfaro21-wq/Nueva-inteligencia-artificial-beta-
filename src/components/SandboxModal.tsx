import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Download,
  FileJson,
  Loader2,
  Maximize2,
  Minimize2,
  Monitor,
  Play,
  RotateCcw,
  Send,
  Smartphone,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { editAppWithAi, repairAppWithAi } from '../lib/aiClient';
import {
  addMessage,
  exportAppAsHtml,
  exportAppAsJson,
  getAppSource,
  listMessages,
  stripShimForExport,
  updateAppFromAi,
  updateAppStatus,
} from '../lib/storage';
import { AppIcon, formatBytes } from '../lib/icons';
import type { AppMessage, AppRecord } from '../types';

interface SandboxModalProps {
  uid: string;
  app: AppRecord;
  initialMode: 'preview' | 'edit';
  initialCode?: string;
  initialReviewNotes?: string[];
  onClose: () => void;
  onAppUpdated: (updated: AppRecord) => void;
}

export function SandboxModal({
  uid,
  app,
  initialMode,
  initialCode,
  initialReviewNotes = [],
  onClose,
  onAppUpdated,
}: SandboxModalProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const [currentApp, setCurrentApp] = useState<AppRecord>(app);
  const [htmlCode, setHtmlCode] = useState<string>(initialCode || '');
  const [loadingCode, setLoadingCode] = useState<boolean>(!initialCode);
  const [sideTab, setSideTab] = useState<'none' | 'chat' | 'code'>(
    initialMode === 'edit' ? 'chat' : 'none'
  );
  const [fullscreen, setFullscreen] = useState(false);
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [reloadKey, setReloadKey] = useState(0);

  const [runtimeError, setRuntimeError] = useState<string>(app.status === 'error' ? app.lastError : '');
  const [messages, setMessages] = useState<AppMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiNotice, setAiNotice] = useState<string>(
    initialReviewNotes.length > 0 ? initialReviewNotes.join(' ') : ''
  );
  const [copied, setCopied] = useState(false);

  // Load app source on demand
  useEffect(() => {
    let active = true;
    if (initialCode) {
      setHtmlCode(initialCode);
      setLoadingCode(false);
      return;
    }
    setLoadingCode(true);
    void getAppSource(uid, app.id)
      .then((code) => {
        if (!active) return;
        setHtmlCode(code);
      })
      .finally(() => {
        if (active) setLoadingCode(false);
      });
    return () => {
      active = false;
    };
  }, [uid, app.id, initialCode]);

  // Load chat history
  useEffect(() => {
    let active = true;
    setLoadingMessages(true);
    void listMessages(uid, app.id)
      .then((msgs) => {
        if (active) setMessages(msgs);
      })
      .catch(() => {
        if (active) setMessages([]);
      })
      .finally(() => {
        if (active) setLoadingMessages(false);
      });
    return () => {
      active = false;
    };
  }, [uid, app.id]);

  // Scroll chat to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sideTab]);

  // Listen to verified runtime error messages from sandboxed iframe
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return;
      const data = event.data as { type?: string; message?: string } | null;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'PRISMAFORGE_RUNTIME_ERROR' && typeof data.message === 'string') {
        const msg = data.message.slice(0, 1200);
        setRuntimeError(msg);
        void updateAppStatus(uid, currentApp.id, 'error', msg)
          .then(() => {
            const next = { ...currentApp, status: 'error' as const, lastError: msg };
            setCurrentApp(next);
            onAppUpdated(next);
          })
          .catch(() => {});
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [uid, currentApp, onAppUpdated]);

  const handleSendEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = chatInput.trim();
    if (!prompt || aiBusy || !htmlCode) return;

    setAiBusy(true);
    setAiNotice('');
    setChatInput('');
    try {
      const userMsg = await addMessage(uid, currentApp.id, 'user', prompt);
      setMessages((prev) => [...prev, userMsg]);

      const result = await editAppWithAi({
        prompt,
        currentName: currentApp.name,
        currentCode: htmlCode,
        chatHistory: [...messages, userMsg].slice(-8).map((m) => ({
          role: m.role,
          content: m.content,
        })),
      });

      const updated = await updateAppFromAi(uid, currentApp, {
        name: result.name,
        description: result.description,
        category: result.category,
        iconKey: result.iconKey,
        accentColor: result.accentColor,
        htmlCode: result.htmlCode,
      });

      setCurrentApp(updated);
      setHtmlCode(result.htmlCode);
      setRuntimeError('');
      setReloadKey((k) => k + 1);
      onAppUpdated(updated);

      const assistantText = [result.summary, ...result.reviewNotes].filter(Boolean).join('\n');
      const assistantMsg = await addMessage(uid, updated.id, 'assistant', assistantText);
      setMessages((prev) => [...prev, assistantMsg]);
      setAiNotice('Cambios aplicados y revisados automáticamente.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo aplicar el cambio.';
      setAiNotice(msg);
    } finally {
      setAiBusy(false);
    }
  };

  const handleRepair = async () => {
    if (aiBusy || !htmlCode) return;
    const errorToFix = runtimeError || 'Verifica errores ocultos, botones sin respuesta o fallos de diseño.';
    setAiBusy(true);
    setSideTab('chat');
    setAiNotice('Analizando y reparando el error con IA...');
    try {
      const userMsg = await addMessage(uid, currentApp.id, 'user', `Arreglar con IA: ${errorToFix}`);
      setMessages((prev) => [...prev, userMsg]);

      const result = await repairAppWithAi({
        currentName: currentApp.name,
        currentCode: htmlCode,
        errorMessage: errorToFix,
      });

      const updated = await updateAppFromAi(uid, currentApp, {
        name: result.name,
        description: result.description,
        category: result.category,
        iconKey: result.iconKey,
        accentColor: result.accentColor,
        htmlCode: result.htmlCode,
      });

      setCurrentApp(updated);
      setHtmlCode(result.htmlCode);
      setRuntimeError('');
      setReloadKey((k) => k + 1);
      onAppUpdated(updated);

      const assistantText = [result.summary, ...result.reviewNotes].filter(Boolean).join('\n');
      const assistantMsg = await addMessage(uid, updated.id, 'assistant', assistantText);
      setMessages((prev) => [...prev, assistantMsg]);
      setAiNotice('Aplicación reparada y recargada en el entorno de prueba.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo reparar la aplicación.';
      setAiNotice(msg);
    } finally {
      setAiBusy(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(stripShimForExport(htmlCode));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API blocked
    }
  };

  const cleanCode = stripShimForExport(htmlCode);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col bg-slate-950/75 backdrop-blur-xl ${
        fullscreen ? 'p-0' : 'p-2 sm:p-4'
      }`}
    >
      <div
        className={`flex-1 flex flex-col overflow-hidden liquid-glass-strong ${
          fullscreen ? 'rounded-none' : 'rounded-3xl'
        }`}
      >
        {/* Top bar */}
        <header className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-500/15 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow"
              style={{ backgroundColor: currentApp.accentColor }}
            >
              <AppIcon iconKey={currentApp.iconKey} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-semibold text-sm sm:text-base text-[var(--text-primary)] truncate">
                {currentApp.name}
              </h2>
              <p className="text-xs text-[var(--text-muted)] font-mono-data truncate">
                v{currentApp.version} · {formatBytes(htmlCode.length || currentApp.codeSize)} · Entorno aislado
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Viewport controls */}
            <div className="hidden md:flex items-center gap-0.5 p-1 rounded-xl liquid-glass-subtle">
              <button
                type="button"
                onClick={() => setDevice('desktop')}
                aria-label="Vista escritorio"
                className={`p-1.5 rounded-lg cursor-pointer ${
                  device === 'desktop' ? 'bg-[var(--accent-500)] text-white' : 'text-[var(--text-muted)]'
                }`}
              >
                <Monitor className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setDevice('mobile')}
                aria-label="Vista móvil"
                className={`p-1.5 rounded-lg cursor-pointer ${
                  device === 'mobile' ? 'bg-[var(--accent-500)] text-white' : 'text-[var(--text-muted)]'
                }`}
              >
                <Smartphone className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setRuntimeError('');
                setReloadKey((k) => k + 1);
              }}
              title="Reiniciar vista previa"
              aria-label="Reiniciar vista previa"
              className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-slate-500/15 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setSideTab((t) => (t === 'chat' ? 'none' : 'chat'))}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
                sideTab === 'chat'
                  ? 'bg-[var(--accent-500)] text-white'
                  : 'btn-3d-glass'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Editar con IA</span>
            </button>

            <button
              type="button"
              onClick={() => setSideTab((t) => (t === 'code' ? 'none' : 'code'))}
              title="Ver código y exportar"
              aria-label="Ver código y exportar"
              className={`p-2 rounded-xl cursor-pointer ${
                sideTab === 'code'
                  ? 'bg-[var(--accent-500)] text-white'
                  : 'text-[var(--text-secondary)] hover:bg-slate-500/15'
              }`}
            >
              <Code2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setFullscreen((f) => !f)}
              title={fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
              aria-label={fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
              className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-slate-500/15 cursor-pointer"
            >
              {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar vista previa"
              className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-rose-500/20 hover:text-rose-400 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Runtime error banner with instant AI repair */}
        {runtimeError && (
          <div className="px-4 py-2.5 bg-rose-500/15 border-b border-rose-500/30 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
              <p className="text-xs text-rose-700 dark:text-rose-200 truncate">
                Error detectado: {runtimeError}
              </p>
            </div>
            <button
              type="button"
              disabled={aiBusy}
              onClick={() => void handleRepair()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer disabled:opacity-50 shrink-0"
            >
              {aiBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wrench className="w-3.5 h-3.5" />}
              Arreglar con IA
            </button>
          </div>
        )}

        {/* Workspace body: Live sandbox + optional AI Chat or Code Inspector */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* Sandboxed live iframe */}
          <main className="flex-1 min-w-0 bg-slate-900/40 flex items-center justify-center p-2 sm:p-4 overflow-hidden relative">
            {loadingCode ? (
              <div className="flex flex-col items-center gap-3 text-[var(--text-secondary)]">
                <Loader2 className="w-7 h-7 animate-spin text-[var(--accent-text)]" />
                <span className="text-sm">Cargando aplicación en el entorno aislado...</span>
              </div>
            ) : !htmlCode ? (
              <div className="text-center text-sm text-[var(--text-muted)]">
                No se pudo cargar el código fuente de esta aplicación.
              </div>
            ) : (
              <div
                className={`h-full transition-all duration-200 rounded-2xl overflow-hidden bg-white shadow-2xl ring-1 ring-white/15 ${
                  device === 'mobile' ? 'w-[390px] max-w-full' : 'w-full'
                }`}
              >
                <iframe
                  key={`${currentApp.id}-${currentApp.version}-${reloadKey}`}
                  ref={iframeRef}
                  title={`Vista previa de ${currentApp.name}`}
                  srcDoc={htmlCode}
                  sandbox="allow-scripts allow-forms allow-modals allow-downloads"
                  allow="camera; microphone; geolocation"
                  className="w-full h-full border-0 bg-white"
                />
              </div>
            )}
          </main>

          {/* Right Panel: AI Chat Editor */}
          {sideTab === 'chat' && (
            <aside className="w-full sm:w-[360px] lg:w-[400px] shrink-0 border-l border-slate-500/15 flex flex-col bg-[var(--glass-bg-strong)]">
              <div className="px-4 py-3 border-b border-slate-500/15 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Asistente de edición IA
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Pide mejoras, correcciones o nuevas funciones.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRepair()}
                  disabled={aiBusy}
                  title="Revisión y reparación rápida"
                  className="btn-3d-glass inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  Reparar
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
                {loadingMessages ? (
                  <div className="flex justify-center py-6">
                    <Loader2 className="w-5 h-5 animate-spin text-[var(--text-muted)]" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-xs text-[var(--text-muted)] leading-relaxed flex flex-col gap-2">
                    <p>Escribe cualquier cambio que quieras aplicar a {currentApp.name}.</p>
                    <div className="flex flex-col gap-1.5 pt-1">
                      {[
                        'Hazla más bonita y mejora los colores',
                        'Agrega soporte para guardar datos localmente',
                        'Añade animaciones más suaves y sonidos',
                      ].map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => setChatInput(suggestion)}
                          className="text-left p-2.5 rounded-xl liquid-glass-subtle hover:bg-[var(--accent-soft)] text-[var(--text-primary)] cursor-pointer transition-colors"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((m) => (
                    <div
                      key={m.id}
                      className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap break-words ${
                        m.role === 'user'
                          ? 'self-end bg-[var(--accent-500)] text-white'
                          : 'self-start liquid-glass-subtle text-[var(--text-primary)]'
                      }`}
                    >
                      {m.content}
                    </div>
                  ))
                )}

                {aiBusy && (
                  <div className="self-start rounded-2xl px-3.5 py-2.5 text-xs liquid-glass-subtle flex items-center gap-2 text-[var(--text-secondary)]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Actualizando y verificando código...
                  </div>
                )}

                {aiNotice && !aiBusy && (
                  <p className="text-xs text-[var(--accent-text)] px-1">{aiNotice}</p>
                )}
                <div ref={messagesEndRef} />
              </div>

              <form
                onSubmit={handleSendEdit}
                className="p-3 border-t border-slate-500/15 flex items-end gap-2"
              >
                <textarea
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void handleSendEdit(e);
                    }
                  }}
                  rows={2}
                  disabled={aiBusy}
                  placeholder="Ej.: Agrega modo oscuro, corrige un botón o suma una función..."
                  className="flex-1 rounded-xl p-2.5 text-xs bg-white/55 dark:bg-slate-950/45 border border-slate-500/20 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] resize-none"
                />
                <button
                  type="submit"
                  disabled={aiBusy || chatInput.trim().length < 2}
                  aria-label="Enviar cambio a la IA"
                  className="btn-3d-primary p-2.5 rounded-xl cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </aside>
          )}

          {/* Right Panel: Source Code & Export */}
          {sideTab === 'code' && (
            <aside className="w-full sm:w-[380px] lg:w-[440px] shrink-0 border-l border-slate-500/15 flex flex-col bg-[var(--glass-bg-strong)]">
              <div className="px-4 py-3 border-b border-slate-500/15 flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Código y exportación
                </h3>
                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  className="btn-3d-glass inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copiado' : 'Copiar'}
                </button>
              </div>

              <div className="p-3 border-b border-slate-500/15 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => exportAppAsHtml(currentApp, htmlCode)}
                  className="btn-3d-primary flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Descargar HTML
                </button>
                <button
                  type="button"
                  onClick={() => exportAppAsJson(currentApp, htmlCode)}
                  className="btn-3d-glass flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  <FileJson className="w-3.5 h-3.5" />
                  Copia JSON
                </button>
              </div>

              <div className="flex-1 overflow-auto p-3 bg-slate-950/80">
                <pre className="font-mono-data text-[11px] leading-relaxed text-slate-200 whitespace-pre">
                  {cleanCode}
                </pre>
              </div>

              <div className="px-4 py-2.5 border-t border-slate-500/15 flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>HTML5 autónomo listo para abrir o publicar</span>
                <button
                  type="button"
                  onClick={() => setSideTab('none')}
                  className="inline-flex items-center gap-1 text-[var(--accent-text)] font-medium cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  Probar
                </button>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
