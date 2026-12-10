'use client';
import { useState, useEffect } from 'react';
import { saveTheme } from '@/lib/theme.mjs';
export default function ThemePicker() {
  const [theme, set] = useState('pink-sky');
  useEffect(() => { set(document.documentElement.dataset.theme || 'pink-sky'); }, []);
  return <fieldset className="mb-5"><legend className="font-bold">Tema perangkat ini</legend>{[['pink-sky','Langit & Pink'],['forest','Hijau Hutan']].map(([value,label]) => <label key={value} className="mr-4 inline-flex min-h-11 items-center gap-2"><input type="radio" name="tema" checked={theme===value} onChange={() => { document.documentElement.dataset.theme=value; set(value); try {saveTheme(value, localStorage);} catch {} }} />{label}</label>)}</fieldset>;
}
