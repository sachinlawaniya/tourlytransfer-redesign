const SITE = "https://tourlytransfer.com";

/** Pages that no longer exist, with the page that answers the same question today. */
const MOVED: Record<string, string> = {
  "tours": "/custom-private-tours/",
  "austria-transfers": "/austria-private-transfers/",
  "blog-hallstatt-salt-mines-tour-from-salzburg": "/salzburg/driver-to-hallstatt/",
  "blog-best-christmas-markets-vienna-2026": "/blog-vienna-christmas-market-2026-all-15-markets-dates-hours.html",
  "blog-vienna-christmas-markets-2026": "/blog-vienna-christmas-market-2026-all-15-markets-dates-hours.html",
  "blog-vienna-airport-to-city-center-train-taxi-transfer-guide": "/blog-vienna-airport-to-city-center.html",
  "blog-vienna-airport-transfer-survival-guide-the-best-way-to-get-to-vienna-city-center-in-2026":
    "/blog-vienna-airport-to-city-center.html",
  "blog-vienna-airport-terminals": "/blog-vienna-airport-guide-terminals-transport-2026.html",
  "blog-wachau-valley-from-vienna-without-a-car-the-easiest-ways-to-visit":
    "/blog-wachau-valley-day-trip-from-vienna-how-to-see-melk-d-rnstein-and-krems-without-rushing.html",
  "blog-chauffeur-vs-taxi-vs-uber-in-vienna-austria-which-is-best-for-visitors":
    "/blog-chauffeur-vs-taxi-vs-uber-in-vienna-which-to-book-2026-prices-and-rules.html",
  "blog-vienna-to-prague-one-way-private-transfer": "/vienna-prague-transfer/",
  "blog-vienna-airport-to-bratislava": "/blog-vienna-airport-to-bratislava-bus-train-or-private-transfer.html",
  "blog-vienna-to-graz-train-vs-private-transfer": "/blog-how-to-get-from-vienna-to-graz-by-car.html",
  "blog-vienna-airport-to-graz": "/vienna-graz-transfer/",
  "blog-how-to-choose-a-reliable-chauffeur-service-for-a-budapest-to-vienna-private-transfer":
    "/budapest/driver-to-vienna/",
  "blog-vienna-airport-to-city-with-kids-luggage-best-options":
    "/blog-vienna-airport-transfer-with-child-seat-what-families-should-know.html",
  "blog-vienna-to-hallstatt-travel-time-by-car-train-and-private-chauffeur":
    "/blog-hallstatt-day-trip-from-vienna-times-costs-a-realistic-itinerary.html",
};

/** The final address of a page, so a link never needs a redirect. */
function finalPath(path: string): string {
  const name = path.replace(/^\/+|\/+$/g, "").replace(/\.html$/i, "");
  if (!name) return "/";
  if (MOVED[name]) return MOVED[name];
  if (/^(?:assets|scripts|uploads|api|admin)\//i.test(name) || /\.[a-z0-9]{2,5}$/i.test(name)) return path;
  return /^blog-[a-z0-9-]+$/i.test(name) ? `/${name}.html` : `/${name}/`;
}

const OWN_LINK = /(\bhref\s*=\s*["'])(https?:\/\/(?:www\.)?tourlytransfer\.com)?(\/(?!\/)[^"'?#\s]*)?(?=["'?#])/i;

/** Corrects links to our own pages in saved blog content. Other websites stay as they are. */
export function currentLinks(html: string): string {
  return html.replace(/<a\s[^>]*>/gi, (tag) => {
    const match = tag.match(OWN_LINK);
    if (!match || (!match[2] && !match[3])) return tag;
    const [all, start, host, path] = match;
    return tag
      .replace(all, () => `${start}${host ? SITE : ""}${finalPath(path ?? "/")}`)
      .replace(/\s+rel\s*=\s*(["'])([^"']*)\1/i, (_rel, quote: string, value: string) => {
        const kept = value.split(/\s+/).filter((word) => word && word.toLowerCase() !== "nofollow");
        return kept.length ? ` rel=${quote}${kept.join(" ")}${quote}` : "";
      });
  });
}

/** The same correction for page addresses in a blog's JSON-LD. */
export function currentSchemaLinks(json: string): string {
  return json.replace(
    /(")https?:\/\/(?:www\.)?tourlytransfer\.com(\/[^"?#\s\\]+)(?=["?#])/gi,
    (_all, start: string, path: string) => `${start}${SITE}${finalPath(path)}`
  );
}

/** New address for an old one that has no page any more. */
export function movedPath(slug: string[], exists: (path: string) => boolean): string | null {
  const name = slug.join("/").replace(/\.html$/i, "");
  if (MOVED[name]) return MOVED[name];
  return name !== slug.join("/") && exists(`/${name}/`) ? `/${name}/` : null;
}
