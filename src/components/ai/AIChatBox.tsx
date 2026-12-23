'use client';

import { useState } from 'react';
import { MessageSquare, FileText, RotateCcw } from 'lucide-react';
import { GlassAgentTabBar, GlassButton, GlassCard } from '@zakisheriff/liquid-glass';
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

  async function sendDraft(overrideText?: string) {
    const text = (overrideText ?? input).trim();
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

  return (
    <GlassCard radius="24px" padding="20px">
    <section aria-label={'Asisten qodirs ' + workspaceSlug} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100/80 pb-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {mode === 'chat' ? 'Diskusi bisnis' : 'Draf transaksi'}
          </h2>
          <p className="text-xs text-slate-600">
            {mode === 'chat'
              ? 'Diskusi tidak mengubah data kasir atau stok.'
              : 'Draf tidak otomatis mencatat transaksi.'}
          </p>
        </div>

        {mode === 'chat' && messages.length > 0 && (
          <GlassButton
            type="button"
            variant="glass"
            size="sm"
            icon={<RotateCcw size={14} aria-hidden="true" />}
            onClick={() => {
              setMessages([]);
              setError('');
            }}
            disabled={busy}
          >
            Obrolan baru
          </GlassButton>
        )}
      </div>

      {mode === 'chat' && (
        <div className="space-y-3">
          {messages.length === 0 ? (
            <div className="rounded-2xl border border-white/70 bg-white/50 p-4 space-y-3">
              <p className="text-sm text-slate-800">
                Halo, saya <strong>qodirs</strong>, asisten bisnis toko Mumtaz. Mau diskusi soal atur margin, harga jual, atau strategi marketing?
              </p>
              <div className="flex flex-wrap gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <GlassButton
                    key={prompt}
                    type="button"
                    variant="tinted"
                    size="sm"
                    disabled={busy}
                    onClick={() => void sendChat(prompt)}
                  >
                    {prompt}
                  </GlassButton>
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

      {error && (
        <p role="alert" className="rounded-xl border border-pink-200 bg-pink-50 px-3.5 py-2.5 text-sm font-medium text-pink-900">
          {error}
        </p>
      )}

      {mode === 'draft' && draft && (
        <section className="space-y-3 rounded-2xl border border-white/80 bg-white/60 p-4">
          <h2 className="text-sm font-bold text-slate-900">Draf: {draft.action_type.replace(/_/g, ' ')}</h2>
          <pre className="overflow-x-auto rounded-xl border border-sky-100 bg-white/90 p-3 font-mono text-xs text-slate-800">
            {JSON.stringify(draft.payload, null, 2)}
          </pre>
          <GlassButton
            type="button"
            variant="clear"
            size="sm"
            onClick={() => setDraft(null)}
          >
            Abaikan draf
          </GlassButton>
        </section>
      )}

      <div className="pt-2">
        <GlassAgentTabBar
          aria-label="Bar asisten qodirs"
          fade={false}
          activeIndex={mode === 'chat' ? 0 : 1}
          onChange={(idx) => {
            setMode(idx === 0 ? 'chat' : 'draft');
            setError('');
          }}
          value={input}
          onValueChange={setInput}
          onSubmit={(value, idx) => {
            if (busy) return;
            if (idx === 0) void sendChat(value);
            else void sendDraft(value);
          }}
          items={[
            {
              label: 'Diskusi bisnis',
              icon: <MessageSquare size={18} strokeWidth={1.8} aria-hidden="true" />,
              activeIcon: <MessageSquare size={18} strokeWidth={2.4} aria-hidden="true" />,
              placeholder: busy ? 'qodirs sedang berpikir...' : 'Tanya margin, harga jual, atau promo...',
            },
            {
              label: 'Draf transaksi',
              icon: <FileText size={18} strokeWidth={1.8} aria-hidden="true" />,
              activeIcon: <FileText size={18} strokeWidth={2.4} aria-hidden="true" />,
              placeholder: busy ? 'Menyiapkan draf...' : 'Contoh: Beli 5 dus susu Rp 750.000 tunai',
            },
          ]}
        />
      </div>
    </section>
    </GlassCard>
  );
}
