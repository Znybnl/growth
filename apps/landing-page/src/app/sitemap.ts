import type { MetadataRoute } from "next";
import { publicBlogPosts } from "@/lib/blog";
import { customerCasesPath } from "@/lib/customer-cases";
import { publicContent } from "@/lib/public-content";
import { SITE_URL, CONTENT_REVIEWED_AT } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/restaurants",
    "/boutiques-commerces",
    "/fleuristes",
    "/instituts-beaute",
    "/agences-voyages",
    customerCasesPath,
    "/tarifs",
    "/guides",
    "/blog",
    "/cgv",
    "/campaign/reglement",
    ...publicContent.map((page) => page.path),
    ...publicBlogPosts.map((post) => post.path),
  ];
  return paths.map((path) => ({
    url: new URL(path, SITE_URL).href,
    lastModified: publicBlogPosts.find((post) => post.path === path)?.updatedAt ?? CONTENT_REVIEWED_AT,
  }));
}
