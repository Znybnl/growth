import { getMerchantPosterLogoDataUrl } from "@/lib/merchant-image-storage";
import { isMerchantOptimizedImageUrl } from "@/lib/merchant-image-upload";

export type RewardEmailLogoAttachment = {
  filename: string;
  content: Buffer;
  contentType: string;
  contentId: string;
};

export type RewardEmailLogo = {
  src?: string;
  attachment?: RewardEmailLogoAttachment;
};

type ManagedLogoConverter = (imageUrl: string, merchantId: string) => Promise<string>;

function makeInlineAttachment(dataUrl: string, requirePng = false): RewardEmailLogo | null {
  const match = dataUrl.match(/^data:([^;,]+);base64,(.+)$/);
  if (!match) return null;

  const contentType = match[1].toLowerCase();
  if (requirePng && contentType !== "image/png") return null;

  return {
    src: "cid:campaign-logo",
    attachment: {
      filename: contentType === "image/png" ? "campaign-logo.png" : "campaign-logo",
      content: Buffer.from(match[2], "base64"),
      contentType,
      contentId: "campaign-logo",
    },
  };
}

export async function prepareRewardEmailLogo(
  logoUrl: string | undefined,
  origin: string,
  merchantId?: string,
  convertManagedLogo: ManagedLogoConverter = getMerchantPosterLogoDataUrl,
): Promise<RewardEmailLogo> {
  if (!logoUrl) return {};

  if (isMerchantOptimizedImageUrl(logoUrl)) {
    if (!merchantId) return {};
    try {
      const pngDataUrl = await convertManagedLogo(logoUrl, merchantId);
      return makeInlineAttachment(pngDataUrl, true) ?? {};
    } catch {
      // Do not expose a managed WebP URL to mail clients with inconsistent support.
      return {};
    }
  }

  if (logoUrl.startsWith("data:")) {
    const inlineImage = makeInlineAttachment(logoUrl);
    if (inlineImage) return inlineImage;
  }

  try {
    return { src: new URL(logoUrl, origin).toString() };
  } catch {
    return {};
  }
}
