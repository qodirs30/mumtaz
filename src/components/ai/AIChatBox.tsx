'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';

type Draft = { action_type: string; payload: unknown };

export default function AIChatBox({ workspaceSlug }: { workspaceSlug: string }) {
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);

  async function send() {
    if (!input.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      if (!token) throw Error('Sesi berakhir. Masuk kembali.');
      const response = await fetch('/api/ai/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ input }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string } & Partial<Draft>;
      if (!response.ok) throw Error(payload.error || 'Draf gagal dibuat.');
      setDraft({ action_type: payload.action_type ?? 'DRAFT', payload: payload.payload ?? {} });
      setInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Draf gagal dibuat.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label={'Draf transaksi ' + workspaceSlug} className="mumtaz-card space-y-4 p-6">
      <div className="space-y-1.5">
        <label htmlFor="description" className="block text-sm font-bold text-slate-800">
          Ceritakan transaksinya
        </label>
        <textarea
          id="description"
          className="mumtaz-input"
          rows={3}
          maxLength={2000}
          placeholder="Contoh: Beli 5 dus susu UHT dari PT Sumber Makmur Rp 750.000 tunai"
          value={input}
          disabled={busy}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void send();
            }
          }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-xs text-slate-600">
          {busy ? 'Menyiapkan draf...' : 'Draf tidak otomatis mencatat transaksi. Shift+Enter untuk baris baru.'}
        </p>
        <button type="button" className="mumtaz-btn-pink" onClick={send} disabled={busy || !input.trim()}>
          {busy ? 'Memproses...' : 'Buat draf'}
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-pink-200 bg-pink-50 px-3.5 py-2.5 text-sm font-medium text-pink-900">
          {error}
        </p>
      )}

      {draft && (
        <section className="space-y-3 rounded-xl border border-sky-200 bg-sky-50/70 p-4">
          <h2 className="text-sm font-bold text-slate-900">Draf: {draft.action_type.replace(/_/g, ' ')}</h2>
          <pre className="overflow-x-auto rounded-lg border border-sky-100 bg-white p-3 font-mono text-xs text-slate-800">
            {JSON.stringify(draft.payload, null, 2)}
          </pre>
          <button
            type="button"
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            onClick={() => setDraft(null)}
          >
            Abaikan draf
          </button>
        </section>
      )}
    </section>
  );
}
