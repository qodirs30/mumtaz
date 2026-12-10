 'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Receipt, Boxes, Truck, MessagesSquare, UserRound, LogOut, BarChart3 } from 'lucide-react';
import { useWorkspaceAuth, formatRoleLabel } from '@/components/auth/AuthGate';

const items = [
  ['Dashboard', 'dashboard', LayoutDashboard],
  ['Kasir', 'kasir', Receipt],
  ['Laporan', 'laporan', BarChart3],
  ['Katalog', 'inventori/katalog', Boxes],
  ['Pemasok', 'pemasok', Truck],
  ['Tim AI', '', MessagesSquare],
  ['Profil', 'profil', UserRound],
] as const;

export default function Sidebar({ workspaceSlug }: { workspaceSlug: string }) {
  const current = usePathname();
  const base = '/app/' + encodeURIComponent(workspaceSlug);
  const auth = useWorkspaceAuth();

  return (
    <aside className="store-nav">
      <div className="flex items-center justify-between gap-2">
        <span className="ml-auto inline-flex items-center gap-2"><img src="/brand/icon-192.png" alt="" width={40} height={40} className="shrink-0 rounded-md" /><strong className="wordmark">Mumtaz</strong></span>
        {auth && (
          <span
            className={
              auth.role === 'owner'
                ? 'rounded-full bg-pink-100 border border-pink-200 px-2.5 py-0.5 text-xs font-bold text-pink-800'
                : 'rounded-full bg-sky-100 border border-sky-200 px-2.5 py-0.5 text-xs font-bold text-sky-800'
            }
          >
            {formatRoleLabel(auth.role)}
          </span>
        )}
      </div>

      <p className="text-xs font-medium text-slate-500 break-words">
        Workspace · {workspaceSlug}
        {auth?.email ? ` (${auth.email})` : ''}
      </p>

      <nav aria-label="Menu workspace">
        {items.map(([label, route, Icon]) => {
          const href = route ? `${base}/${route}` : base;
          return (
            <Link key={label} href={href} aria-current={current === href ? 'page' : undefined}>
              <Icon size={17} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>

      {auth && (
        <button
          type="button"
          onClick={auth.signOut}
          className="mt-2 md:mt-4 inline-flex items-center gap-2 rounded-xl border border-pink-200 bg-pink-50/70 hover:bg-pink-100 px-3.5 py-2 text-xs font-semibold text-pink-800 transition-colors"
        >
          <LogOut size={15} aria-hidden="true" />
          <span>Keluar</span>
        </button>
      )}
    </aside>
  );
}
