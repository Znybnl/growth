import assert from "node:assert/strict";
import test from "node:test";
import { authorizeCustomerScopeSnapshot } from "./customer-scope-context.ts";

const request = { workspaceId: "workspace-a", locationId: "site-a", scopeId: "scope-a", capability: "contacts_read" };
const fixture = () => ({
  evidence: { userId: "user-a", membership: { userId: "user-a", workspaceId: "workspace-a", role: "manager", status: "active" }, location: { id: "site-a", workspaceId: "workspace-a", status: "active", memberAuthorized: true }, scope: { id: "scope-a", workspaceId: "workspace-a", status: "active", locationIds: ["site-a", "site-b"] } },
  scopeLocationIds: ["site-a", "site-b"], authorizedLocationIds: ["site-a", "site-b"], scopeLocationsComplete: true, authorizedLocationsComplete: true,
});

test("shared scope requires access to every associated location, including historical ones", () => {
  const f = fixture();
  assert.equal(authorizeCustomerScopeSnapshot(request, f, true), true);
  f.authorizedLocationIds = ["site-a"];
  assert.equal(authorizeCustomerScopeSnapshot(request, f, true), false);
});

test("disabled flag, incomplete reads, substituted context and restricted roles fail closed", () => {
  assert.equal(authorizeCustomerScopeSnapshot(request, fixture(), false), false);
  for (const key of ["scopeLocationsComplete", "authorizedLocationsComplete"]) { const f = fixture(); f[key] = false; assert.equal(authorizeCustomerScopeSnapshot(request, f, true), false); }
  for (const key of ["workspaceId", "locationId", "scopeId"]) assert.equal(authorizeCustomerScopeSnapshot({ ...request, [key]: "foreign" }, fixture(), true), false);
  for (const role of ["cashier", "analyst"]) { const f = fixture(); f.evidence.membership.role = role; assert.equal(authorizeCustomerScopeSnapshot(request, f, true), false); }
  const suspended = fixture(); suspended.evidence.membership.status = "suspended";
  assert.equal(authorizeCustomerScopeSnapshot(request, suspended, true), false);
  assert.equal(authorizeCustomerScopeSnapshot({ ...request, capability: "contacts_manage" }, fixture(), true), false);
  // The Contacts flag and snapshot must never enable future module capabilities.
  for (const capability of ["loyalty_card_read", "marketing_prepare", "statistics_aggregate_read"]) {
    assert.equal(authorizeCustomerScopeSnapshot({ ...request, capability }, fixture(), true), false);
  }
});
