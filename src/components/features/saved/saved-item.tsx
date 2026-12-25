'use client';

import { ButtonLink } from '@/components/common/button-link';
import { Button } from '@/components/ui/button';
import { encodeState } from '@/lib/engine/url-state';
import type { FIREInput } from '@/types/fire.types';
import type { SavedCalculation } from '@/types/api.types';

interface SavedItemProps {
  item: SavedCalculation;
  onDelete: (id: string) => void;
  isDeleting: boolean;
}

export function SavedItem({ item, onDelete, isDeleting }: SavedItemProps) {
  const hash = encodeState(item.input_params as unknown as FIREInput);
  const date = new Date(item.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
      <div className="min-w-0">
        <h2 className="font-medium [overflow-wrap:anywhere]">{item.name}</h2>
        <p className="text-sm text-muted-foreground">Saved on {date}</p>
      </div>
      <div className="flex items-center gap-2">
        <ButtonLink href={`/#${hash}`} variant="outline">
          Load
        </ButtonLink>
        <Button
          variant="ghost"
          onClick={() => onDelete(item.id)}
          disabled={isDeleting}
          className="h-12 px-3 text-base text-destructive hover:text-destructive"
          aria-label={`Delete ${item.name}`}
        >
          Delete
        </Button>
      </div>
    </li>
  );
}
