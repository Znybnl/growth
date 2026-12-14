import Link from "next/link";
import { Star } from "lucide-react";

export function BrandMark() {
  return (
    <Link href="/" className="mr-3 inline-flex shrink-0 items-center gap-2 sm:mr-0 sm:gap-3" aria-label="Retour à l'accueil Okado">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[8px] bg-[#6c00f6] text-white shadow-[0_0_24px_rgba(108,0,246,0.20)]">
        <Star className="h-5 w-5 fill-white text-white" aria-hidden="true" />
      </span>
      <span className="text-[20px] font-bold tracking-[-0.03em] text-[#0f172b]">Okado</span>
    </Link>
  );
}
