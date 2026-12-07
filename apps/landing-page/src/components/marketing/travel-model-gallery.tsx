import Image from "next/image";
import { Check } from "lucide-react";
import { travelModels, travelWheelPalettes, travelWheelSegments } from "@/lib/travel-models";

function wheelPoint(degrees: number) {
  const radians = ((degrees - 90) * Math.PI) / 180;
  return `${160 + 136 * Math.cos(radians)},${180 + 136 * Math.sin(radians)}`;
}

function TravelWheelPreview({ model }: { model: (typeof travelModels)[number] }) {
  const palette = travelWheelPalettes[model.palette];
  const segmentDegrees = 360 / travelWheelSegments.length;
  const id = `travel-wheel-${model.id}`;

  return (
    <svg
      data-testid="travel-wheel-preview"
      className="block w-full overflow-visible drop-shadow-[0_12px_18px_rgba(24,51,38,.3)]"
      role="img"
      aria-label={`Roue du modèle ${model.name}, avec des lots de voyage`}
      viewBox="0 0 320 350"
    >
      <defs>
        <linearGradient id={`${id}-light`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={palette.light} />
          <stop offset="1" stopColor={palette.lightEnd} />
        </linearGradient>
        <linearGradient id={`${id}-dark`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={palette.dark} />
          <stop offset="1" stopColor={palette.darkEnd} />
        </linearGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#fff0c4" />
          <stop offset=".48" stopColor={palette.gold} />
          <stop offset="1" stopColor="#a87936" />
        </linearGradient>
      </defs>
      <ellipse cx="160" cy="333" rx="103" ry="10" fill="#183326" opacity=".14" />
      <g>
        {travelWheelSegments.map((segment, index) => {
          const start = index * segmentDegrees;
          const end = (index + 1) * segmentDegrees;
          const center = start + segmentDegrees / 2;
          return (
            <g key={segment.label + index}>
              <path
                data-wheel-segment
                d={`M160,180 L${wheelPoint(start)} A136,136 0 0 1 ${wheelPoint(end)} Z`}
                fill={`url(#${id}-${segment.dark ? "dark" : "light"})`}
                stroke="#fffaf0"
                strokeWidth="2"
              />
              <text
                x="160"
                y="55"
                textAnchor="middle"
                dominantBaseline="middle"
                transform={`rotate(${center} 160 180)${center > 90 && center < 270 ? " rotate(180 160 55)" : ""}`}
                fill={segment.dark ? "#ffffff" : palette.text}
                fontSize="13"
                fontWeight="700"
              >
                {segment.label}
              </text>
            </g>
          );
        })}
      </g>
      <circle cx="160" cy="180" r="142" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="11" />
      <circle cx="160" cy="180" r="134" fill="none" stroke="#fffaf0" strokeWidth="3" />
      <circle cx="160" cy="180" r="43" fill={`url(#${id}-gold)`} />
      <circle cx="160" cy="180" r="35" fill={palette.dark} stroke="#fffaf0" strokeWidth="3" />
      <text x="160" y="184" textAnchor="middle" dominantBaseline="middle" fill="#ffffff" fontSize="11" fontWeight="700" letterSpacing="1.2">
        JOUER
      </text>
      <path d="M145 7 Q140 7 142 15 L154 47 Q160 60 166 47 L178 15 Q180 7 175 7 Z" fill={`url(#${id}-gold)`} stroke="#fffaf0" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

export function TravelModelGallery() {
  return (
    <div className="mt-8 grid gap-5 md:grid-cols-3">
      {travelModels.map((model) => (
        <article key={model.id} data-template-id={model.id} data-scratch-template-id={model.scratchId} className="overflow-hidden rounded-3xl border border-[#e7e4da] bg-white shadow-sm">
          <div data-testid="travel-model-artwork" className="relative overflow-hidden">
            <Image
              src={model.image}
              alt={`Fond du modèle de jeu ${model.name}`}
              width={900}
              height={1200}
              sizes="(min-width: 768px) 33vw, 100vw"
              className="aspect-[3/4] w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 grid place-items-center p-8">
              <div className="w-[88%] max-w-[330px]">
                <TravelWheelPreview model={model} />
              </div>
            </div>
            <span className="absolute right-4 top-4 rounded-full border border-white/80 bg-white/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#315443] shadow-sm">
              Aperçu roue
            </span>
          </div>
          <div className="p-5">
            <h3 className="text-xl font-semibold tracking-[-0.02em]">{model.name}</h3>
            <p className="mt-2 text-sm leading-6 text-[#566258]">{model.description}</p>
            <p className="mt-4 flex items-center gap-2 text-sm font-medium text-[#315443]">
              <Check size={16} aria-hidden="true" /> Disponible en roue et en ticket à gratter
            </p>
          </div>
        </article>
      ))}
    </div>
  );
}
