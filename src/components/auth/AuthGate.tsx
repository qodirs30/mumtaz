'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, ShieldAlert } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';

export type WorkspaceRole = 'owner' | 'admin' | 'cashier' | 'staff';

interface WorkspaceAuthValue {
  userId: string;
  email: string;
  role: WorkspaceRole;
  workspaceId: string;
  signOut: () => Promise<void>;
}

const WorkspaceAuthContext = createContext<WorkspaceAuthValue | null>(null);

export function useWorkspaceAuth() {
  return useContext(WorkspaceAuthContext);
}

export function formatRoleLabel(role: WorkspaceRole): string {
  switch (role) {
    case 'owner':
      return 'Owner · Abah';
    case 'admin':
      return 'Admin';
    case 'cashier':
      return 'Kasir';
    default:
      return 'Staf';
  }
}

export default function AuthGate({
  workspaceSlug,
  children,
}: {
  workspaceSlug: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<
    | { status: 'loading' }
    | { status: 'denied'; email: string; reason: string }
    | { status: 'ready'; auth: WorkspaceAuthValue }
  >({ status: 'loading' });

  const signOut = async () => {
    await supabase.auth.signOut();
    router.replace('/login');
  };

  useEffect(() => {
    let active = true;

    async function verify() {
      const { data: userData, error: userErr } = await supabase.auth.getUser();
      if (!active) return;

      if (userErr || !userData.user) {
        const nextUrl = pathname ? `?next=${encodeURIComponent(pathname)}` : '';
        router.replace(`/login${nextUrl}`);
        return;
      }

      const { data: scopeRows, error: scopeErr } = await supabase.rpc('catalog_scope', {
        p_slug: workspaceSlug,
      });
      if (!active) return;

      if (scopeErr) {
        setState({
          status: 'denied',
          email: userData.user.email || '',
          reason: `Gagal memeriksa akses workspace: ${scopeErr.message}`,
        });
        return;
      }

      const row = Array.isArray(scopeRows) ? scopeRows[0] : null;
      if (!row) {
        setState({
          status: 'denied',
          email: userData.user.email || '',
          reason: `Akun ini belum terdaftar di workspace "${workspaceSlug}". Minta Owner (Abah) menambahkan user ID Anda di workspace_members.`,
        });
        return;
      }

      setState({
        status: 'ready',
        auth: {
          userId: userData.user.id,
          email: userData.user.email || '',
          role: row.role as WorkspaceRole,
          workspaceId: row.id,
          signOut,
        },
      });
    }

    verify();

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        router.replace('/login');
      } else if (event === 'SIGNED_IN') {
        verify();
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [pathname, router, workspaceSlug]);

  if (state.status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="mumtaz-card px-6 py-5 text-sm font-medium text-slate-700">
          Memverifikasi akses {workspaceSlug}...
        </div>
      </div>
    );
  }

  if (state.status === 'denied') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md mumtaz-card p-6 space-y-4">
          <div className="flex items-center gap-3 text-pink-700">
            <ShieldAlert size={24} aria-hidden="true" />
            <h1 className="text-lg font-bold text-slate-900">Akses Belum Terdaftar</h1>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">{state.reason}</p>
          {state.email && (
            <p className="text-xs text-slate-500">
              Masuk sebagai: <span className="font-semibold text-slate-700">{state.email}</span>
            </p>
          )}
          <button type="button" onClick={signOut} className="mumtaz-btn-pink w-full">
            <LogOut size={16} aria-hidden="true" />
            <span>Keluar &amp; Ganti Akun</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <WorkspaceAuthContext.Provider value={state.auth}>
      {children}
    </WorkspaceAuthContext.Provider>
  );
}
