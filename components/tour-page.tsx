import { Markup } from "./markup";
import { LegacyInteractions } from "./legacy-interactions";
import { trees, type TourPage as TourPageData } from "@/content/routes";

export function TourPage({ page }: { page: TourPageData }) {
  return <>
    {page.parts.map((part, index) => <Markup key={`${part.fragment}-${index}`} tree={trees[part.fragment]} />)}
    <LegacyInteractions scripts={page.scripts} />
  </>;
}
