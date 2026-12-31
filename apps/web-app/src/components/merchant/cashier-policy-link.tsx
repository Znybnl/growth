"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";

export const loyaltyCashierPath = "/caisse/fidelite";

type Props = Omit<ComponentProps<typeof Link>, "href"> & { href: string };

export function CashierPolicyLink({ href, onNavigate, prefetch, ...props }: Props) {
  const pathname = usePathname();
  const crossesCameraPolicy = (pathname === loyaltyCashierPath) !== (href.split(/[?#]/, 1)[0] === loyaltyCashierPath);
  // Permissions-Policy applies to the document, so switching policies requires a new one.
  return <Link {...props} href={href} prefetch={crossesCameraPolicy ? false : prefetch} onNavigate={crossesCameraPolicy ? event => {
    event.preventDefault();
    window.location.assign(href);
  } : onNavigate} />;
}
