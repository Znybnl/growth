import { writeFile } from "node:fs/promises";
import { buildPosterSvg, createPosterPreviewQrDataUrl } from "../../../../../../apps/web-app/src/lib/poster-render.ts";
import { createPosterSettingsDefaults } from "../../../../../../apps/web-app/src/lib/poster-utils.ts";

const designs = [
  { id: "pop", brand: "Maison Botanique", gameType: "wheel", color: "#b12b81", headline: "Une surprise vous attend" },
  { id: "roadtrip", brand: "Agence Voyage", gameType: "scratch", color: "#a75120", headline: "Une surprise vous attend" },
];
for (const { id, brand, gameType, color, headline } of designs) {
  const poster = createPosterSettingsDefaults({ templateId: "classic-wheel", logoMode: "text", logoText: brand, headline, headlineTextColor: "#302039", backgroundColor: id === "pop" ? "#f8dbea" : "#ffebca", posterSubtitleEnabled: true, wheel: { winColor: color, loseColor: "#fff0de" } });
  const campaign = {
    gameType, logoText: brand, title: headline,
    presentation: { heading: { fontFamily: "roboto" }, layout: { wheelSubtitle: "Scannez et tentez votre chance." }, poster },
  };
  const labels = id === "pop" ? ["−10 % prochaine visite"] : ["Cadeau découverte"];
  const svg = buildPosterSvg({ campaign, poster, prizes: labels.map(label => ({ label })), qrDataUrl: createPosterPreviewQrDataUrl() });
  await writeFile(new URL(`../assets/demo/poster-${id}.svg`, import.meta.url), svg);
}
