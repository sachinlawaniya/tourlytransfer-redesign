import pages from "./pages.json";
import fragments from "./fragments.json";
import type { MarkupNode } from "@/components/markup";

export type PagePart = { kind: string; fragment: string };
export type TourPage = { title: string; description: string; scripts: string[]; parts: PagePart[] };
export const routes = pages as Record<string, TourPage>;
export const trees = fragments as unknown as Record<string, MarkupNode>;
export function pageForSlug(slug: string[]) {
  const joined = "/" + slug.join("/");
  return routes[joined] ?? routes[joined + "/"];
}
