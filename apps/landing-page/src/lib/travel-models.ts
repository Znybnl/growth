export const travelModels = [
  {
    id: "travel-elegant",
    scratchId: "travel-scratch-elegant",
    name: "Voyage élégant",
    description: "Passeport vert et dorures",
    image: "/images/travel-models/elegant.webp",
    wheelPreview: "/images/travel-models/previews/elegant-wheel.webp",
    wheelScene: {
      base: "/images/travel-models/previews/elegant-wheel-base.webp",
      rotor: "/images/travel-models/previews/elegant-wheel-rotor.svg",
      rim: "/images/travel-models/previews/elegant-wheel-rim.svg",
      pointer: "/images/travel-models/previews/elegant-wheel-pointer.svg",
    },
    scratchPreview: "/images/travel-models/previews/elegant-scratch.webp",
    palette: "elegant",
  },
  {
    id: "travel-tropical",
    scratchId: "travel-scratch-tropical",
    name: "Vacances tropicales",
    description: "Lagon turquoise et plage ensoleillée",
    image: "/images/travel-models/tropical.webp",
    wheelPreview: "/images/travel-models/previews/tropical-wheel.webp",
    wheelScene: {
      base: "/images/travel-models/previews/tropical-wheel-base.webp",
      rotor: "/images/travel-models/previews/tropical-wheel-rotor.svg",
      rim: "/images/travel-models/previews/tropical-wheel-rim.svg",
      pointer: "/images/travel-models/previews/tropical-wheel-pointer.svg",
    },
    scratchPreview: "/images/travel-models/previews/tropical-scratch.webp",
    palette: "tropical",
  },
  {
    id: "travel-roadtrip",
    scratchId: "travel-scratch-roadtrip",
    name: "Road trip",
    description: "Montagnes, route et coucher de soleil",
    image: "/images/travel-models/roadtrip.webp",
    wheelPreview: "/images/travel-models/previews/roadtrip-wheel.webp",
    wheelScene: {
      base: "/images/travel-models/previews/roadtrip-wheel-base.webp",
      rotor: "/images/travel-models/previews/roadtrip-wheel-rotor.svg",
      rim: "/images/travel-models/previews/roadtrip-wheel-rim.svg",
      pointer: "/images/travel-models/previews/roadtrip-wheel-pointer.svg",
    },
    scratchPreview: "/images/travel-models/previews/roadtrip-scratch.webp",
    palette: "roadtrip",
  },
] as const;

export const travelWheelPalettes = {
  elegant: { light: "#f9ead1", lightEnd: "#f9ead1", dark: "#124b35", darkEnd: "#124b35", text: "#123c2e", gold: "#c89535" },
  tropical: { light: "#fff1d8", lightEnd: "#fff1d8", dark: "#00a99e", darkEnd: "#00a99e", text: "#065360", gold: "#e9a72d" },
  roadtrip: { light: "#ffebca", lightEnd: "#ffebca", dark: "#c84922", darkEnd: "#31808a", text: "#06243b", gold: "#e5a337" },
} as const;

export const travelWheelSegments = [
  { label: "1 GOODIE", dark: false },
  { label: "1 TOTE BAG", dark: true },
  { label: "1 SURPRISE", dark: false },
  { label: "PERDU", dark: true },
  { label: "1 GOODIE", dark: false },
  { label: "1 TOTE BAG", dark: true },
] as const;

export type TravelModelId = (typeof travelModels)[number]["id"];
export type TravelFormat = "wheel" | "scratch";
