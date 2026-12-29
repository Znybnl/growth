"use client";

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { LoyaltyDashboard } from "@/lib/loyalty-statistics-server";

function day(value: string) { return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`)); }

export default function LoyaltyChart({ series }: { series: LoyaltyDashboard["series"] }) {
  return <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 500, height: 256 }}><LineChart data={series} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
    <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="date" tickFormatter={day} minTickGap={30} fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip labelFormatter={value => day(String(value))} /><Legend />
    <Line type="monotone" dataKey="stamps" name="Tampons" stroke="#8053a3" strokeWidth={2} dot={false} isAnimationActive={false} /><Line type="monotone" dataKey="clients" name="Clients actifs" stroke="#16867e" strokeWidth={2} dot={false} isAnimationActive={false} />
    {series.some(row => row.rewards !== null) && <Line type="monotone" dataKey="rewards" name="Récompenses obtenues" stroke="#d18336" strokeWidth={2} dot={false} isAnimationActive={false} />}
    <Line type="monotone" dataKey="usedRewards" name="Récompenses utilisées" stroke="#3362b3" strokeWidth={2} dot={false} isAnimationActive={false} />
  </LineChart></ResponsiveContainer>;
}
