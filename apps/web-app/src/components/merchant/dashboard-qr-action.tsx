"use client";

import { QrCode } from "lucide-react";
import { useState } from "react";

import { CampaignQrDownloadDialog } from "@/components/merchant/campaign-qr-download";

export function DashboardQrAction({ campaignId }: { campaignId: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="okado-filled-action w-full justify-center gap-2 px-4 sm:w-auto"
        onClick={() => setOpen(true)}
      >
        <QrCode className="size-4" aria-hidden="true" />Afficher mon QR code
      </button>
      {open ? <CampaignQrDownloadDialog campaignId={campaignId} isActive onClose={() => setOpen(false)} /> : null}
    </>
  );
}
