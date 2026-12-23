import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { Loader2, Menu, Moon, ShieldCheck, Snowflake, Sun } from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import { generateAppWithAi } from './lib/aiClient';
import {
  createAppWithSource,
  createFolder,
  deleteApp,
  deleteFolder,
  duplicateApp,
  exportAppAsHtml,
  exportLibraryBackup,
  getAppSource,
  importBackupJson,
  listApps,
  listFolders,
  loadUserSettings,
  moveAppToFolder,
  renameApp,
  saveUserSettings,
  toggleFavoriteApp,
} from './lib/storage';
import { AuthGate } from './components/AuthGate';
import { BackdropLayer } from './components/BackdropLayer';
import { CreatorStudio } from './components/CreatorStudio';
import { LibraryView } from './components/LibraryView';
import { SandboxModal } from './components/SandboxModal';
import { AppearanceModal, SecurityModal } from './components/SettingsPanels';
import { LOGO_URL, Sidebar } from './components/Sidebar';
import type { ActiveView } from './components/Sidebar';
import type { AccentTheme, AppRecord, ColorMode, Folder } from './types';

interface SandboxSession {
  app: AppRecord;
  mode: 'preview' | 'edit';
  initialCode?: string;
  reviewNotes?: string[];
}

interface ToastState {
  message: string;
  kind: 'success' | 'error';
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [theme, setTheme] = useState<ColorMode>('dark');
  const [accent, setAccent] = useState<AccentTheme>('sapphire');
  const [christmasMode, setChristmasMode] = useState(false);

  const [apps, setApps] = useState<AppRecord[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const [activeView, setActiveView] = useState<ActiveView>('create');
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [showAppearance, setShowAppearance] = useState(false);
  const [showSecurity, setShowSecurity] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStage, setGenerationStage] = useState('');
  const [genError, setGenError] = useState('');

