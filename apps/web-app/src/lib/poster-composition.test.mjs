import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import sharp from "sharp";
import QRCode from "qrcode";
import { createCampaignPosterSvg, createCampaignQrSvg } from "./campaign-exports.ts";
import {createPosterSettingsDefaults} from "./poster-utils.ts";
import {getBotanicalPosterQrLayout,getPosterTemplate} from "./poster-templates.ts";
import {buildPosterSvg,getPosterSubtitleLayout,getPremiumHeadlineLayout} from "./poster-render.ts";

function fixture(id,gameType="wheel",logoMode="text",text="De belles surprises vous attendent lors de votre prochaine visite !") {
  const template=getPosterTemplate(id);
  const poster=createPosterSettingsDefaults({templateId:id,logoMode,logoText:"Maison de test",logoUrl:logoMode==="image" ? "data:image/svg+xml;base64,PHN2Zy8+" : undefined,
    headline:"Scannez, jouez, récupérez votre cadeau !",headlineFontFamily:"cormorant",headlineFontSizePx:58,posterSubtitleEnabled:true,wheel:template.wheel});
  const campaign={id:"fixture-game",merchantId:"fixture",createdAt:"2026-10-25",title:"Jeu fictif",gameType,isActive:false,logoText:"Maison de test",subtitle:poster.headline,
    presentation:{heading:{fontFamily:"roboto"},layout:{wheelSubtitle:text},poster}};
  return {campaign,poster,template};
}

test("Botanique et Élégance gardent360 de largeur, avec le corps Botanique affiné à22",() => {
  for(const id of ["botanical-wheel","premium-wheel"]) for(const game of ["wheel","scratch"]) for(const logo of ["text","image","none"]) {
    const f=fixture(id,game,logo);
    const before=structuredClone(f);
    const layout=getPosterSubtitleLayout(f.campaign,f.poster,f.template);
    assert.equal(layout.maxWidth,360);
    assert.equal(layout.fontSize,id === "botanical-wheel" ? 22 : 24);
    assert.match(layout.family,/Inter/);
    assert.equal(layout.lines.join(" "),f.campaign.presentation.layout.wheelSubtitle);
    const svg=buildPosterSvg({...f,prizes:[],qrDataUrl:"data:image/png;base64,qr-fixture"});
    assert.match(svg,/data-poster-subtitle="true"/);
    assert.doesNotMatch(svg.match(/<g data-poster-subtitle="true">([\s\S]*?)<\/g>/)?.[0] ?? "",/textLength|lengthAdjust/);
    assert.deepEqual(f,before);
    assert.equal(getPosterSubtitleLayout(f.campaign,{...f.poster,posterSubtitleEnabled:false},f.template),null);
  }
});

test("Botanique espace le sous-titre de8 unités supplémentaires sans toucher au titre",() => {
  const f=fixture("botanical-wheel");
  const layout=getPosterSubtitleLayout(f.campaign,f.poster,f.template);
  const before=getPosterSubtitleLayout(f.campaign,f.poster,{...f.template,subtitleSpacingAdjustmentPx:0});
  assert.equal(layout.headlineGap,38);
  assert.equal(layout.top-before.top,8);
  assert.equal(layout.fontSize,22);
  assert.equal(layout.lines.join(" "),f.campaign.presentation.layout.wheelSubtitle);
});

test("Classique : taille initiale40, CTA majuscule rapproché et roue abaissée de12",() => {
  const f=fixture("classic-wheel");
  assert.equal(f.template.headlineFontSizePx,40);
  assert.equal(f.template.wheelY,728);
  assert.equal(f.template.ctaY,824);
  const gap=f.template.ctaY-(f.template.qrY+f.template.qrSize+18);
  assert.ok(gap>=16 && gap<31);
  for(const gameType of ["wheel","scratch"]) {
    const svg=buildPosterSvg({...f,campaign:{...f.campaign,gameType},prizes:[],qrDataUrl:"QR-FIXTURE"});
    assert.match(svg,/>SCANNEZ POUR JOUER<\/text>/);
    assert.doesNotMatch(svg,/>Scannez pour jouer<\/text>/);
    assert.match(svg,/translate\(359 824\)/);
    if(gameType==="wheel") assert.match(svg,/<circle cx="272" cy="728"/);
  }
});

