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
    title: "Le gain confirmé, puis l’e-mail simulé",
    description: "Le Bistro · le dessert correspond au lot annoncé. L’e-mail affiché est une simulation sur une adresse de test.",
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
  nude: { name: "Nude Élégance", type: "Ticket à gratter", image: "assets/gallery/model-nude-elegance.webp", alt: "Ticket à gratter Nude Élégance, exemple fictif." },
  classic: { name: "Classique", type: "Roue de la fortune", image: "assets/gallery/model-classique.webp", alt: "Roue Classique, exemple fictif." },
  beauty: { name: "Beauty Pop", type: "Roue de la fortune", image: "assets/gallery/model-beauty-pop.webp", alt: "Roue Beauty Pop, exemple fictif." },
  confetti: { name: "Confetti", type: "Ticket à gratter", image: "assets/gallery/model-confetti.webp", alt: "Ticket à gratter Confetti, exemple fictif." },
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
    modelDialog.querySelector("[data-model-type]").textContent = `${model.type} · Exemple fictif`;
    modelDialog.showModal();
  });
});
modelDialog?.addEventListener("close", () => lastModelOpener?.focus({ preventScroll: true }));

const money = (value) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(value);
const calculatorInputs = [...document.querySelectorAll("[data-calc]")];
if (calculatorInputs.length) {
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
  calculatorInputs.forEach((input) => input.addEventListener("input", updateCalculator));
}
