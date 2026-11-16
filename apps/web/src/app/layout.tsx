import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.PUBLIC_WEB_URL || "http://localhost:3000"),
  title: {
    default: "EventHub — встречи, после которых что-то меняется",
    template: "%s · EventHub",
  },
  description:
    "Конференции, митапы и воркшопы. Найдите своё событие и людей, с которыми по пути.",
};
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const lang =
    (await cookies()).get("eventhub-lang")?.value === "en" ? "en" : "ru";
  return (
    <html lang={lang} data-scroll-behavior="smooth">
      <body>
        <a className="skip-link" href="#main">
          {lang === "ru" ? "К содержимому" : "Skip to content"}
        </a>
        {children}
      </body>
    </html>
  );
}
