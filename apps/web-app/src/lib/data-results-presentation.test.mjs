import assert from "node:assert/strict";
import test from "node:test";

import {
  buildActionVolumes,
  getResultsBarWidth,
  getResultsCountMaximum,
} from "./data-results-presentation.ts";

test("les barres restent proportionnelles et une valeur nulle n'affiche aucun volume", () => {
  assert.equal(getResultsCountMaximum(0, 0, 0), 1);
  assert.equal(getResultsBarWidth(0, 200), 0);
  assert.equal(getResultsBarWidth(1, 200), 0.5);
  assert.equal(getResultsBarWidth(200, 200), 100);
});

test("l'échelle des résultats inclut les contacts et consentements", () => {
  assert.equal(getResultsCountMaximum(12, 8, 31, 24, 5), 31);
});

test("les clics restent liés aux identifiants d'action et l'historique non attribué est conservé", () => {
  const actions = [
    { id: "google-a", kind: "google", label: "Partager mon avis", url: "https://example.test/google" },
    { id: "google-b", kind: "google", label: "Voir notre page", url: "https://example.test/google-2" },
    { id: "booking", kind: "custom", label: "Prendre rendez-vous", url: "https://example.test/booking" },
  ];
  const volumes = [
    { actionIndex: 0, actionId: "google-b", value: 5 },
    { actionIndex: 0, actionId: "google-a", value: 2 },
    { actionIndex: 2, actionId: "removed-action", value: 3 },
    { actionIndex: 4, actionId: null, value: 4 },
  ];

  assert.deepEqual(buildActionVolumes(volumes, actions), [
    { id: "google-a", label: "Google · 1", detail: "Partager mon avis", value: 2 },
    { id: "google-b", label: "Google · 2", detail: "Voir notre page", value: 5 },
    { id: "booking", label: "Prendre rendez-vous", detail: "Lien personnalisé", value: 0 },
    {
      id: "historical",
      label: "Clics historiques non attribués",
      detail: "Action d’origine inconnue",
      value: 7,
    },
  ]);
});

test("les clics historiques suivent l'identifiant stable d'une action modifiée", () => {
  const editedAction = {
    id: "stable-action-id",
    kind: "instagram",
    label: "Nouveau libellé",
    url: "https://example.test/new-destination",
  };
  const historicalClicks = [
    { actionIndex: 0, actionId: "stable-action-id", value: 9 },
    { actionIndex: 1, actionId: "deleted-action-id", value: 4 },
  ];

  assert.deepEqual(buildActionVolumes(historicalClicks, [editedAction]), [
    { id: "stable-action-id", label: "Instagram", detail: "Nouveau libellé", value: 9 },
    {
      id: "historical",
      label: "Clics historiques non attribués",
      detail: "Action d’origine inconnue",
      value: 4,
    },
  ]);
});
