"use client";

import { createContext } from "react";

export type LoyaltyDestination = "/loyalty" | "/loyalty/statistics";
export const LoyaltyNavigationContext = createContext<((href: LoyaltyDestination) => void) | null>(null);
