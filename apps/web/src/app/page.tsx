import { ApiStatus } from '@/components/ApiStatus';

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-center gap-10 px-6 py-16">
      <header className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-river-400">
          Dreamscape · Phase 0
        </p>
        <h1 className="font-display text-4xl font-semibold text-sand-50 sm:text-5xl">
          An immersive 3D world for finding your dream home.
        </h1>
        <p className="text-sand-200">
          We are building a cinematic 3D discovery platform for real estate in Bangladesh,
          starting with <strong className="font-semibold text-sand-50">Feni</strong>. The
          interactive Bangladesh world arrives in Phase 1 — this page proves the Phase 0
          foundation: design system, API client and backend contract.
        </p>
      </header>

      <ApiStatus />

      <footer className="text-sm text-sand-200/70">
        Initial map anchors: Feni · Dhaka · Chattogram — served from the Laravel API, never
        hardcoded in the frontend.
      </footer>
    </main>
  );
}
