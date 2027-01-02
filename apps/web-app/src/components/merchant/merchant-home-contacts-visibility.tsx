"use client";

import { createContext, use, useState, type ReactNode } from "react";

const ContactsVisibility = createContext<{ seriesVisible: boolean; setSeriesVisible: (visible: boolean) => void } | null>(null);

export function MerchantHomeContactsVisibility({ children }: { children: ReactNode }) {
  const [seriesVisible, setSeriesVisible] = useState(true);
  return <ContactsVisibility value={{ seriesVisible, setSeriesVisible }}>{children}</ContactsVisibility>;
}

export function useMerchantHomeContactsVisibility() {
  return use(ContactsVisibility);
}
