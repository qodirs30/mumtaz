 'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Receipt, Boxes, Truck, MessagesSquare, UserRound, LogOut, BarChart3, Menu, X } from 'lucide-react';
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

  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [current]);
  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia('(min-width: 768px)');
    const close = () => setOpen(false);
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && !desktop.matches) {
        close();
        toggle.current?.focus();
      }
    }
    document.addEventListener('keydown', onKey);
    desktop.addEventListener('change', close);
    return () => {
      document.removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', close);
    };
  }, [open]);
  const ToggleIcon = open ? X : Menu;

  return (
    <aside className="store-nav">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2.5">
          <img src="/brand/emblem-aliran-emas.png" alt="" width={40} height={40} className="h-10 w-10 shrink-0 object-contain" />
          <img src="/brand/mumtaz-wordmark.svg" alt="Mumtaz" width={92} height={28} className="h-7 w-auto shrink-0" />
        </span>
        <button type="button" ref={toggle} aria-controls="workspace-menu" aria-expanded={open}
          onClick={() => setOpen(value => !value)}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-500 px-3 font-semibold text-slate-800 hover:bg-sky-50 active:bg-sky-100 focus-visible:outline-sky-800 md:hidden">
          <ToggleIcon size={19} aria-hidden="true" /> Menu
        </button>
      </div>

      <div id="workspace-menu" className={open ? "contents" : "hidden md:contents"}>
      <div className="rounded-xl border border-sky-100 bg-sky-50/60 px-3 py-2.5 space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="text-xs font-semibold text-slate-700">Toko · {workspaceSlug}</span>
          {auth && (
            <span
              className={
                auth.role === 'owner'
                  ? 'inline-flex items-center rounded-full bg-pink-100 border border-pink-200 px-2 py-0.5 text-[11px] font-bold text-pink-800 whitespace-nowrap'
                  : 'inline-flex items-center rounded-full bg-sky-100 border border-sky-200 px-2 py-0.5 text-[11px] font-bold text-sky-800 whitespace-nowrap'
              }
            >
              {formatRoleLabel(auth.role)}
            </span>
          )}
        </div>
        {auth?.email && (
          <p className="text-[11px] text-slate-500 truncate" title={auth.email}>
            {auth.email}
          </p>
        )}
      </div>

      <nav aria-label="Menu workspace">
        {items.map(([label, route, Icon]) => {
          const href = route ? `${base}/${route}` : base;
          return (
            <Link
              key={label}
              href={href}
              onClick={() => setOpen(false)}
              aria-current={current === href ? 'page' : undefined}
              className={
                current === href
                  ? 'flex items-center gap-2.5 rounded-xl border border-pink-200 bg-gradient-to-r from-sky-100 to-pink-100 px-3.5 py-2.5 text-sm font-bold text-slate-950 shadow-sm'
                  : 'flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-sky-50 hover:text-sky-800'
              }
            >
              <Icon size={17} aria-hidden={true} />
              {label}
            </Link>
          );
        })}
      </nav>

      {auth && (
        <button
          type="button"
          onClick={auth.signOut}
          className="min-h-11 md:min-h-0 mt-2 md:mt-4 inline-flex items-center gap-2 rounded-xl border border-pink-200 bg-pink-50/70 hover:bg-pink-100 px-3.5 py-2 text-xs font-semibold text-pink-800 transition-colors"
        >
          <LogOut size={15} aria-hidden="true" />
          <span>Keluar</span>
        </button>
      )}
      </div>
    </aside>
  );
}
