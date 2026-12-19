import "server-only";

import { resolveCustomerAccess } from "@/lib/customer-scope-policy";
import type { CustomerAccessReader, CustomerAccessRequest, CustomerFeature } from "@/lib/customer-scope-policy";

/**
 * Future adapter must verify Auth and read membership, location and scope from
 * authoritative storage on every request. Never construct evidence from a client
 * payload or the existing legacy owner fallback. There is deliberately no adapter
 * in this PR: no customer scope exists yet and no CRM data can be accessed.
 */
const featureEnv: Record<CustomerFeature, string> = {
  crm_ui: "OKADO_CRM_UI_ENABLED",
  crm_import: "OKADO_CRM_IMPORT_ENABLED",
};

export async function authorizeCustomerScope(
  request: CustomerAccessRequest,
  reader: CustomerAccessReader,
): Promise<boolean> {
  return resolveCustomerAccess(request, reader, {
      crm_ui: process.env[featureEnv.crm_ui] === "true",
      crm_import: process.env[featureEnv.crm_import] === "true",
  });
}
