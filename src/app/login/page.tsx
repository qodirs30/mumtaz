'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, Mail, Store, ArrowRight, AlertCircle } from 'lucide-react';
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
      <div className="w-full max-w-md mumtaz-card p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-sky-500 to-pink-500 flex items-center justify-center text-white shadow-sm">
            <Store size={22} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-sky-600 to-pink-600">
              Mumtaz
            </h1>
            <p className="text-xs font-medium text-slate-600">
              Masuk ke ruang kasir &amp; pengelolaan toko
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-sky-50 border border-sky-200 px-3.5 py-2.5 text-xs text-slate-700 leading-relaxed">
          Hak akses otomatis menyesuaikan akun Anda (<strong>Owner / Abah</strong> atau{' '}
          <strong>Admin / Kasir</strong>) lewat aturan keamanan Supabase.
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl bg-pink-50 border border-pink-300 px-3.5 py-3 text-sm text-pink-900"
          >
            <AlertCircle size={18} className="shrink-0 mt-0.5 text-pink-600" aria-hidden="true" />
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
            className="mumtaz-btn-pink w-full py-3"
          >
            <span>{loading ? 'Sedang masuk...' : 'Masuk ke Mumtaz'}</span>
            {!loading && <ArrowRight size={17} aria-hidden="true" />}
          </button>
        </form>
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
