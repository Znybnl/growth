export const GAME_PREVIEW_IMAGE_PIXEL_RATIO = 3;
export const GAME_PREVIEW_IMAGE_FILENAME = "apercu-jeu-okado.png";

/** Captures only the game page, omitting the preview notice and its controls. */
export async function downloadGamePreviewImage(target: HTMLElement, downloadDocument: Document) {
  await target.ownerDocument.fonts?.ready;
  await Promise.all([...target.querySelectorAll("img")].map((image) => image.decode().catch(() => undefined)));

  const { toBlob } = await import("html-to-image");
  const blob = await toBlob(target, {
    // Use the rendered viewport width. scrollWidth can include clipped
    // horizontal overflow or a reserved scrollbar gutter, which exports as
    // a blank strip beside the game.
    width: Math.max(1, target.clientWidth),
    height: Math.max(1, target.scrollHeight),
    pixelRatio: GAME_PREVIEW_IMAGE_PIXEL_RATIO,
    backgroundColor: "#ffffff",
    // Next's image optimizer serves distinct assets from the same /_next/image
    // path. Keep query parameters in html-to-image's resource cache key so a
    // background image cannot replace a transparent logo during capture.
    includeQueryParams: true,
    // The library refetches images with Fetch rather than as image requests.
    // Ask the CDN for formats that can preserve transparency.
    fetchRequestInit: {
      headers: { Accept: "image/avif,image/webp,image/png,image/*,*/*;q=0.8" },
    },
    filter: (node) => node.nodeType !== 1 || !(node as Element).matches("[data-preview-banner]"),
  });
  if (!blob) throw new Error("Image PNG impossible à générer.");

  const urlApi = downloadDocument.defaultView?.URL ?? URL;
  const objectUrl = urlApi.createObjectURL(blob);
  const link = downloadDocument.createElement("a");
  link.href = objectUrl;
  link.download = GAME_PREVIEW_IMAGE_FILENAME;
  link.hidden = true;
  downloadDocument.body.append(link);
  link.click();
  link.remove();
  downloadDocument.defaultView?.setTimeout(() => urlApi.revokeObjectURL(objectUrl), 1_000);
}
