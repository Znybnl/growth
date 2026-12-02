"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useEffect, useRef } from "react";
import { siteNavigation } from "./navigation-data";

function closeOpenMenus(root: HTMLElement | null) {
  root?.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((menu) => {
    menu.open = false;
  });
}

export function DesktopNavigation() {
  const navigationRef = useRef<HTMLElement>(null);

  useEffect(() => {
    function handleOutsidePointer(event: PointerEvent) {
      if (
        navigationRef.current &&
        event.target instanceof Node &&
        !navigationRef.current.contains(event.target)
      ) {
        closeOpenMenus(navigationRef.current);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      const openMenu =
        navigationRef.current?.querySelector<HTMLDetailsElement>("details[open]");
      if (!openMenu) return;
      event.preventDefault();
      const summary = openMenu.querySelector<HTMLElement>("summary");
      openMenu.open = false;
      summary?.focus();
    }

    document.addEventListener("pointerdown", handleOutsidePointer);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointer);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function closeOtherMenus(current: HTMLDetailsElement) {
    navigationRef.current
      ?.querySelectorAll<HTMLDetailsElement>("details[open]")
      .forEach((menu) => {
        if (menu !== current) menu.open = false;
      });
  }

  return (
    <nav
      ref={navigationRef}
      aria-label="Navigation principale"
      className="hidden lg:block"
    >
      <ul className="flex items-center gap-5 text-sm font-semibold text-[#24142a]">
        {siteNavigation.map((item, index) =>
          item.type === "link" ? (
            <li key={item.label}>
              <Link
                href={item.href}
                className="flex min-h-11 items-center hover:text-[#6c00f6] focus-visible:outline-2 focus-visible:outline-[#6c00f6]"
              >
                {item.label}
              </Link>
            </li>
          ) : (
            <li key={item.label}>
              <details
                className="relative"
                onToggle={(event) => {
                  if (event.currentTarget.open) {
                    closeOtherMenus(event.currentTarget);
                  }
                }}
              >
                <summary
                  aria-controls={index === 0 ? "features-menu" : "sector-menu"}
                  className="flex min-h-11 cursor-pointer list-none items-center gap-1 hover:text-[#6c00f6] focus-visible:outline-2 focus-visible:outline-[#6c00f6] [&::-webkit-details-marker]:hidden"
                >
                  {item.label}
                  <ChevronDown size={16} aria-hidden="true" />
                </summary>
                <div
                  id={index === 0 ? "features-menu" : "sector-menu"}
                  className="absolute left-0 top-full z-50 mt-2 w-72 rounded-2xl border border-[#e8dfea] bg-white p-2 text-[#24142a] shadow-xl"
                >
                  <ul className="grid gap-1">
                    {item.links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          onClick={() => closeOpenMenus(navigationRef.current)}
                          className="flex min-h-11 items-center rounded-xl px-3 py-2 text-sm hover:bg-[#f7f0fa] hover:text-[#6c00f6] focus-visible:outline-2 focus-visible:outline-[#6c00f6]"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}
