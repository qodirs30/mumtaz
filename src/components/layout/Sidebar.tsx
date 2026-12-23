 'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Receipt, Boxes, Truck, MessagesSquare, UserRound, LogOut, BarChart3, Menu, X } from 'lucide-react';
import { GlassButton, GlassNav } from '@zakisheriff/liquid-glass';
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
  const router = useRouter();
  const base = '/app/' + encodeURIComponent(workspaceSlug);
  const auth = useWorkspaceAuth();

  const activeBottomIndex = Math.max(
    0,
    bottomTabs.findIndex(([, route]) => {
      const href = `${base}/${route}`;
      return current === href || (route === 'kasir' && current.startsWith(`${base}/kasir`));
    })
  );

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
        <div className="md:hidden">
          <GlassButton
            type="button"
            ref={toggle}
            variant="glass"
            size="md"
            icon={<ToggleIcon size={19} aria-hidden="true" />}
            aria-controls="workspace-menu"
            aria-expanded={open}
            aria-label={open ? 'Tutup menu' : 'Buka menu'}
            onClick={() => setOpen(value => !value)}
          />
        </div>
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
            <GlassButton
              type="button"
              variant="tinted"
              destructive
              size="sm"
              icon={<LogOut size={15} aria-hidden="true" />}
              onClick={auth.signOut}
              className="w-full md:w-auto"
            >
              Keluar
            </GlassButton>
          </div>
        )}
      </div>
    </aside>

      <div className="mobile-bottom-nav no-print pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[max(0.65rem,env(safe-area-inset-bottom))] pt-1 md:hidden">
        <GlassNav
          aria-label="Navigasi cepat mobile"
          className="pointer-events-auto"
          activeIndex={activeBottomIndex}
          onChange={(idx) => {
            const tab = bottomTabs[idx];
            if (tab) router.push(`${base}/${tab[1]}`);
          }}
          items={bottomTabs.map(([label, , Icon]) => ({
            label,
            icon: <Icon size={19} strokeWidth={1.8} aria-hidden="true" />,
            activeIcon: <Icon size={19} strokeWidth={2.4} aria-hidden="true" />,
          }))}
        />
      </div>
    </>
  );
}
