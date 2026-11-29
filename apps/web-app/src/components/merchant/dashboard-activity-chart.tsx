"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, CalendarDays, ChevronDown } from "lucide-react";

import { FieldSelect } from "@/components/ui/field";

type ActivityPoint = {
  label: string;
  scans: number;
  participations: number;
};

type DashboardActivityChartProps = {
  title: string;
  eyebrow: string;
  points: ActivityPoint[];
};

const PERIOD_OPTIONS = [
  { value: 7, label: "7 derniers jours" },
  { value: 14, label: "14 derniers jours" },
  { value: 30, label: "30 derniers jours" },
] as const;

function formatShortDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
  }).format(new Date(`${value}T00:00:00.000Z`));
}

export function DashboardActivityChart({
  title,
  eyebrow,
  points,
}: DashboardActivityChartProps) {
  const [period, setPeriod] = useState<number>(7);
  const chartRef = useRef<HTMLDivElement>(null);
  const [chartWidth, setChartWidth] = useState(900);

  const data = useMemo(() => {
    const visiblePoints = points.slice(-Math.min(period, points.length || period));

    return visiblePoints.map((point) => ({
      ...point,
      date: formatShortDate(point.label),
    }));
  }, [period, points]);
  const hasActivity = data.some((point) => point.scans > 0 || point.participations > 0);

  useEffect(() => {
    if (!hasActivity) return;
    const node = chartRef.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) =>
      setChartWidth(Math.max(240, Math.floor(entry.contentRect.width))),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasActivity]);

  const chartHeight = chartWidth < 640 ? 250 : 314;
  const plot = { left: 48, right: 24, top: 24, bottom: 44 };
  const maxValue = Math.max(
    1,
    ...data.flatMap((point) => [point.scans, point.participations]),
  );
  const xFor = (index: number) =>
    plot.left +
    (index * (chartWidth - plot.left - plot.right)) /
      Math.max(1, data.length - 1);
  const yFor = (value: number) =>
    plot.top +
    (chartHeight - plot.top - plot.bottom) * (1 - value / maxValue);
  const scanPoints = data.map((point, index) => `${xFor(index)},${yFor(point.scans)}`).join(" ");
  const participationPoints = data
    .map((point, index) => `${xFor(index)},${yFor(point.participations)}`)
    .join(" ");
  const yTicks = [...new Set(Array.from({ length: 5 }, (_, index) => Math.round((maxValue * (4 - index)) / 4)))].map(value => ({ value, y: yFor(value) }));
  // Keep readable 12px labels instead of shrinking a 900px SVG to phone width.
  const labelCount = Math.min(data.length, Math.max(2, Math.floor((chartWidth - plot.left - plot.right) / 72) + 1));
  const tickIndexes = new Set(Array.from({ length: labelCount }, (_, index) => Math.round(index * (data.length - 1) / Math.max(1, labelCount - 1))));

  return (
    <section className="okado-card overflow-hidden p-0">
      <div className="flex flex-col gap-4 border-b border-border px-5 py-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="okado-label">{eyebrow}</p>
          <h2 className="mt-2 text-[22px] font-semibold leading-tight tracking-[-0.22px] text-graphite">
            {title}
          </h2>
        </div>

        <div className="relative w-full shrink-0 self-start md:w-auto">
          <CalendarDays
            className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-aubergine"
            aria-hidden="true"
          />
          <FieldSelect
            value={period}
            onChange={(event) => setPeriod(Number(event.target.value))}
            className="h-11 min-w-0 cursor-pointer appearance-none bg-linen-canvas pl-10 pr-10 font-semibold shadow-[0_10px_24px_rgba(20,31,61,0.05)] md:w-[190px]"
            aria-label="Période d'analyse"
          >
            {PERIOD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </FieldSelect>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fog"
            aria-hidden="true"
          />
        </div>
      </div>

      {hasActivity ? (
        <div className="flex items-center gap-5 px-5 pt-4 text-sm text-graphite">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-aubergine" />
            Scans
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-deep-plum" />
            Participations
          </span>
        </div>
      ) : null}

      <div className="w-full px-2 pb-3 pt-1">
        {hasActivity ? <div ref={chartRef} style={{ height: chartHeight }} data-testid="activity-plot">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-full w-full"
          role="img"
          aria-label={`${title} : évolution des scans et participations`}
        >
          <defs>
            <filter id="okado-chart-shadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#611f69" floodOpacity="0.14" />
            </filter>
          </defs>
          {yTicks.map((tick, index) => (
            <g key={`y-${tick.value}-${index}`}>
              <line
                x1={plot.left}
                x2={chartWidth - plot.right}
                y1={tick.y}
                y2={tick.y}
                stroke="var(--color-fog)"
                strokeDasharray="4 8"
              />
              <text x={plot.left - 12} y={tick.y + 4} textAnchor="end" fill="var(--color-ash)" fontSize="12">
                {tick.value}
              </text>
            </g>
          ))}
          {data.map((point, index) => (
            <g key={point.label}>
              <line
                x1={xFor(index)}
                x2={xFor(index)}
                y1={plot.top}
                y2={chartHeight - plot.bottom}
                stroke="var(--color-fog)"
                strokeDasharray="4 8"
              />
              {tickIndexes.has(index) ? <text
                x={xFor(index)}
                y={chartHeight - 14}
                textAnchor="middle"
                fill="var(--color-ash)"
                fontSize="12"
              >
                {point.date}
              </text> : null}
            </g>
          ))}
          <polyline points={scanPoints} fill="none" stroke="var(--color-aubergine)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" filter="url(#okado-chart-shadow)" />
          <polyline points={participationPoints} fill="none" stroke="var(--color-deep-plum)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
          {data.map((point, index) => (
            <g key={`points-${point.label}`}>
              <circle cx={xFor(index)} cy={yFor(point.scans)} r="4.5" fill="var(--color-aubergine)" stroke="var(--color-pure-white)" strokeWidth="3">
                <title>{`${formatShortDate(point.label)} · Scans : ${point.scans}`}</title>
              </circle>
              <circle cx={xFor(index)} cy={yFor(point.participations)} r="4.5" fill="var(--color-deep-plum)" stroke="var(--color-pure-white)" strokeWidth="3">
                <title>{`${formatShortDate(point.label)} · Participations : ${point.participations}`}</title>
              </circle>
            </g>
          ))}
        </svg>
        </div> : (
          <div className="flex min-h-[205px] flex-col items-center justify-center px-5 py-8 text-center md:min-h-[220px]"
            data-testid="activity-plot" role="status">
            <span className="grid size-10 place-items-center rounded-full bg-purple-haze text-aubergine">
              <Activity className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-semibold text-graphite">
              {data.length
                ? `Aucune activité enregistrée sur les ${period} derniers jours.`
                : "Aucune donnée d’activité à afficher pour cette période."}
            </p>
            <p className="mt-1 max-w-sm text-sm leading-6 text-ash">
              Les scans et les participations apparaîtront ici dès qu’ils seront enregistrés.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
