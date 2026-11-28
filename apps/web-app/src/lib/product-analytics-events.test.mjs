import assert from "node:assert/strict";
import test from "node:test";

import { sanitizeAnalyticsProperties } from "./product-analytics-events.ts";

test("analytics properties reject player, delivery, and redemption identifiers", () => {
  assert.deepEqual(
    sanitizeAnalyticsProperties({
      campaignId: "campaign-1",
      leadId: "lead-1",
      player_id: "player-1",
      customerId: "customer-1",
      delivery_id: "delivery-1",
      redemptionCode: "OK-4A2B91EF",
      redeemed: true,
    }),
    { campaignId: "campaign-1", redeemed: true },
  );
});
