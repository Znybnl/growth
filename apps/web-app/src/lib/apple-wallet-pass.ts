import { createHash, createPrivateKey, X509Certificate } from "node:crypto";
import { PKPass, PassType } from "passkit-generator";
import sharp from "sharp";
import type { WalletPassProjection } from "./wallet-pass-projection";

export type ApplePassConfiguration = { passTypeIdentifier: string; teamIdentifier: string; signerCertificate: string; signerKey: string; signerKeyPassphrase?: string; wwdrCertificate: string };
export type ApplePassInput = {
  association: { id: string; workspaceId: string; scopeId: string; provider: "apple"; referenceDigest: string; active: boolean };
  brand: { workspaceId: string; scopeId: string; name: string; logoImage: Uint8Array; backgroundColor: string; foregroundColor: string };
  projection: { workspaceId: string; scopeId: string; card: WalletPassProjection };
  reference: string;
  update?: { webServiceURL: string; authenticationToken: string };
};

export function applePassConfiguration(env: Readonly<Record<string, string | undefined>>): ApplePassConfiguration {
  const c = { passTypeIdentifier: env.APPLE_WALLET_PASS_TYPE_ID || "", teamIdentifier: env.APPLE_WALLET_TEAM_ID || "",
    signerCertificate: env.APPLE_WALLET_SIGNER_CERT_PEM || "", signerKey: env.APPLE_WALLET_SIGNER_KEY_PEM || "",
    signerKeyPassphrase: env.APPLE_WALLET_SIGNER_KEY_PASSPHRASE || undefined, wwdrCertificate: env.APPLE_WALLET_WWDR_CERT_PEM || "" };
  if (!/^pass\.[A-Za-z0-9.-]+$/.test(c.passTypeIdentifier) || !/^[A-Z0-9]{10}$/.test(c.teamIdentifier) || !c.signerCertificate || !c.signerKey || !c.wwdrCertificate) throw new Error("Apple Wallet configuration unavailable");
  try {
    const cert = new X509Certificate(c.signerCertificate), issuer = new X509Certificate(c.wwdrCertificate);
    const key = createPrivateKey({ key: c.signerKey, passphrase: c.signerKeyPassphrase });
    const subject = cert.subject.split("\n");
    if (!subject.includes(`UID=${c.passTypeIdentifier}`) || !subject.includes(`OU=${c.teamIdentifier}`) || !cert.checkPrivateKey(key) || !issuer.ca || !cert.verify(issuer.publicKey) || Date.parse(cert.validFrom) > Date.now() || Date.parse(cert.validTo) <= Date.now() || Date.parse(issuer.validFrom) > Date.now() || Date.parse(issuer.validTo) <= Date.now()) throw new Error();
  } catch { throw new Error("Apple Wallet configuration unavailable"); }
  return c;
}

