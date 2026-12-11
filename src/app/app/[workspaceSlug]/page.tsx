import AIChatBox from '@/components/ai/AIChatBox';

export const metadata = { title: 'Tim AI — Qodirs' };

export default function WorkspacePage({ params }: { params: { workspaceSlug: string } }) {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header>
        <p className="text-sm font-medium text-sky-800">Asisten toko · Qodirs / {params.workspaceSlug}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Tim AI — Qodirs</h1>
      </header>
      <AIChatBox workspaceSlug={params.workspaceSlug} />
    </div>
  );
}
