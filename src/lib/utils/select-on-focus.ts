import type { FocusEvent } from 'react';

export function selectOnFocus({ currentTarget: field }: FocusEvent<HTMLInputElement>) {
  const shown = field.value;
  field.select();
  // A tap puts its caret after this event and drops the selection. On a slow phone a digit can come first; it must stay.
  requestAnimationFrame(() => {
    if (document.activeElement === field && field.value === shown) field.select();
  });
}
