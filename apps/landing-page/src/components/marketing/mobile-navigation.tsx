"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { APP_URL } from "@/lib/site";
import { siteNavigation } from "./navigation-data";

export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleOutsidePointer(event: PointerEvent) {
      if (
        root.current &&
        event.target instanceof Node &&
        !root.current.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
    }

    document.addEventListener("pointerdown", handleOutsidePointer);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointer);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  function closeMenu() {
    setOpen(false);
  }

  return (
    <div ref={root} data-mobile-navigation-root className="lg:hidden">
      <button
        ref={trigger}
        type="button"
        aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
        aria-expanded={open}
        aria-controls="mobile-navigation"
        onClick={() => setOpen(!open)}
        className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#e8dfea] text-[#24142a] focus-visible:outline-2 focus-visible:outline-[#6c00f6]"
      >
        {open ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
      </button>
      <nav
        id="mobile-navigation"
        aria-label="Navigation mobile"
        hidden={!open}
        className="absolute inset-x-0 top-full z-40 max-h-[75dvh] overflow-y-auto border-b border-[#e8dfea] bg-white px-5 py-4 shadow-lg"
      >
        {siteNavigation.map((item, index) =>
          item.type === "link" ? (
            <Link
              key={item.label}
              href={item.href}
              onClick={closeMenu}
              className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-semibold text-[#24142a] hover:bg-[#f5f0ff] focus-visible:outline-2 focus-visible:outline-[#6c00f6]"
            >
              {item.label}
            </Link>
          ) : (
            <section
              key={item.label}
              aria-labelledby={index === 0 ? "mobile-features-label" : "mobile-sectors-label"}
              className="border-t border-[#f1eaf2] py-3"
            >
              <h2
                id={index === 0 ? "mobile-features-label" : "mobile-sectors-label"}
                className="px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#6c00f6]"
              >
                {item.label}
              </h2>
              <ul>
                {item.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={closeMenu}
                      className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-semibold text-[#24142a] hover:bg-[#f5f0ff] focus-visible:outline-2 focus-visible:outline-[#6c00f6]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ),
        )}
        <Link
          href={APP_URL + "/connexion"}
          onClick={closeMenu}
          className="flex min-h-11 items-center rounded-lg border-t border-[#f1eaf2] px-3 py-3 text-sm font-semibold text-[#24142a] hover:bg-[#f5f0ff] focus-visible:outline-2 focus-visible:outline-[#6c00f6]"
        >
          Connexion
        </Link>
      </nav>
    </div>
  );
}
