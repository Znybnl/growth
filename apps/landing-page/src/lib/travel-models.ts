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

export type TravelModelId = (typeof travelModels)[number]["id"];
export type TravelFormat = "wheel" | "scratch";
