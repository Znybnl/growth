import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";

import { prepareRewardEmailLogo } from "./reward-email-logo.ts";

const managedLogoUrl = "https://project.supabase.co/storage/v1/object/public/merchant-images/merchant-123/123e4567-e89b-12d3-a456-426614174000_400x200.webp";

async function createTransparentPngDataUrl() {
  const png = await sharp({
    create: {
      width: 2,
      height: 2,
      channels: 4,
      background: { r: 255, g: 0, b: 0, alpha: 0 },
    },
  }).png().toBuffer();
  return `data:image/png;base64,${png.toString("base64")}`;
}

test("managed optimized logos become inline PNG attachments with transparency", async () => {
  const dataUrl = await createTransparentPngDataUrl();
  const result = await prepareRewardEmailLogo(managedLogoUrl, "https://app.okado.app", "merchant-123", async (url, merchantId) => {
    assert.equal(url, managedLogoUrl);
    assert.equal(merchantId, "merchant-123");
    return dataUrl;
  });

  assert.equal(result.src, "cid:campaign-logo");
  assert.equal(result.attachment?.filename, "campaign-logo.png");
  assert.equal(result.attachment?.contentType, "image/png");
  assert.equal(result.attachment?.contentId, "campaign-logo");
  const metadata = await sharp(result.attachment.content).metadata();
  assert.equal(metadata.format, "png");
  assert.equal(metadata.hasAlpha, true);
  const { data, info } = await sharp(result.attachment.content).raw().toBuffer({ resolveWithObject: true });
  assert.equal(info.channels, 4);
  assert.equal(data[3], 0);
});

test("managed logo conversion failures omit the image instead of sending unsupported WebP", async () => {
  const result = await prepareRewardEmailLogo(managedLogoUrl, "https://app.okado.app", "merchant-123", async () => {
    throw new Error("storage unavailable");
  });

  assert.deepEqual(result, {});
});

test("managed logos are omitted without a merchant context", async () => {
  let converted = false;
  const result = await prepareRewardEmailLogo(managedLogoUrl, "https://app.okado.app", undefined, async () => {
    converted = true;
    return createTransparentPngDataUrl();
  });

  assert.deepEqual(result, {});
  assert.equal(converted, false);
});

test("legacy PNG data URLs remain inline attachments", async () => {
  const result = await prepareRewardEmailLogo("data:image/png;base64,aGVsbG8=", "https://app.okado.app");

  assert.equal(result.src, "cid:campaign-logo");
  assert.equal(result.attachment?.contentType, "image/png");
  assert.equal(result.attachment?.content.toString(), "hello");
});

test("legacy JPEG data URLs keep their existing inline attachment format", async () => {
  const result = await prepareRewardEmailLogo("data:image/jpeg;base64,aGVsbG8=", "https://app.okado.app");

  assert.equal(result.src, "cid:campaign-logo");
  assert.equal(result.attachment?.contentType, "image/jpeg");
  assert.equal(result.attachment?.filename, "campaign-logo");
  assert.equal(result.attachment?.content.toString(), "hello");
});

test("other image URLs continue to use absolute URL sources", async () => {
  const result = await prepareRewardEmailLogo("/logos/merchant.svg", "https://app.okado.app");

  assert.equal(result.src, "https://app.okado.app/logos/merchant.svg");
  assert.equal(result.attachment, undefined);
});
