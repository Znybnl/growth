import assert from "node:assert/strict";
import test from "node:test";
import { isCustomerAccessAllowed, resolveCustomerAccess } from "./customer-scope-policy.ts";

const request = { workspaceId: "workspace-a", locationId: "site-a", scopeId: "scope-a", capability: "contacts_read" };
const flags = { contacts_standard: true, crm_import: true };
const evidence = () => ({ userId: "user-a", membership: { userId: "user-a", workspaceId: "workspace-a", role: "owner", status: "active" }, location: { id: "site-a", workspaceId: "workspace-a", status: "active", memberAuthorized: true }, scope: { id: "scope-a", workspaceId: "workspace-a", status: "active", locationIds: ["site-a"] } });

test("verified same-scope access requires the independent feature flag", () => {
  assert.equal(isCustomerAccessAllowed(request, evidence(), flags), true);
  for (const disabled of [{}, { contacts_standard: false }, { crm_import: true }]) assert.equal(isCustomerAccessAllowed(request, evidence(), disabled), false);
  assert.equal(isCustomerAccessAllowed({ ...request, capability: "contacts_import" }, evidence(), { contacts_standard: true }), false);
});

test("disabled or unknown capabilities never call the evidence reader", async () => {
  let calls = 0;
  const reader = { readVerifiedEvidence: async () => { calls++; return evidence(); } };
  assert.equal(await resolveCustomerAccess(request, reader, {}), false);
  assert.equal(await resolveCustomerAccess(request, reader, { contacts_standard: false }), false);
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

test("P1-05: exact role matrix and independent feature gates", async () => {
  const matrix = {
    contacts_read: ["contacts_standard", ["owner", "admin", "manager"]],
    contacts_manage: ["contacts_standard", ["owner", "admin"]],
    contacts_import: ["crm_import", ["owner", "admin"]],
    loyalty_configure: ["loyalty", ["owner", "admin"]],
    loyalty_card_read: ["loyalty", ["owner", "admin", "manager", "cashier"]],
    loyalty_stamp: ["loyalty", ["owner", "admin", "manager", "cashier"]],
    loyalty_reward_validate: ["loyalty", ["owner", "admin", "manager", "cashier"]],
    marketing_prepare: ["marketing", ["owner", "admin"]],
    marketing_send_authorize: ["marketing", ["owner", "admin"]],
    statistics_aggregate_read: ["statistics", ["owner", "admin", "manager", "analyst"]],
  };
  const allFlags = { contacts_standard: true, crm_import: true, loyalty: true, marketing: true, statistics: true };
  for (const [capability, [feature, allowed]] of Object.entries(matrix)) {
    const req = { ...request, capability };
    for (const role of ["owner", "admin", "manager", "cashier", "analyst", "unknown", ""]) {
      const e = evidence(); e.membership.role = role;
      assert.equal(isCustomerAccessAllowed(req, e, allFlags), allowed.includes(role), `${capability}/${role}`);
      assert.equal(isCustomerAccessAllowed(req, e, { ...allFlags, [feature]: false }), false, `${capability} disabled`);
      const missing = { ...allFlags }; delete missing[feature];
      assert.equal(isCustomerAccessAllowed(req, e, missing), false, `${capability} absent`);
    }
    for (const change of [{ workspaceId: "workspace-b" }, { locationId: "site-b" }, { scopeId: "scope-b" }]) {
      assert.equal(isCustomerAccessAllowed({ ...req, ...change }, evidence(), allFlags), false);
    }
    const suspended = evidence(); suspended.membership.status = "suspended";
    assert.equal(isCustomerAccessAllowed(req, suspended, allFlags), false);
    let reads = 0;
    assert.equal(await resolveCustomerAccess(req, { readVerifiedEvidence: async () => { reads++; return evidence(); } }, {}), false);
    assert.equal(reads, 0);
  }
  for (const capability of ["unknown", "toString", "constructor", "__proto__"]) {
    const req = { ...request, capability };
    assert.equal(isCustomerAccessAllowed(req, evidence(), allFlags), false);
    assert.equal(await resolveCustomerAccess(req, { readVerifiedEvidence: async () => { throw new Error("must not read"); } }, allFlags), false);
  }
});

test("standard Contacts survive removal of advanced CRM, Fidélité and marketing capabilities",()=>{
  const base={...request,capability:"contacts_read"};
  const snapshot=evidence();
  const higher={contacts_standard:true,crm_import:true,loyalty:true,marketing:true};
  const standard={contacts_standard:true,crm_import:false,loyalty:false,marketing:false};
  for(const capability of ["contacts_read","contacts_manage"]){
    assert.equal(isCustomerAccessAllowed({...base,capability},snapshot,higher),true);
    assert.equal(isCustomerAccessAllowed({...base,capability},snapshot,standard),true);
  }
  for(const capability of ["contacts_import","loyalty_card_read","marketing_prepare","marketing_send_authorize"]){
    assert.equal(isCustomerAccessAllowed({...base,capability},snapshot,standard),false);
  }
  assert.equal(isCustomerAccessAllowed({...base,locationId:"other-shop"},snapshot,standard),false);
});
