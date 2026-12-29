import type { Metadata } from "next";
import { TourPage } from "@/components/tour-page";
import { routes } from "@/content/routes";

const home = routes["/"];
export const metadata: Metadata = {
  title: home.title,
  description: home.description,
  alternates: { canonical: "https://tourlytransfer.com/" },
};
export default function Home() { return <TourPage page={home} />; }
