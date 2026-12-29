import { notFound } from "next/navigation";
import { ContactsView, type ContactListRow } from "@/components/merchant/contacts-view";

export default async function ContactsProof({ searchParams }: { searchParams: Promise<{ q?: string; source?: string; marketing?: string; page?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const params = await searchParams;
  const rows: ContactListRow[] = Array.from({ length: 34 }, (_, index) => ({ id: `fixture-${index}`, email: `client${index + 1}@exemple.test`, source: index % 2 ? "manual" : "game", marketing: index % 5 === 0 ? "opposed" : "unknown", createdAt: "2026-12-01T10:00:00Z" }));
  const q = params.q ?? ""; const source = params.source ?? "all"; const marketing = params.marketing ?? "all";
  const filtered = rows.filter(row => row.email.includes(q.toLowerCase()) && (source === "all" || row.source === source) && (marketing === "all" || row.marketing === marketing));
  const page = Math.max(1, Number(params.page) || 1); const perPage = 25;
  return <main className="mx-auto min-h-screen max-w-7xl bg-soft-white px-4 py-8 text-carbon sm:px-6 lg:px-8"><ContactsView basePath="/dev/contacts-proof" data={{ rows: filtered.slice((page - 1) * perPage, page * perPage), total: filtered.length, page, perPage, q, source, marketing }} /></main>;
}
