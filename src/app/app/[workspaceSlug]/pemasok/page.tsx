'use client';

import { useEffect, useRef, useState, FormEvent } from 'react';
import { Plus, Search, Truck, AlertCircle, X } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';

const fields = {
  name: 'Nama pemasok',
  contact: 'Kontak',
  email: 'Email',
  phone: 'Telepon',
  npwp: 'NPWP',
  address: 'Alamat',
  bank_account: 'Rekening pemasok',
  notes: 'Catatan internal',
};

type Row = { id: string; name: string; contact: string | null };

export default function Page({ params }: { params: { workspaceSlug: string } }) {
  const [user, setUser] = useState<string | null>();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_, session) => setUser(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!user) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Pemasok</h1>
        <p role="status" className="mumtaz-card p-6 text-sm text-slate-700">
          {user === undefined ? 'Memeriksa sesi...' : 'Masuk untuk melihat daftar pemasok.'}
        </p>
      </div>
    );
  }

  return <Directory key={String(params.workspaceSlug) + ':' + user} slug={params.workspaceSlug} />;
}

function Directory({ slug }: { slug: string }) {
  const [workspace, setWorkspace] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, reload] = useState(0);
  const [search, setSearch] = useState('');
  const [ascending, sort] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null);
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      setWorkspace('');
      const scope = await supabase.rpc('supplier_workspace', { workspace_slug: slug });
      if (scope.error) throw Error('Gagal memuat workspace.');
      if (!scope.data) throw Error('Workspace tidak tersedia untuk akun ini.');
      const result: Row[] = [];
      for (let offset = 0; active; offset += 200) {
        const page = await supabase
          .from('suppliers')
          .select('id,name,contact')
          .eq('workspace_id', scope.data)
          .order('name')
          .order('id')
          .range(offset, offset + 199);
        if (page.error) throw Error('Gagal memuat daftar pemasok.');
        result.push(...page.data);
        if (page.data.length < 200) break;
      }
      if (active) {
        setRows(result);
        setWorkspace(scope.data);
      }
    }
    load()
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, revision]);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving.current || !workspace) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const values = Object.fromEntries(
      Object.keys(fields).map((k) => [k, String(data.get(k) ?? '').trim() || null])
    );
    if (!values.name) {
      setSaveError('Nama pemasok wajib diisi.');
      form.querySelector('input')?.focus();
      return;
    }
    const more = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement)?.value === 'more';
    saving.current = true;
    setBusy(true);
    setSaveError('');
    setNotice('');
    try {
      const res = await supabase
        .from('suppliers')
        .insert({ ...values, workspace_id: workspace })
        .select('id,name,contact')
        .single();
      if (res.error || !res.data) throw Error();
      setRows((old) => [...old, res.data]);
      setSearch('');
      setNotice('Pemasok disimpan.');
      form.reset();
      if (more) form.querySelector('input')?.focus();
      else dialog.current?.close();
    } catch {
      setSaveError('Gagal mengonfirmasi penyimpanan. Periksa daftar sebelum mencoba lagi.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  const visible = rows
    .filter((r) =>
      [r.name, r.contact].some((v) =>
        v ? v.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()) : false
      )
    )
    .sort((a, b) => (ascending ? 1 : -1) * a.name.localeCompare(b.name, 'id'));

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-sky-800">Pembelian / {slug}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Pemasok</h1>
        </div>
        <button
          type="button"
          className="mumtaz-btn-pink"
          disabled={!workspace}
          onClick={() => {
            setNotice('');
            setSaveError('');
            dialog.current?.showModal();
          }}
        >
          <Plus size={17} aria-hidden="true" />
          <span>Buat pemasok</span>
        </button>
      </header>

      <div className="mumtaz-card p-4">
        <div className="relative">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            className="mumtaz-input pl-10"
            aria-label="Cari pemasok"
            placeholder="Cari nama atau kontak pemasok"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {notice && (
        <p role="status" className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm font-medium text-sky-900">
          {notice}
        </p>
      )}

      {loading ? (
        <p role="status" className="mumtaz-card p-8 text-center text-sm font-medium text-slate-700">
          Memuat daftar pemasok...
        </p>
      ) : error ? (
        <div role="alert" className="mumtaz-card flex flex-wrap items-center justify-between gap-3 border-pink-300 bg-pink-50 p-4 text-sm text-pink-900">
          <span className="flex items-center gap-2">
            <AlertCircle size={17} className="text-pink-700" aria-hidden="true" />
            {error}
          </span>
          <button type="button" onClick={() => reload((n) => n + 1)} className="font-bold underline">
            Coba lagi
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="mumtaz-card space-y-2 p-10 text-center">
          <Truck size={30} className="mx-auto text-pink-600" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-900">
            {rows.length === 0 ? 'Belum ada pemasok' : 'Tidak ada hasil'}
          </h2>
          <p className="text-sm text-slate-700">
            {rows.length === 0
              ? 'Klik Buat pemasok untuk menambahkan data supplier.'
              : 'Ubah kata kunci pencarian.'}
          </p>
        </div>
      ) : (
        <div className="mumtaz-card overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-sky-100 bg-sky-50/70 text-xs font-bold uppercase tracking-wide text-slate-700">
                <th className="w-14 p-3.5">No.</th>
                <th className="p-3.5" aria-sort={ascending ? 'ascending' : 'descending'}>
                  <button type="button" onClick={() => sort(!ascending)} className="font-bold hover:text-sky-800">
                    Nama {ascending ? 'naik' : 'turun'}
                  </button>
                </th>
                <th className="p-3.5">Kontak</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-100">
              {visible.map((r, i) => (
                <tr key={r.id} className="transition-colors hover:bg-pink-50/40">
                  <td className="p-3.5 text-slate-600">{i + 1}</td>
                  <td className="p-3.5 font-semibold text-slate-900">{r.name}</td>
                  <td className="p-3.5 text-slate-700">{r.contact || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="supplier-title"
        onCancel={(e) => {
          if (saving.current) e.preventDefault();
        }}
        onClose={(e) => e.currentTarget.querySelector('form')?.reset()}
        className="w-[min(100%-2rem,36rem)] rounded-2xl border border-sky-200 bg-white p-6 text-slate-900 shadow-2xl backdrop:bg-slate-900/50"
      >
        <div className="mb-4 flex items-center justify-between border-b border-sky-100 pb-3">
          <h2 id="supplier-title" className="text-lg font-bold text-slate-900">
            Buat pemasok
          </h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Tutup formulir pemasok"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-pink-50 hover:text-pink-800"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {Object.entries(fields).map(([k, label], i) => (
              <label
                key={k}
                className={'block text-sm font-semibold text-slate-800 ' + (i >= 4 ? 'sm:col-span-2' : '')}
              >
                {label}
                {i === 0 ? ' *' : ''}
                {i >= 5 ? (
                  <textarea className="mumtaz-input mt-1" rows={2} name={k} />
                ) : (
                  <input
                    className="mumtaz-input mt-1"
                    name={k}
                    type={k === 'email' ? 'email' : k === 'phone' ? 'tel' : 'text'}
                    required={i === 0}
                    autoFocus={i === 0}
                  />
                )}
                {k === 'bank_account' && (
                  <small className="mt-1 block text-xs font-normal text-slate-600">
                    Rekening resmi pemasok. Waspadai permintaan transfer ke rekening berbeda.
                  </small>
                )}
              </label>
            ))}
          </div>

          {saveError && (
            <p role="alert" className="rounded-xl border border-pink-200 bg-pink-50 px-3.5 py-2.5 text-sm font-medium text-pink-900">
              {saveError}
            </p>
          )}

          <fieldset disabled={busy} className="flex flex-wrap justify-end gap-2.5 border-t border-sky-100 pt-3">
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              value="more"
              className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-100"
            >
              Simpan dan tambah lagi
            </button>
            <button className="mumtaz-btn-pink" type="submit">
              {busy ? 'Menyimpan...' : 'Simpan pemasok'}
            </button>
          </fieldset>
        </form>
      </dialog>
    </div>
  );
}