function color(value: string) {
  if (!/^#[0-9a-fA-F]{6}$/.test(value)) throw new Error("Apple Wallet content unavailable");
  return `rgb(${parseInt(value.slice(1,3),16)}, ${parseInt(value.slice(3,5),16)}, ${parseInt(value.slice(5,7),16)})`;
}

/** Caller must load the association, brand and projection through authorized,
 * scoped server reads. Reference is never a session or authorization token. */
export async function createAppleWalletPass(input: ApplePassInput, config: ApplePassConfiguration): Promise<Buffer> {
  const { association, brand, reference } = input;
  const projection = input.projection.card;
  config = applePassConfiguration({ APPLE_WALLET_PASS_TYPE_ID:config.passTypeIdentifier, APPLE_WALLET_TEAM_ID:config.teamIdentifier,
    APPLE_WALLET_SIGNER_CERT_PEM:config.signerCertificate, APPLE_WALLET_SIGNER_KEY_PEM:config.signerKey,
    APPLE_WALLET_SIGNER_KEY_PASSPHRASE:config.signerKeyPassphrase, APPLE_WALLET_WWDR_CERT_PEM:config.wwdrCertificate });
  const sameScope = association.workspaceId === brand.workspaceId && association.scopeId === brand.scopeId &&
    association.workspaceId === input.projection.workspaceId && association.scopeId === input.projection.scopeId;
  const digest = /^[A-Za-z0-9_-]{43}$/.test(reference) ? createHash("sha256").update(reference).digest("hex") : "";
  if (!association.active || association.provider !== "apple" || !sameScope || !association.workspaceId || !association.scopeId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(association.id) || !/^[0-9a-f]{64}$/.test(association.referenceDigest) || digest !== association.referenceDigest || !brand.name.trim() || brand.name.length > 100 || !brand.logoImage.length || brand.logoImage.length > 2_000_000 || !Number.isSafeInteger(projection.stamps) || !Number.isSafeInteger(projection.threshold) || projection.stamps < 0 || projection.threshold < 1 || projection.stamps >= projection.threshold || !Number.isSafeInteger(projection.availableRewards) || projection.availableRewards < 0) throw new Error("Apple Wallet content unavailable");
  const backgroundColor = color(brand.backgroundColor), foregroundColor = color(brand.foregroundColor);
  if (input.update) {
    let url: URL;
    try { url = new URL(input.update.webServiceURL); } catch { throw new Error("Apple Wallet content unavailable"); }
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || !/^[A-Za-z0-9_-]{1,32}\.[A-Za-z0-9_-]{43}$/.test(input.update.authenticationToken)) throw new Error("Apple Wallet content unavailable");
  }
  try {
    const logo = sharp(Buffer.from(brand.logoImage), { limitInputPixels: 16_000_000, failOn: "error" });
    const metadata = await logo.metadata();
    if (!metadata.format || !["png","jpeg","webp"].includes(metadata.format) || !metadata.width || !metadata.height) throw new Error();
    const [icon, icon2, icon3, logo1, logo2] = await Promise.all([
      logo.clone().resize(38,38,{fit:"contain"}).png().toBuffer(), logo.clone().resize(76,76,{fit:"contain"}).png().toBuffer(),
      logo.clone().resize(114,114,{fit:"contain"}).png().toBuffer(), logo.clone().resize(160,50,{fit:"contain"}).png().toBuffer(),
      logo.clone().resize(320,100,{fit:"contain"}).png().toBuffer(),
    ]);
    const pass = new PKPass({ "icon.png":icon, "icon@2x.png":icon2, "icon@3x.png":icon3, "logo.png":logo1, "logo@2x.png":logo2 },
      { wwdr:config.wwdrCertificate, signerCert:config.signerCertificate, signerKey:config.signerKey, signerKeyPassphrase:config.signerKeyPassphrase },
      { formatVersion:1, passTypeIdentifier:config.passTypeIdentifier, teamIdentifier:config.teamIdentifier, serialNumber:association.id,
        organizationName:brand.name, description:"Carte de fidélité", logoText:brand.name, backgroundColor, foregroundColor,
        ...(input.update ? { webServiceURL:input.update.webServiceURL, authenticationToken:input.update.authenticationToken } : {}) });
    const fields = new PassType("storeCard");
    fields.primaryFields.push({ key:"progress", label:"TAMPONS", value:`${projection.stamps} / ${projection.threshold}` });
    fields.secondaryFields.push({ key:"available", label:"RÉCOMPENSES DISPONIBLES", value:projection.availableRewards });
    fields.auxiliaryFields.push({ key:"reward", label:"RÉCOMPENSE", value:projection.reward || "Récompense fidélité" });
    if (projection.conditions) fields.backFields.push({ key:"conditions", label:"Conditions", value:projection.conditions });
    fields.backFields.push({ key:"update", label:"Actualisation", value:"La progression peut être actualisée avec un délai." });
    pass.types.push(fields);
    pass.setBarcodes({ format:"PKBarcodeFormatQR", message:`oka1.${reference}`, messageEncoding:"iso-8859-1" });
    return pass.getAsBuffer();
  } catch { throw new Error("Apple Wallet pass unavailable"); }
}
