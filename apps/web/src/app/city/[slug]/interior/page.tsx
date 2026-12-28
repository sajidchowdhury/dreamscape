import type { Metadata } from 'next';
import Link from 'next/link';
import { InteriorWalk } from '@/features/feni/InteriorWalk';

export const metadata: Metadata = {
  title: 'Feni — prototype interior walkthrough',
  description:
    'First-person prototype interior walkthrough (temporary-asset policy): procedural placeholder geometry, clearly watermarked, standing in for authored Blender interiors.',
};

/** Prototype interior walk (Phase 2, spec §13): Feni only, clearly labeled. */
export default async function InteriorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  if (slug !== 'feni') {
    return (
      <main className="flex h-dvh w-full flex-col items-center justify-center gap-4 bg-night-950 px-6 text-center">
        <h1 className="font-display text-2xl font-semibold text-sand-50">Interior not available</h1>
        <Link href="/" className="text-sm text-river-500 hover:text-river-400">
          Back to world
        </Link>
      </main>
    );
  }

  return (
    <main className="h-dvh w-full overflow-hidden bg-night-950">
      <InteriorWalk />
    </main>
  );
}
