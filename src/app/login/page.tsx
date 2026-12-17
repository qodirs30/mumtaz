'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, Mail, ArrowRight, AlertCircle, ShieldCheck, Receipt, BarChart3, MapPin, Eye, EyeOff, Wifi, WifiOff } from 'lucide-react';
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
  const [showPassword, setShowPassword] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('mumtaz.rememberedEmail');
      if (saved) setEmail(saved);
    } catch {
      // ignore storage errors
    }
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);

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
      try {
        if (rememberDevice) {
          window.localStorage.setItem('mumtaz.rememberedEmail', email.trim());
        } else {
          window.localStorage.removeItem('mumtaz.rememberedEmail');
        }
      } catch {
        // ignore storage errors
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
    <div className="flex min-h-[100dvh] items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="grid w-full max-w-6xl gap-6 lg:grid-cols-12 lg:items-stretch lg:gap-8">
        {/* Left: Framed Storefront Photo Card with Rounded Corners */}
        <section className="relative flex min-h-[240px] flex-col justify-between overflow-hidden rounded-[28px] bg-stone-950 p-5 shadow-xl sm:min-h-[300px] sm:p-7 lg:col-span-7 lg:min-h-[640px] lg:p-8">
          <img
            src="/brand/toko-mumtaz.webp"
            alt="Fasad malam Ribath MIM dan MIM Store, Toko Mumtaz"
            width={1600}
            height={900}
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover object-[50%_44%]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/20 to-stone-950/45"
          />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <span className="inline-flex items-center rounded-full border border-white/20 bg-stone-950/45 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-stone-100 backdrop-blur-md">
              Portal internal toko
            </span>
            <span
              className={
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold backdrop-blur-md ' +
                (online
                  ? 'border-emerald-300/40 bg-emerald-950/55 text-emerald-100'
                  : 'border-amber-300/50 bg-amber-950/60 text-amber-100')
              }
              role="status"
            >
              {online ? <Wifi size={13} aria-hidden="true" /> : <WifiOff size={13} aria-hidden="true" />}
              <span
                className={'h-1.5 w-1.5 rounded-full ' + (online ? 'bg-emerald-300' : 'bg-amber-300')}
                aria-hidden="true"
              />
              {online ? 'Online' : 'Offline'}
            </span>
          </div>

          <div className="relative z-10 hidden space-y-4 lg:block">
            <div className="max-w-xl space-y-2.5">
              <h1 className="text-3xl font-bold leading-tight tracking-tight text-white">
                Ruang operasional kasir, stok, dan pembukuan Toko Mumtaz.
              </h1>
              <p className="flex items-center gap-1.5 text-sm font-medium text-stone-200">
                <MapPin size={15} className="shrink-0 text-amber-300" aria-hidden="true" />
                <span>Bajingjowo, Sarang, Rembang, Jawa Tengah</span>
              </p>
            </div>

            <ul className="flex flex-wrap gap-2 border-t border-white/15 pt-4 text-xs font-medium text-stone-100">
              <li className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 backdrop-blur-sm">
                <Receipt size={14} className="shrink-0 text-amber-300" aria-hidden="true" />
                <span>Kasir Tunai &amp; QRIS · Struk 58/80mm</span>
              </li>
              <li className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 backdrop-blur-sm">
                <BarChart3 size={14} className="shrink-0 text-amber-300" aria-hidden="true" />
                <span>Analisa Omzet, Laba &amp; Excel</span>
              </li>
              <li className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 backdrop-blur-sm">
                <ShieldCheck size={14} className="shrink-0 text-amber-300" aria-hidden="true" />
                <span>Akses Owner &amp; Kasir Terlindungi</span>
              </li>
            </ul>
          </div>
        </section>

        {/* Right: Framed Login Card with Logo Above Heading */}
        <section className="flex flex-col justify-between rounded-[28px] border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8 lg:col-span-5 lg:p-10">
          <div className="my-auto space-y-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2.5">
                <img
                  src="/brand/emblem-aliran-emas.png"
                  alt="Logo Mumtaz"
                  width={144}
                  height={115}
                  className="h-11 w-auto shrink-0 object-contain"
                />
                <img
                  src="/brand/mumtaz-wordmark.svg"
                  alt="Mumtaz"
                  width={104}
                  height={32}
                  className="h-7 w-auto shrink-0"
                />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Masuk ke akun toko</h2>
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
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="mumtaz-input px-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                  >
                    {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-0.5">
                <label className="inline-flex cursor-pointer select-none items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={rememberDevice}
                    onChange={(e) => setRememberDevice(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-slate-900 accent-slate-900"
                  />
                  <span>Ingat perangkat ini</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgot((v) => !v)}
                  aria-expanded={showForgot}
                  className="text-xs font-semibold text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline"
                >
                  Lupa password?
                </button>
              </div>

              {showForgot && (
                <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                  Reset password dilakukan oleh Owner (Abah) dari dashboard Supabase tim. Hubungi Owner toko.
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>{loading ? 'Sedang masuk...' : 'Masuk'}</span>
                {!loading && <ArrowRight size={17} aria-hidden="true" />}
              </button>
            </form>
          </div>

          <p className="mt-6 border-t border-slate-200/80 pt-4 text-center text-xs text-slate-500">
            Sistem internal Toko Mumtaz · Mendukung mode offline dengan sinkronisasi otomatis.
          </p>
        </section>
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
