"use client";

import { createContext, useContext, useMemo, useState } from "react";

interface SelectionValue {
  /** The option value the shopper is looking at — a colour, usually. */
  option: string | null;
  /** Set when the picker changes, or when the shopper scrolls the gallery. */
  setOption: (value: string | null) => void;
}

const SelectionContext = createContext<SelectionValue | null>(null);

/**
 * Shared between the gallery and the variant picker, which sit in different
 * columns of the product page: picking a colour moves the photos, and
 * scrolling to another colour's photo moves the picker.
 */
export function ProductSelectionProvider({
  initialOption = null,
  children,
}: {
  initialOption?: string | null;
  children: React.ReactNode;
}) {
  const [option, setOption] = useState<string | null>(initialOption);
  const value = useMemo(() => ({ option, setOption }), [option]);
  return <SelectionContext.Provider value={value}>{children}</SelectionContext.Provider>;
}

/** Null outside a provider, so both components still work on their own. */
export function useProductSelection(): SelectionValue | null {
  return useContext(SelectionContext);
}
