'use client';

import { useState } from 'react';
import { MessageSquare, FileText, RotateCcw, Send, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { formatChatText } from '@/lib/ai/formatText';

type Draft = { action_type: string; payload: unknown };
type ChatMessage = { role: 'user' | 'model'; text: string };

const STARTER_PROMPTS = [
  'Halo, nama kamu siapa?',
  'Bantu hitung margin & harga jual produk yang aman',
  'Kasih ide marketing & promo biar toko makin ramai',
];

function FormattedMessage({ text }: { text: string }) {
  const lines = formatChatText(text);
  return (
    <div className="space-y-1.5 leading-relaxed">
      {lines.map((line, i) => {
        const isBlank = line.segments.length === 1 && line.segments[0].text === '';
        if (isBlank) return <div key={i} className="h-1" aria-hidden="true" />;
        return (
          <p key={i} className={line.heading ? 'font-bold text-slate-950 pt-1' : undefined}>
            {line.segments.map((seg, j) =>
              seg.bold ? (
                <strong key={j} className="font-bold text-slate-950">
                  {seg.text}
                </strong>
              ) : (
                <span key={j}>{seg.text}</span>
              )
            )}
          </p>
        );
      })}
    </div>
  );
}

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
        throw Error(payload.error || 'qodirs gagal menjawab.');
      }
      setMessages([...nextMessages, { role: 'model', text: payload.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'qodirs gagal menjawab.');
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
    <section aria-label={'Asisten qodirs ' + workspaceSlug} className="mumtaz-card space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 pb-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Mode qodirs">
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
                Halo, saya <strong>qodirs</strong>, asisten bisnis toko Mumtaz. Mau diskusi soal atur margin, harga jual, atau strategi marketing?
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
                      : 'mr-auto max-w-[90%] rounded-2xl border border-sky-200 bg-white px-4 py-2.5 text-sm text-slate-900'
                  }
                >
                  <p className={item.role === 'user' ? 'mb-1 text-[11px] font-bold text-sky-100' : 'mb-1 text-[11px] font-bold text-pink-700'}>
                    {item.role === 'user' ? 'Kamu' : 'qodirs'}
                  </p>
                  {item.role === 'user' ? item.text : <FormattedMessage text={item.text} />}
                </div>
              ))}

              {busy && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mr-auto max-w-[75%] rounded-2xl border border-sky-200 bg-white px-4 py-3 text-sm text-slate-700"
                >
                  <p className="mb-1.5 text-[11px] font-bold text-pink-700">qodirs</p>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1" aria-hidden="true">
                      <span className="h-2 w-2 rounded-full bg-pink-500 animate-bounce [animation-delay:-0.3s]" />
                      <span className="h-2 w-2 rounded-full bg-sky-500 animate-bounce [animation-delay:-0.15s]" />
                      <span className="h-2 w-2 rounded-full bg-pink-500 animate-bounce" />
                    </span>
                    <span className="text-xs font-medium text-slate-600">qodirs sedang berpikir...</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="description" className="block text-sm font-bold text-slate-800">
          {mode === 'chat' ? 'Tanya atau diskusi dengan qodirs' : 'Ceritakan transaksinya'}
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
              ? 'qodirs sedang berpikir...'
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
          {busy ? (
            <Loader2 size={15} className="animate-spin" aria-hidden="true" />
          ) : (
            <Send size={15} aria-hidden="true" />
          )}
          {busy ? 'Memproses...' : mode === 'chat' ? 'Kirim ke qodirs' : 'Buat draf'}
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
