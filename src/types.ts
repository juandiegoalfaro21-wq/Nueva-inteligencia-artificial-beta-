export type AppCategory =
  | 'juego'
  | 'herramienta'
  | 'calculadora'
  | 'multimedia'
  | 'camara'
  | 'social'
  | 'chat'
  | 'gps'
  | 'finanzas'
  | 'utilidad'
  | 'web'
  | 'otro';

export type AccentTheme = 'sapphire' | 'emerald' | 'amber' | 'rose' | 'violet';
export type ColorMode = 'light' | 'dark';
export type SortOption = 'updated' | 'created' | 'name' | 'size';

export interface UserSettings {
  ownerId: string;
  theme: ColorMode;
  accent: AccentTheme;
  christmasMode: boolean;
  updatedAt?: unknown;
}

export interface Folder {
  id: string;
  ownerId: string;
  name: string;
  color: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AppRecord {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  category: AppCategory;
  iconKey: string;
  accentColor: string;
  folderId: string;
  favorite: boolean;
  prompt: string;
  status: 'ready' | 'error';
  lastError: string;
  codeSize: number;
  version: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AppMessage {
  id: string;
  ownerId: string;
  role: 'user' | 'assistant';
  content: string;
  createdAtMs: number;
}

export interface AiGeneratedPayload {
  name: string;
  description: string;
  category: AppCategory;
  iconKey: string;
  accentColor: string;
  summary: string;
  htmlCode: string;
  reviewNotes: string[];
}

export const CATEGORY_LABELS: Record<AppCategory, string> = {
  juego: 'Juegos',
  herramienta: 'Herramientas',
  calculadora: 'Calculadoras',
  multimedia: 'Multimedia',
  camara: 'Cámara',
  social: 'Social',
  chat: 'Chat',
  gps: 'GPS y Mapas',
  finanzas: 'Finanzas',
  utilidad: 'Utilidades',
  web: 'Web interactiva',
  otro: 'Otros',
};

export const ACCENT_PRESETS: Array<{ id: AccentTheme; label: string; hex: string }> = [
  { id: 'sapphire', label: 'Zafiro', hex: '#2563eb' },
  { id: 'emerald', label: 'Esmeralda', hex: '#059669' },
  { id: 'violet', label: 'Amatista', hex: '#7c3aed' },
  { id: 'rose', label: 'Rubí', hex: '#e11d48' },
  { id: 'amber', label: 'Ámbar', hex: '#d97706' },
];
