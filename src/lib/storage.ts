import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  AccentTheme,
  AppCategory,
  AppMessage,
  AppRecord,
  ColorMode,
  Folder,
  UserSettings,
} from '../types';

const MAX_HTML_SIZE = 750000;
const ALLOWED_CATEGORIES = new Set<AppCategory>([
  'juego',
  'herramienta',
  'calculadora',
  'multimedia',
  'camara',
  'social',
  'chat',
  'gps',
  'finanzas',
  'utilidad',
  'web',
  'otro',
]);

function makeId(prefix = 'id'): string {
  const raw = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID().replace(/-/g, '')
    : `${Date.now()}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${raw}`.slice(0, 64);
}

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  if (val && typeof val === 'object' && 'seconds' in val) {
    const s = (val as { seconds: number }).seconds;
    return Number(s) * 1000;
  }
  return Date.now();
}

function clampHex(hex: string | undefined): string {
  if (hex && /^#[0-9a-fA-F]{6}$/.test(hex.trim())) return hex.trim().toLowerCase();
  return '#2563eb';
}

function clampCategory(cat: string | undefined): AppCategory {
  if (cat && ALLOWED_CATEGORIES.has(cat as AppCategory)) return cat as AppCategory;
  return 'utilidad';
}

export async function loadUserSettings(uid: string): Promise<UserSettings> {
  const path = `users/${uid}/settings/preferences`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'settings', 'preferences'));
    if (!snap.exists()) {
      return {
        ownerId: uid,
        theme: 'dark',
        accent: 'sapphire',
        christmasMode: false,
      };
    }
    const data = snap.data();
    return {
      ownerId: uid,
      theme: data.theme === 'light' ? 'light' : 'dark',
      accent: (['sapphire', 'emerald', 'amber', 'rose', 'violet'].includes(data.accent)
        ? data.accent
        : 'sapphire') as AccentTheme,
      christmasMode: Boolean(data.christmasMode),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserSettings(
  uid: string,
  settings: { theme: ColorMode; accent: AccentTheme; christmasMode: boolean }
): Promise<void> {
  const path = `users/${uid}/settings/preferences`;
  const ref = doc(db, 'users', uid, 'settings', 'preferences');
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        theme: settings.theme,
        accent: settings.accent,
        christmasMode: settings.christmasMode,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        theme: settings.theme,
        accent: settings.accent,
        christmasMode: settings.christmasMode,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listFolders(uid: string): Promise<Folder[]> {
  const path = `users/${uid}/folders`;
  try {
    const q = query(
      collection(db, 'users', uid, 'folders'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || uid),
          name: String(data.name || ''),
          color: clampHex(data.color),
          createdAtMs: toMs(data.createdAt),
          updatedAtMs: toMs(data.updatedAt),
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createFolder(uid: string, name: string, color: string): Promise<Folder> {
  const id = makeId('fld');
  const cleanName = name.trim().slice(0, 60) || 'Carpeta';
  const cleanColor = clampHex(color);
  const path = `users/${uid}/folders/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'folders', id), {
      ownerId: uid,
      name: cleanName,
      color: cleanColor,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = Date.now();
    return { id, ownerId: uid, name: cleanName, color: cleanColor, createdAtMs: now, updatedAtMs: now };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function renameFolder(uid: string, folderId: string, name: string, color: string): Promise<void> {
  const path = `users/${uid}/folders/${folderId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'folders', folderId), {
      name: name.trim().slice(0, 60) || 'Carpeta',
      color: clampHex(color),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFolder(uid: string, folderId: string): Promise<void> {
  const path = `users/${uid}/folders/${folderId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'folders', folderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listApps(uid: string): Promise<AppRecord[]> {
  const path = `users/${uid}/apps`;
  try {
    const q = query(
      collection(db, 'users', uid, 'apps'),
      where('ownerId', '==', uid),
      limit(600)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || uid),
        name: String(data.name || 'Sin nombre'),
        description: String(data.description || ''),
        category: clampCategory(data.category),
        iconKey: String(data.iconKey || 'layers').slice(0, 40),
        accentColor: clampHex(data.accentColor),
        folderId: String(data.folderId || ''),
        favorite: Boolean(data.favorite),
        prompt: String(data.prompt || ''),
        status: data.status === 'error' ? 'error' : 'ready',
        lastError: String(data.lastError || ''),
        codeSize: Number(data.codeSize || 0),
        version: Number(data.version || 1),
        createdAtMs: toMs(data.createdAt),
        updatedAtMs: toMs(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getAppSource(uid: string, appId: string): Promise<string> {
  const path = `users/${uid}/apps/${appId}/source/current`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'apps', appId, 'source', 'current'));
    if (!snap.exists()) return '';
    return String(snap.data().htmlCode || '');
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export interface NewAppInput {
  name: string;
  description: string;
  category: AppCategory;
  iconKey: string;
  accentColor: string;
  folderId?: string;
  favorite?: boolean;
  prompt: string;
  htmlCode: string;
  summary?: string;
}

export async function createAppWithSource(uid: string, input: NewAppInput): Promise<AppRecord> {
  const appId = makeId('app');
  const htmlCode = input.htmlCode.slice(0, MAX_HTML_SIZE);
  if (!htmlCode.trim()) {
    throw new Error('El código de la aplicación está vacío.');
  }
  const cleanName = input.name.trim().slice(0, 100) || 'Nueva Aplicación';
  const cleanDesc = input.description.trim().slice(0, 500);
  const cleanCategory = clampCategory(input.category);
  const cleanIcon = (input.iconKey || 'layers').trim().slice(0, 40) || 'layers';
  const cleanColor = clampHex(input.accentColor);
  const cleanFolder = input.folderId && /^[a-zA-Z0-9_\-]+$/.test(input.folderId) ? input.folderId : '';
  const cleanPrompt = input.prompt.trim().slice(0, 12000) || cleanName;
  const codeSize = htmlCode.length;

  const appRef = doc(db, 'users', uid, 'apps', appId);
  const srcRef = doc(db, 'users', uid, 'apps', appId, 'source', 'current');
  const path = `users/${uid}/apps/${appId}`;

  try {
    const batch = writeBatch(db);
    batch.set(appRef, {
      ownerId: uid,
      name: cleanName,
      description: cleanDesc,
      category: cleanCategory,
      iconKey: cleanIcon,
      accentColor: cleanColor,
      folderId: cleanFolder,
      favorite: Boolean(input.favorite),
      prompt: cleanPrompt,
      status: 'ready',
      lastError: '',
      codeSize,
      version: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(srcRef, {
      ownerId: uid,
      htmlCode,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  // Record initial conversation turns after parent app exists
  if (input.summary) {
    try {
      await addMessage(uid, appId, 'user', cleanPrompt);
      await addMessage(uid, appId, 'assistant', input.summary);
    } catch {
      // Non-fatal: app is already persisted
    }
  }

  const now = Date.now();
  return {
    id: appId,
    ownerId: uid,
    name: cleanName,
    description: cleanDesc,
    category: cleanCategory,
    iconKey: cleanIcon,
    accentColor: cleanColor,
    folderId: cleanFolder,
    favorite: Boolean(input.favorite),
    prompt: cleanPrompt,
    status: 'ready',
    lastError: '',
    codeSize,
    version: 1,
    createdAtMs: now,
    updatedAtMs: now,
  };
}

export async function updateAppFromAi(
  uid: string,
  app: AppRecord,
  patch: {
    name?: string;
    description?: string;
    category?: AppCategory;
    iconKey?: string;
    accentColor?: string;
    htmlCode: string;
  }
): Promise<AppRecord> {
  const htmlCode = patch.htmlCode.slice(0, MAX_HTML_SIZE);
  const cleanName = (patch.name ?? app.name).trim().slice(0, 100) || app.name;
  const cleanDesc = (patch.description ?? app.description).trim().slice(0, 500);
  const cleanCategory = clampCategory(patch.category ?? app.category);
  const cleanIcon = (patch.iconKey ?? app.iconKey).trim().slice(0, 40) || 'layers';
  const cleanColor = clampHex(patch.accentColor ?? app.accentColor);
  const nextVersion = Math.min(app.version + 1, 100000);
  const codeSize = htmlCode.length;

  const appRef = doc(db, 'users', uid, 'apps', app.id);
  const srcRef = doc(db, 'users', uid, 'apps', app.id, 'source', 'current');
  const path = `users/${uid}/apps/${app.id}`;

  try {
    const batch = writeBatch(db);
    batch.update(appRef, {
      name: cleanName,
      description: cleanDesc,
      category: cleanCategory,
      iconKey: cleanIcon,
      accentColor: cleanColor,
      status: 'ready',
      lastError: '',
      codeSize,
      version: nextVersion,
      updatedAt: serverTimestamp(),
    });
    batch.update(srcRef, {
      htmlCode,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return {
    ...app,
    name: cleanName,
    description: cleanDesc,
    category: cleanCategory,
    iconKey: cleanIcon,
    accentColor: cleanColor,
    status: 'ready',
    lastError: '',
    codeSize,
    version: nextVersion,
    updatedAtMs: Date.now(),
  };
}

export async function renameApp(uid: string, appId: string, name: string): Promise<void> {
  const path = `users/${uid}/apps/${appId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'apps', appId), {
      name: name.trim().slice(0, 100) || 'Sin nombre',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function moveAppToFolder(uid: string, appId: string, folderId: string): Promise<void> {
  const path = `users/${uid}/apps/${appId}`;
  const cleanFolder = folderId && /^[a-zA-Z0-9_\-]+$/.test(folderId) ? folderId : '';
  try {
    await updateDoc(doc(db, 'users', uid, 'apps', appId), {
      folderId: cleanFolder,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleFavoriteApp(uid: string, appId: string, favorite: boolean): Promise<void> {
  const path = `users/${uid}/apps/${appId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'apps', appId), {
      favorite,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAppStatus(
  uid: string,
  appId: string,
  status: 'ready' | 'error',
  lastError: string
): Promise<void> {
  const path = `users/${uid}/apps/${appId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'apps', appId), {
      status,
      lastError: lastError.slice(0, 2000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function duplicateApp(uid: string, app: AppRecord): Promise<AppRecord> {
  const htmlCode = await getAppSource(uid, app.id);
  if (!htmlCode) {
    throw new Error('No se encontró el código fuente para duplicar esta aplicación.');
  }
  return createAppWithSource(uid, {
    name: `${app.name} (Copia)`.slice(0, 100),
    description: app.description,
    category: app.category,
    iconKey: app.iconKey,
    accentColor: app.accentColor,
    folderId: app.folderId,
    favorite: false,
    prompt: app.prompt,
    htmlCode,
  });
}

export async function deleteApp(uid: string, appId: string): Promise<void> {
  const path = `users/${uid}/apps/${appId}`;
  try {
    const msgsSnap = await getDocs(
      query(
        collection(db, 'users', uid, 'apps', appId, 'messages'),
        where('ownerId', '==', uid),
        limit(200)
      )
    );
    const batch = writeBatch(db);
    msgsSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'users', uid, 'apps', appId, 'source', 'current'));
    batch.delete(doc(db, 'users', uid, 'apps', appId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listMessages(uid: string, appId: string): Promise<AppMessage[]> {
  const path = `users/${uid}/apps/${appId}/messages`;
  try {
    const q = query(
      collection(db, 'users', uid, 'apps', appId, 'messages'),
      where('ownerId', '==', uid),
      limit(120)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || uid),
          role: (data.role === 'assistant' ? 'assistant' : 'user') as 'user' | 'assistant',
          content: String(data.content || ''),
          createdAtMs: toMs(data.createdAt),
        };
      })
      .sort((a, b) => a.createdAtMs - b.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addMessage(
  uid: string,
  appId: string,
  role: 'user' | 'assistant',
  content: string
): Promise<AppMessage> {
  const msgId = makeId('msg');
  const cleanContent = content.trim().slice(0, 12000) || '(sin contenido)';
  const path = `users/${uid}/apps/${appId}/messages/${msgId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'apps', appId, 'messages', msgId), {
      ownerId: uid,
      role,
      content: cleanContent,
      createdAt: serverTimestamp(),
    });
    return {
      id: msgId,
      ownerId: uid,
      role,
      content: cleanContent,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'prismaforge-app'
  );
}

export function stripShimForExport(html: string): string {
  return html.replace(/<script\s+data-pf-shim="1">[\s\S]*?<\/script>\s*/gi, '');
}

export function downloadTextFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportAppAsHtml(app: AppRecord, htmlCode: string): void {
  const clean = stripShimForExport(htmlCode);
  downloadTextFile(`${slugify(app.name)}.html`, clean, 'text/html;charset=utf-8');
}

export function exportAppAsJson(app: AppRecord, htmlCode: string): void {
  const payload = {
    format: 'prismaforge-app-v1',
    exportedAt: new Date().toISOString(),
    app: {
      name: app.name,
      description: app.description,
      category: app.category,
      iconKey: app.iconKey,
      accentColor: app.accentColor,
      prompt: app.prompt,
      version: app.version,
      htmlCode: stripShimForExport(htmlCode),
    },
  };
  downloadTextFile(
    `${slugify(app.name)}.prismaforge.json`,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8'
  );
}

export async function exportLibraryBackup(
  uid: string,
  apps: AppRecord[],
  folders: Folder[]
): Promise<number> {
  const exportedApps = [];
  for (const app of apps) {
    const htmlCode = await getAppSource(uid, app.id);
    if (!htmlCode) continue;
    exportedApps.push({
      name: app.name,
      description: app.description,
      category: app.category,
      iconKey: app.iconKey,
      accentColor: app.accentColor,
      favorite: app.favorite,
      prompt: app.prompt,
      version: app.version,
      folderName: folders.find((f) => f.id === app.folderId)?.name || '',
      htmlCode: stripShimForExport(htmlCode),
    });
  }
  const backup = {
    format: 'prismaforge-backup-v1',
    exportedAt: new Date().toISOString(),
    folders: folders.map((f) => ({ name: f.name, color: f.color })),
    apps: exportedApps,
  };
  downloadTextFile(
    `prismaforge-respaldo-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify(backup, null, 2),
    'application/json;charset=utf-8'
  );
  return exportedApps.length;
}

export async function importBackupJson(
  uid: string,
  jsonText: string,
  existingFolders: Folder[]
): Promise<{ importedApps: AppRecord[]; createdFolders: Folder[] }> {
  const parsed = JSON.parse(jsonText) as Record<string, unknown>;
  const createdFolders: Folder[] = [];
  const folderMap = new Map<string, string>();
  existingFolders.forEach((f) => folderMap.set(f.name.toLowerCase(), f.id));

  if (parsed.format === 'prismaforge-app-v1' && parsed.app && typeof parsed.app === 'object') {
    const item = parsed.app as Record<string, unknown>;
    const created = await createAppWithSource(uid, {
      name: String(item.name || 'App importada'),
      description: String(item.description || ''),
      category: clampCategory(String(item.category || 'utilidad')),
      iconKey: String(item.iconKey || 'layers'),
      accentColor: clampHex(String(item.accentColor || '#2563eb')),
      prompt: String(item.prompt || item.name || 'Importada desde respaldo'),
      htmlCode: String(item.htmlCode || ''),
    });
    return { importedApps: [created], createdFolders };
  }

  if (parsed.format !== 'prismaforge-backup-v1' || !Array.isArray(parsed.apps)) {
    throw new Error('El archivo no tiene un formato de respaldo válido de PrismaForge.');
  }

  if (Array.isArray(parsed.folders)) {
    for (const rawFolder of parsed.folders.slice(0, 50)) {
      if (!rawFolder || typeof rawFolder !== 'object') continue;
      const rf = rawFolder as Record<string, unknown>;
      const fname = String(rf.name || '').trim().slice(0, 60);
      if (!fname || folderMap.has(fname.toLowerCase())) continue;
      const created = await createFolder(uid, fname, clampHex(String(rf.color || '#2563eb')));
      createdFolders.push(created);
      folderMap.set(fname.toLowerCase(), created.id);
    }
  }

  const importedApps: AppRecord[] = [];
  for (const rawApp of parsed.apps.slice(0, 200)) {
    if (!rawApp || typeof rawApp !== 'object') continue;
    const item = rawApp as Record<string, unknown>;
    const htmlCode = String(item.htmlCode || '');
    if (!htmlCode.trim()) continue;
    const folderName = String(item.folderName || '').toLowerCase();
    const created = await createAppWithSource(uid, {
      name: String(item.name || 'App importada'),
      description: String(item.description || ''),
      category: clampCategory(String(item.category || 'utilidad')),
      iconKey: String(item.iconKey || 'layers'),
      accentColor: clampHex(String(item.accentColor || '#2563eb')),
      folderId: folderMap.get(folderName) || '',
      favorite: Boolean(item.favorite),
      prompt: String(item.prompt || item.name || 'Importada desde respaldo'),
      htmlCode,
    });
    importedApps.push(created);
  }
  return { importedApps, createdFolders };
}
