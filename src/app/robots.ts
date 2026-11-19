import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/panel", "/admin", "/login", "/api", "/auth", "/recuperar", "/nueva-clave"] },
    ...(SITE_URL ? { host: SITE_URL } : {}),
  };
}
