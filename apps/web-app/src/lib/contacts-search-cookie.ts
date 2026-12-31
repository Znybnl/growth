export const CONTACTS_SEARCH_COOKIE = "okado_contacts_search_v1";
export const CLEAR_CONTACTS_SEARCH_COOKIE = { path: "/contacts", maxAge: 0, httpOnly: true, sameSite: "lax" as const };
