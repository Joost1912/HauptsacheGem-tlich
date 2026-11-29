import type { Metadata } from "next";
import { PageIntro, PostListing, type SearchParams } from "@/components/site/PostListing";

export const metadata: Metadata = {
  title: "Magazin",
  description: "Alle Beiträge von Hauptsache gemütlich: Ideen für Zuhause & Familie.",
  alternates: { canonical: "/blog" },
};

export default function BlogPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageIntro eyebrow="Magazin" title="Alle Beiträge" text="Ideen zum Nachmachen, Wohlfühlen und Verschenken." />
      <PostListing basePath="/blog" searchParams={searchParams} />
    </>
  );
}
