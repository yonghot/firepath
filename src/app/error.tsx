'use client';

import { ButtonLink } from '@/components/common/button-link';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ reset }: ErrorPageProps) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-5 pb-16 sm:pt-10">
      <PageHeader title="Something went wrong">
        <p>An unexpected error occurred.</p>
      </PageHeader>
      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        {/* reset too: a link to the address already open does not clear the error by itself. */}
        <ButtonLink href="/" onClick={reset}>
          Back to Calculator
        </ButtonLink>
        <Button variant="ghost" className="h-12 px-3 text-base underline underline-offset-4" onClick={reset}>
          Try Again
        </Button>
      </div>
    </div>
  );
}
