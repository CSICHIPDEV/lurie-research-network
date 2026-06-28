import type { Metadata } from 'next';
import './globals.css';
import { TopNavigation } from '@/components/layout/TopNavigation';
import { Footer } from '@/components/layout/Footer';

export const metadata: Metadata = {
  title: 'Lurie Research Network — Discover Research Excellence',
  description:
    'Lurie Research Network connects researchers, publications, expertise, and collaboration opportunities in one centralized directory.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <TopNavigation />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
