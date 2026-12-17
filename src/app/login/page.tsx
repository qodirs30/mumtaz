'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, Mail, ArrowRight, AlertCircle, ShieldCheck, Receipt, BarChart3, MapPin } from 'lucide-react';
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
    <div className="min-h-[100dvh] lg:grid lg:grid-cols-12">
      {/* Storefront Architectural Hero */}
      <section className="relative flex h-52 flex-col justify-end overflow-hidden bg-stone-950 sm:h-64 lg:col-span-7 lg:h-auto lg:min-h-[100dvh]">
        <img
          src="/brand/toko-mumtaz.webp"
          alt="Fasad malam Ribath MIM dan MIM Store — Toko Mumtaz"
          width={1600}
          height={900}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-[50%_44%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-stone-950/60 via-transparent to-transparent lg:from-stone-950/90 lg:via-stone-950/30 lg:to-stone-950/15"
        />

        <div className="relative z-10 hidden space-y-4 p-12 lg:block">
          <div className="inline-flex items-center gap-2.5 rounded-2xl bg-white/95 px-3.5 py-2 shadow-sm backdrop-blur-sm">
            <img
              src="/brand/emblem-aliran-emas.png"
              alt=""
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 object-contain"
            />
            <img
              src="/brand/mumtaz-wordmark.svg"
              alt="Mumtaz"
              width={92}
              height={28}
              className="h-7 w-auto shrink-0"
            />
          </div>

          <div className="max-w-xl space-y-2">
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
              Ruang operasional kasir, stok, dan pembukuan Toko Mumtaz.
            </h1>
            <p className="flex items-center gap-1.5 text-sm font-medium text-stone-200">
              <MapPin size={15} className="shrink-0 text-amber-300" aria-hidden="true" />
              <span>Bajingjowo, Sarang, Rembang, Jawa Tengah</span>
            </p>
          </div>

          <ul className="flex flex-wrap gap-x-6 gap-y-2 border-t border-white/15 pt-4 text-xs font-medium text-stone-200">
            <li className="inline-flex items-center gap-2">
              <Receipt size={15} className="shrink-0 text-amber-300" aria-hidden="true" />
              <span>Kasir Tunai &amp; QRIS · Struk 58/80mm</span>
            </li>
            <li className="inline-flex items-center gap-2">
              <BarChart3 size={15} className="shrink-0 text-amber-300" aria-hidden="true" />
              <span>Analisa Omzet, Laba &amp; Excel</span>
            </li>
            <li className="inline-flex items-center gap-2">
              <ShieldCheck size={15} className="shrink-0 text-amber-300" aria-hidden="true" />
              <span>Akses Owner &amp; Kasir Terlindungi</span>
            </li>
          </ul>
        </div>
      </section>

      {/* Focused Sign-In Column */}
      <section className="flex flex-col justify-center px-5 py-7 sm:px-10 lg:col-span-5 lg:px-12 xl:px-16">
        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2.5 lg:hidden">
              <img
                src="/brand/emblem-aliran-emas.png"
                alt=""
                width={38}
                height={38}
                className="h-9 w-9 shrink-0 object-contain"
              />
              <img
                src="/brand/mumtaz-wordmark.svg"
                alt="Mumtaz"
                width={94}
                height={29}
                className="h-7 w-auto shrink-0"
              />
            </div>
            <div className="space-y-1">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">Masuk ke akun toko</h2>
              <p className="text-sm text-slate-600">
                Gunakan email dan password tim Mumtaz untuk membuka kasir dan laporan.
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-900"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-rose-600" aria-hidden="true" />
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
              className="mumtaz-btn-primary min-h-12 w-full text-sm font-bold"
            >
              <span>{loading ? 'Sedang masuk...' : 'Masuk'}</span>
              {!loading && <ArrowRight size={17} aria-hidden="true" />}
            </button>
          </form>

          <p className="border-t border-slate-200/80 pt-4 text-xs text-slate-500">
            Sistem internal Toko Mumtaz · Mendukung mode offline dengan sinkronisasi otomatis.
          </p>
        </div>
      </section>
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
