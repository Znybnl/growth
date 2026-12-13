import assert from "node:assert/strict";
import test from "node:test";

import {
  clampBackgroundDarkenPercent,
  normalizeBackgroundGradient,
  userBackgroundGradientStyle,
  userBackgroundImageFilter,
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
  assert.equal(userBackgroundImageStyle("https://assets.example.test/background.webp", 0), "url(\"https://assets.example.test/background.webp\")");
});

test("le dégradé utilise deux couleurs validées et une orientation maîtrisée", () => {
  assert.equal(
    userBackgroundGradientStyle({ primaryColor: "#123456", secondaryColor: "#abcdef", direction: "horizontal" }),
    "linear-gradient(to right, #123456 0%, #abcdef 100%)",
  );
  assert.equal(
    userBackgroundGradientStyle({ primaryColor: "#112233", secondaryColor: "#445566", direction: "diagonal-up" }),
    "linear-gradient(to top right, #112233 0%, #445566 100%)",
  );
  assert.deepEqual(normalizeBackgroundGradient({
    primaryColor: "url(javascript:alert(1))",
    secondaryColor: "#AABBCC",
    direction: "unknown",
  }), {
    primaryColor: "#f4e9ff",
    secondaryColor: "#aabbcc",
    direction: "diagonal-down",
  });
});

test("l’image publique reçoit un filtre limité à sa couche de fond", () => {
  assert.equal(userBackgroundImageFilter(0), undefined);
  assert.equal(userBackgroundImageFilter(35), "brightness(0.65)");
  assert.equal(userBackgroundImageFilter(100), "brightness(0)");
});

test("le voile noir couvre uniquement le fond sélectionné", () => {
  assert.equal(
    userBackgroundImageStyle("https://assets.example.test/background.webp", 35),
    "linear-gradient(rgba(0, 0, 0, 0.35), rgba(0, 0, 0, 0.35)), url(\"https://assets.example.test/background.webp\")",
  );
  assert.equal(
    userBackgroundImageStyle("https://assets.example.test/background.webp", 40),
    "linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.4)), url(\"https://assets.example.test/background.webp\")",
  );
  assert.equal(
    userBackgroundImageStyle("https://assets.example.test/background.webp", 100),
    "linear-gradient(rgba(0, 0, 0, 1), rgba(0, 0, 0, 1)), url(\"https://assets.example.test/background.webp\")",
  );
});
