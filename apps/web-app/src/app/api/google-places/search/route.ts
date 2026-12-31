import { NextResponse } from "next/server";

import { getAuthenticatedSession } from "@/lib/auth";
import { isCanadianGoogleAddress } from "@/lib/canadian-contest";
import { captureProductEvent, merchantDistinctId } from "@/lib/product-analytics";

type GooglePlaceSearchResponse = {
  places?: Array<{
    id?: string;
    displayName?: {
      text?: string;
    };
    formattedAddress?: string;
    addressComponents?: Array<{ types?: string[]; shortText?: string }>;
    internationalPhoneNumber?: string;
    rating?: number;
    userRatingCount?: number;
  }>;
};

const GOOGLE_REVIEW_URL_BASE = "https://search.google.com/local/writereview";

function buildReviewUrl(placeId: string) {
  const url = new URL(GOOGLE_REVIEW_URL_BASE);
  url.searchParams.set("placeid", placeId);
  return url.toString();
}

export async function GET(request: Request) {
  const session = await getAuthenticatedSession();

  if (!session) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  const apiKey = process.env.GOOGLE_PLACES_API_KEY ?? process.env.GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return NextResponse.json({
      configured: false,
      places: [],
      error: "Recherche Google non configurée.",
    });
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";
  const city = searchParams.get("city")?.trim() ?? "";

  if (query.length < 3) {
    return NextResponse.json({ configured: true, places: [] });
  }

  let response: Response;
  try {
    response = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask":
          "places.id,places.displayName,places.formattedAddress,places.addressComponents,places.internationalPhoneNumber,places.rating,places.userRatingCount",
      },
      body: JSON.stringify({
        textQuery: [query, city].filter(Boolean).join(" "),
        languageCode: "fr",
        regionCode: "FR",
        pageSize: 5,
      }),
      signal: AbortSignal.timeout(8000),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      return NextResponse.json(
        { configured: true, places: [], error: "La recherche Google a pris trop de temps. Réessayez." },
        { status: 504 },
      );
    }

    return NextResponse.json(
      { configured: true, places: [], error: "Recherche Google momentanément indisponible." },
      { status: 502 },
    );
  }

  if (!response.ok) {
    return NextResponse.json(
      {
        configured: true,
        places: [],
        error: "Recherche Google momentanément indisponible.",
      },
      { status: response.status },
    );
  }

  const payload = (await response.json()) as GooglePlaceSearchResponse;
  const places = (payload.places ?? [])
    .filter((place) => place.id)
    .map((place) => {
      const country = place.addressComponents?.find((component) => component.types?.includes("country"))?.shortText;
      const address = place.formattedAddress ?? "";
      return {
        placeId: place.id,
        name: place.displayName?.text ?? "Établissement Google",
        address: country === "CA" && !isCanadianGoogleAddress(address)
          ? [address, "Canada"].filter(Boolean).join(", ")
          : address,
        phone: place.internationalPhoneNumber ?? "",
        rating: place.rating ?? null,
        reviewCount: place.userRatingCount ?? null,
        reviewUrl: buildReviewUrl(place.id ?? ""),
      };
    });

  void captureProductEvent(
    "google_place_search_completed",
    merchantDistinctId(session.user.merchantId, session.user.id),
    {
      resultCount: places.length,
      hasResults: places.length > 0,
    },
  );

  return NextResponse.json({ configured: true, places });
}
