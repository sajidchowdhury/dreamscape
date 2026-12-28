import type { Metadata } from 'next';
import Link from 'next/link';
import { FeniCityExperience } from '@/features/feni/FeniCityExperience';

export const metadata: Metadata = {
  title: 'Feni — Dreamscape city environment (prototype)',
  description:
    'Immersive prototype city environment for Feni, Bangladesh: real OpenStreetMap geometry, points of interest from the Dreamscape API, and a clearly labeled showroom walkthrough.',
};

/**
 * Phase 2 city route (BUILD-PLAN §14). Feni is the first city; other slugs
 * get an honest "later phase" panel — no fake environments, no fake data.
 */
export default async function CityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  if (slug !== 'feni') {
    return (
      <main className="flex h-dvh w-full flex-col items-center justify-center gap-5 bg-night-950 px-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-river-500">
          Dreamscape · cities
        </p>
        <h1 className="max-w-lg font-display text-3xl font-semibold text-sand-50">
          {slug.charAt(0).toUpperCase() + slug.slice(1)} arrives in a later phase
        </h1>
        <p className="max-w-md text-sm leading-relaxed text-sand-200/80">
          Dreamscape builds one city at a time, from real geographic data. Feni — the first
          city — is available now as a labeled prototype environment.
        </p>
        <div className="flex gap-3">
          <Link
            href="/city/feni"
            className="rounded-full bg-river-500 px-5 py-2.5 text-sm font-semibold text-night-950 hover:bg-river-400"
          >
            Visit Feni
          </Link>
          <Link
            href="/"
            className="rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-sand-100 hover:bg-white/10"
          >
            Back to world
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="h-dvh w-full overflow-hidden bg-night-950">
      <FeniCityExperience slug={slug} />
    </main>
  );
}