test("Botanique : phrase longue et retours explicites conservés malgré la colonne plus étroite",() => {
  for(const text of ["Une surprise !","Une ligne\nUne deuxième ligne\nUne troisième ligne", "De belles surprises vous attendent lors de votre prochaine visite dans notre établissement. Profitez de votre cadeau et découvrez nos prestations à partager avec vos proches dans une ambiance chaleureuse et accueillante."]) {
    const f=fixture("botanical-wheel","wheel","text",text);
    const layout=getPosterSubtitleLayout(f.campaign,f.poster,f.template);
    assert.equal(layout.lines.join(" "),text.replace(/\s+/g," "));
    assert.ok(layout.x+layout.maxWidth < getBotanicalPosterQrLayout(f.template).frame.x);
    assert.ok(layout.top+layout.fontSize+(layout.lines.length-1)*layout.lineHeight < 944);
  }
});

test("Botanique : QR carré, marges égales de31, bandeau dégagé et SVG de la même géométrie",() => {
  const f=fixture("botanical-wheel");
  const {frame,image,label}=getBotanicalPosterQrLayout(f.template);
  assert.deepEqual(frame,{x:448,y:489,size:281});
  assert.deepEqual(image,{x:479,y:520,size:219});
  assert.equal(image.x-frame.x,frame.x+frame.size-image.x-image.size);
  assert.equal(image.y-frame.y,frame.y+frame.size-image.y-image.size);
  assert.ok(label.y>=frame.y+frame.size+18);
  const svg=buildPosterSvg({...f,prizes:[],qrDataUrl:"QR-FIXTURE"});
  assert.match(svg,/<image href="QR-FIXTURE" x="479" y="520" width="219" height="219"\/>/);
  for(const qrSize of [180,245,320]) {
    const next=getBotanicalPosterQrLayout({...f.template,qrSize});
    assert.equal(next.image.x+next.image.size/2,next.frame.x+next.frame.size/2);
    assert.equal(next.image.y+next.image.size/2,next.frame.y+next.frame.size/2);
  }
});

test("Botanique éditorial conserve sa largeur et son QR distincts ; texte vide reste masqué",() => {
  const f=fixture("botanical-editorial-poster");
  assert.equal(getPosterSubtitleLayout(f.campaign,f.poster,f.template).maxWidth,650);
  const svg=buildPosterSvg({...f,prizes:[],qrDataUrl:"EDITORIAL-QR"});
  assert.match(svg,/<image href="EDITORIAL-QR" x="0" y="0" width="286" height="286"\/>/);
  f.campaign.presentation.layout.wheelSubtitle="";
  assert.equal(getPosterSubtitleLayout(f.campaign,f.poster,f.template),null);
});


test("Noël : titres et logos éditables, visuel indépendant des lots et QR dégagé", () => {
  for (const id of ["christmas-rose-poster", "christmas-sage-poster"]) {
    for (const gameType of ["wheel", "scratch"]) {
      for (const logoMode of ["text", "image", "none"]) {
        for (const subtitle of ["Une surprise de Noël !", "De belles surprises vous attendent pour les fêtes. ".repeat(5).trim().slice(0, 240)]) {
          const { campaign, poster: defaults, template } = fixture(id, gameType, logoMode, subtitle);
          const poster = {
            ...defaults,
            headline: subtitle.length > 30
              ? "Scannez et tentez votre chance pendant les fêtes pour découvrir les surprises de notre établissement !"
              : "Scannez et jouez !",
            logoSizePercent: 200,
            logoBottomMarginPx: 80,
          };
          const layout = getPosterSubtitleLayout(campaign, poster, template);
          assert.equal(layout.lines.join(" "), subtitle);
          const headline = getPremiumHeadlineLayout(poster.headline, poster, template, undefined, layout.headlineLimit);
          const headlineBottom = headline.top + headline.size * (1 + (headline.lines.length - 1) * template.headlineLineHeightMultiplier);
          assert.ok(Math.abs(layout.top - headlineBottom - layout.headlineGap) < 0.001);
          const args = { campaign, poster, prizes: [], qrDataUrl: "QR-NOEL", premiumBackdropSource: "DECOR-NOEL", christmasWheelSource: "ROUE-NOEL" };
          const svg = buildPosterSvg(args);
          if (headline.lines.length > 1) {
            const headlineMarkup = svg.match(/<text data-poster-headline="christmas"[^>]*>([\s\S]*?)<\/text>/)?.[1] ?? "";
            const lineSpacings = [...headlineMarkup.matchAll(/<tspan [^>]*dy="([^"]+)"/g)].map((match) => Number(match[1]));
            assert.equal(lineSpacings.length, headline.lines.length);
            assert.ok(Math.abs(lineSpacings[1] - headline.size * 0.82) < 0.001);
          }
          assert.equal(svg, buildPosterSvg({ ...args, prizes: [{ label: "Lot réel confidentiel" }] }));
          assert.equal(svg, buildPosterSvg({ ...args, campaign: { ...campaign, gameType: gameType === "wheel" ? "scratch" : "wheel" } }));
          assert.match(svg, /data-poster-game="wheel"/);
          assert.ok(svg.indexOf('href="ROUE-NOEL"') < svg.indexOf('href="DECOR-NOEL"'));
          assert.match(svg, /href="QR-NOEL"/);
          assert.match(svg, /href="DECOR-NOEL"/);
          assert.match(svg, />SCANNEZ POUR JOUER<\/text>/);
          assert.match(svg, /fill="url\(#christmasCta\)"/);
          assert.match(svg, /data-poster-headline="christmas"[^>]+font-family="[^"]*Cormorant/);
          assert.match(svg, /<image data-poster-game="wheel"[^>]+x="13"[\s\S]*?width="416" height="416"/);
          assert.match(svg, /<g data-poster-christmas-qr=""[^>]*>\s*<rect x="422" y="474" width="312" height="312"/);
          assert.equal(svg.includes("Maison de test"), logoMode === "text");
          assert.equal(svg.includes("PHN2Zy8+"), logoMode === "image");
        }
      }
    }
  }
});

