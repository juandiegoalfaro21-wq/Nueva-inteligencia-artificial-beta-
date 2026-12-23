import { useMemo } from 'react';
import type { ColorMode } from '../types';

const DARK_BG = '/src/assets/images/prism_glass_dark_1797699076606.jpg';
const LIGHT_BG = '/src/assets/images/prism_glass_light_1797699075761.jpg';
const CHRISTMAS_BG = '/src/assets/images/christmas_village_bg_1797699076395.jpg';

interface BackdropLayerProps {
  theme: ColorMode;
  christmasMode: boolean;
}

export function BackdropLayer({ theme, christmasMode }: BackdropLayerProps) {
  const snowflakes = useMemo(() => {
    return Array.from({ length: 34 }, (_, i) => {
      const seed = (i * 7919) % 100;
      const size = 2.5 + (i % 5) * 1.1;
      const left = ((i * 29.7) % 98) + 1;
      const dur = 9 + (seed % 11);
      const delay = -((i * 1.7) % dur);
      const drift = (i % 2 === 0 ? 1 : -1) * (16 + (seed % 32));
      return { id: i, size, left, dur, delay, drift };
    });
  }, []);

  const bulbs = useMemo(() => {
    const colors = ['#fde68a', '#fb7185', '#6ee7b7', '#93c5fd', '#fcd34d'];
    return Array.from({ length: 18 }, (_, i) => ({
      id: i,
      color: colors[i % colors.length],
      dur: 2.2 + (i % 4) * 0.55,
      delay: (i * 0.35) % 2.4,
    }));
  }, []);

  const bgUrl = christmasMode ? CHRISTMAS_BG : theme === 'dark' ? DARK_BG : LIGHT_BG;

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none">
      <img
        src={bgUrl}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover scale-[1.03] transition-opacity duration-500"
      />
      {/* Measured scrim for WCAG AA legibility across both themes */}
      <div
        className={
          christmasMode
            ? 'absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/48 to-slate-950/75'
            : theme === 'dark'
              ? 'absolute inset-0 bg-gradient-to-br from-slate-950/55 via-slate-950/38 to-slate-950/65'
              : 'absolute inset-0 bg-gradient-to-br from-white/58 via-slate-100/38 to-slate-200/52'
        }
      />

      {/* Ambient optical glow tinted by user accent color */}
      <div
        className="absolute -top-32 -left-24 w-[480px] h-[480px] rounded-full blur-[120px] opacity-35"
        style={{ background: 'var(--accent-glow)' }}
      />
      <div
        className="absolute -bottom-36 -right-20 w-[520px] h-[520px] rounded-full blur-[130px] opacity-25"
        style={{ background: 'var(--accent-500)' }}
      />

      {christmasMode && (
        <>
          {/* Subtle twinkling fairy lights strand along top edge */}
          <div className="absolute top-0 left-0 right-0 flex items-start justify-around px-4 pt-0.5 z-10">
            <div className="absolute top-1 left-0 right-0 h-px bg-white/25" />
            {bulbs.map((b) => (
              <span
                key={b.id}
                className="christmas-bulb block w-2 h-2.5 rounded-full mt-0.5"
                style={{
                  backgroundColor: b.color,
                  boxShadow: `0 0 10px 2px ${b.color}`,
                  ['--twinkle-dur' as string]: `${b.dur}s`,
                  ['--twinkle-delay' as string]: `${b.delay}s`,
                }}
              />
            ))}
          </div>

          {/* 60fps compositor snowfall */}
          {snowflakes.map((flake) => (
            <span
              key={flake.id}
              className="christmas-snowflake"
              style={{
                left: `${flake.left}%`,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                ['--dur' as string]: `${flake.dur}s`,
                ['--delay' as string]: `${flake.delay}s`,
                ['--drift' as string]: `${flake.drift}px`,
              }}
            />
          ))}
        </>
      )}
    </div>
  );
}
