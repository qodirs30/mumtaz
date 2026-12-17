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

const bottomTabs = [
  ['Dashboard', 'dashboard', LayoutDashboard],
  ['Kasir', 'kasir', Receipt],
  ['Katalog', 'inventori/katalog', Boxes],
  ['Laporan', 'laporan', BarChart3],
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
    <>
    <aside className="store-nav">
      <div className="flex items-center justify-between gap-2">
        <Link
          href={`${base}/dashboard`}
          aria-label="Kembali ke Dashboard"
          className="inline-flex items-center gap-2.5 rounded-xl py-1 pr-1 transition-opacity hover:opacity-85 focus-visible:outline-sky-800"
        >
          <img src="/brand/emblem-aliran-emas.png" alt="" width={40} height={40} className="h-10 w-10 shrink-0 object-contain" />
          <img src="/brand/mumtaz-wordmark.svg" alt="Mumtaz" width={92} height={28} className="h-7 w-auto shrink-0" />
        </Link>
        <button
          type="button"
          ref={toggle}
          aria-controls="workspace-menu"
          aria-expanded={open}
          aria-label={open ? 'Tutup menu' : 'Buka menu'}
          onClick={() => setOpen(value => !value)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 shadow-sm hover:bg-sky-50 active:bg-sky-100 focus-visible:outline-sky-800 md:hidden"
        >
          <ToggleIcon size={20} aria-hidden="true" />
        </button>
      </div>

      {open && (
        <div
          aria-hidden="true"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] md:hidden"
        />
      )}

      <div
        id="workspace-menu"
        className={
          open
            ? 'fixed inset-y-0 right-0 z-50 flex w-[min(82vw,20rem)] flex-col gap-4 overflow-y-auto bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl md:static md:inset-auto md:z-auto md:w-auto md:overflow-visible md:bg-transparent md:p-0 md:shadow-none md:contents'
            : 'hidden md:contents'
        }
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 md:hidden">
          <span className="text-sm font-bold text-slate-900">Menu</span>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              toggle.current?.focus();
            }}
            aria-label="Tutup menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="rounded-xl border border-sky-100 bg-sky-50/60 px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="block text-xs font-semibold text-slate-800 truncate">Toko · {workspaceSlug}</span>
              {auth?.email && (
                <p className="text-[11px] text-slate-500 truncate" title={auth.email}>
                  {auth.email}
                </p>
              )}
            </div>
            {auth && (
              <span
                className={
                  auth.role === 'owner'
                    ? 'inline-flex shrink-0 items-center rounded-full bg-pink-100 border border-pink-200 px-2 py-0.5 text-[11px] font-bold text-pink-800 whitespace-nowrap'
                    : 'inline-flex shrink-0 items-center rounded-full bg-sky-100 border border-sky-200 px-2 py-0.5 text-[11px] font-bold text-sky-800 whitespace-nowrap'
                }
              >
                {formatRoleLabel(auth.role)}
              </span>
            )}
          </div>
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
          <div className="mt-auto border-t border-slate-100 pt-3 md:mt-4 md:border-t-0 md:pt-0">
            <button
              type="button"
              onClick={auth.signOut}
              className="min-h-11 md:min-h-0 w-full md:w-auto inline-flex items-center justify-center md:justify-start gap-2 rounded-xl border border-pink-200 bg-pink-50/70 hover:bg-pink-100 px-3.5 py-2 text-xs font-semibold text-pink-800 transition-colors"
            >
              <LogOut size={15} aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </div>
        )}
      </div>
    </aside>

      <nav
        aria-label="Navigasi cepat mobile"
        className="mobile-bottom-nav no-print fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
      >
        {bottomTabs.map(([label, route, Icon]) => {
          const href = `${base}/${route}`;
          const active = current === href || (route === 'kasir' && current.startsWith(`${base}/kasir`));
          return (
            <Link
              key={label}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={
                'flex min-h-[48px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-semibold transition-colors ' +
                (active
                  ? 'border border-pink-200 bg-sky-50 font-bold text-slate-950'
                  : 'text-slate-600 hover:text-slate-900')
              }
            >
              <Icon size={19} strokeWidth={active ? 2.2 : 1.75} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
