import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TourPage } from "@/components/tour-page";
import { pageForSlug, routes } from "@/content/routes";

type Props = { params: Promise<{ slug: string[] }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(routes).filter(path => path !== "/").map(path => ({
    slug: path.split("/").filter(Boolean)
  }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = pageForSlug((await params).slug);
  return page ? { title: page.title, description: page.description } : {};
}
export default async function SiteRoute({ params }: Props) {
  const page = pageForSlug((await params).slug);
  if (!page) notFound();
  return <TourPage page={page} />;
}
