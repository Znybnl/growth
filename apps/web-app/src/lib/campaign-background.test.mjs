import assert from "node:assert/strict";
import test from "node:test";

import {
  clampBackgroundDarkenPercent,
  userBackgroundImageStyle,
} from "./campaign-background.ts";

test("l’assombrissement est borné entre 0 et 100 et les anciennes valeurs restent à 0", () => {
  assert.equal(clampBackgroundDarkenPercent(undefined), 0);
  assert.equal(clampBackgroundDarkenPercent(Number.NaN), 0);
  assert.equal(clampBackgroundDarkenPercent(-12), 0);
  assert.equal(clampBackgroundDarkenPercent(54.6), 55);
  assert.equal(clampBackgroundDarkenPercent(140), 100);
});

test("aucun voile n’est ajouté par défaut", () => {
  assert.equal(userBackgroundImageStyle("https://assets.example.test/background.webp"), "url(\"https://assets.example.test/background.webp\")");
});

test("le voile noir couvre uniquement le fond sélectionné", () => {
  assert.equal(
    userBackgroundImageStyle("https://assets.example.test/background.webp", 40),
    "linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.4)), url(\"https://assets.example.test/background.webp\")",
  );
  assert.equal(
    userBackgroundImageStyle("https://assets.example.test/background.webp", 100),
    "linear-gradient(rgba(0, 0, 0, 1), rgba(0, 0, 0, 1)), url(\"https://assets.example.test/background.webp\")",
  );
});
