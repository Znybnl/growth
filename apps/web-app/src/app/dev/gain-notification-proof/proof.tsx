"use client";
import { GainNotificationSettings } from "@/components/merchant/gain-notification-settings";

export function GainNotificationProof() {
  return <main className="mx-auto max-w-4xl space-y-5 p-4">
    <h1 className="text-xl font-semibold">Fixture — Notifications de gains</h1>
    <GainNotificationSettings establishments={["Atelier Lumière Centre", "Atelier Lumière Nord"]}
      email="compte@example.test" />
  </main>;
}
