import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/preview", "/account", "/orders/", "/organizer", "/api/"],
    },
    sitemap: `${process.env.PUBLIC_WEB_URL || "http://localhost:3000"}/sitemap.xml`,
  };
}
