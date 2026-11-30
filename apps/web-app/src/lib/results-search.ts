export function buildResultsSearchUrl(currentSearchParams: string, campaignId: string, nextValue: string) {
  const params = new URLSearchParams(currentSearchParams);
  params.set("campaign", campaignId);
  params.delete("page");

  const trimmed = nextValue.trim();
  if (trimmed) {
    params.set("q", trimmed);
    params.delete("code");
  } else {
    params.delete("q");
    params.delete("code");
  }

  const queryString = params.toString();
  return queryString ? `/data?${queryString}` : "/data";
}
