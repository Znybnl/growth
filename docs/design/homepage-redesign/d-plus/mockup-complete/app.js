const menuButton = document.querySelector("[data-menu-toggle]");
const mobileNav = document.querySelector("#navigation-mobile");

if (menuButton && mobileNav) {
  const closeMenu = (restoreFocus = false) => {
    mobileNav.hidden = true;
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Ouvrir le menu");
    if (restoreFocus) menuButton.focus();
  };

  menuButton.addEventListener("click", () => {
    const opening = mobileNav.hidden;
    mobileNav.hidden = !opening;
    menuButton.setAttribute("aria-expanded", String(opening));
    menuButton.setAttribute("aria-label", opening ? "Fermer le menu" : "Ouvrir le menu");
    if (opening) mobileNav.querySelector("a")?.focus();
  });
  mobileNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });
  document.addEventListener("pointerdown", (event) => {
    if (!mobileNav.hidden && !mobileNav.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !mobileNav.hidden) closeMenu(true);
  });
}

const demoStates = {
  wheel: {
    image: "assets/demo/wheel-restaurant.webp",
    alt: "Capture réelle du jeu Le Bistro avant participation, avec la roue et le segment dessert.",
    title: "La roue avant participation",
    description: "Le Bistro · une capture réelle du jeu, avec un segment Dessert cohérent avec l’affiche et le gain présenté.",
    caption: "Roue restaurant · état avant participation",
    email: false,
  },
  scratch: {
    image: "assets/demo/scratch-retail.webp",
    alt: "Capture réelle du ticket à gratter boutique avant participation.",
    title: "Le ticket à gratter avant participation",
    description: "La petite boutique · la capture présente le ticket dans son état initial, avant toute interaction.",
    caption: "Ticket boutique · état avant participation",
    email: false,
  },
  win: {
    image: "assets/demo/gain-confirmation.webp",
    alt: "Capture réelle de confirmation : Votre gain est confirmé ! 1 dessert. QR de démonstration non utilisable.",
    title: "Après le gain : le message de confirmation",
    description: "Le Bistro · le message reprend le dessert annoncé et s’affiche à une adresse de test.",
    caption: "Gain confirmé · 1 dessert",
    email: true,
  },
};

const demoStage = document.querySelector("[data-demo-stage]");
if (demoStage) {
  const demoImage = demoStage.querySelector("[data-demo-image]");
  const demoCaption = demoStage.querySelector("[data-demo-caption]");
  const email = demoStage.querySelector("[data-demo-email]");
  const title = document.querySelector("[data-demo-title]");
  const description = document.querySelector("[data-demo-description]");
  document.querySelectorAll("[data-demo-state]").forEach((button) => {
    button.addEventListener("click", () => {
      const stateName = button.dataset.demoState;
      const state = demoStates[stateName];
      if (!state) return;
      document.querySelectorAll("[data-demo-state]").forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
      demoStage.dataset.state = stateName;
      demoImage.src = state.image;
      demoImage.alt = state.alt;
      demoCaption.textContent = state.caption;
      title.textContent = state.title;
      description.textContent = state.description;
      email.hidden = !state.email;
    });
  });
}

document.querySelectorAll("[data-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
    document.querySelectorAll("[data-model-grid] .model-card").forEach((card) => {
      card.hidden = filter !== "all" && card.dataset.type !== filter;
    });
    if (filter === "all") document.querySelector("[data-model-grid]")?.scrollTo({ left: 0 });
  });
});

const modelGrid = document.querySelector("[data-model-grid]");
document.querySelectorAll("[data-gallery-scroll]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!modelGrid) return;
    const direction = button.dataset.galleryScroll === "left" ? -1 : 1;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    modelGrid.scrollBy({ left: direction * Math.round(modelGrid.clientWidth * 0.82), behavior });
  });
});

const imageDialog = document.querySelector("[data-image-dialog]");
const dialogImage = imageDialog?.querySelector("[data-dialog-image]");
let lastZoomOpener = null;
document.querySelectorAll("[data-zoom-src]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!imageDialog || !dialogImage) return;
    lastZoomOpener = button;
    dialogImage.src = button.dataset.zoomSrc;
    dialogImage.alt = button.dataset.zoomAlt ?? "Capture Okado de démonstration avec des données fictives.";
    imageDialog.showModal();
  });
});
imageDialog?.addEventListener("close", () => lastZoomOpener?.focus({ preventScroll: true }));

