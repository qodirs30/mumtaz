'use client';
import { useState, useEffect } from 'react';
import { saveTheme } from '@/lib/theme.mjs';

const THEMES = [
  { value: 'pink-sky', label: 'Langit & Pink', swatch: ['#0284c7', '#db2777'] },
  { value: 'forest', label: 'Hijau Hutan', swatch: ['#245840', '#a7c6aa'] },
  { value: 'gold', label: 'Emas Elegan', swatch: ['#9a6f1f', '#e5cfa0'] },
] as const;

export default function ThemePicker() {
  const [theme, set] = useState('pink-sky');
  useEffect(() => {
    set(document.documentElement.dataset.theme || 'pink-sky');
  }, []);

  function pick(value: string) {
    document.documentElement.dataset.theme = value;
    set(value);
    try {
      saveTheme(value, localStorage);
    } catch {}
  }

  return (
    <fieldset className="mb-5">
      <legend className="mb-2 text-sm font-bold text-slate-900">Tema perangkat ini</legend>
      <div className="flex flex-wrap gap-2.5">
        {THEMES.map((item) => {
          const active = theme === item.value;
          return (
            <label
              key={item.value}
              className={
                'inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors ' +
                (active
                  ? 'border-slate-900 bg-white text-slate-950 shadow-sm'
                  : 'border-slate-200 bg-white/80 text-slate-700 hover:border-slate-400')
              }
            >
              <input
                type="radio"
                name="tema"
                className="sr-only"
                checked={active}
                onChange={() => pick(item.value)}
              />
              <span className="inline-flex items-center -space-x-1" aria-hidden="true">
                <span className="h-4 w-4 rounded-full border border-white shadow-sm" style={{ background: item.swatch[0] }} />
                <span className="h-4 w-4 rounded-full border border-white shadow-sm" style={{ background: item.swatch[1] }} />
              </span>
              <span>{item.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
