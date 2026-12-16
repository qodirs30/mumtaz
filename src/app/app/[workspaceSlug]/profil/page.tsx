'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import ThemePicker from './ThemePicker';
import ProfileEditor, { type Profile } from './ProfileEditor';

type Loaded = { id: string; role: string; profile: Profile; exists: boolean; logo: Blob | null; qris: Blob | null };
function WorkspaceProfile({ slug }: { slug: string }) {
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState('');
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true, generation = 0, identity: string | undefined;
    async function load(userId: string | undefined, seq: number) {
      try {
        if (!userId) throw Error('Masuk untuk membuka profil toko.');
        const user = await supabase.auth.getUser();
        if (user.error || user.data.user?.id !== userId) throw Error('Sesi tidak dapat diverifikasi. Masuk kembali.');
        const ws = await supabase.rpc('profile_workspace', { workspace_slug: slug }).maybeSingle<{ id: string; name: string; role: string }>();
        if (ws.error) throw ws.error;
        if (!ws.data) throw Error('Anda tidak memiliki akses ke toko ini.');
        const { id, role, name } = ws.data;
        const result = await supabase.from('store_profiles').select('name,address,paper_mm,logo_path,qris_path,social_media').eq('workspace_id', id).maybeSingle<Profile>();
        if (result.error) throw result.error;
        const profile = result.data ?? { name, address: '', paper_mm: 58, logo_path: null, qris_path: null, social_media: '' };
        const download = async (path: string | null) => {
          if (!path) return null;
          const file = await supabase.storage.from('store-profile').download(path);
          if (file.error) throw file.error;
          return file.data;
        };
        const [logo, qris] = await Promise.all([download(profile.logo_path), download(profile.qris_path)]);
        if (active && seq === generation) setData({ id, role, profile, exists: !!result.data, logo, qris });
      } catch (e) { if (active && seq === generation) setError((e as Error).message || 'Profil tidak dapat dimuat.'); }
    }
    let initialized = false;
    const { data: auth } = supabase.auth.onAuthStateChange((_, session) => {
      if (initialized && session?.user.id === identity) return;
      initialized = true; identity = session?.user.id;
      setData(null); setError(''); const seq = ++generation;
      setTimeout(() => { if (active) void load(identity, seq); }, 0);
    });
    return () => { active = false; auth.subscription.unsubscribe(); };
  }, [slug, attempt]);
  return <section className="rounded-xl bg-sky-50 p-4 text-slate-900 sm:p-7"><h1 className="mb-5 text-3xl font-bold">Profil toko</h1><ThemePicker />{data ? <ProfileEditor {...data} /> : error ? <div role="alert">{error} <button className="min-h-11 underline" onClick={() => { setError(''); retry(x => x+1); }}>Coba lagi</button></div> : <p role="status">Memuat profil toko…</p>}</section>;
}
export default function Page({ params }: { params: { workspaceSlug: string } }) { return <WorkspaceProfile key={params.workspaceSlug} slug={params.workspaceSlug} />; }
