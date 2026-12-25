'use client';

import Link from 'next/link';
import { Flame, LogOut, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { ThemeToggle } from './theme-toggle';
import { useAuth } from '@/hooks/use-auth';
import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  /** Pages one level below the item. */
  covers?: string[];
}

const NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Calculator' },
  { href: '/healthcare-bridge', label: 'Health insurance' },
  { href: '/fire-types', label: 'FIRE types' },
  { href: '/safe-withdrawal-rate-backtest', label: '4% rule' },
  { href: '/guide', label: 'Guides', covers: ['/guide/', '/fire-guide', '/fire-statistics'] },
];

const PREMIUM_NAV_ITEM: NavItem = { href: '/premium', label: 'Premium' };

function currentMark(item: NavItem, path: string | null): 'page' | 'true' | undefined {
  if (path === item.href) return 'page';
  return item.covers?.some((part) => path?.startsWith(part)) ? 'true' : undefined;
}

interface HeaderProps {
  premiumAvailable?: boolean;
  authAvailable?: boolean;
}

export function Header({ premiumAvailable = false, authAvailable = false }: HeaderProps) {
  const navItems = premiumAvailable ? [...NAV_ITEMS, PREMIUM_NAV_ITEM] : NAV_ITEMS;
  const [open, setOpen] = useState(false);
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const path = usePathname();

  const handleSignOut = async () => {
    await signOut();
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex min-h-11 items-center gap-2 text-lg font-bold">
          <Flame className="size-6 text-[var(--fire-coast)]" aria-hidden="true" />
          FIREPath
        </Link>

        <nav aria-label="Main" className="hidden h-full items-center gap-6 md:flex">
          {navItems.map((item) => {
            const mark = currentMark(item, path);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={mark}
                className={cn(
                  'flex h-full items-center border-b-2 pt-0.5 text-sm font-medium',
                  mark ? 'border-primary' : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {item.label}
              </Link>
            );
          })}
          <ThemeToggle />
          {authAvailable && !loading && (
            user ? (
              <div className="flex items-center gap-2">
                <Link href="/saved">
                  <Button variant="outline" size="sm" className="text-sm">
                    <User className="mr-1 size-4" aria-hidden="true" />
                    Saved
                  </Button>
                </Link>
                <Button variant="ghost" size="sm" onClick={handleSignOut} aria-label="Sign out">
                  <LogOut className="size-4" aria-hidden="true" />
                </Button>
              </div>
            ) : (
              <Link href="/login">
                <Button variant="outline" size="sm" className="text-sm">
                  Sign In
                </Button>
              </Link>
            )
          )}
        </nav>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className="-mr-3 inline-flex min-h-11 items-center rounded-md px-3 font-medium hover:bg-accent md:hidden">
            Menu
          </SheetTrigger>
          <SheetContent side="right" className="w-72 gap-0 p-4">
            <SheetTitle className="flex h-10 items-center text-sm font-normal text-muted-foreground">Menu</SheetTitle>
            <nav aria-label="Main" className="flex flex-col">
              {navItems.map((item) => {
                const mark = currentMark(item, path);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={mark}
                    onClick={() => setOpen(false)}
                    className={cn(
                      'flex min-h-12 items-center border-l-2 pl-3 text-base font-medium',
                      mark ? 'border-primary' : 'border-transparent',
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="mt-4 flex items-center justify-between">
              {authAvailable && !loading && (
                user ? (
                  <div className="flex items-center gap-2">
                    <Link href="/saved" onClick={() => setOpen(false)}>
                      <Button variant="outline" size="sm" className="text-sm">
                        <User className="mr-1 size-4" aria-hidden="true" />
                        Saved
                      </Button>
                    </Link>
                    <Button variant="ghost" size="sm" className="text-sm" onClick={() => { handleSignOut(); setOpen(false); }}>
                      <LogOut className="mr-1 size-4" aria-hidden="true" />
                      Sign Out
                    </Button>
                  </div>
                ) : (
                  <Link href="/login" onClick={() => setOpen(false)}>
                    <Button variant="outline">
                      Sign In
                    </Button>
                  </Link>
                )
              )}
              <ThemeToggle />
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