const modelDefinitions = {
  nude: { name: "Nude Élégance", type: "Ticket à gratter", image: "assets/gallery/model-nude-elegance.webp", alt: "Aperçu de démonstration du ticket à gratter Nude Élégance." },
  classic: { name: "Classique", type: "Roue de la fortune", image: "assets/gallery/model-classique.webp", alt: "Aperçu de démonstration de la roue Classique." },
  beauty: { name: "Beauty Pop", type: "Roue de la fortune", image: "assets/gallery/model-beauty-pop.webp", alt: "Aperçu de démonstration de la roue Beauty Pop." },
  confetti: { name: "Confetti", type: "Ticket à gratter", image: "assets/gallery/model-confetti.webp", alt: "Aperçu de démonstration du ticket à gratter Confetti." },
  botanique: { name: "Botanique Premium", type: "Ticket à gratter", image: "assets/gallery/model-botanique-premium.webp", alt: "Aperçu de démonstration du ticket à gratter Botanique Premium." },
  "noir-ticket": { name: "Noir & Or Signature", type: "Ticket à gratter", image: "assets/gallery/model-noir-or-signature.webp", alt: "Aperçu de démonstration du ticket à gratter Noir & Or Signature." },
  lilas: { name: "Lilas Soin Doux", type: "Ticket à gratter", image: "assets/gallery/model-lilas-soin-doux.webp", alt: "Aperçu de démonstration du ticket à gratter Lilas Soin Doux." },
  "nude-wheel": { name: "Nude & Or", type: "Roue de la fortune", image: "assets/gallery/model-nude-or-wheel.webp", alt: "Aperçu de démonstration de la roue Nude & Or." },
  "noir-wheel": { name: "Noir & Or", type: "Roue de la fortune", image: "assets/gallery/model-noir-or-wheel.webp", alt: "Aperçu de démonstration de la roue Noir & Or." },
  christmas: { name: "Noël traditionnel", type: "Roue de la fortune · saisonnier", image: "assets/gallery/model-noel-traditionnel.webp", alt: "Aperçu de démonstration de la roue Noël traditionnel." },
  halloween: { name: "Halloween", type: "Roue de la fortune · saisonnier", image: "assets/gallery/model-halloween.webp", alt: "Aperçu de démonstration de la roue Halloween." },
};
const modelDialog = document.querySelector("[data-model-dialog]");
let lastModelOpener = null;
document.querySelectorAll("[data-model-open]").forEach((button) => {
  button.addEventListener("click", () => {
    const model = modelDefinitions[button.dataset.modelOpen];
    if (!model || !modelDialog) return;
    lastModelOpener = button;
    modelDialog.querySelector("[data-model-image]").src = model.image;
    modelDialog.querySelector("[data-model-image]").alt = model.alt;
    modelDialog.querySelector("[data-model-title]").textContent = model.name;
    modelDialog.querySelector("[data-model-type]").textContent = model.type;
    modelDialog.showModal();
  });
});
modelDialog?.addEventListener("close", () => lastModelOpener?.focus({ preventScroll: true }));

const money = (value) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(value);
const calculatorInputs = [...document.querySelectorAll("[data-calc]")];
if (calculatorInputs.length) {
  const calculatorRanges = [...document.querySelectorAll("[data-calc-range]")];
  const rangeByKey = new Map(calculatorRanges.map((range) => [range.dataset.calcRange, range]));
  const updateCalculator = () => {
    const values = Object.fromEntries(calculatorInputs.map((input) => [input.dataset.calc, input.value === "" ? Number.NaN : Number(input.value)]));
    const { basket, rate, gift, costs } = values;
    const valid = Object.values(values).every((value) => Number.isFinite(value) && value >= 0) && rate <= 100;
    const margin = basket * (rate / 100) - gift;
    const monthlyCosts = 20 + costs;
    const purchases = Math.ceil(monthlyCosts / margin);
    const output = document.querySelector("[data-calc-output]");
    const marginOutput = document.querySelector("[data-calc-margin]");
    const totalOutput = document.querySelector("[data-calc-total]");
    if (!valid) {
      output.textContent = "Vérifiez les valeurs saisies.";
      marginOutput.textContent = "—";
      totalOutput.textContent = "—";
    } else if (margin <= 0) {
      marginOutput.textContent = money(margin);
      totalOutput.textContent = money(monthlyCosts);
      output.textContent = "La marge par achat doit être positive.";
    } else if (!Number.isSafeInteger(purchases)) {
      marginOutput.textContent = money(margin);
      totalOutput.textContent = money(monthlyCosts);
      output.textContent = "Le nombre d’achats dépasse la plage de calcul.";
    } else {
      marginOutput.textContent = money(margin);
      totalOutput.textContent = money(monthlyCosts);
      output.textContent = `${purchases.toLocaleString("fr-FR")} achat${purchases > 1 ? "s" : ""} supplémentaire${purchases > 1 ? "s" : ""} par mois`;
    }
  };
  calculatorInputs.forEach((input) => input.addEventListener("input", () => {
    const range = rangeByKey.get(input.dataset.calc);
    const value = Number(input.value);
    if (range && Number.isFinite(value) && value >= 0) {
      const fixedMaximum = input.dataset.calc === "rate";
      if (!fixedMaximum && value > Number(range.max)) range.max = String(Math.ceil(value / 100) * 100);
      range.value = String(Math.min(Number(range.max), Math.max(Number(range.min), value)));
    }
    updateCalculator();
  }));
  calculatorRanges.forEach((range) => range.addEventListener("input", () => {
    const input = calculatorInputs.find((candidate) => candidate.dataset.calc === range.dataset.calcRange);
    if (input) input.value = range.value;
    updateCalculator();
  }));
}
