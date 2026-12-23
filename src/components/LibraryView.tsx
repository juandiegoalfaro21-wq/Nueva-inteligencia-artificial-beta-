import { useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import { AppCard } from './AppCard';
import { CATEGORY_LABELS } from '../types';
import type { AppCategory, AppRecord, Folder, SortOption } from '../types';

interface LibraryViewProps {
  title: string;
  apps: AppRecord[];
  folders: Folder[];
  favoritesOnly?: boolean;
  selectedFolderId: string | null;
  onCreateNew: () => void;
  onOpenApp: (app: AppRecord, mode: 'preview' | 'edit') => void;
  onToggleFavorite: (app: AppRecord) => void;
  onDuplicate: (app: AppRecord) => void;
  onRename: (app: AppRecord, newName: string) => Promise<void>;
  onMoveFolder: (app: AppRecord, folderId: string) => Promise<void>;
  onExportHtml: (app: AppRecord) => void;
  onDelete: (app: AppRecord) => void;
  onExportBackup: () => Promise<void>;
  onImportBackup: (file: File) => Promise<void>;
  busyBackup: boolean;
}

const PAGE_SIZE = 48;

export function LibraryView({
  title,
  apps,
  folders,
  favoritesOnly = false,
  selectedFolderId,
  onCreateNew,
  onOpenApp,
  onToggleFavorite,
  onDuplicate,
  onRename,
  onMoveFolder,
  onExportHtml,
  onDelete,
  onExportBackup,
  onImportBackup,
  busyBackup,
}: LibraryViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | AppCategory>('all');
  const [sortBy, setSortBy] = useState<SortOption>('updated');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const folderNameById = useMemo(() => {
    const map = new Map<string, string>();
    folders.forEach((f) => map.set(f.id, f.name));
    return map;
  }, [folders]);

  const presentCategories = useMemo(() => {
    const set = new Set<AppCategory>();
    apps.forEach((a) => set.add(a.category));
    return Array.from(set).sort((a, b) =>
      CATEGORY_LABELS[a].localeCompare(CATEGORY_LABELS[b], 'es')
    );
  }, [apps]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = apps.filter((app) => {
      if (favoritesOnly && !app.favorite) return false;
      if (selectedFolderId !== null && app.folderId !== selectedFolderId) return false;
      if (category !== 'all' && app.category !== category) return false;
      if (term) {
        const hay = `${app.name} ${app.description} ${app.prompt} ${CATEGORY_LABELS[app.category]}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name, 'es');
      if (sortBy === 'created') return b.createdAtMs - a.createdAtMs;
      if (sortBy === 'size') return b.codeSize - a.codeSize;
      return b.updatedAtMs - a.updatedAtMs;
    });
    return list;
  }, [apps, favoritesOnly, selectedFolderId, category, search, sortBy]);

  const shownApps = filtered.slice(0, visibleCount);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 lg:py-8 flex flex-col gap-6">
      {/* Header row */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-[var(--text-primary)]">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 font-mono-data">
            {filtered.length} {filtered.length === 1 ? 'aplicación' : 'aplicaciones'} · Capacidad para 500+
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                void onImportBackup(f);
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            disabled={busyBackup}
            onClick={() => fileInputRef.current?.click()}
            className="btn-3d-glass inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Importar
          </button>
          <button
            type="button"
            disabled={busyBackup || apps.length === 0}
            onClick={() => void onExportBackup()}
            className="btn-3d-glass inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-45"
          >
            <Download className="w-3.5 h-3.5" />
            {busyBackup ? 'Exportando...' : 'Respaldo'}
          </button>
          <button
            type="button"
            onClick={onCreateNew}
            className="btn-3d-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Nueva app
          </button>
        </div>
      </header>

      {/* Toolbar: Search + Sort */}
      <div className="liquid-glass rounded-2xl p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Buscar por nombre, descripción o idea..."
            aria-label="Buscar aplicaciones"
            className="w-full pl-10 pr-4 py-2 rounded-xl text-sm bg-white/50 dark:bg-slate-950/45 border border-slate-500/15 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)]"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <ArrowUpDown className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Ordenar aplicaciones"
            className="rounded-xl px-3 py-2 text-xs font-medium bg-white/55 dark:bg-slate-950/45 border border-slate-500/15 text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] cursor-pointer"
          >
            <option value="updated">Última edición</option>
            <option value="created">Más recientes</option>
            <option value="name">Nombre (A–Z)</option>
            <option value="size">Mayor tamaño</option>
          </select>
        </div>
      </div>

      {/* Category filter buttons */}
      {presentCategories.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              setVisibleCount(PAGE_SIZE);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              category === 'all'
                ? 'bg-[var(--accent-500)] text-white'
                : 'liquid-glass-subtle text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Todas
          </button>
          {presentCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                category === cat
                  ? 'bg-[var(--accent-500)] text-white'
                  : 'liquid-glass-subtle text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      )}

      {/* Grid or authentic empty state */}
      {shownApps.length === 0 ? (
        <div className="liquid-glass-strong rounded-3xl p-10 sm:p-14 text-center flex flex-col items-center gap-4">
          <h2 className="font-display font-semibold text-xl text-[var(--text-primary)]">
            {apps.length === 0
              ? 'Tu biblioteca todavía está vacía'
              : favoritesOnly
                ? 'Aún no tienes aplicaciones favoritas'
                : 'No hay coincidencias con tu búsqueda'}
          </h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-md">
            {apps.length === 0
              ? 'PrismaForge no incluye apps de relleno: solo aparecerán aquí las aplicaciones reales que tú crees con la IA.'
              : 'Prueba con otro término de búsqueda, cambia la categoría o crea una nueva aplicación.'}
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="btn-3d-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer mt-1"
          >
            <Plus className="w-4 h-4" />
            Crear mi primera aplicación
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {shownApps.map((app) => (
              <AppCard
                key={app.id}
                app={app}
                folders={folders}
                folderName={folderNameById.get(app.folderId) || ''}
                onOpen={onOpenApp}
                onToggleFavorite={onToggleFavorite}
                onDuplicate={onDuplicate}
                onRename={onRename}
                onMoveFolder={onMoveFolder}
                onExportHtml={onExportHtml}
                onDelete={onDelete}
              />
            ))}
          </div>

          {filtered.length > visibleCount && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                className="btn-3d-glass px-6 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
              >
                Mostrar más ({filtered.length - visibleCount} restantes)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
