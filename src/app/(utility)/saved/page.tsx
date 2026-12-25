import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { SavedCalculationsList } from '@/components/features/saved/saved-list';
import { PageHeader } from '@/components/common/page-header';

export const metadata: Metadata = {
  title: 'Saved Calculations',
  description: 'Your saved FIRE calculation scenarios.',
  robots: { index: false, follow: false },
};

export default async function SavedPage() {
  // createClient throws on missing env; guard BEFORE createClient()/cookies().
  if (!isSupabaseConfigured()) {
    notFound();
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:pt-10">
      <PageHeader title="Saved Calculations" crumbs={[{ name: 'Saved Calculations', path: '/saved' }]} />
      <div className="mt-10 max-w-read">
        <SavedCalculationsList />
      </div>
    </div>
  );
}
