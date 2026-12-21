import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCampaignSetupInput } from "../../src/lib/merchant-input.ts";
import { getCampaignPreview, getCampaignSetupPerformance, listCampaigns, saveCampaignSetup } from "../../src/lib/store.ts";

// This helper runs in an isolated child process with Supabase explicitly disabled.
const raw = JSON.parse(readFileSync(0, "utf8"));
const merchantId = listCampaigns()[0].merchantId;
const input = parseCampaignSetupInput({ ...raw, id: undefined, isActive: false }, merchantId);
const id = await saveCampaignSetup(input);
const saved = await getCampaignSetupPerformance(id);
assert.equal(saved?.campaign.presentation.layout.templateId, "beauty-botanical");
assert.equal(saved?.campaign.presentation.heading.fontFamily, "playfair");
const preview = await getCampaignPreview(id);
assert.equal(preview?.presentation.layout.templateId, "beauty-botanical");
assert.equal(preview?.presentation.heading.fontFamily, "playfair");
