import { ComparaBikeApp } from "@/components/ComparaBikeApp";
import { CountryCodeSchema, type AppLocale } from "@/core/schemas/motorcycle";
import { getCatalogByCountry } from "@/server/catalog/getCatalogByCountry";

export const dynamic = "force-dynamic";

export default async function HomePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ country?: string }>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  const initialCountry = CountryCodeSchema.catch("CO").parse(query.country);
  const initialItems = await getCatalogByCountry(initialCountry);

  return (
    <ComparaBikeApp
      locale={(locale === "en" ? "en" : "es") as AppLocale}
      initialCountry={initialCountry}
      initialItems={initialItems}
    />
  );
}
