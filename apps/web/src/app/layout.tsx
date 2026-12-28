import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Dreamscape — Discover your dream home',
    template: '%s · Dreamscape',
  },
  description:
    'An immersive 3D real estate discovery platform, starting with Feni, Bangladesh.',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-night-950 text-sand-50 antialiased">{children}</body>
    </html>
  );
}
