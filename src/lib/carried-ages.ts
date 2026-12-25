export interface BridgeAges {
  currentAge: number;
  retirementAge: number;
}

let carried: BridgeAges | null = null;

/** In memory, not in the link: the address of an in-app link is read by Google's scripts before the next page can clean it. */
export function carryAges(ages: BridgeAges): void {
  carried = ages;
}

export function takeCarriedAges(): BridgeAges | null {
  const ages = carried;
  carried = null;
  return ages;
}
