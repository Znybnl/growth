import type { MerchantSignUpInput } from "@/lib/types";

export function normalizeMerchantSignupNames(
  input: Pick<MerchantSignUpInput, "firstName" | "lastName">,
) {
  return {
    firstName: input.firstName?.trim() ?? "",
    lastName: input.lastName?.trim() ?? "",
  };
}
