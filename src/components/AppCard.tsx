import { useState } from 'react';
import {
  AlertTriangle,
  Copy,
  Download,
  FolderInput,
  Heart,
  MoreVertical,
  Pencil,
  Play,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AppIcon, formatBytes, formatDateShort } from '../lib/icons';
import { CATEGORY_LABELS } from '../types';
import type { AppRecord, Folder } from '../types';

interface AppCardProps {
  app: AppRecord;
  folders: Folder[];
  folderName: string;
  onOpen: (app: AppRecord, mode: 'preview' | 'edit') => void;
  onToggleFavorite: (app: AppRecord) => void;
  onDuplicate: (app: AppRecord) => void;
  onRename: (app: AppRecord, newName: string) => Promise<void>;
  onMoveFolder: (app: AppRecord, folderId: string) => Promise<void>;
  onExportHtml: (app: AppRecord) => void;
  onDelete: (app: AppRecord) => void;
}

export function AppCard({
  app,
  folders,
  folderName,
  onOpen,
  onToggleFavorite,
  onDuplicate,
  onRename,
  onMoveFolder,
  onExportHtml,
  onDelete,
}: AppCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState(app.name);
  const [moving, setMoving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftName.trim();
    if (!cleaned) return;
    await onRename(app, cleaned);
    setRenaming(false);
  };

  return (
    <article className="liquid-glass rounded-3xl p-5 flex flex-col gap-4 hover:translate-y-[-2px] group">
      {/* Top row: Icon + Title + Favorite + Menu */}
      <div className="flex items-start gap-3.5">
        <button
          type="button"
          onClick={() => onOpen(app, 'preview')}
          className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg cursor-pointer transition-transform group-hover:scale-105"
          style={{
            background: `linear-gradient(145deg, ${app.accentColor}, color-mix(in srgb, ${app.accentColor} 68%, black 32%))`,
            boxShadow: `0 8px 20px -8px ${app.accentColor}aa`,
          }}
          aria-label={`Abrir ${app.name}`}
        >
          <AppIcon iconKey={app.iconKey} className="w-6 h-6" />
        </button>

        <div className="min-w-0 flex-1">
          {renaming ? (
            <form onSubmit={handleRenameSubmit} className="flex items-center gap-1.5">
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={100}
                autoFocus
                className="w-full px-2 py-1 text-sm font-semibold rounded-lg bg-white/70 dark:bg-slate-900/70 border border-slate-500/30 text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)]"
              />
              <button
                type="submit"
                className="px-2 py-1 text-xs font-medium rounded-lg bg-[var(--accent-500)] text-white cursor-pointer shrink-0"
              >
                OK
              </button>
            </form>
          ) : (
            <h3 className="font-display font-semibold text-base text-[var(--text-primary)] truncate">
              {app.name}
            </h3>
          )}

          {/* Clean unboxed metadata */}
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] mt-0.5 truncate">
            <span>{CATEGORY_LABELS[app.category] || 'Otros'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-data">{formatDateShort(app.createdAtMs)}</span>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0 relative">
          <button
            type="button"
            onClick={() => onToggleFavorite(app)}
            aria-label={app.favorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
            className={`p-2 rounded-xl transition-colors cursor-pointer ${
              app.favorite
                ? 'text-rose-500'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-slate-500/10'
            }`}
          >
            <Heart className={`w-4 h-4 ${app.favorite ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuOpen((v) => !v);
              setMoving(false);
              setConfirmDelete(false);
            }}
            aria-label="Más opciones"
            className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-slate-500/10 cursor-pointer"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setMenuOpen(false)}
                aria-hidden="true"
              />
              <div className="absolute right-0 top-10 z-30 w-52 rounded-2xl liquid-glass-strong p-1.5 shadow-2xl flex flex-col gap-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setDraftName(app.name);
                    setRenaming(true);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl text-[var(--text-primary)] hover:bg-slate-500/15 cursor-pointer text-left"
                >
                  <Pencil className="w-3.5 h-3.5" /> Renombrar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDuplicate(app);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl text-[var(--text-primary)] hover:bg-slate-500/15 cursor-pointer text-left"
                >
                  <Copy className="w-3.5 h-3.5" /> Duplicar
                </button>
                <button
                  type="button"
                  onClick={() => setMoving((v) => !v)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl text-[var(--text-primary)] hover:bg-slate-500/15 cursor-pointer text-left"
                >
                  <FolderInput className="w-3.5 h-3.5" /> Mover a carpeta
                </button>
                {moving && (
                  <div className="px-2 py-1 flex flex-col gap-1 border-y border-slate-500/15 my-1">
                    <button
                      type="button"
                      onClick={() => {
                        void onMoveFolder(app, '');
                        setMenuOpen(false);
                      }}
                      className="text-xs px-2 py-1 rounded-lg hover:bg-slate-500/15 text-left text-[var(--text-secondary)] cursor-pointer"
                    >
                      Sin carpeta
                    </button>
                    {folders.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          void onMoveFolder(app, f.id);
                          setMenuOpen(false);
                        }}
                        className="text-xs px-2 py-1 rounded-lg hover:bg-slate-500/15 text-left text-[var(--text-primary)] truncate cursor-pointer"
                      >
                        {f.name}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onExportHtml(app);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl text-[var(--text-primary)] hover:bg-slate-500/15 cursor-pointer text-left"
                >
                  <Download className="w-3.5 h-3.5" /> Exportar HTML
                </button>
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 cursor-pointer text-left"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Eliminar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete(app);
                    }}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded-xl bg-rose-600 text-white cursor-pointer text-left"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Confirmar eliminación
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Description */}
      <p className="text-xs sm:text-sm text-[var(--text-secondary)] line-clamp-2 min-h-[2.5rem] leading-relaxed">
        {app.description || app.prompt}
      </p>

      {/* Secondary unboxed details */}
      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <span className="truncate">
          {folderName ? folderName : 'Biblioteca principal'}
        </span>
        <span className="font-mono-data shrink-0">
          v{app.version} · {formatBytes(app.codeSize)}
        </span>
      </div>

      {app.status === 'error' && (
        <div className="flex items-center gap-2 text-xs text-rose-600 dark:text-rose-300">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Error detectado · Lista para reparar con IA</span>
        </div>
      )}

      {/* Primary actions */}
      <div className="grid grid-cols-2 gap-2 pt-1 mt-auto">
        <button
          type="button"
          onClick={() => onOpen(app, 'preview')}
          className="btn-3d-primary flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 fill-current shrink-0" />
          Abrir / Probar
        </button>
        <button
          type="button"
          onClick={() => onOpen(app, 'edit')}
          className="btn-3d-glass flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          Editar con IA
        </button>
      </div>
    </article>
  );
}
