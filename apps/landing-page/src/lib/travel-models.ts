export const travelModels = [
  {
    id: "travel-elegant",
    scratchId: "travel-scratch-elegant",
    name: "Voyage élégant",
    description: "Passeport vert et dorures",
    image: "/images/travel-models/elegant.webp",
    palette: "elegant",
  },
  {
    id: "travel-tropical",
    scratchId: "travel-scratch-tropical",
    name: "Vacances tropicales",
    description: "Lagon turquoise et plage ensoleillée",
    image: "/images/travel-models/tropical.webp",
    palette: "tropical",
  },
  {
    id: "travel-roadtrip",
    scratchId: "travel-scratch-roadtrip",
    name: "Road trip",
    description: "Montagnes, route et coucher de soleil",
    image: "/images/travel-models/roadtrip.webp",
    palette: "roadtrip",
  },
] as const;

export const travelWheelPalettes = {
  elegant: { light: "#f5f0df", lightEnd: "#dce5d8", dark: "#718876", darkEnd: "#284837", text: "#284837", gold: "#c9ad6b" },
  tropical: { light: "#e8f5ed", lightEnd: "#b9e8d9", dark: "#198f82", darkEnd: "#075e59", text: "#075e59", gold: "#f0c77c" },
  roadtrip: { light: "#f4ead8", lightEnd: "#e9c6a4", dark: "#bf7951", darkEnd: "#566657", text: "#4a554c", gold: "#e6b882" },
} as const;

export const travelWheelSegments = [
  { label: "Carnet", dark: false },
  { label: "Surprise", dark: true },
  { label: "Étiquette", dark: false },
  { label: "Surprise", dark: true },
  { label: "Goodies", dark: false },
  { label: "Surprise", dark: true },
  { label: "Avantage", dark: false },
  { label: "Surprise", dark: true },
] as const;

export type TravelModelId = (typeof travelModels)[number]["id"];
export type TravelFormat = "wheel" | "scratch";
