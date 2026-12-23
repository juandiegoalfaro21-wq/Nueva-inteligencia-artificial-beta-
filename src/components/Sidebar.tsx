import { useState } from 'react';
import {
  Folder as FolderIcon,
  FolderPlus,
  Heart,
  LayoutGrid,
  LogOut,
  Palette,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { Folder } from '../types';

export const LOGO_URL = '/src/assets/images/prismaforge_logo_1797699075585.jpg';

export type ActiveView = 'create' | 'library' | 'favorites';

interface SidebarProps {
  activeView: ActiveView;
  selectedFolderId: string | null;
  folders: Folder[];
  totalApps: number;
  favoritesCount: number;
  appCountByFolder: Map<string, number>;
  userName: string;
  userPhoto: string | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectView: (view: ActiveView) => void;
  onSelectFolder: (folderId: string | null) => void;
  onCreateFolder: (name: string, color: string) => Promise<void>;
  onDeleteFolder: (folderId: string) => Promise<void>;
  onOpenAppearance: () => void;
  onOpenSecurity: () => void;
  onSignOut: () => void;
}

const FOLDER_COLORS = ['#2563eb', '#059669', '#7c3aed', '#e11d48', '#d97706', '#0891b2'];

export function Sidebar({
  activeView,
  selectedFolderId,
  folders,
  totalApps,
  favoritesCount,
  appCountByFolder,
  userName,
  userPhoto,
  mobileOpen,
  onCloseMobile,
  onSelectView,
  onSelectFolder,
  onCreateFolder,
  onDeleteFolder,
  onOpenAppearance,
  onOpenSecurity,
  onSignOut,
}: SidebarProps) {
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderColor, setNewFolderColor] = useState(FOLDER_COLORS[0]);
  const [savingFolder, setSavingFolder] = useState(false);

  const handleSubmitFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    setSavingFolder(true);
    try {
      await onCreateFolder(trimmed, newFolderColor);
      setNewFolderName('');
      setCreatingFolder(false);
    } finally {
      setSavingFolder(false);
    }
  };

  const navContent = (
    <div className="flex flex-col h-full p-4 gap-5">
      {/* Brand mark */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 ring-1 ring-white/25 shadow-lg">
            <img
              src={LOGO_URL}
              alt="Logo de PrismaForge"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <span className="font-display font-bold text-lg tracking-tight truncate whitespace-nowrap text-[var(--text-primary)]">
            PrismaForge
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Cerrar menú"
          className="lg:hidden p-2 rounded-lg text-[var(--text-secondary)] hover:bg-white/10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary create button */}
      <button
        type="button"
        onClick={() => {
          onSelectView('create');
          onSelectFolder(null);
          onCloseMobile();
        }}
        className="btn-3d-primary w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer"
      >
        <Plus className="w-4 h-4 shrink-0" />
        Crear nueva app
      </button>

      {/* Main views */}
      <nav className="flex flex-col gap-1" aria-label="Navegación principal">
        <button
          type="button"
          onClick={() => {
            onSelectView('library');
            onSelectFolder(null);
            onCloseMobile();
          }}
          className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeView === 'library' && selectedFolderId === null
              ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
              : 'text-[var(--text-secondary)] hover:bg-slate-500/10 hover:text-[var(--text-primary)]'
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <LayoutGrid className="w-4 h-4 shrink-0" />
            <span className="truncate">Biblioteca</span>
          </span>
          <span className="font-mono-data text-xs text-[var(--text-muted)] shrink-0">
            {totalApps}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onSelectView('favorites');
            onSelectFolder(null);
            onCloseMobile();
          }}
          className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeView === 'favorites'
              ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
              : 'text-[var(--text-secondary)] hover:bg-slate-500/10 hover:text-[var(--text-primary)]'
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Heart className="w-4 h-4 shrink-0" />
            <span className="truncate">Favoritos</span>
          </span>
          <span className="font-mono-data text-xs text-[var(--text-muted)] shrink-0">
            {favoritesCount}
          </span>
        </button>
      </nav>

      {/* Folders section */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="flex items-center justify-between px-3 mb-2">
          <span className="text-xs font-semibold text-[var(--text-muted)]">Carpetas</span>
          <button
            type="button"
            onClick={() => setCreatingFolder((v) => !v)}
            title="Crear carpeta"
            aria-label="Crear carpeta"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-slate-500/10 cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" />
          </button>
        </div>

        {creatingFolder && (
          <form onSubmit={handleSubmitFolder} className="mb-3 p-2.5 rounded-xl liquid-glass-subtle flex flex-col gap-2">
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Nombre de carpeta"
              maxLength={60}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-white/50 dark:bg-slate-900/60 border border-slate-500/20 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)]"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {FOLDER_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Color ${hex}`}
                    onClick={() => setNewFolderColor(hex)}
                    className={`w-4 h-4 rounded-full cursor-pointer transition-transform ${
                      newFolderColor === hex ? 'scale-125 ring-2 ring-white/80' : ''
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              <button
                type="submit"
                disabled={savingFolder || !newFolderName.trim()}
                className="px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--accent-500)] text-white cursor-pointer disabled:opacity-50"
              >
                Crear
              </button>
            </div>
          </form>
        )}

        <div className="flex-1 overflow-y-auto flex flex-col gap-0.5 pr-1">
          {folders.length === 0 ? (
            <p className="px-3 py-2 text-xs text-[var(--text-muted)]">
              Crea carpetas para ordenar tus apps.
            </p>
          ) : (
            folders.map((folder) => {
              const count = appCountByFolder.get(folder.id) || 0;
              const active = activeView === 'library' && selectedFolderId === folder.id;
              return (
                <div
                  key={folder.id}
                  className={`group flex items-center justify-between gap-1 px-2.5 py-2 rounded-xl text-sm transition-colors ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                      : 'text-[var(--text-secondary)] hover:bg-slate-500/10'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectView('library');
                      onSelectFolder(folder.id);
                      onCloseMobile();
                    }}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <FolderIcon className="w-4 h-4 shrink-0" style={{ color: folder.color }} />
                    <span className="truncate">{folder.name}</span>
                  </button>
                  <span className="font-mono-data text-xs text-[var(--text-muted)] shrink-0 group-hover:hidden">
                    {count}
                  </span>
                  <button
                    type="button"
                    onClick={() => void onDeleteFolder(folder.id)}
                    aria-label={`Eliminar carpeta ${folder.name}`}
                    className="hidden group-hover:flex p-1 rounded-md text-[var(--text-muted)] hover:text-rose-500 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom utilities */}
      <div className="pt-3 border-t border-slate-500/15 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => {
            onOpenAppearance();
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[var(--text-secondary)] hover:bg-slate-500/10 hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
        >
          <Palette className="w-4 h-4 shrink-0" />
          Apariencia y Navidad
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenSecurity();
            onCloseMobile();
          }}
          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm text-[var(--text-secondary)] hover:bg-slate-500/10 hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
        >
          <span className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-500" />
            Seguridad
          </span>
          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            Protegido
          </span>
        </button>

        <div className="mt-2 pt-2 border-t border-slate-500/15 flex items-center justify-between gap-2 px-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {userPhoto ? (
              <img
                src={userPhoto}
                alt={userName}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover ring-1 ring-white/20 shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center text-xs font-semibold shrink-0">
                {userName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <span className="text-xs font-medium text-[var(--text-primary)] truncate">
              {userName}
            </span>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-rose-500 hover:bg-slate-500/10 cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent Liquid Glass sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 p-4 pr-0 h-screen sticky top-0">
        <div className="liquid-glass-strong rounded-3xl h-full overflow-hidden">
          {navContent}
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[280px] max-w-[85vw] h-full p-3">
            <div className="liquid-glass-strong rounded-3xl h-full overflow-hidden">
              {navContent}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
