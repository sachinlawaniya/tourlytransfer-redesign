"use client";

import { usePathname } from "next/navigation";

/** Fixed bottom-right Book a ride action for mobile viewports below 850px. */
export function MobileBookFloat() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;
  const normalized = pathname && pathname !== "/" ? pathname : "";
  const href =
    normalized.replace(/\/+$/, "") === "/booking"
      ? "#booking"
      : normalized
        ? `/booking/?from=${encodeURIComponent(normalized)}`
        : "/booking/";

  return (
    <a className="mobile-float-book btn gold" href={href}>
      Book a ride
    </a>
  );
}
