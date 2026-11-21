import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { SavedCalculationsList } from '@/components/features/saved/saved-list';
import { Breadcrumbs } from '@/components/common/breadcrumbs';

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
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Breadcrumbs items={[{ name: 'Saved Calculations', path: '/saved' }]} />
      <h1 className="text-4xl font-bold mb-6">Saved Calculations</h1>
      <SavedCalculationsList />
    </div>
  );
}
