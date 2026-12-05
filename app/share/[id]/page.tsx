import Link from 'next/link';
import { ArrowLeft, Film } from 'lucide-react';
import { readSharedVideoMeta } from '@/lib/share-store';
import SharedVideoView from '@/components/SharedVideoView';

export const dynamic = 'force-dynamic';

export default async function SharePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const meta = await readSharedVideoMeta(id);

  if (!meta) {
    return (
      <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#0F1624] border border-slate-800 rounded-xl p-6 text-center space-y-4">
          <div className="w-11 h-11 rounded-full bg-slate-800/90 border border-slate-700 flex items-center justify-center mx-auto">
            <Film className="w-5 h-5 text-slate-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-100">
              Shared Video Unavailable
            </h1>
            <p className="text-xs text-slate-400 mt-1.5">
              This temporary video link has expired or could not be found. Create and export a fresh comparison inside the studio.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-xs rounded-lg transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to GeoPour Studio
          </Link>
        </div>
      </div>
    );
  }

  return <SharedVideoView meta={meta} />;
}
