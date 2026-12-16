'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, Mail, ArrowRight, AlertCircle, ShieldCheck, Receipt, BarChart3 } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/app/mumtaz/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) {
        router.replace(nextPath);
      } else {
        setChecking(false);
      }
    });
    return () => {
      active = false;
    };
  }, [nextPath, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        setError(
          signInError.message.toLowerCase().includes('invalid')
            ? 'Email atau password salah. Coba cek lagi.'
            : signInError.message
        );
        return;
      }
      router.replace(nextPath);
    } catch {
      setError('Gagal menghubungi server login. Cek koneksi internet.');
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="mumtaz-card px-6 py-5 text-sm font-medium text-slate-700">
          Memeriksa sesi login Mumtaz...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-lg md:grid md:grid-cols-12">
        <div className="hidden md:flex md:col-span-5 flex-col justify-between bg-sky-50 p-8 border-r border-slate-200/70">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-3">
              <img
                src="/brand/emblem-aliran-emas.png"
                alt=""
                width={44}
                height={44}
                className="h-11 w-11 shrink-0 object-contain"
              />
              <img
                src="/brand/mumtaz-wordmark.svg"
                alt="Mumtaz"
                width={108}
                height={33}
                className="h-8 w-auto shrink-0"
              />
            </div>

            <div className="space-y-2">
              <h1 className="text-xl font-bold leading-snug text-slate-900">
                Kasir, stok, dan pembukuan toko dalam satu ruang kerja.
              </h1>
              <p className="text-sm leading-relaxed text-slate-600">
                Setiap penjualan, retur, dan penyesuaian stok tercatat otomatis dengan jurnal seimbang.
              </p>
            </div>
          </div>

          <ul className="space-y-3 text-xs font-medium text-slate-700">
            <li className="flex items-center gap-2.5">
              <Receipt size={16} className="shrink-0 text-slate-700" aria-hidden="true" />
              <span>Kasir tunai &amp; QRIS dengan struk 58mm / 80mm</span>
            </li>
            <li className="flex items-center gap-2.5">
              <BarChart3 size={16} className="shrink-0 text-slate-700" aria-hidden="true" />
              <span>Analisa omzet, laba kotor, dan ekspor Excel</span>
            </li>
            <li className="flex items-center gap-2.5">
              <ShieldCheck size={16} className="shrink-0 text-slate-700" aria-hidden="true" />
              <span>Hak akses Owner &amp; Kasir dijaga langsung di database</span>
            </li>
          </ul>
        </div>

        <div className="p-6 sm:p-10 md:col-span-7 flex flex-col justify-center space-y-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2.5 md:hidden">
              <img
                src="/brand/emblem-aliran-emas.png"
                alt=""
                width={40}
                height={40}
                className="h-10 w-10 shrink-0 object-contain"
              />
              <img
                src="/brand/mumtaz-wordmark.svg"
                alt="Mumtaz"
                width={96}
                height={29}
                className="h-7 w-auto shrink-0"
              />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">Masuk ke akun toko</h2>
              <p className="mt-1 text-sm text-slate-600">
                Gunakan email dan password yang terdaftar untuk workspace Mumtaz.
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-3 text-sm text-rose-900"
            >
              <AlertCircle size={18} className="shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-sm font-semibold text-slate-800">
                Email
              </label>
              <div className="relative">
                <Mail
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="kasir@mumtaz.id"
                  className="mumtaz-input pl-10"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-sm font-semibold text-slate-800">
                Password
              </label>
              <div className="relative">
                <Lock
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mumtaz-input pl-10"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mumtaz-btn-primary w-full min-h-12 text-sm font-bold"
            >
              <span>{loading ? 'Sedang masuk...' : 'Masuk'}</span>
              {!loading && <ArrowRight size={17} aria-hidden="true" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="mumtaz-card px-6 py-5 text-sm font-medium text-slate-700">
            Memuat halaman login...
          </div>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
