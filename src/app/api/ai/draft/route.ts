import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { parseUserInput } from '@/lib/ai/parser';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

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

  let body: { input?: unknown };
  try {
    body = (await request.json()) as { input?: unknown };
  } catch {
    return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 400 });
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
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Draf gagal dibuat.' },
      { status: 502 }
    );
  }
}
