import AIChatBox from '@/components/ai/AIChatBox';

export const metadata = { title: 'Tim AI — qodirs' };

export default function WorkspacePage({ params }: { params: { workspaceSlug: string } }) {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header>
        <p className="text-sm font-medium text-sky-800">Asisten toko · qodirs / {params.workspaceSlug}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Tim AI — qodirs</h1>
      </header>
      <AIChatBox workspaceSlug={params.workspaceSlug} />
    </div>
  );
}
