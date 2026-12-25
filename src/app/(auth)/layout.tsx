import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/supabase/config';

// Auth pages shouldn't appear in search results — personalized + ephemeral.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) notFound();
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-3 pb-16">
      <Link href="/" className="inline-flex min-h-11 items-center text-lg font-bold">
        FIREPath
      </Link>
      <div className="mt-8 max-w-sm">{children}</div>
    </div>
  );
}
