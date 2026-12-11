import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { discussWithQodirs, parseUserInput, type ChatTurn } from '@/lib/ai/parser';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function safeAiError(error: unknown): { message: string; status: number } {
  const raw = error instanceof Error ? error.message : '';
  if (/GEMINI_API_KEY/i.test(raw)) {
    return { message: 'Tim AI belum aktif. Pemilik toko perlu mengisi GEMINI_API_KEY di server.', status: 503 };
  }
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(raw)) {
    return { message: 'Kuota AI sementara penuh. Coba lagi beberapa menit lagi.', status: 429 };
  }
  if (/401|403|API_KEY_INVALID|API key not valid/i.test(raw)) {
    return { message: 'Kunci AI di server ditolak. Pemilik toko perlu memeriksa GEMINI_API_KEY di Vercel.', status: 502 };
  }
  if (/AI gagal mengekstrak data/i.test(raw)) {
    return { message: raw, status: 422 };
  }
  return { message: 'qodirs sedang sibuk atau belum bisa menjawab. Coba lagi sebentar.', status: 502 };
}

export async function POST(request: Request) {
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: 'Tim AI belum aktif. Pemilik toko perlu mengisi GEMINI_API_KEY di server.' },
      { status: 503 }
    );
  }

  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  if (!token) return NextResponse.json({ error: 'Sesi tidak ditemukan. Masuk kembali.' }, { status: 401 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) {
    return NextResponse.json({ error: 'Konfigurasi Supabase belum lengkap.' }, { status: 500 });
  }

  const supabase = createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: 'Bearer ' + token } },
  });
  const session = await supabase.auth.getUser(token);
  if (session.error || !session.data.user) {
    return NextResponse.json({ error: 'Sesi berakhir. Masuk kembali.' }, { status: 401 });
  }

  let body: {
    mode?: unknown;
    input?: unknown;
    messages?: unknown;
    workspaceSlug?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 400 });
  }

  const workspaceSlug = typeof body.workspaceSlug === 'string' ? body.workspaceSlug.trim() : '';
  if (workspaceSlug) {
    const ws = await supabase
      .rpc('profile_workspace', { workspace_slug: workspaceSlug })
      .maybeSingle<{ id: string }>();
    if (ws.error || !ws.data) {
      return NextResponse.json({ error: 'Anda tidak memiliki akses ke workspace ini.' }, { status: 403 });
    }
  }

  const mode = body.mode === 'chat' ? 'chat' : 'draft';

  if (mode === 'chat') {
    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return NextResponse.json({ error: 'Tulis dulu pertanyaan untuk qodirs.' }, { status: 400 });
    }
    if (body.messages.length > 20) {
      return NextResponse.json({ error: 'Percakapan terlalu panjang. Mulai obrolan baru.' }, { status: 400 });
    }

    const turns: ChatTurn[] = [];
    for (const item of body.messages) {
      if (!item || typeof item !== 'object') {
        return NextResponse.json({ error: 'Format pesan tidak valid.' }, { status: 400 });
      }
      const role = (item as { role?: unknown }).role;
      const text = typeof (item as { text?: unknown }).text === 'string'
        ? (item as { text: string }).text.trim()
        : '';
      if ((role !== 'user' && role !== 'model') || !text) {
        return NextResponse.json({ error: 'Format pesan tidak valid.' }, { status: 400 });
      }
      if (text.length > 2000) {
        return NextResponse.json({ error: 'Pesan terlalu panjang, maksimal 2000 karakter.' }, { status: 400 });
      }
      turns.push({ role, text });
    }

    if (turns[turns.length - 1]?.role !== 'user') {
      return NextResponse.json({ error: 'Pesan terakhir harus dari pengguna.' }, { status: 400 });
    }

    try {
      const answer = await discussWithQodirs(turns, workspaceSlug || undefined);
      return NextResponse.json(answer);
    } catch (error) {
      const mapped = safeAiError(error);
      return NextResponse.json({ error: mapped.message }, { status: mapped.status });
    }
  }

  const input = typeof body.input === 'string' ? body.input.trim() : '';
  if (!input) return NextResponse.json({ error: 'Tulis dulu transaksinya.' }, { status: 400 });
  if (input.length > 2000) {
    return NextResponse.json({ error: 'Teks terlalu panjang, maksimal 2000 karakter.' }, { status: 400 });
  }

  try {
    const draft = await parseUserInput(input);
    return NextResponse.json(draft);
  } catch (error) {
    const mapped = safeAiError(error);
    return NextResponse.json({ error: mapped.message }, { status: mapped.status });
  }
}
