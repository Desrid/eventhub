import { notFound } from "next/navigation";
import { localeOf, Filters } from "@/lib/events";
import { previewEvents } from "@/lib/preview";
import { EventDetail } from "@/components/event-detail";
export const metadata = {
  title: "Событие · Предпросмотр",
  robots: { index: false, follow: false },
};
export default async function Detail({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Filters>;
}) {
  const { slug } = await params;
  const event = previewEvents.find((e) => e.slug === slug);
  if (!event) notFound();
  return (
    <EventDetail
      event={event}
      lang={localeOf((await searchParams).lang)}
      preview
    />
  );
}
