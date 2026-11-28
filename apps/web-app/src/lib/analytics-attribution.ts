const acquisitionKeys = ["utm_source", "utm_medium", "utm_campaign"] as const;

const safeValuePattern = /^[a-z0-9](?:[a-z0-9._-]{0,78}[a-z0-9])?$/i;

const knownReferrers: Record<string, string> = {
  "chatgpt.com": "chatgpt.com",
  "www.chatgpt.com": "chatgpt.com",
  "chat.openai.com": "chatgpt.com",
  "google.com": "google",
  "www.google.com": "google",
  "google.fr": "google",
  "www.google.fr": "google",
  "google.de": "google",
  "www.google.de": "google",
  "google.co.uk": "google",
  "www.google.co.uk": "google",
  "bing.com": "bing",
  "www.bing.com": "bing",
  "duckduckgo.com": "duckduckgo",
  "www.duckduckgo.com": "duckduckgo",
  "perplexity.ai": "perplexity.ai",
  "www.perplexity.ai": "perplexity.ai",
  "claude.ai": "claude.ai",
  "www.claude.ai": "claude.ai",
  "copilot.microsoft.com": "copilot.microsoft.com",
  "linkedin.com": "linkedin",
  "www.linkedin.com": "linkedin",
  "l.linkedin.com": "linkedin",
  "facebook.com": "facebook",
  "www.facebook.com": "facebook",
  "l.facebook.com": "facebook",
  "instagram.com": "instagram",
  "www.instagram.com": "instagram",
  "t.co": "x",
  "x.com": "x",
  "www.x.com": "x",
};
const knownReferringValues = new Set(Object.values(knownReferrers));

export function safeAnalyticsUtm(value: string | null | undefined) {
  return value && value.length <= 80 && safeValuePattern.test(value) ? value.toLowerCase() : undefined;
}

export function safeAnalyticsReferringDomain(referrer: string | null | undefined) {
  if (!referrer) return undefined;
  try {
    const url = new URL(referrer);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    return knownReferrers[url.hostname.toLowerCase()];
  } catch {
    return undefined;
  }
}

export function safeAnalyticsReferringDomainValue(value: string | null | undefined) {
  return value && knownReferringValues.has(value) ? value : undefined;
}

/** Carry only short, validated attribution labels into the first app route. */
export function appendSafeAnalyticsAttribution(href: string, sourceHref: string, appOrigin: string) {
  try {
    const source = new URL(sourceHref);
    const target = new URL(href, source);
    const application = new URL(appOrigin);
    if (target.origin !== application.origin || !["/inscription", "/connexion"].includes(target.pathname)) return href;

    const existingAttribution = new Map(
      acquisitionKeys.map((key) => [key, safeAnalyticsUtm(target.searchParams.get(key))]),
    );
    for (const key of [...target.searchParams.keys()]) target.searchParams.delete(key);

    for (const key of acquisitionKeys) {
      const existing = existingAttribution.get(key);
      const incoming = safeAnalyticsUtm(source.searchParams.get(key));
      const value = existing ?? incoming;
      if (value) target.searchParams.set(key, value);
    }

    return target.toString();
  } catch {
    return href;
  }
}
