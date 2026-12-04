'use client';
import { useState } from 'react';
import { parseUserInput } from '@/lib/ai/parser';

export default function AIChatBox({ workspaceSlug }: { workspaceSlug: string }) {
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<Awaited<ReturnType<typeof parseUserInput>> | null>(null);

  async function send() {
    if (!input.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      setDraft(await parseUserInput(input));
      setInput('');
    } catch {
      setError('Draf belum bisa dibuat. Periksa koneksi lalu coba lagi.');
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
          placeholder="Contoh: Beli 5 dus susu UHT dari PT Sumber Makmur Rp 750.000 tunai"
          value={input}
          disabled={busy}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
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
