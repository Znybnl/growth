import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/workspace";

export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <PageHeader title="Résultats de recette" />;
}
