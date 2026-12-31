import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SyntheticShell } from "./synthetic-shell";

export default function Layout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV !== "development") notFound();
  return <SyntheticShell>{children}</SyntheticShell>;
}
