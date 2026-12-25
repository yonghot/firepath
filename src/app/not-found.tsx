import { ButtonLink } from '@/components/common/button-link';
import { PageHeader } from '@/components/common/page-header';
import { SiteChrome } from '@/components/layouts/site-chrome';

export default function NotFound() {
  return (
    <SiteChrome>
      <div className="mx-auto w-full max-w-6xl px-4 pt-5 pb-16 sm:pt-10">
        <PageHeader title="Page not found" />
        <p className="mt-2 text-sm text-muted-foreground">404</p>
        <ButtonLink href="/" className="mt-6">
          Back to Calculator
        </ButtonLink>
      </div>
    </SiteChrome>
  );
}
