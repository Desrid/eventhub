import { Catalog } from "@/components/catalog";
import { Filters, localeOf } from "@/lib/events";
import { previewEvents } from "@/lib/preview";
export const metadata = {
  title: "Дизайн-предпросмотр",
  robots: { index: false, follow: false },
};
export default async function Preview({
  searchParams,
}: {
  searchParams: Promise<Filters>;
}) {
  const filters = await searchParams;
  return (
    <Catalog
      events={previewEvents}
      filters={filters}
      lang={localeOf(filters.lang)}
      preview
    />
  );
}