  const [sandbox, setSandbox] = useState<SandboxSession | null>(null);
  const [busyBackup, setBusyBackup] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback((message: string, kind: 'success' | 'error' = 'success') => {
    setToast({ message, kind });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  // Sync Tailwind v4 dark class & accent variable on root html element
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark' || christmasMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-accent', accent);
  }, [theme, accent, christmasMode]);

  // Track Firebase auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load user workspace when signed in
  useEffect(() => {
    if (!authReady || !user) {
      setApps([]);
      setFolders([]);
      return;
    }
    let active = true;
    setLoadingData(true);
    void Promise.all([
      loadUserSettings(user.uid),
      listFolders(user.uid),
      listApps(user.uid),
    ])
      .then(([prefs, loadedFolders, loadedApps]) => {
        if (!active) return;
        setTheme(prefs.theme);
        setAccent(prefs.accent);
        setChristmasMode(prefs.christmasMode);
        setFolders(loadedFolders);
        setApps(loadedApps);
        if (loadedApps.length > 0) {
          setActiveView('library');
        }
      })
      .catch((err) => {
        if (!active) return;
        console.error(err);
        notify('No se pudo cargar tu biblioteca. Revisa tu conexión e inténtalo de nuevo.', 'error');
      })
      .finally(() => {
        if (active) setLoadingData(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, user, notify]);

  const persistPreferences = useCallback(
    async (next: { theme: ColorMode; accent: AccentTheme; christmasMode: boolean }) => {
      if (!user) return;
      try {
        await saveUserSettings(user.uid, next);
      } catch (err) {
        console.error(err);
      }
    },
    [user]
  );

  const handleChangeTheme = (nextTheme: ColorMode) => {
    setTheme(nextTheme);
    void persistPreferences({ theme: nextTheme, accent, christmasMode });
  };

  const handleChangeAccent = (nextAccent: AccentTheme) => {
    setAccent(nextAccent);
    void persistPreferences({ theme, accent: nextAccent, christmasMode });
  };

  const handleToggleChristmas = (enabled: boolean) => {
    setChristmasMode(enabled);
    void persistPreferences({ theme, accent, christmasMode: enabled });
  };

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!/popup-closed-by-user|cancelled-popup-request/i.test(msg)) {
        setAuthError('No se pudo iniciar sesión con Google. Inténtalo de nuevo.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setSandbox(null);
    setActiveView('create');
    setSelectedFolderId(null);
  };

  const handleGenerateApp = async (prompt: string, folderId: string) => {
    if (!user) return;
    setIsGenerating(true);
    setGenError('');
    setGenerationStage('Analizando tu idea y diseñando la arquitectura...');

    const stageTimer1 = setTimeout(
      () => setGenerationStage('Escribiendo código HTML5, CSS y JavaScript real...'),
      2600
    );
    const stageTimer2 = setTimeout(
      () => setGenerationStage('Revisando sintaxis y preparando vista previa...'),
      6800
    );

    try {
      const result = await generateAppWithAi(prompt);
      const created = await createAppWithSource(user.uid, {
        name: result.name,
        description: result.description,
        category: result.category,
        iconKey: result.iconKey,
        accentColor: result.accentColor,
        folderId,
        prompt,
        htmlCode: result.htmlCode,
        summary: [result.summary, ...result.reviewNotes].filter(Boolean).join('\n'),
      });

      setApps((prev) => [created, ...prev]);
      setSandbox({
        app: created,
        mode: 'preview',
        initialCode: result.htmlCode,
        reviewNotes: result.reviewNotes,
      });
      notify(`"${created.name}" creada y revisada automáticamente.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo crear la aplicación.';
      setGenError(message);
      notify(message, 'error');
    } finally {
      clearTimeout(stageTimer1);
      clearTimeout(stageTimer2);
      setIsGenerating(false);
      setGenerationStage('');
    }
  };

  const handleCreateFolder = async (name: string, color: string) => {
    if (!user) return;
    try {
      const created = await createFolder(user.uid, name, color);
      setFolders((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name, 'es')));
      notify(`Carpeta "${created.name}" creada.`);
    } catch {
      notify('No se pudo crear la carpeta.', 'error');
    }
  };

  const handleDeleteFolder = async (folderId: string) => {
    if (!user) return;
    try {
      await deleteFolder(user.uid, folderId);
      setFolders((prev) => prev.filter((f) => f.id !== folderId));
      // Detach apps in memory & Firestore
      const affected = apps.filter((a) => a.folderId === folderId);
      await Promise.all(affected.map((a) => moveAppToFolder(user.uid, a.id, '')));
      setApps((prev) => prev.map((a) => (a.folderId === folderId ? { ...a, folderId: '' } : a)));
      if (selectedFolderId === folderId) setSelectedFolderId(null);
      notify('Carpeta eliminada.');
    } catch {
      notify('No se pudo eliminar la carpeta.', 'error');
    }
  };

  const handleToggleFavorite = async (app: AppRecord) => {
    if (!user) return;
    const nextFav = !app.favorite;
    setApps((prev) => prev.map((a) => (a.id === app.id ? { ...a, favorite: nextFav } : a)));
    try {
      await toggleFavoriteApp(user.uid, app.id, nextFav);
    } catch {
      setApps((prev) => prev.map((a) => (a.id === app.id ? { ...a, favorite: app.favorite } : a)));
      notify('No se pudo actualizar favoritos.', 'error');
    }
  };

  const handleDuplicate = async (app: AppRecord) => {
    if (!user) return;
    try {
      const copy = await duplicateApp(user.uid, app);
      setApps((prev) => [copy, ...prev]);
      notify(`"${copy.name}" creada.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo duplicar la app.', 'error');
    }
  };

  const handleRename = async (app: AppRecord, newName: string) => {
    if (!user) return;
    try {
      await renameApp(user.uid, app.id, newName);
      setApps((prev) =>
        prev.map((a) => (a.id === app.id ? { ...a, name: newName, updatedAtMs: Date.now() } : a))
      );
      notify('Nombre actualizado.');
    } catch {
      notify('No se pudo renombrar la aplicación.', 'error');
    }
  };

  const handleMoveFolder = async (app: AppRecord, folderId: string) => {
    if (!user) return;
    try {
      await moveAppToFolder(user.uid, app.id, folderId);
      setApps((prev) =>
        prev.map((a) => (a.id === app.id ? { ...a, folderId, updatedAtMs: Date.now() } : a))
      );
      notify(folderId ? 'Aplicación movida a la carpeta.' : 'Aplicación movida a la biblioteca principal.');
    } catch {
      notify('No se pudo mover la aplicación.', 'error');
    }
  };

  const handleExportHtml = async (app: AppRecord) => {
    if (!user) return;
    try {
      const code = await getAppSource(user.uid, app.id);
      if (!code) throw new Error('Sin código disponible.');
      exportAppAsHtml(app, code);
      notify(`"${app.name}.html" descargado.`);
    } catch {
      notify('No se pudo exportar el archivo HTML.', 'error');
    }
  };

  const handleDeleteApp = async (app: AppRecord) => {
    if (!user) return;
    try {
      await deleteApp(user.uid, app.id);
      setApps((prev) => prev.filter((a) => a.id !== app.id));
      if (sandbox?.app.id === app.id) setSandbox(null);
      notify(`"${app.name}" eliminada.`);
    } catch {
      notify('No se pudo eliminar la aplicación.', 'error');
    }
  };

  const handleExportBackup = async () => {
    if (!user || apps.length === 0) return;
    setBusyBackup(true);
    try {
      const count = await exportLibraryBackup(user.uid, apps, folders);
      notify(`Respaldo descargado con ${count} ${count === 1 ? 'aplicación' : 'aplicaciones'}.`);
    } catch {
      notify('No se pudo crear el archivo de respaldo.', 'error');
    } finally {
      setBusyBackup(false);
    }
  };

  const handleImportBackup = async (file: File) => {
    if (!user) return;
    setBusyBackup(true);
    try {
      const text = await file.text();
      const { importedApps, createdFolders } = await importBackupJson(user.uid, text, folders);
      if (createdFolders.length > 0) {
        setFolders((prev) =>
          [...prev, ...createdFolders].sort((a, b) => a.name.localeCompare(b.name, 'es'))
        );
      }
      if (importedApps.length > 0) {
        setApps((prev) => [...importedApps, ...prev]);
        setActiveView('library');
        notify(
          `Se ${importedApps.length === 1 ? 'importó 1 aplicación' : `importaron ${importedApps.length} aplicaciones`}.`
        );
      } else {
        notify('El archivo no contenía aplicaciones válidas.', 'error');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error al importar respaldo.', 'error');
    } finally {
      setBusyBackup(false);
    }
  };

  const appCountByFolder = useMemo(() => {
    const map = new Map<string, number>();
    apps.forEach((a) => {
      if (a.folderId) map.set(a.folderId, (map.get(a.folderId) || 0) + 1);
    });
    return map;
  }, [apps]);

  const favoritesCount = useMemo(() => apps.filter((a) => a.favorite).length, [apps]);

  const currentFolder = folders.find((f) => f.id === selectedFolderId);
  const viewTitle =
    activeView === 'favorites'
      ? 'Favoritos'
      : currentFolder
        ? currentFolder.name
        : 'Biblioteca de aplicaciones';

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <BackdropLayer theme={theme} christmasMode={christmasMode} />
        <Loader2 className="w-8 h-8 animate-spin text-[var(--accent-text)]" />
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <BackdropLayer theme={theme} christmasMode={christmasMode} />
        <AuthGate loading={authBusy} error={authError} onSignIn={handleSignIn} />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      <BackdropLayer theme={theme} christmasMode={christmasMode} />

      {/* Mobile compact header (<= 15% viewport height) */}
      <header className="lg:hidden sticky top-0 z-30 px-3 pt-2.5">
        <div className="liquid-glass-strong rounded-2xl px-3 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú"
              className="p-2 rounded-xl text-[var(--text-primary)] hover:bg-slate-500/15 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <img
              src={LOGO_URL}
              alt="PrismaForge"
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-lg object-cover shrink-0"
            />
            <span className="font-display font-bold text-base truncate text-[var(--text-primary)]">
              PrismaForge
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => handleToggleChristmas(!christmasMode)}
              aria-label="Alternar modo navideño"
              className={`p-2 rounded-xl cursor-pointer ${
                christmasMode ? 'text-sky-400 bg-sky-500/15' : 'text-[var(--text-muted)]'
              }`}
            >
              <Snowflake className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleChangeTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label="Alternar tema claro u oscuro"
              className="p-2 rounded-xl text-[var(--text-secondary)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setShowSecurity(true)}
              aria-label="Ver estado de seguridad"
              className="p-2 rounded-xl text-emerald-500 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <Sidebar
        activeView={activeView}
        selectedFolderId={selectedFolderId}
        folders={folders}
        totalApps={apps.length}
        favoritesCount={favoritesCount}
        appCountByFolder={appCountByFolder}
        userName={user.displayName || user.email || 'Usuario'}
        userPhoto={user.photoURL}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectView={setActiveView}
        onSelectFolder={setSelectedFolderId}
        onCreateFolder={handleCreateFolder}
        onDeleteFolder={handleDeleteFolder}
        onOpenAppearance={() => setShowAppearance(true)}
        onOpenSecurity={() => setShowSecurity(true)}
        onSignOut={() => void handleSignOut()}
      />

      {/* Main viewport */}
      <main className="flex-1 min-w-0">
        {loadingData ? (
          <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-[var(--text-secondary)]">
            <Loader2 className="w-7 h-7 animate-spin text-[var(--accent-text)]" />
            <span className="text-sm">Sincronizando tu biblioteca...</span>
          </div>
        ) : activeView === 'create' ? (
          <CreatorStudio
            folders={folders}
            isGenerating={isGenerating}
            generationStage={generationStage}
            errorMessage={genError}
            onGenerate={handleGenerateApp}
            onOpenLibrary={() => setActiveView('library')}
            totalApps={apps.length}
          />
        ) : (
          <LibraryView
            title={viewTitle}
            apps={apps}
            folders={folders}
            favoritesOnly={activeView === 'favorites'}
            selectedFolderId={activeView === 'favorites' ? null : selectedFolderId}
            onCreateNew={() => {
              setActiveView('create');
              setSelectedFolderId(null);
            }}
            onOpenApp={(app, mode) => setSandbox({ app, mode })}
            onToggleFavorite={(app) => void handleToggleFavorite(app)}
            onDuplicate={(app) => void handleDuplicate(app)}
            onRename={handleRename}
            onMoveFolder={handleMoveFolder}
            onExportHtml={(app) => void handleExportHtml(app)}
            onDelete={(app) => void handleDeleteApp(app)}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            busyBackup={busyBackup}
          />
        )}
      </main>

      {/* Live Preview & AI Chat Studio */}
      {sandbox && (
        <SandboxModal
          uid={user.uid}
          app={sandbox.app}
          initialMode={sandbox.mode}
          initialCode={sandbox.initialCode}
          initialReviewNotes={sandbox.reviewNotes}
          onClose={() => setSandbox(null)}
          onAppUpdated={(updated) => {
            setApps((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
            setSandbox((prev) => (prev ? { ...prev, app: updated, initialCode: undefined } : null));
          }}
        />
      )}

      {/* Appearance & Christmas Mode Modal */}
      {showAppearance && (
        <AppearanceModal
          theme={theme}
          accent={accent}
          christmasMode={christmasMode}
          onChangeTheme={handleChangeTheme}
          onChangeAccent={handleChangeAccent}
          onToggleChristmas={handleToggleChristmas}
          onClose={() => setShowAppearance(false)}
        />
      )}

      {/* Security ("Protegido") Panel */}
      {showSecurity && (
        <SecurityModal totalApps={apps.length} onClose={() => setShowSecurity(false)} />
      )}

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-[60] max-w-sm px-4 py-3 rounded-2xl text-sm font-medium shadow-2xl liquid-glass-strong ${
            toast.kind === 'error'
              ? 'border-rose-500/40 text-rose-700 dark:text-rose-200'
              : 'text-[var(--text-primary)]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
