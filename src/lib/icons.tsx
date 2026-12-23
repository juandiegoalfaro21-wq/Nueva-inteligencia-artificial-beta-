import {
  BarChart3,
  Calculator,
  Calendar,
  Camera,
  Clock,
  Code2,
  Compass,
  Cpu,
  Gamepad2,
  Globe,
  Layers,
  MapPin,
  MessageSquare,
  Music,
  Palette,
  Shield,
  SlidersHorizontal,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  gamepad: Gamepad2,
  wrench: Wrench,
  calculator: Calculator,
  music: Music,
  camera: Camera,
  users: Users,
  message: MessageSquare,
  map: MapPin,
  wallet: Wallet,
  sliders: SlidersHorizontal,
  globe: Globe,
  layers: Layers,
  cpu: Cpu,
  palette: Palette,
  calendar: Calendar,
  clock: Clock,
  chart: BarChart3,
  compass: Compass,
  shield: Shield,
  code: Code2,
};

export function AppIcon({
  iconKey,
  className = 'w-5 h-5',
}: {
  iconKey: string;
  className?: string;
}) {
  const Icon = ICON_MAP[iconKey] || Layers;
  return <Icon className={className} />;
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function formatDateShort(ms: number): string {
  try {
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}
