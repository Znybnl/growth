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
        className="okado-filled-action gap-2 px-4"
        onClick={() => setOpen(true)}
      >
        <QrCode className="size-4" aria-hidden="true" />Afficher mon QR code
      </button>
      <CampaignQrDownloadDialog campaignId={campaignId} isActive open={open} onClose={() => setOpen(false)} />
    </>
  );
}
