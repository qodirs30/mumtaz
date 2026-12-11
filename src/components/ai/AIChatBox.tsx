'use client';

import { useState } from 'react';
import { MessageSquare, FileText, RotateCcw, Send } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';

type Draft = { action_type: string; payload: unknown };
type ChatMessage = { role: 'user' | 'model'; text: string };

const STARTER_PROMPTS = [
  'Halo, nama kamu siapa?',
  'Bantu hitung margin & harga jual produk yang aman',
  'Kasih ide marketing & promo biar toko makin ramai',
];

export default function AIChatBox({ workspaceSlug }: { workspaceSlug: string }) {
  const [mode, setMode] = useState<'chat' | 'draft'>('chat');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);

  async function sendChat(overrideText?: string) {
    const text = (overrideText ?? input).trim();
    if (!text || busy) return;

    const nextMessages: ChatMessage[] = [...messages.slice(-18), { role: 'user', text }];
    setMessages(nextMessages);
    if (!overrideText) setInput('');
    setBusy(true);
    setError('');

    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      if (!token) throw Error('Sesi berakhir. Masuk kembali.');

      const response = await fetch('/api/ai/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({
          mode: 'chat',
          workspaceSlug,
          messages: nextMessages,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        reply?: string;
      };
      if (!response.ok || !payload.reply) {
        throw Error(payload.error || 'Qodirs gagal menjawab.');
      }
      setMessages([...nextMessages, { role: 'model', text: payload.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Qodirs gagal menjawab.');
    } finally {
      setBusy(false);
    }
  }

  async function sendDraft() {
    const text = input.trim();
    if (!text || busy) return;
    setBusy(true);
    setError('');
    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      if (!token) throw Error('Sesi berakhir. Masuk kembali.');

      const response = await fetch('/api/ai/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({
          mode: 'draft',
          workspaceSlug,
          input: text,
        }),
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

  function handleSubmit() {
    if (mode === 'chat') void sendChat();
    else void sendDraft();
  }

  return (
    <section aria-label={'Asisten Qodirs ' + workspaceSlug} className="mumtaz-card space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 pb-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Mode Qodirs">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'chat'}
            onClick={() => {
              setMode('chat');
              setError('');
            }}
            className={
              mode === 'chat'
                ? 'inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-600 px-3.5 py-2 text-sm font-semibold text-white'
                : 'inline-flex min-h-11 items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-sky-100'
            }
          >
            <MessageSquare size={16} aria-hidden="true" />
            Diskusi bisnis
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'draft'}
            onClick={() => {
              setMode('draft');
              setError('');
            }}
            className={
              mode === 'draft'
                ? 'inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-600 px-3.5 py-2 text-sm font-semibold text-white'
                : 'inline-flex min-h-11 items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-sky-100'
            }
          >
            <FileText size={16} aria-hidden="true" />
            Draf transaksi
          </button>
        </div>

        {mode === 'chat' && messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setError('');
            }}
            disabled={busy}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw size={14} aria-hidden="true" />
            Obrolan baru
          </button>
        )}
      </div>

      {mode === 'chat' && (
        <div className="space-y-3">
          {messages.length === 0 ? (
            <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-4 space-y-3">
              <p className="text-sm text-slate-800">
                Halo, saya <strong>Qodirs</strong>, asisten bisnis toko Mumtaz. Mau diskusi soal atur margin, harga jual, atau strategi marketing?
              </p>
              <div className="flex flex-wrap gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={busy}
                    onClick={() => void sendChat(prompt)}
                    className="min-h-11 rounded-xl border border-sky-200 bg-white px-3 py-2 text-left text-xs font-semibold text-sky-900 hover:bg-sky-100"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-h-96 space-y-3 overflow-y-auto rounded-xl border border-sky-100 bg-sky-50/40 p-3 sm:p-4">
              {messages.map((item, idx) => (
                <div
                  key={idx}
                  className={
                    item.role === 'user'
                      ? 'ml-auto max-w-[85%] rounded-2xl bg-sky-600 px-4 py-2.5 text-sm text-white whitespace-pre-wrap'
                      : 'mr-auto max-w-[90%] rounded-2xl border border-sky-200 bg-white px-4 py-2.5 text-sm text-slate-900 whitespace-pre-wrap'
                  }
                >
                  <p className={item.role === 'user' ? 'mb-1 text-[11px] font-bold text-sky-100' : 'mb-1 text-[11px] font-bold text-pink-700'}>
                    {item.role === 'user' ? 'Kamu' : 'Qodirs'}
                  </p>
                  {item.text}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="description" className="block text-sm font-bold text-slate-800">
          {mode === 'chat' ? 'Tanya atau diskusi dengan Qodirs' : 'Ceritakan transaksinya'}
        </label>
        <textarea
          id="description"
          className="mumtaz-input"
          rows={3}
          maxLength={2000}
          placeholder={
            mode === 'chat'
              ? 'Contoh: Harga modal barang Rp 60.000, kalau mau margin bersih 25% jual berapa ya?'
              : 'Contoh: Beli 5 dus susu UHT dari PT Sumber Makmur Rp 750.000 tunai'
          }
          value={input}
          disabled={busy}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              handleSubmit();
            }
          }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-xs text-slate-600">
          {busy
            ? mode === 'chat'
              ? 'Qodirs sedang berpikir...'
              : 'Menyiapkan draf...'
            : mode === 'chat'
              ? 'Diskusi tidak mengubah data kasir atau stok. Shift+Enter untuk baris baru.'
              : 'Draf tidak otomatis mencatat transaksi. Shift+Enter untuk baris baru.'}
        </p>
        <button
          type="button"
          className="mumtaz-btn-pink min-h-11"
          onClick={handleSubmit}
          disabled={busy || !input.trim()}
        >
          <Send size={15} aria-hidden="true" />
          {busy ? 'Memproses...' : mode === 'chat' ? 'Kirim ke Qodirs' : 'Buat draf'}
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-pink-200 bg-pink-50 px-3.5 py-2.5 text-sm font-medium text-pink-900">
          {error}
        </p>
      )}

      {mode === 'draft' && draft && (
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
