import assert from "node:assert/strict";
import test from "node:test";
import { isCustomerAccessAllowed, resolveCustomerAccess } from "./customer-scope-policy.ts";

const request = { workspaceId: "workspace-a", locationId: "site-a", scopeId: "scope-a", capability: "contacts_read" };
const flags = { crm_ui: true, crm_import: true };
const evidence = () => ({ userId: "user-a", membership: { userId: "user-a", workspaceId: "workspace-a", role: "owner", status: "active" }, location: { id: "site-a", workspaceId: "workspace-a", status: "active", memberAuthorized: true }, scope: { id: "scope-a", workspaceId: "workspace-a", status: "active", locationIds: ["site-a"] } });

test("verified same-scope access requires the independent feature flag", () => {
  assert.equal(isCustomerAccessAllowed(request, evidence(), flags), true);
  for (const disabled of [{}, { crm_ui: false }, { crm_import: true }]) assert.equal(isCustomerAccessAllowed(request, evidence(), disabled), false);
  assert.equal(isCustomerAccessAllowed({ ...request, capability: "contacts_import" }, evidence(), { crm_ui: true }), false);
});

test("disabled or unknown capabilities never call the evidence reader", async () => {
  let calls = 0;
  const reader = { readVerifiedEvidence: async () => { calls++; return evidence(); } };
  assert.equal(await resolveCustomerAccess(request, reader, {}), false);
  assert.equal(await resolveCustomerAccess(request, reader, { crm_ui: false }), false);
  assert.equal(await resolveCustomerAccess({ ...request, capability: "unknown" }, reader, flags), false);
  assert.equal(calls, 0);
  assert.equal(await resolveCustomerAccess(request, reader, flags), true);
  assert.equal(calls, 1);
});

test("rejects workspace, site and scope substitution", () => {
  for (const change of [{ workspaceId: "workspace-b" }, { locationId: "site-b" }, { scopeId: "scope-b" }]) assert.equal(isCustomerAccessAllowed({ ...request, ...change }, evidence(), flags), false);
  const foreignSite = evidence(); foreignSite.location.workspaceId = "workspace-b";
  assert.equal(isCustomerAccessAllowed(request, foreignSite, flags), false);
  const independentScope = evidence(); independentScope.scope.locationIds = ["site-b"];
  assert.equal(isCustomerAccessAllowed(request, independentScope, flags), false);
  const foreignScope = evidence(); foreignScope.scope.workspaceId = "workspace-b";
  assert.equal(isCustomerAccessAllowed(request, foreignScope, flags), false);
});

test("rejects suspension, missing evidence, unknown roles and unverified association", () => {
  assert.equal(isCustomerAccessAllowed(request, null, flags), false);
  for (const role of ["", "unknown", "cashier", "analyst"]) { const e = evidence(); e.membership.role = role; assert.equal(isCustomerAccessAllowed(request, e, flags), false); }
  for (const status of ["suspended", "", "unknown"]) { const e = evidence(); e.membership.status = status; assert.equal(isCustomerAccessAllowed(request, e, flags), false); }
  const noMembership = evidence(); noMembership.membership = null;
  assert.equal(isCustomerAccessAllowed(request, noMembership, flags), false);
  const wrongUser = evidence(); wrongUser.membership.userId = "user-b";
  assert.equal(isCustomerAccessAllowed(request, wrongUser, flags), false);
  const noAssociation = evidence(); noAssociation.location.memberAuthorized = false;
  assert.equal(isCustomerAccessAllowed(request, noAssociation, flags), false);
  const noScope = evidence(); noScope.scope = null;
  assert.equal(isCustomerAccessAllowed(request, noScope, flags), false);
});

test("manager reads but cannot manage or import; no role is promoted to owner", () => {
  const manager = evidence(); manager.membership.role = "manager";
  assert.equal(isCustomerAccessAllowed(request, manager, flags), true);
  for (const capability of ["contacts_manage", "contacts_import"]) assert.equal(isCustomerAccessAllowed({ ...request, capability }, manager, flags), false);
});

test("reader is consulted on each request; changed role, suspension and errors deny access", async () => {
  let state = evidence();
  const reader = { readVerifiedEvidence: async () => state };
  assert.equal(await resolveCustomerAccess(request, reader, flags), true);
  state.membership.status = "suspended";
  assert.equal(await resolveCustomerAccess(request, reader, flags), false);
  state = evidence(); state.membership.role = "cashier";
  assert.equal(await resolveCustomerAccess(request, reader, flags), false);
  assert.equal(await resolveCustomerAccess(request, { readVerifiedEvidence: async () => { throw new Error("unavailable"); } }, flags), false);
});
