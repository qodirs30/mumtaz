'use client';
import { useState, useEffect } from 'react';
import { GlassSegmented } from '@zakisheriff/liquid-glass';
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

  const activeIndex = Math.max(0, THEMES.findIndex((t) => t.value === theme));

  return (
    <fieldset className="mb-5">
      <legend className="mb-2 text-sm font-bold text-slate-900">Tema perangkat ini</legend>
      <div className="max-w-md">
        <GlassSegmented
          aria-label="Pilih tema perangkat"
          value={activeIndex}
          onChange={(idx) => {
            const item = THEMES[idx];
            if (item) pick(item.value);
          }}
          options={THEMES.map((item) => ({
            label: item.label,
            icon: (
              <span className="inline-flex items-center -space-x-1" aria-hidden="true">
                <span className="h-3 w-3 rounded-full border border-white shadow-sm" style={{ background: item.swatch[0] }} />
                <span className="h-3 w-3 rounded-full border border-white shadow-sm" style={{ background: item.swatch[1] }} />
              </span>
            ),
          }))}
        />
      </div>
    </fieldset>
  );
}
