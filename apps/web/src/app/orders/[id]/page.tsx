import { Header, Footer } from "@/components/ui";
import { OrderDetails } from "@/components/account";
import { localeOf } from "@/lib/events";
export const metadata = {
  title: "Ваш билет",
  robots: { index: false, follow: false },
};
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { id } = await params,
    lang = localeOf((await searchParams).lang);
  return (
    <>
      <Header lang={lang} />
      <main id="main" className="container">
        <OrderDetails id={id} lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