test("Noël : les décors de roue et d’affiche sont inclus dans le déploiement Vercel", async () => {
  const vercelIgnore = await readFile(new URL("../../../../.vercelignore", import.meta.url), "utf8");
  const includedAssets = new Set(vercelIgnore.split(/\r?\n/));

  for (const asset of [
    "apps/web-app/public/backgrounds/christmas-rose-poster.png",
    "apps/web-app/public/backgrounds/christmas-rose-wheel.png",
    "apps/web-app/public/backgrounds/christmas-sage-poster.png",
    "apps/web-app/public/backgrounds/christmas-sage-wheel.png",
  ]) {
    assert.ok(includedAssets.has(`!${asset}`), `${asset} must be exempted from the global raster exclusion`);
  }
});


test("Noël : le PNG serveur contient le décor et le QR de diffusion du jeu", async () => {
  const publicUrl = "https://example.test/campaign/fixture-game";
  const qrOnly = await createCampaignQrSvg(publicUrl);
  const matrix = QRCode.create(publicUrl, { errorCorrectionLevel: "M" }).modules;
  const moduleSize = 260 / (matrix.size + 2);
  for (const id of ["christmas-rose-poster", "christmas-sage-poster"]) {
    for (const gameType of ["wheel", "scratch"]) {
      const { campaign, poster } = fixture(id, gameType);
      const svg = await createCampaignPosterSvg({
        campaign: {
          ...campaign,
          accent: { signal: "#172d23" },
          presentation: { ...campaign.presentation, logo: { sizePercent: 70 }, wheel: poster.wheel },
        },
        prizes: [],
      }, publicUrl);
      assert.equal((svg.match(/href="data:image\/png;base64,/g) ?? []).length, 3);
      const png = sharp(Buffer.from(svg));
      const { data, info } = await png.removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const redAt = (x, y) => data[(Math.floor(y) * info.width + Math.floor(x)) * info.channels];
      const topLeft = new Set();
      for (let y = 0; y < 80; y += 4) {
        for (let x = 0; x < 80; x += 4) topLeft.add(redAt(x, y));
      }
      assert.ok(topLeft.size > 20, "Le décor est présent après conversion PNG serveur");
      for (let row = 0; row < matrix.size; row++) {
        for (let col = 0; col < matrix.size; col++) {
          assert.equal(redAt(448 + moduleSize * (col + 1.5), 500 + moduleSize * (row + 1.5)) < 128, Boolean(matrix.get(row, col)), `${id}/${gameType}: QR row ${row} col ${col}`);
        }
      }
      assert.equal(await createCampaignQrSvg(publicUrl), qrOnly);
    }
  }
});
