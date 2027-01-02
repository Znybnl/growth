import "server-only";

import { resolveCustomerAccess } from "@/lib/customer-scope-policy";
import type { CustomerAccessReader, CustomerAccessRequest, CustomerFeature } from "@/lib/customer-scope-policy";

/**
 * Readers must verify Auth and read membership, location and scope from
 * authoritative storage on every request. Never accept evidence from clients.
 * Future modules require their own transactional data-layer checks before use.
 */
const featureEnv: Record<CustomerFeature, string> = {
  // Legacy deployment gate for Contacts standard; not an advanced CRM entitlement.
  contacts_standard: "OKADO_CRM_UI_ENABLED",
  crm_import: "OKADO_CRM_IMPORT_ENABLED",
  loyalty: "OKADO_LOYALTY_ENABLED",
  marketing: "OKADO_MARKETING_ENABLED",
  statistics: "OKADO_CUSTOMER_STATISTICS_ENABLED",
};

export async function authorizeCustomerScope(
  request: CustomerAccessRequest,
  reader: CustomerAccessReader,
): Promise<boolean> {
  return resolveCustomerAccess(request, reader, {
      contacts_standard: process.env[featureEnv.contacts_standard] === "true",
      crm_import: process.env[featureEnv.crm_import] === "true",
      loyalty: process.env[featureEnv.loyalty] === "true",
      marketing: process.env[featureEnv.marketing] === "true",
      statistics: process.env[featureEnv.statistics] === "true",
  });
}
