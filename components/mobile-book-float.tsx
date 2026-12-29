"use client";

import { usePathname } from "next/navigation";
import { normalizeLocale, translateUiLabel } from "@/lib/i18n-shared";

/** Fixed bottom-right Book a ride action for mobile viewports below 850px. */
export function MobileBookFloat() {
  const pathname = usePathname() || "/";
  if (pathname.startsWith("/admin")) return null;

  const localeMatch = pathname.match(/^\/(de|fr|es|it|zh|ar)(?=\/|$)/i);
  const lang = normalizeLocale(
    localeMatch?.[1] ||
      (typeof document !== "undefined" ? document.documentElement.lang : "en")
  );
  const prefix = lang === "en" ? "" : `/${lang}`;
  const stripped = pathname.replace(/^\/(de|fr|es|it|zh|ar)(?=\/|$)/i, "") || "/";
  const normalized = stripped !== "/" ? stripped : "";

  const href =
    normalized.replace(/\/+$/, "") === "/booking"
      ? "#booking"
      : normalized
        ? `${prefix}/booking/?from=${encodeURIComponent(normalized)}`
        : `${prefix}/booking/`;

  return (
    <a className="mobile-float-book btn gold" href={href}>
      {translateUiLabel("Book a ride", lang)}
    </a>
  );
}
